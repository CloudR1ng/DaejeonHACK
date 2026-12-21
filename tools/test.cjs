const fs = require('node:fs');
const vm = require('node:vm');
const root = require('node:path').join(__dirname, '../docs');
const assert = require('node:assert/strict');
const logic = ['network.js', 'recommend.js'].map(f=>fs.readFileSync(root+'/'+f,'utf8')).join('\n');
const app = vm.runInNewContext(logic+';({places, infer, optimize, routes, score, walk, hearts, setStart:i=>start=i})')
const {places,infer,optimize,routes,score,walk,hearts}=app
assert.equal(JSON.stringify(places.map(p=>p.name)), JSON.stringify(JSON.parse(fs.readFileSync(root+'/places.json')).map(x=>x[0])))
assert.deepEqual([...infer('시장 간식 먹고 사진도 찍고 싶어')].sort(), ['간식','사진','전통시장'].sort())
assert(infer('친구와 커피 마시자').includes('카페'))
assert(infer('배고파').includes('식사'))
for(const p of places){
 for(const q of places){
  const [meters,line]=routes[p.id][q.id]
  assert.equal(meters,routes[q.id][p.id][0])
  assert.deepEqual(line[0],p.xy)
  assert.deepEqual(line.at(-1),q.xy)
  if(p!==q)assert(meters>0)
 }
 assert(score(p,p.tags).total<=100)
 assert(score(p,p.tags).fit<=50)
}
for (const start of [0,1]){
 app.setStart(start)
 for(const limit of [30,45,60,95,150,240]){
  for (const station of [false,true]){
   for (const tags of [[],['사진','간식'],['식사'],['실내']]){
    const trip=optimize(limit,tags,station,false,new Set())
    if(!trip)continue
    let previous=start,elapsed=0
    for(const p of trip.path){
     elapsed+=walk(previous,p.id)+p.dwell
     previous=p.id
    }
    if(station)elapsed+=walk(previous,1)
    assert.equal(trip.elapsed,elapsed)
    assert(elapsed+(station?10:0)<=limit)
    assert.equal(trip.path.length,new Set(trip.path).size)
   }
  }
 }
}
assert.equal(optimize(120,[],false,true,new Set()),null)
hearts.add(3)
assert.equal(optimize(120,[],false,true,new Set()).path[0].id,3)
assert(optimize(200,[],true,false,new Set(),5).path.some(p=>p.id===5))
console.log('OK: map data, Korean intents, score ranges, 96 time scenarios, saved and required stops')
