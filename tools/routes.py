"""Precompute short walking estimates on the local network. No server, no keys."""
import json, heapq, math
from collections import defaultdict
from pathlib import Path

roads=json.loads(Path('docs/streets.js').read_text().split('const streets=')[1].strip(';\n'))
places=json.loads(Path('docs/places.json').read_text(encoding='utf8'))
nodes=[tuple(p[1:3]) for p in places]
def dist(a,b):
    return math.hypot((a[0]-b[0])*111000,(a[1]-b[1])*89700)

graph=defaultdict(dict)
def edge(a,b):
    graph[a][b]=graph[b][a]=dist(a,b)
for kind in 'sfla':
    for line in roads[kind]:
        for a,b in zip(line,line[1:]):
            edge(tuple(a),tuple(b))
# Connect each stop to the nearest street segment, splitting it at the projection.
def project(p,a,b):
    length=dist(a,b)
    if not length:return a
    t=max(0,min(1, (dist(p,a)**2+length**2-dist(p,b)**2)/(2*length**2)))
    return tuple(round(x+t*(y-x),7) for x,y in zip(a,b))
for p in nodes:
    _,a,b,c=min((dist(p,c),a,b,c) for a in graph if abs(a[0]-p[0])<.004 and abs(a[1]-p[1])<.004 and a not in nodes for b in graph[a] if b not in nodes for c in [project(p,a,b)])
    edge(a,c);edge(c,b);edge(p,c)
paths=[]
vertices={}
for source,p in enumerate(nodes):
    costs={p:0}; back={}; q=[(0,p)]
    while q:
        w,u=heapq.heappop(q)
        if w!=costs[u]:continue
        for v,d in graph[u].items():
            if w+d < costs.get(v,math.inf):
                costs[v]=w+d; back[v]=u; heapq.heappush(q,(w+d,v))
    row=[]
    for dest in nodes[source:]:
        path=[dest]
        while path[-1]!=p:path.append(back[path[-1]])
        row.append([round(costs[dest]),[vertices.setdefault(v,len(vertices)) for v in reversed(path)]])
    paths.append(row)
print(f"{len(nodes)} places, {len(vertices)} unique vertices")
script="""// Derived from OpenStreetMap, ODbL 1.0
const rawPlaces=PLACES;
const routes=(() => {
 const points=POINTS, upper=PATHS;
 const matrix=upper.map(()=>[]);
 upper.forEach((row,i)=>row.forEach(([meters,ids],offset)=>{
   const line=ids.map(index=>points[index]),j=i+offset;
   matrix[i][j]=[meters,line];
   if(i!==j)matrix[j][i]=[meters,[...line].reverse()];
 }));
 return matrix;
})();
"""
for key,data in [('POINTS',list(vertices)),('PATHS',paths),('PLACES',places)]:
    script=script.replace(key,json.dumps(data,ensure_ascii=False,separators=(',',':')))
Path('docs/network.js').write_text(script,encoding='utf8')
