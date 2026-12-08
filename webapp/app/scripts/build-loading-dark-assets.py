"""Apply the supplied dark loading paints, preserving the existing SVG geometry."""
import copy
import xml.etree.ElementTree as E
from pathlib import Path
from shutil import copyfile

app = Path(__file__).resolve().parents[1]
directory = app/'assets/loading/dark'
directory.mkdir(exist_ok=True)
if not (directory/'source.svg').exists():
    copyfile(Path('C:/Users/Nikita/Downloads')/'Загрузка_темн.svg', directory/'source.svg')
ns = '{http://www.w3.org/2000/svg}'
E.register_namespace('', ns[1:-1])
E.register_namespace('xlink', 'http://www.w3.org/1999/xlink')

for name in ['brand-header', 'center-glow']:
    root = E.parse(app/'assets/loading/light'/(name+'.svg')).getroot()
    before = copy.deepcopy(root)
    for node in root.iter():
        if name == 'brand-header' and node.tag == ns+'path':
            node.set('fill', '#74DD8B')
            node.set('fill-opacity', '0.8')
        if name == 'center-glow' and node.tag == ns+'stop':
            colors = {'#2DD963':'#1D9F46', '#33DA70':'#147437', '#98D7AE':'#0B4222', '#A9D2BD':'#072B19'}
            node.set('stop-color', colors[node.get('stop-color')])
            if node.get('offset') == '0.62':
                node.set('stop-opacity', '0.14')
    paint = {'fill','fill-opacity','stop-color','stop-opacity'}
    for original, themed in zip(before.iter(), root.iter()):
        assert original.tag == themed.tag
        assert {k:v for k,v in original.attrib.items() if k not in paint} == {k:v for k,v in themed.attrib.items() if k not in paint}
    E.ElementTree(root).write(directory/(name+'.svg'), encoding='unicode')
print('Dark loading assets generated; text and glow geometry are unchanged.')
