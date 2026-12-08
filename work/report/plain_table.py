from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from lxml import etree

root = Path(__file__).resolve().parents[2]
path = root / 'outputs' / 'Отчёт_веб_и_мобильное_приложение.docx'
backup = root / 'work/report/before-plain-table.docx'
backup.write_bytes(path.read_bytes())
ns = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
W = '{' + ns['w'] + '}'
with ZipFile(path) as z:
    entries = [(item, z.read(item.filename)) for item in z.infolist()]
xml = etree.fromstring(dict((i.filename, data) for i, data in entries)['word/document.xml'])
table = xml.find('w:body', ns).find('w:tbl', ns)
assert table is not None
assert 'React Native + Expo' in ''.join(table.xpath('.//w:t/text()', namespaces=ns))
for node in table.xpath('.//w:shd | ./w:tblPr/w:tblStyle | .//w:rPr/w:b | .//w:rPr/w:bCs', namespaces=ns):
    node.getparent().remove(node)
for edge in table.xpath('./w:tblPr/w:tblBorders/*', namespaces=ns):
    edge.set(W + 'color', '000000')
    edge.set(W + 'val', 'single')
    edge.set(W + 'sz', '4')
for run in table.xpath('.//w:r', namespaces=ns):
    rpr = run.find('w:rPr', ns)
    if rpr is None:
        rpr = etree.Element(W + 'rPr')
        run.insert(0, rpr)
    for tag in ['b', 'bCs']:
        b = etree.SubElement(rpr, W + tag)
        b.set(W + 'val', '0')
out_xml = etree.tostring(xml, xml_declaration=True, encoding='UTF-8', standalone=True)
temp = root / 'work/report/plain-table.docx'
with ZipFile(temp, 'w', ZIP_DEFLATED) as z:
    for info, data in entries:
        z.writestr(info, out_xml if info.filename == 'word/document.xml' else data)
path.write_bytes(temp.read_bytes())
print('Removed fills and bold formatting; retained plain black borders.')
