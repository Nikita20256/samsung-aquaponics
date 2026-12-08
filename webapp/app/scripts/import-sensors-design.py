"""Split the supplied Figma SVG into source-preserving, reusable UI layers."""
import copy
import re
import xml.etree.ElementTree as E
from pathlib import Path

APP = Path(__file__).resolve().parents[1]
DIRECTORY = APP / 'assets/sensors/light'
SOURCE = DIRECTORY / 'source.svg'
E.register_namespace('', 'http://www.w3.org/2000/svg')
E.register_namespace('xlink', 'http://www.w3.org/1999/xlink')
root = E.parse(SOURCE).getroot()
layers = list(root[0])
definitions = {n.get('id'): n for n in root[1] if n.get('id')}
ns = '{http://www.w3.org/2000/svg}'
references = re.compile(r'url\(#([^\)]+)\)|(?:href|xlink:href)="#([^"]+)"')

def dependencies(nodes):
    pending = [m.group(1) or m.group(2) for n in nodes for m in references.finditer(E.tostring(n, encoding='unicode'))]
    found = set()
    while pending:
        key = pending.pop()
        if key in found:
            continue
        found.add(key)
        if key not in definitions:
            raise ValueError('Missing SVG definition: ' + key)
        pending.extend(m.group(1) or m.group(2) for m in references.finditer(E.tostring(definitions[key], encoding='unicode')))
    return found

def export(name, indices, bounds):
    x, y, width, height = bounds
    svg = E.Element(ns + 'svg', {'width': str(width), 'height': str(height),
        'viewBox': f'{x} {y} {width} {height}', 'fill': 'none'})
    nodes = [copy.deepcopy(layers[i]) for i in indices]
    for n in nodes:
        svg.append(n)
    required = dependencies(nodes)
    if required:
        defs = E.SubElement(svg, ns + 'defs')
        for key, node in definitions.items():
            if key in required:
                defs.append(copy.deepcopy(node))
    text = E.tostring(svg, encoding='unicode')
    (DIRECTORY / (name + '.svg')).write_text(text + '\n', encoding='utf-8')
    print(name, len(text.encode()), bounds)

export('background', [0, *range(5,18)], (0,0,384,832))
export('card-surface', [21,22], (20,119,170,155))
export('humidity', [23,24,25,26,28], (20,119,170,155))
export('temperature', [*range(51,56),57,*range(58,68),69,70,72,73,74], (202,119,170,155))
export('water', [79,80,82], (205,276,170,155))
export('water-labels', [78,81], (205,276,170,155))
export('light', [85,86,87,89,90], (21,280,170,155))
export('navigation', [*range(93,99),*range(100,108)], (14,734,350,52))
export('navigation-selection', [99], (113,734,65,51))

