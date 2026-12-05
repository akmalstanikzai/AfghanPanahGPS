"""Generate a fresh, static contract PDF from a clean version of the supplied layout.

The supplied PDF is used only as visual artwork: its sample-data cells are erased
on high-resolution page images before the new document is authored.
"""
from pathlib import Path
import pdfplumber
from PIL import ImageDraw
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT.parent / 'AP001076 - 28887 - Kabul.pdf'
TMP = ROOT / 'tmp' / 'pdfs'
OUTPUT = ROOT / 'output' / 'pdf' / 'AP001083-contract-preview.pdf'
TMP.mkdir(parents=True, exist_ok=True)
OUTPUT.parent.mkdir(parents=True, exist_ok=True)

# Coordinates are at 150 DPI (1754 × 1240). Each box is inset from the table
# borders so the original template's grid lines remain sharp and untouched.
MASKS = {
    0: [
        (1460, 262, 1670, 303), (1250, 305, 1460, 378), (1250, 380, 1460, 438),
        (712, 381, 957, 438), (542, 381, 710, 438), (84, 381, 540, 438),
        (1460, 574, 1670, 618), (1252, 574, 1458, 618), (1106, 574, 1250, 618),
        (958, 574, 1105, 618), (712, 574, 956, 618),
        # Four independent text rows: never cover a horizontal grid line.
        (1460, 762, 1670, 805), (1105, 762, 1458, 805), (712, 762, 1103, 805), (84, 762, 710, 805),
        (1460, 814, 1670, 856), (1105, 814, 1458, 856), (712, 814, 1103, 856), (84, 814, 710, 856),
        (1460, 865, 1670, 908), (1105, 865, 1458, 908), (712, 865, 1103, 908), (84, 865, 710, 908),
        (1460, 916, 1670, 957), (1105, 916, 1458, 957), (712, 916, 1103, 957), (84, 916, 710, 957),
        (1460, 1026, 1670, 1068), (1252, 1026, 1458, 1068), (1106, 1026, 1250, 1068),
        (958, 1026, 1104, 1068), (712, 1026, 956, 1068), (540, 1026, 710, 1068), (84, 1026, 540, 1068),
    ],
    1: [
        (960, 83, 1670, 355), (84, 83, 958, 355),
    ],
}

# Fine-grained masks in original PDF points. They remove only sample values,
# never the template's borders, headings, or legal language.
def px_box(box):
    scale = 150 / 72
    return tuple(int(value * scale) for value in box)

MASKS = {
    0: [px_box(box) for box in [
        (709, 129, 785, 145), (625, 155, 681, 175), (625, 188, 681, 207),
        (278, 188, 318, 207), (383, 188, 417, 207), (52, 188, 100, 207),
        (468, 270, 522, 293), (614, 270, 685, 293), (705, 270, 794, 293),
        # Customer details: company, driver, owner - four text lines each.
        (80, 349, 200, 367), (80, 372, 200, 391), (80, 396, 200, 416), (80, 420, 200, 441),
        (365, 349, 530, 367), (365, 372, 530, 391), (365, 396, 530, 416), (365, 420, 530, 441),
        (575, 349, 690, 367), (575, 372, 690, 391), (575, 396, 690, 416), (575, 420, 690, 441),
        (98, 490, 200, 516), (205, 490, 340, 516), (345, 490, 420, 516), (425, 490, 510, 516),
        (510, 490, 600, 516), (605, 490, 705, 516), (710, 490, 800, 516),
    ]],
    1: [px_box(box) for box in [
        (80, 42, 350, 62), (480, 42, 700, 62), (480, 90, 700, 110),
        (80, 114, 350, 131), (470, 133, 690, 153), (80, 154, 350, 174),
    ]],
}

def fit_text(pdf, text, x, y, width, size=8):
    text = str(text)
    while size > 5 and pdf.stringWidth(text, 'Template', size) > width:
        size -= 0.25
    pdf.setFont('Template', size)
    pdf.drawCentredString(x + width / 2, y, text)

def main():
    pdfmetrics.registerFont(TTFont('Template', r'C:\Windows\Fonts\tahoma.ttf'))
    backgrounds = []
    with pdfplumber.open(SOURCE) as source:
        for page_index, page in enumerate(source.pages):
            image = page.to_image(resolution=150).original.convert('RGB')
            draw = ImageDraw.Draw(image)
            for x1, y1, x2, y2 in MASKS[page_index]:
                draw.rectangle((x1 + 3, y1 + 3, x2 - 3, y2 - 3), fill='white')
            path = TMP / f'contract-clean-page-{page_index + 1}.png'
            image.save(path)
            backgrounds.append(path)

    pdf = canvas.Canvas(str(OUTPUT), pagesize=(841.85, 595.25))
    fields = [
        # Page 1: number, dates, commercial details
        (0, 'AP001083', 700, 452, 105, 10), (0, '01/09/2026', 610, 426, 100, 10),
        (0, '01/09/2027', 610, 400, 100, 10), (0, '3,000', 365, 400, 85, 10),
        (0, '2,400', 280, 400, 75, 10), (0, '5,400 AFN', 100, 400, 180, 10),
        # GPS device details
        (0, '861327082608014', 732, 315, 100, 8), (0, '93703971379', 625, 315, 90, 8),
        (0, 'FMC920', 500, 315, 65, 9), (0, '1 Year', 414, 315, 65, 8),
        # Owner, driver, company data
        (0, 'Ahmad Khan', 675, 207, 105, 8), (0, '0767032381', 675, 183, 105, 8),
        (0, '1400-0400-09218', 675, 159, 105, 7), (0, 'Kabul, Pul-e-Charkhi', 675, 135, 105, 7),
        (0, 'Ahmad Khan', 430, 207, 100, 8), (0, '0767032381', 430, 183, 100, 8),
        (0, 'Line 4', 430, 159, 100, 8), (0, 'Kabul Terminal', 430, 135, 100, 7),
        (0, 'Eslah Transport', 115, 207, 100, 8), (0, 'Mohib', 115, 183, 100, 8),
        (0, '0766810022', 115, 159, 100, 8), (0, 'Kabul, Pul-e-Charkhi', 115, 135, 100, 7),
        # Vehicle
        (0, '28887', 730, 88, 90, 9), (0, 'Kabul Bus', 620, 88, 90, 8), (0, 'Hiace', 530, 88, 65, 8),
        (0, '2014', 450, 88, 50, 8), (0, 'White', 350, 88, 65, 8), (0, '15 seats', 220, 88, 70, 8),
        (0, 'JTGJX02P8E0053744', 105, 88, 130, 7),
        # Page 2: company service / technician lines
        (1, 'Munira', 565, 538, 120, 8), (1, '01/09/2026', 565, 490, 110, 9),
        (1, '0711146222 - 0711145222', 510, 445, 180, 8),
        (1, 'Nawra', 170, 538, 125, 8), (1, '01/09/2026', 170, 467, 110, 9), (1, 'Kabul GPS Installation', 120, 425, 180, 8),
    ]
    for page_index in range(2):
        if page_index:
            pdf.showPage()
        pdf.drawImage(str(backgrounds[page_index]), 0, 0, width=841.85, height=595.25)
        for field_page, text, x, y, width, size in fields:
            if field_page == page_index:
                fit_text(pdf, text, x, y, width, size)
    pdf.save()

if __name__ == '__main__':
    main()
