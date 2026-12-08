"""Extract original profile artwork without rasterizing the application screen."""
import copy,re,xml.etree.ElementTree as E
from pathlib import Path
directory=Path(__file__).resolve().parents[1]/'assets/profile/light'
E.register_namespace('', 'http://www.w3.org/2000/svg')
E.register_namespace('xlink', 'http://www.w3.org/1999/xlink')
pattern=re.compile(r'url\(#([^\)]+)\)|(?:href|xlink:href)="#([^"]+)"')
def export(source,name,indices,box):
 root=E.parse(directory/(source+'-source.svg')).getroot()
 layers=list(root[0]) if root[0].tag.endswith('g') else list(root)
 definitions={n.get('id'):n for n in root.find('{http://www.w3.org/2000/svg}defs') if n.get('id')}
 ns='{http://www.w3.org/2000/svg}';x,y,w,h=box
 svg=E.Element(ns+'svg',{'width':str(w),'height':str(h),'viewBox':f'{x} {y} {w} {h}','fill':'none'})
 nodes=[copy.deepcopy(layers[i]) for i in indices]
 for n in nodes:svg.append(n)
 pending=[m.group(1) or m.group(2) for n in nodes for m in pattern.finditer(E.tostring(n,encoding='unicode'))]; found=set()
 while pending:
  key=pending.pop()
  if key in found:continue
  found.add(key)
  pending.extend(m.group(1) or m.group(2) for m in pattern.finditer(E.tostring(definitions[key],encoding='unicode')))
 if found:
  defs=E.SubElement(svg,ns+'defs')
  for key,node in definitions.items():
   if key in found:defs.append(copy.deepcopy(node))
 (directory/(name+'.svg')).write_text(E.tostring(svg,encoding='unicode')+'\n',encoding='utf-8')
export('profile','tab-profile',[63],(30,88,140,26))
export('profile','tab-notifications',[64],(213,88,159,26))
export('profile','contacts-heading',[39,40,48],(22,303,325,42))
export('profile','security-heading',[50,51,52],(24,467,325,34))
export('profile','current-password-label',[55],(45,504,130,17))
export('profile','new-password-label',[61],(45,550,130,17))
export('profile','confirm-password-label',[58],(45,595,140,17))
export('profile','mail-input-icon',[43],(40,366,15,12))
export('profile','lock-input-icon',[54],(43,527,12,16))
export('profile','save-button',[44,45,46,47],(30,405,126,27))
export('notifications','device-heading',[48,49],(26,303,325,42))

# Revised, separately exported cards supplied by the user.
export('mail-card','notifications-heading',[3,4],(24,0.491,325,62))
export('mail-card','email-notifications-row',[5,8],(36,68.491,299,52))
export('mail-card','avatar-disc',[1],(38,16.491,37.7706,37.3043))
# The profile reference has a clean disc; the bell's offset shadow would be cut
# by this tighter viewBox after scaling the disc to the avatar size.
avatar=E.parse(directory/'avatar-disc.svg')
avatar.getroot()[0].attrib.pop('filter',None)
avatar.write(directory/'avatar-disc.svg',encoding='unicode')
export('thresholds','thresholds-heading',[7,8],(0.491,0.491,325,34))
for name,x,indices in [('temperature',3.491,[22]),('humidity',111.491,[58]),('light',219.491,[89])]:
 export('thresholds',name+'-heading',indices,(x,56.491,102,25))
export('thresholds','field-stepper',[33,34,35,36],(35.491,98.491,3.60553,6.907))

# Notification settings now sit on one shared sheet, with a threshold carousel.
export('notifications-carousel','notifications-heading',[42,43],(29,129,325,62))
export('notifications-carousel','email-notifications-row',[44,47],(41,197,299,52))
export('notifications-carousel','device-heading',[51,52],(30,303,325,42))
export('notifications-carousel','thresholds-heading',[61,62],(30,467,325,37))
export('notifications-carousel','save-notifications-button',[21,22],(43,676.86,144,24.35))
export('notifications-carousel','test-email-button',[19,20],(199,676.86,144,24.35))
