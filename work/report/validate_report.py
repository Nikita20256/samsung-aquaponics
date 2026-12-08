from pathlib import Path
from zipfile import ZipFile
import hashlib
from lxml import etree
from pypdf import PdfReader
from PIL import Image, ImageChops

root = Path(__file__).resolve().parents[2]
path = root / 'outputs' / 'Отчёт_веб_и_мобильное_приложение.docx'
with ZipFile(path) as z:
    xml = etree.fromstring(z.read('word/document.xml'))
    relationships = etree.fromstring(z.read('word/_rels/document.xml.rels'))
ns = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
      'wp': 'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing'}
captions = [p for p in xml.xpath('//w:p[w:pPr/w:pStyle[@w:val="Caption"]]', namespaces=ns)
            if ''.join(p.xpath('.//w:t/text()', namespaces=ns)).startswith('Рисунок')]
texts = [''.join(p.xpath('.//w:t/text()', namespaces=ns)) for p in captions]
assert len(texts) == 18
assert all(t.startswith('Рисунок 2.х — ') for t in texts)
assert len(xml.xpath('//wp:inline', namespaces=ns)) == 22
tables = xml.xpath('//w:tbl', namespaces=ns)
assert len(tables) == 5
assert len(tables[0].xpath('./w:tr', namespaces=ns)) == 8
assert len(tables[0].xpath('./w:tr[1]/w:tc', namespaces=ns)) == 4
for table in tables[1:]:
    assert len(table.xpath('.//wp:inline', namespaces=ns)) == 2
    following = table.getnext()
    assert following.tag == '{' + ns['w'] + '}p'
    assert following.xpath('./w:pPr/w:pStyle[@w:val="Caption"]', namespaces=ns)
assert sum('светлой и тёмной темах' in t for t in texts) == 4
anchors = xml.xpath('//w:hyperlink/@w:anchor', namespaces=ns)
names = set(xml.xpath('//w:bookmarkStart/@w:name', namespaces=ns))
figure_anchors = [a for a in anchors if a.startswith('fig_')]
source_anchors = [a for a in anchors if a.startswith('source_')]
assert len(figure_anchors) == 18 and all(a in names for a in anchors)
assert len(source_anchors) == 15
assert set(source_anchors) == {f'source_{i}' for i in range(1,6)}
assert len(xml.xpath('//w:footnoteReference', namespaces=ns)) == 0
sources = {
    'https://reactnative.dev/',
    'https://docs.expo.dev/develop/development-builds/introduction/',
    'https://docs.flutter.dev/resources/architectural-overview',
    'https://developer.android.com/kotlin',
    'https://developer.apple.com/documentation/swiftui',
}
external = {r.get('Id'): r.get('Target') for r in relationships if r.get('TargetMode') == 'External'}
r_ns = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
targets = [external[h.get('{' + r_ns + '}id')] for h in xml.xpath('//w:hyperlink[@r:id]', namespaces={**ns, 'r': r_ns})]
assert len(targets) == 5 and set(targets) == sources
assert len(xml.xpath('//w:p[w:pPr/w:numPr]', namespaces=ns)) == 5
assert not tables[0].xpath('.//w:shd', namespaces=ns)
render = root / 'work/report/rendered-intext-final'
pdf = PdfReader(next(render.glob('*.pdf')))
assert len(pdf.pages) == 15
assert all(len(p.extract_text()) > 10 for p in pdf.pages)
old = root / 'work/report/rendered-shared-final'
hashes = {hashlib.sha256(p.read_bytes()).hexdigest(): p.name for p in old.glob('page-*.png')}
same = []
changed = []
for p in sorted(render.glob('page-*.png'), key=lambda p: int(p.stem.split('-')[-1])):
    h = hashlib.sha256(p.read_bytes()).hexdigest()
    (same if h in hashes else changed).append(p.name)
unchanged_except_footer = []
for new_n, old_n in [(n,n) for n in range(1,8)] + [(n,n-1) for n in range(10,16)]:
    new_im = Image.open(render / f'page-{new_n}.png').convert('RGB')
    old_im = Image.open(old / f'page-{old_n}.png').convert('RGB')
    box = (0, 0, new_im.width, int(new_im.height * .91))
    assert ImageChops.difference(new_im.crop(box), old_im.crop(box)).getbbox() is None, new_n
    unchanged_except_footer.append(new_n)
print('Passed: 22 images, 18 figure captions, 18 figure references, 15 linked in-text citations to five bibliography entries, four theme pairs, plain comparison table, 15 nonempty pages.')
print('Previously inspected page contents match exactly outside the changed chapter:', unchanged_except_footer)
print('Identical to inspected pages:', same)
print('Pages to inspect:', changed)
print('Bytes:', path.stat().st_size)
