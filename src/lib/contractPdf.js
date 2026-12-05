export const contractPdfFilename = (contract, branchProvince = '') => [contract.contract_number || 'contract',contract.contract_data?.plate_number,branchProvince].filter(Boolean).map(value=>String(value).replace(/[<>:"/\\|?*\x00-\x1f]/g,'-').trim()).join(' - ')+'.pdf';
import { PDFDocument } from 'pdf-lib';

// Let the browser shape Arabic text and position it with the same CSS as the form.
// Copy computed styles so the SVG snapshot has no external stylesheet dependencies.
async function renderPage(element, scale) {
  // Decode every logo before measuring it; a missing asset must not produce a partial PDF.
  const logoImages = await Promise.all([...element.querySelectorAll('img')].map(async source => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.src = source.currentSrc || source.src;
    try { await image.decode(); } catch { throw new Error(`Could not load contract logo: ${source.alt || 'image'}. Please reload and try again.`); }
    const bounds = source.getBoundingClientRect(), page = element.getBoundingClientRect();
    return {image,source,x:bounds.left-page.left,y:bounds.top-page.top,width:bounds.width,height:bounds.height};
  }));
  const clone = element.cloneNode(true);
  const originals = [element, ...element.querySelectorAll('*')];
  const copies = [clone, ...clone.querySelectorAll('*')];
  originals.forEach((source, index) => {
    const style = getComputedStyle(source);
    for (const property of style) copies[index].style.setProperty(property, style.getPropertyValue(property));
  });
  // Draw logos directly onto the final canvas. This avoids browser foreignObject image loss.
  for (const image of clone.querySelectorAll('img')) { image.removeAttribute('srcset'); image.removeAttribute('src'); image.style.visibility = 'hidden'; }
  const width = Math.ceil(element.getBoundingClientRect().width);
  const height = Math.ceil(element.getBoundingClientRect().height);
  clone.style.margin = '0';
  clone.style.width = `${width}px`;
  clone.style.boxShadow = 'none';
  clone.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
  const markup = new XMLSerializer().serializeToString(clone);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><foreignObject width="100%" height="100%">${markup}</foreignObject></svg>`;
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width * scale); canvas.height = Math.ceil(height * scale);
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(img, 0, 0, canvas.width, canvas.height);
  for (const logo of logoImages) {
    const ratio = Math.min(logo.width/logo.image.naturalWidth, logo.height/logo.image.naturalHeight);
    const w = logo.image.naturalWidth*ratio, h = logo.image.naturalHeight*ratio;
    context.drawImage(logo.image,(logo.x+(logo.width-w)/2)*scale,(logo.y+(logo.height-h)/2)*scale,w*scale,h*scale);
  }
  return { data: canvas.toDataURL('image/png'), width, height };
}

// Every contract page fills the same full A4 width. A taller page is only
// compacted vertically so it never creates a blank strip at the side.
const fullWidthPlacement = (snapshot, availableWidth, availableHeight) => ({
  width: availableWidth,
  height: Math.min(snapshot.height * (availableWidth / snapshot.width), availableHeight),
});

export async function downloadContractPdf(contract, options = {}) {
  const element = document.getElementById(options.elementId || 'contract-printable-document');
  if (!element) throw new Error('Printable contract not found.');
  await document.fonts.ready;
  const snapshots = [];
  for (const source of element.querySelectorAll('.contract-page')) snapshots.push(await renderPage(source, options.scale || 2.5));
  const pdf = await PDFDocument.create();
  const pageWidth = 841.89, pageHeight = 595.28;
  for (const snapshot of snapshots) {
    const image = await pdf.embedPng(snapshot.data);
    const page = pdf.addPage([pageWidth, pageHeight]);
    const { width, height } = fullWidthPlacement(snapshot, pageWidth, pageHeight);
    page.drawImage(image, { x: 0, y: page.getHeight() - height, width, height });
  }
  const url = URL.createObjectURL(new Blob([await pdf.save()], { type: 'application/pdf' }));
  const link = document.createElement('a');
  link.href = url; link.download = options.filename || contractPdfFilename(contract, options.branchProvince);
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

// Print only the existing contract snapshots, excluding all dashboard layout.
export async function printContract() {
  const element = document.getElementById('contract-printable-document');
  if (!element) throw new Error('Printable contract not found.');
  await document.fonts.ready;
  const snapshots = [];
  for (const page of element.querySelectorAll('.contract-page')) snapshots.push(await renderPage(page, 2.5));
  const frame = document.createElement('iframe');
  frame.title = 'Contract print';
  frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:1120px;height:800px;border:0;';
  const loaded = new Promise(resolve => { frame.onload = resolve; });
  frame.srcdoc = `<!doctype html><html><head><title>Contract</title><style>
    @page { size: A4 landscape; margin: 0; }
    html, body { margin: 0; padding: 0; }
    .page { width: 297mm; height: 210mm; break-after: page; overflow: hidden; }
    .page:last-child { break-after: auto; }
    img { display: block; }
  </style></head><body>${snapshots.map(snapshot => { const size = fullWidthPlacement(snapshot, 297, 210); return `<div class="page"><img src="${snapshot.data}" style="width:${size.width}mm;height:${size.height}mm" /></div>`; }).join('')}</body></html>`;
  document.body.appendChild(frame);
  try {
    await loaded;
    await Promise.all([...frame.contentDocument.images].map(image => image.decode()));
    frame.contentWindow.addEventListener('afterprint', () => frame.remove(), { once: true });
    frame.contentWindow.focus();
    frame.contentWindow.print();
  } catch (error) { frame.remove(); throw error; }
}