from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from copy import deepcopy
from lxml import etree

WNS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
W = '{' + WNS + '}'
NS = {'w': WNS}

def text_of(p):
    return ''.join(p.xpath('.//w:t/text()', namespaces=NS))

def citation_nodes(ids, size=24):
    spacer = etree.Element(W + 'r')
    t = etree.SubElement(spacer, W + 't')
    t.set('{http://www.w3.org/XML/1998/namespace}space', 'preserve')
    t.text = '\u00a0'
    nodes = [spacer]
    for i, n in enumerate(ids):
        h = etree.Element(W + 'hyperlink')
        h.set(W + 'anchor', f'source_{n}')
        h.set(W + 'history', '1')
        r = etree.SubElement(h, W + 'r')
        pr = etree.SubElement(r, W + 'rPr')
        fonts = etree.SubElement(pr, W + 'rFonts')
        fonts.set(W + 'ascii', 'Times New Roman')
        fonts.set(W + 'hAnsi', 'Times New Roman')
        etree.SubElement(pr, W + 'sz').set(W + 'val', str(size))
        etree.SubElement(pr, W + 'color').set(W + 'val', '000000')
        etree.SubElement(pr, W + 'b').set(W + 'val', '0')
        t = etree.SubElement(r, W + 't')
        t.text = ('[' if i == 0 else ',\u00a0') + str(n) + (']' if i == len(ids)-1 else '')
        nodes.append(h)
    return nodes

def append_citation(p, ids, size=24):
    p.extend(citation_nodes(ids, size))

def insert_after(p, needle, ids):
    matches = [t for t in p.xpath('.//w:t', namespaces=NS) if t.text and needle in t.text]
    assert len(matches) == 1, needle
    t = matches[0]
    head, tail = t.text.split(needle, 1)
    if needle.endswith('.'):
        t.text = head + needle[:-1]
        tail = '.' + tail
    else:
        t.text = head + needle
    r = t.getparent()
    assert r.tag == W + 'r'
    parent = r.getparent()
    position = parent.index(r) + 1
    nodes = citation_nodes(ids)
    if tail:
        last = etree.Element(W + 'r')
        pr = r.find(W + 'rPr')
        if pr is not None:
            last.append(deepcopy(pr))
        remaining = etree.SubElement(last, W + 't')
        remaining.set('{http://www.w3.org/XML/1998/namespace}space', 'preserve')
        remaining.text = tail
        nodes.append(last)
    for node in nodes:
        parent.insert(position, node)
        position += 1

def make_intext_citations(path, backup=False):
    path = Path(path)
    with ZipFile(path) as z:
        parts = {info.filename: z.read(info.filename) for info in z.infolist()}
    xml = etree.fromstring(parts['word/document.xml'])
    if xml.xpath('//w:hyperlink[starts-with(@w:anchor, "source_")]', namespaces=NS):
        return
    if backup:
        (path.parent.parent / 'work/report/before-intext-citations.docx').write_bytes(path.read_bytes())
    bib = xml.xpath('//w:p[w:pPr/w:numPr]', namespaces=NS)
    assert len(bib) == 5
    highest_id = max(int(n) for n in xml.xpath('//w:bookmarkStart/@w:id', namespaces=NS))
    for i, p in enumerate(bib, 1):
        start = etree.Element(W + 'bookmarkStart')
        start.set(W + 'id', str(highest_id + i))
        start.set(W + 'name', f'source_{i}')
        end = etree.Element(W + 'bookmarkEnd')
        end.set(W + 'id', str(highest_id + i))
        p.insert(1 if p.find(W + 'pPr') is not None else 0, start)
        p.append(end)
    refs = xml.xpath('//w:footnoteReference', namespaces=NS)
    assert len(refs) == 5
    for reference in refs:
        n = int(reference.get(W + 'id'))
        r = reference.getparent()
        parent = r.getparent()
        position = parent.index(r)
        parent.remove(r)
        for node in citation_nodes([n]):
            parent.insert(position, node)
            position += 1
    headers = xml.xpath('//w:tbl[1]/w:tr[1]/w:tc/w:p', namespaces=NS)
    assert len(headers) == 4
    for p, ids in zip(headers[1:], [[1,2], [3], [4,5]]):
        append_citation(p, ids, 22)
    body = xml.find(W + 'body')
    paragraphs = body.findall(W + 'p')
    chosen = next(p for p in paragraphs if text_of(p).startswith('Для реализации выбран React Native'))
    final_text = chosen.xpath('.//w:t', namespaces=NS)[-1]
    assert final_text.text.endswith('.')
    final_text.text = final_text.text[:-1]
    append_citation(chosen, [1,2])
    period = etree.SubElement(chosen, W + 'r')
    etree.SubElement(period, W + 't').text = '.'
    comparison = next(p for p in paragraphs if text_of(p).startswith('Flutter также позволяет'))
    insert_after(comparison, 'перехода к Dart и другой системе виджетов.', [3])
    insert_after(comparison, 'однако требуют двух реализаций интерфейса.', [4,5])
    # Bibliography references replace the earlier footnote citation convention.
    relationships = etree.fromstring(parts['word/_rels/document.xml.rels'])
    for rel in list(relationships):
        if rel.get('Type', '').endswith('/footnotes'):
            relationships.remove(rel)
    ct = etree.fromstring(parts['[Content_Types].xml'])
    for override in list(ct):
        if override.get('PartName') == '/word/footnotes.xml':
            ct.remove(override)
    for name in ['word/footnotes.xml', 'word/_rels/footnotes.xml.rels']:
        parts.pop(name, None)
    for name, element in [('word/document.xml', xml), ('word/_rels/document.xml.rels', relationships), ('[Content_Types].xml', ct)]:
        parts[name] = etree.tostring(element, xml_declaration=True, encoding='UTF-8', standalone=True)
    temp = path.parent.parent / 'work/report/with-intext-citations.docx'
    with ZipFile(temp, 'w', ZIP_DEFLATED) as z:
        for name, data in parts.items():
            z.writestr(name, data)
    path.write_bytes(temp.read_bytes())

if __name__ == '__main__':
    root = Path(__file__).resolve().parents[2]
    make_intext_citations(root / 'outputs/Отчёт_веб_и_мобильное_приложение.docx', backup=True)
    print('Added linked bracketed citations to the text and comparison headers.')
