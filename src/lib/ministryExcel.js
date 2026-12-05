import layout from './ministryLayout.json'
import notes from './ministryTemplate.json'
import { ministryColumns, ministryTotals, solarDate, ministryVehicle, ministryProvince } from './ministry'
import { ministryText, ministryTitle } from './ministryText'
export async function createMinistryWorkbook(report,language,logoBuffer){
 const {default:ExcelJS}=await import('exceljs'),wb=new ExcelJS.Workbook(),t=ministryText(language),m=report.ministry,totals=ministryTotals(m.rows),extraCategory=totals.length-4
 const sheet=wb.addWorksheet('Ministry',{views:[{rightToLeft:language!=='en',showGridLines:false}],pageSetup:{paperSize:9,orientation:'portrait',fitToPage:true,fitToWidth:1,fitToHeight:0,printTitlesRow:'1:5',margins:{left:.2,right:.2,top:.25,bottom:.25,header:.1,footer:.1}}})
 layout.widths.forEach((width,i)=>{sheet.getColumn(i+1).width=width})
 const dataCount=m.rows.length,delta=dataCount-20
 const targetRow=r=>r<=25?r:r+delta+(r>=31?extraCategory:0)
 for(let r=1;r<=37;r++){if(r>=6&&r<=25)continue;const dest=targetRow(r),source=layout.rows[r];sheet.getRow(dest).height=source.height;for(const [col,style] of Object.entries(source.cells))sheet.getCell(col+dest).style=structuredClone(layout.styles[style])}
 for(let i=0;i<dataCount;i++){const r=i+6,source=layout.rows[i%2?7:6];sheet.getRow(r).height=25;for(const [col,style] of Object.entries(source.cells))sheet.getCell(col+r).style=structuredClone(layout.styles[style])}
 for(const merge of layout.merges){const moved=merge.replace(/(\d+)/g,n=>String(targetRow(Number(n))));sheet.mergeCells(moved)}
 const set=(cell,value)=>{sheet.getCell(cell).value=value}
 set('A1',m.companyName);set('A2',ministryTitle(t,report.filters.ministryPeriod));set('A3',t[report.filters.ministryPeriod] || t.custom);set('H3',`${t.date}: ${solarDate(report.filters.start)} – ${solarDate(report.filters.end)}`);sheet.getRow(3).height=28
 for(const [cell,key] of Object.entries({A4:'number',B4:'vehicle',C4:'plate',D4:'plateIssue',E4:'sim',F4:'company',G4:'province',H4:'contractType',J4:'engineerGroup',H5:'new',I5:'renewal',J5:'engineer',K5:'phone'}))set(cell,t[key])
 m.rows.forEach((row,i)=>{const values=[row.number,ministryVehicle(row.vehicle,row.category),row.plate,ministryProvince(row.plateIssue),row.sim,row.company,row.province,row.renewal?'':'√',row.renewal?'√':'',row.engineer,row.phone];values.forEach((v,j)=>{const cell=sheet.getCell(i+6,j+1);cell.value=v;if([2,3,4,10].includes(j))cell.numFmt='@'})})
 const footer=26+delta
 for(const [col,key] of [['A','vehicle'],['C','new'],['D','renewal'],['E','total'],['F','representativeGroup']])set(col+footer,t[key])
 set('F'+(footer+1),t.engineer);set('H'+(footer+1),t.phone);set('F'+(footer+2),m.representative);set('H'+(footer+2),m.phone);sheet.getCell('H'+(footer+2)).numFmt='@';set('F'+(footer+3),t.signature)
 totals.forEach((r,i)=>{const row=footer+i+1;if(i>=4){sheet.getRow(row).height=layout.rows[30].height;sheet.mergeCells(`A${row}:B${row}`);for(let c=1;c<=11;c++)sheet.getCell(row,c).style=structuredClone(sheet.getCell(row-1,c).style);sheet.mergeCells(`F${row}:K${row}`)}set('A'+row,t[r.category]);set('C'+row,r.new);set('D'+row,r.renewal);set('E'+row,{formula:`SUM(C${row}:D${row})`,result:r.new+r.renewal})})
 const grand=targetRow(31);set('A'+grand,t.grandTotal);set('E'+grand,{formula:`SUM(E${footer+1}:E${footer+totals.length})`,result:m.rows.length})
 for(const [cell,value] of Object.entries(notes)){const col=cell.replace(/\d/g,''),r=targetRow(Number(cell.replace(/\D/g,'')));set(col+r,value)}
 for(let i=0;i<4;i++)set('A'+targetRow(33+i),i+1)
 sheet.getRow(targetRow(32)).height=25;sheet.getRow(targetRow(37)).height=65
 sheet.pageSetup.printArea=`A1:K${targetRow(37)}`
 if(logoBuffer){const id=wb.addImage({buffer:logoBuffer,extension:'png'});sheet.addImage(id,{tl:{col:7,row:.15},ext:{width:195,height:42}})}
 wb.calcProperties.fullCalcOnLoad=true;return wb
}
export async function exportMinistry(report,language){const response=await fetch(import.meta.env.BASE_URL+'ministry-logo.png');if(!response.ok)throw new Error('Company logo could not be loaded.');const wb=await createMinistryWorkbook(report,language,await response.arrayBuffer()),buffer=await wb.xlsx.writeBuffer(),url=URL.createObjectURL(new Blob([buffer],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));const a=document.createElement('a');a.href=url;a.download=`ministry-${report.filters.ministryPeriod}-${report.filters.start}-${report.filters.end}.xlsx`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
