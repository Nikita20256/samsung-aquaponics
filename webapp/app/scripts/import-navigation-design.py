"""Reuse original navigation symbols with a single, legible foreground color."""
import copy
import xml.etree.ElementTree as E
from pathlib import Path

app = Path(__file__).resolve().parents[1]
source = E.parse(app/'assets/sensors/light/navigation.svg').getroot()
directory = app/'assets/navigation'
directory.mkdir(exist_ok=True)
ns = '{http://www.w3.org/2000/svg}'
E.register_namespace('', ns[1:-1])
for name, indices, box in [
    ('sensors', [4], '133 742 26 22'),
    ('control', [6,7,8,9], '224 743 17 18'),
    ('profile', [11,12], '311 744 17 17'),
]:
    root = E.Element(ns+'svg', {'width':'24','height':'24','viewBox':box,'fill':'none'})
    for i in indices:
        node = copy.deepcopy(source[i])
        for key in ('fill','stroke'):
            if key in node.attrib and node.attrib[key] != 'none':
                node.set(key, 'none' if name == 'control' and key == 'fill' else '#23391E')
        root.append(node)
    E.ElementTree(root).write(directory/(name+'.svg'), encoding='unicode')
