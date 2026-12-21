"""Compute approximate straight-line distances to nearby named OSM bus stops."""
import json, math, sys
from pathlib import Path

data = json.loads(Path(sys.argv[1]).read_bytes())['elements']
stops = [n for n in data if n['type']=='node' and n.get('tags',{}).get('highway')=='bus_stop' and n['tags'].get('name')]
places = json.loads(Path('docs/places.json').read_text(encoding='utf8'))
result={}
for p in places:
    distance, name, node = min((math.hypot((p[1]-n['lat'])*111000,(p[2]-n['lon'])*89700),n['tags']['name'],n['id']) for n in stops)
    result[p[0]]=[name,max(10,round(distance/10)*10),node]
Path('docs/transit.js').write_text('// OpenStreetMap contributors, ODbL 1.0\nconst transit='+json.dumps(result,ensure_ascii=False,indent=1)+';\n',encoding='utf8')
