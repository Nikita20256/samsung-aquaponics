"""Apply the supplied dark palette without changing the existing SVG geometry."""
import copy
import xml.etree.ElementTree as E
from pathlib import Path
from shutil import copyfile

app = Path(__file__).resolve().parents[1]
ns = '{http://www.w3.org/2000/svg}'
E.register_namespace('', ns[1:-1])
E.register_namespace('xlink', 'http://www.w3.org/1999/xlink')
for folder, source in [('auth','Авторизация_темн.svg'), ('sensors','Датчики_темн.svg')]:
    target=app/'assets'/folder/'dark'
    target.mkdir(exist_ok=True)
    # Keep the original snapshot: later exports can reuse the same download name.
    if not (target/'source.svg').exists():
        copyfile(Path('C:/Users/Nikita/Downloads')/source, target/'source.svg')

def recolor(folder, name, colors, mutate=None):
    root=E.parse(app/'assets'/folder/'light'/(name+'.svg')).getroot()
    original=copy.deepcopy(root)
    for node in root.iter():
        for key in ('fill','stroke','stop-color'):
            if node.get(key) in colors: node.set(key,colors[node.get(key)])
    if mutate: mutate(root)
    # Palette variants must preserve every path, transform, position and dimension.
    paint={'fill','stroke','stop-color','opacity','fill-opacity','stroke-opacity','stop-opacity'}
    assert len(list(root.iter()))==len(list(original.iter()))
    for before,after in zip(original.iter(),root.iter()):
        assert before.tag==after.tag
        assert {k:v for k,v in before.attrib.items() if k not in paint}=={k:v for k,v in after.attrib.items() if k not in paint}
    E.ElementTree(root).write(app/'assets'/folder/'dark'/(name+'.svg'),encoding='unicode')

# Restore only the artwork captions; registration/recovery screens stay removed.
caption_source=E.parse(app/'assets/auth/dark/source.svg').getroot()[0][28]
for name,indices,box in [
    ('forgot-caption',[20],(247,442,90,18)),
    ('account-caption',[25,26,27],(42,572,296,20)),
]:
    x,y,width,height=box
    root=E.Element(ns+'svg',{'width':str(width),'height':str(height),
        'viewBox':f'{x} {y} {width} {height}','fill':'none'})
    for index in indices:
        node=copy.deepcopy(caption_source[index])
        if node.get('fill')=='#272B25':node.set('fill','#74806C')
        root.append(node)
    E.ElementTree(root).write(app/'assets/auth/light'/(name+'.svg'),encoding='unicode')

for name,colors in [
    ('greeting',{'#1B1C1A':'#E8F3E2'}),
    ('description',{'#667066':'#96AF8B'}),
    ('login-label',{'#41473F':'#CEDDC9'}),
    ('password-label',{'#41473F':'#CEDDC9'}),
    ('submit-label',{}),
    ('forgot-caption',{}),
    ('account-caption',{'#74806C':'#272B25'}),
    ('theme',{'#2B4027':'#BAF7C9','#BAF7C9':'#2B4027'}),
]: recolor('auth',name,colors)

def foliage(root):
    for node in root.iter():
        if node.tag==ns+'g' and node.get('opacity') in ('0.43','0.61'): node.set('opacity','1')
for name in ['leaves-top-right','leaves-spread']: recolor('auth',name,{},foliage)

def background(root):
    root[0].set('fill-opacity','1')
    foliage(root)
    for node in root.iter():
        if node.tag==ns+'rect' and node.get('fill-opacity')=='0.12': node.set('fill-opacity','0.08')
recolor('sensors','background',{'#ECFBEE':'#0F2917'},background)

recolor('sensors','humidity',{'#35502D':'#EBF6E4','#101E10':'#91AF5A'},
    lambda r: [n.set('stroke','#9DCD7A') for n in r if n.get('stroke')])
recolor('sensors','light',{'#35502C':'#EBF6E4','#35502D':'#91AF5A','#D7E9CE':'#D5E7CA'},
    lambda r: [n.set('stroke','#9DCD7A') for n in r if n.get('stroke')])
recolor('sensors','water',{'#35502D':'#EBF6E4','#D7E9CE':'#D5E7CA'},
    lambda r: [n.set('stroke','#9DCD7A') for n in r if n.get('stroke')])
recolor('sensors','water-labels',{'#2A4127':'#BAD0AE'})

def temperature(root):
    for i in [0,1]: root[i].set('stroke','#9DCD7A')
    root[2].set('fill','#9DCD7A')
    for i in [3,4]: root[i].set('fill','#EBF6E4')
    root[5].set('fill','#91AF5A')
    root[15].set('fill','#C5E4A8')
    root[16].set('fill','#49643C');root[16].set('stroke','#C5E4A8')
    root[17].set('fill','#293D27')
    for i in [18,19,20]: root[i].set('fill','#E8F5E2')
recolor('sensors','temperature',{},temperature)
print('Dark assets generated; SVG geometry is identical to the light assets.')
