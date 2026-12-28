import assert from 'node:assert/strict'
import {Race,names,upgrades,buyTier,performanceStats} from './race.ts'
import {circuit} from './world.ts'
import {coachwork,wheelTrim,decks} from './coachwork.ts'
import {Group} from 'three'

const path=circuit(0)
assert.equal(names.length,decks.length)
function drive(id,levels,slot,wet){
 const r=new Race(path,1,id,levels),p=r.cars[0]
 r.weatherGrip=wet?.89:1
 const speed=slot===6?14.9:39
 r.place(p,50,0);p.vx=-Math.sin(p.heading)*speed;p.vz=Math.cos(p.heading)*speed
 for(let j=0;j<34;j++){
  r.step(1/120,{gas:slot===3?-1:1,turn:.59,brake:false,nitro:slot===4},1)
  assert.ok(Number.isFinite(p.speed+p.roll+p.rpm+p.omega))
 }
 return [p.speed,p.omega,p.tank,p.pitch,p.rpm]
}
for(let id=0;id<names.length;id++){
 const stock=performanceStats(id,[])
 assert.deepEqual(stock,performanceStats(id,Array(6).fill(0)))
 for(let i=0;i<upgrades.length;i++){
  const levels=upgrades.map(()=>0)
  let credits=900
  for(let t=0;t<3;t++){
   const cost=(t+1)*150
   assert.equal(buyTier(levels,i,cost-1,t),cost-1)
   assert.equal(levels[i],t)
   credits=buyTier(levels,i,credits,t)
   assert.equal(levels[i],t+1)
   assert.equal(buyTier(levels,i,credits,t),credits)
  }
  assert.equal(credits,0)
  assert.equal(buyTier(levels,i,1000,3),1000)
  assert.notEqual(stock[i],performanceStats(id,levels)[i])
  for(const wet of [false,true])assert.notDeepEqual(drive(id,levels,i,wet),drive(id,[],i,wet),names[id]+' '+upgrades[i])
 }
 for(const WingKit of [0,1,2,3]){
  const group=new Group()
  coachwork(group,id,{WingKit,DiffuserKit:2,SillKit:2,LipKit:2})
  const g=group.children[0].geometry
  g.computeBoundingBox()
  assert.ok(g.boundingBox.min.y>.04&&g.boundingBox.max.y<1.6)
  if(WingKit===3)assert.ok(g.boundingBox.max.y>decks[id][1])
  assert.ok(g.index.count<12000)
 }
 for(const WheelKit of [3,4])for(const side of [-1,1]){
  const wheel=new Group();wheel.position.x=side*.92
  wheelTrim(wheel,id,{WheelKit,SideRing:3},0xaabbcc)
  const g=wheel.children[0].geometry;g.computeBoundingBox()
  assert.ok(g.boundingBox.min.x*side>0&&g.boundingBox.max.x*side>0)
 }
}
console.log(names.length+' cars: 9 upgrade comparisons in dry/wet runs, 3 tiers, prices, duplicate protection, wing and wheel bounds passed')

import {decodeSave} from './transfer.ts'
for(const count of [6,9,10]){
 const d={stage:0,round:0,camera:0,car:0,track:0,options:{},credits:234,total:4,wins:2,xp:135,records:[],points:Array(6).fill(0),owned:[0],kits:names.map(()=>({})),levels:names.map(()=>Array(count).fill(2)),paint:names.map(()=>'#abcdef'),plates:names.map(()=>'TEST-7'),finishes:names.map(()=>0),rims:names.map(()=>0)}
 const read=()=>decodeSave(JSON.stringify({format:'AceLap',version:1,progress:d}),d,{},{},12,7)
 if(count===10)assert.throws(read)
 else assert.deepEqual(read(),d)
}
console.log('Save import checks passed')
for(let i=0;i<names.length;i++){
 const r=new Race(path,1,i,upgrades.map(()=>3)),p=r.cars[0]
 r.weatherGrip=i%2?.89:1
 for(let j=0;j<120*520&&!p.finish;j++)r.step(1/120,r.pilot(p,1),1)
 assert.ok(p.finish,names[i])
 console.log(names[i],p.finish.toFixed(2))
}

// Factory Apex trim, replacement wings, front lips and diffuser combinations.
for(const WingKit of [0,1,2,3])for(const LipKit of [0,1,2])for(const DiffuserKit of [0,1,2]){
 const body=new Group()
 coachwork(body,4,{WingKit,LipKit,DiffuserKit})
 const geo=body.getObjectByName('Coachwork').geometry
 assert.ok(geo.attributes.position.array.every(Number.isFinite))
 geo.computeBoundingBox()
 const bounds=geo.boundingBox
 assert.ok(bounds.min.y>.04&&bounds.max.y<1.5&&bounds.max.x<=1.13)
 if(!WingKit)assert.ok(bounds.max.y>1.4)
 if(WingKit===2)assert.ok(bounds.max.y<1)
 if(!LipKit)assert.ok(bounds.max.z>2.35)
}
for(const side of [-1,1]){
 const wheel=new Group()
 wheel.position.x=side*.92
 wheelTrim(wheel,4,{},0xb5bac5)
 const g=wheel.getObjectByName('WheelTrim').geometry
 g.computeBoundingBox()
 assert.ok(g.boundingBox.min.x*side>0&&g.boundingBox.max.x*side>0)
 assert.ok(g.boundingBox.max.y<.31&&g.boundingBox.min.y>-.31)
}
console.log('Apex RS: 36 aero combinations and both factory wheel orientations passed')
