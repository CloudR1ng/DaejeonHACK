"""Build the local Leaflet basemap from an OpenStreetMap API JSON export."""
import json,sys
from pathlib import Path
items=json.loads(Path(sys.argv[1]).read_bytes())['elements']
points={x['id']:[round(x['lat'],6),round(x['lon'],6)] for x in items if x['type']=='node'}
layers={k:[] for k in 'brwgfslma'}
for x in items:
    if x['type']!='way': continue
    t=x.get('tags',{})
    h=t.get('highway')
    k=None
    if h:
        if h in ('construction','proposed'): continue
        if h in ('primary','secondary','tertiary','trunk'): k='a'
        elif h in ('path','steps','footway','pedestrian','cycleway'): k='f'
        elif h=='service': k='s'
        else: k='l'
        if t.get('access') in ['private','no'] or t.get('foot') in ['no','private'] or h in ('motorway','trunk','cycleway'): k='m'
    elif t.get('natural')=='water': k='w'
    elif 'building' in t: k='b'
    elif t.get('leisure') in ('park','garden','playground') or t.get('landuse') in ('grass','forest') or t.get('natural')=='wood': k='g'
    elif t.get('railway')=='rail' and not t.get('tunnel'): k='r'
    if k:
        line=[points[i] for i in x['nodes']]
        if len(line)>1: layers[k].append(line)
print({k:len(v) for k,v in layers.items()})
Path('docs/streets.js').write_text('// OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright\nconst streets='+json.dumps(layers,separators=(',',':'))+';\n',encoding='utf8')
