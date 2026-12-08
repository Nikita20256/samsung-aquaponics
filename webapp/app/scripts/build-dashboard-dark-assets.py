"""Transfer the supplied dashboard palette while retaining all light SVG geometry."""
import copy
import xml.etree.ElementTree as E
from pathlib import Path
from shutil import copyfile

app = Path(__file__).resolve().parents[1]
ns = '{http://www.w3.org/2000/svg}'
E.register_namespace('', ns[1:-1])
E.register_namespace('xlink', 'http://www.w3.org/1999/xlink')
for folder, source, name in [
    ('profile', 'Профиль_темн.svg', 'profile-source'),
    ('profile', 'Увед_темн.svg', 'notifications-source'),
    # This export is named Sensors, but contains the two control cards.
    ('control', 'Датчики_темн.svg', 'source'),
]:
    target = app/'assets'/folder/'dark'
    target.mkdir(exist_ok=True)
    if not (target/(name+'.svg')).exists():
        copyfile(Path('C:/Users/Nikita/Downloads')/source, target/(name+'.svg'))

def recolor(folder, name, colors, mutate=None, output=None):
    root = E.parse(app/'assets'/folder/'light'/(name+'.svg')).getroot()
    original = copy.deepcopy(root)
    for node in root.iter():
        for key in ('fill', 'stroke', 'stop-color'):
            if node.get(key) in colors:
                node.set(key, colors[node.get(key)])
    if mutate:
        mutate(root)
    paint = {'fill', 'stroke', 'stop-color', 'opacity', 'fill-opacity', 'stroke-opacity', 'stop-opacity'}
    assert len(list(root.iter())) == len(list(original.iter()))
    for before, after in zip(original.iter(), root.iter()):
        assert before.tag == after.tag
        assert {k:v for k,v in before.attrib.items() if k not in paint} == {k:v for k,v in after.attrib.items() if k not in paint}
    E.ElementTree(root).write(app/'assets'/folder/'dark'/((output or name)+'.svg'), encoding='unicode')

# Separate the text outlines so each line can share a left edge in a native row.
for source, index, name, box in [
    ('notifications-heading', 0, 'notifications-title', (99,137,124,26)),
    ('notifications-heading', 1, 'notifications-description', (96.429,164,214,18)),
    ('email-notifications-row', 1, 'email-notifications-label', (91.429,213,102,20)),
]:
    x,y,width,height = box
    original = E.parse(app/'assets/profile/light'/(source+'.svg')).getroot()[index]
    root = E.Element(ns+'svg', {'width':str(width),'height':str(height),
        'viewBox':f'{x} {y} {width} {height}','fill':'none'})
    root.append(copy.deepcopy(original))
    E.ElementTree(root).write(app/'assets/profile/light'/(name+'.svg'), encoding='unicode')

for name in ['tab-profile', 'tab-notifications']:
    recolor('profile', name, {'#35572A':'#E8F5E2'})
for name in ['contacts-heading', 'security-heading', 'device-heading', 'thresholds-heading']:
    recolor('profile', name, {'#35572A':'#B9DAAE', '#4A7A36':'#3CD79E', '#2A4027':'#D7E9CE'})
for name in ['current-password-label', 'new-password-label', 'confirm-password-label']:
    recolor('profile', name, {'black':'#B9DAAE'})
for name in ['temperature-heading', 'humidity-heading', 'light-heading']:
    recolor('profile', name, {'black':'#B9DAAE'})
recolor('profile', 'mail-input-icon', {'#689A92':'#3CD79E'}, output='identity-mail-icon')
recolor('profile', 'notifications-heading', {'#35572A':'#E8F5E2', '#687767':'#A4BFA3'})
recolor('profile', 'notifications-title', {'#35572A':'#E8F5E2'})
recolor('profile', 'notifications-description', {'#687767':'#A4BFA3'})
recolor('profile', 'email-notifications-label', {'black':'#E8F5E2'})
recolor('profile', 'email-notifications-row', {'#D7E9CE':'#141D13', 'black':'#E8F5E2'})
recolor('profile', 'save-button', {'#557E48':'#293D27', '#73927A':'#172917'})
recolor('profile', 'save-notifications-button', {'#E8F5E2':'#293D27', '#2B4027':'white'})
recolor('profile', 'test-email-button', {'#778775':'#B7CDB5', '#D4E2D2':'black'})
recolor('profile', 'field-stepper', {'#EEEEEE':'#B9DAAE', '#CDCBCB':'#52674D'})

def light(root):
    root[2].set('fill', '#EBF6E4')   # Title
    root[3].set('fill', '#91AF5A')   # Percent unit
    root[4].set('fill', '#9DCD7A')   # Switch count caption
    root[5].set('fill', '#182B0E')   # Track; live fill remains native
    root[7].set('fill', '#EBF6E4')   # Mode caption
recolor('control', 'light-card', {'#35502D':'#9DCD7A', '#2A4027':'#D7E9CE', '#E5F5D9':'#293D27'}, light)

def aeration(root):
    root[4].set('fill', '#88E063')
    root[5].set('fill', '#1D2F12')
    for node in root.iter():
        if node.get('fill') == '#D0FFB7' and node.get('fill-opacity') in ('0.13','0.14'):
            node.set('fill-opacity', '0.4' if node.get('fill-opacity')=='0.13' else '0.41')
recolor('control', 'air-card', {'#35502C':'#E8F5E2', '#35502D':'#E8F5E2', '#2A4027':'#D7E9CE',
    '#E5F5D9':'#293D27', '#D1EBC3':'#D0FFB7'}, aeration)
print('Profile, notification and control assets generated; all SVG geometry is unchanged.')
