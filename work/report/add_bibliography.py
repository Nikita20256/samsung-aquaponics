from pathlib import Path
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.opc.constants import RELATIONSHIP_TYPE as RT

TITLE = 'Список использованных источников к главе 2'
SOURCES = [
    ('Meta. React Native : официальная документация', 'https://reactnative.dev/'),
    ('Expo. Introduction to development builds : официальная документация', 'https://docs.expo.dev/develop/development-builds/introduction/'),
    ('Flutter. Flutter architectural overview : официальная документация', 'https://docs.flutter.dev/resources/architectural-overview'),
    ('Google. Kotlin and Android // Android Developers', 'https://developer.android.com/kotlin'),
    ('Apple. SwiftUI : официальная документация', 'https://developer.apple.com/documentation/swiftui'),
]

def set_font(run):
    run.font.name = 'Times New Roman'
    run.font.size = Pt(12)
    run.font.color.rgb = RGBColor(0, 0, 0)
    return run

def add_url(p, url):
    rid = p.part.relate_to(url, RT.HYPERLINK, is_external=True)
    h = OxmlElement('w:hyperlink')
    h.set(qn('r:id'), rid)
    r = OxmlElement('w:r')
    pr = OxmlElement('w:rPr')
    fonts = OxmlElement('w:rFonts')
    fonts.set(qn('w:ascii'), 'Times New Roman')
    fonts.set(qn('w:hAnsi'), 'Times New Roman')
    pr.append(fonts)
    size = OxmlElement('w:sz')
    size.set(qn('w:val'), '24')
    pr.append(size)
    color = OxmlElement('w:color')
    color.set(qn('w:val'), '0000FF')
    pr.append(color)
    underline = OxmlElement('w:u')
    underline.set(qn('w:val'), 'single')
    pr.append(underline)
    r.append(pr)
    t = OxmlElement('w:t')
    t.text = url
    r.append(t)
    h.append(r)
    p._p.append(h)

def bibliography_numbering(doc):
    numbering = doc.part.numbering_part.element
    aid = max([int(x.get(qn('w:abstractNumId'))) for x in numbering.findall(qn('w:abstractNum'))] + [-1]) + 1
    nid = max([int(x.get(qn('w:numId'))) for x in numbering.findall(qn('w:num'))] + [0]) + 1
    abstract = OxmlElement('w:abstractNum')
    abstract.set(qn('w:abstractNumId'), str(aid))
    multi = OxmlElement('w:multiLevelType')
    multi.set(qn('w:val'), 'singleLevel')
    abstract.append(multi)
    lvl = OxmlElement('w:lvl')
    lvl.set(qn('w:ilvl'), '0')
    for tag, value in [('start', '1'), ('numFmt', 'decimal'), ('lvlText', '%1.'), ('lvlJc', 'left')]:
        node = OxmlElement('w:' + tag)
        node.set(qn('w:val'), value)
        lvl.append(node)
    ppr = OxmlElement('w:pPr')
    tabs = OxmlElement('w:tabs')
    tab = OxmlElement('w:tab')
    tab.set(qn('w:val'), 'num')
    tab.set(qn('w:pos'), '360')
    tabs.append(tab)
    ppr.append(tabs)
    indent = OxmlElement('w:ind')
    indent.set(qn('w:left'), '360')
    indent.set(qn('w:hanging'), '360')
    ppr.append(indent)
    lvl.append(ppr)
    rpr = OxmlElement('w:rPr')
    fonts = OxmlElement('w:rFonts')
    fonts.set(qn('w:ascii'), 'Times New Roman')
    fonts.set(qn('w:hAnsi'), 'Times New Roman')
    rpr.append(fonts)
    lvl.append(rpr)
    abstract.append(lvl)
    first_num = numbering.find(qn('w:num'))
    if first_num is None:
        numbering.append(abstract)
    else:
        numbering.insert(numbering.index(first_num), abstract)
    num = OxmlElement('w:num')
    num.set(qn('w:numId'), str(nid))
    aid_node = OxmlElement('w:abstractNumId')
    aid_node.set(qn('w:val'), str(aid))
    num.append(aid_node)
    numbering.append(num)
    return nid

def add_bibliography(doc):
    if any(p.text == TITLE for p in doc.paragraphs):
        return
    anchor = next(p for p in doc.paragraphs if p.text == '3. Реализация мобильного приложения')
    h = anchor.insert_paragraph_before(TITLE, style='Heading 2')
    h.paragraph_format.keep_with_next = True
    nid = bibliography_numbering(doc)
    for title, url in SOURCES:
        p = anchor.insert_paragraph_before(style='Normal')
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.keep_together = True
        p.paragraph_format.left_indent = Inches(.25)
        p.paragraph_format.first_line_indent = Inches(-.25)
        p.paragraph_format.space_after = Pt(6)
        numpr = OxmlElement('w:numPr')
        level = OxmlElement('w:ilvl')
        level.set(qn('w:val'), '0')
        numid = OxmlElement('w:numId')
        numid.set(qn('w:val'), str(nid))
        numpr.extend([level, numid])
        p._p.get_or_add_pPr().append(numpr)
        set_font(p.add_run(title + ' [Электронный ресурс]. — URL: '))
        add_url(p, url)
        set_font(p.add_run(' (дата обращения: 08.12.2026).'))

if __name__ == '__main__':
    root = Path(__file__).resolve().parents[2]
    path = root / 'outputs' / 'Отчёт_веб_и_мобильное_приложение.docx'
    (root / 'work/report/before-bibliography.docx').write_bytes(path.read_bytes())
    doc = Document(path)
    add_bibliography(doc)
    doc.save(path)
    print('Added five numbered bibliographic entries with active source links.')
