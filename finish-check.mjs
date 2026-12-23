import {Race,names} from './src/race.ts'
import {circuit,extendedCircuit} from './src/world.ts'
import {Forecast,conditions} from './src/forecast.ts'
import {Highlights,podium,playFrame} from './src/highlights.ts'
import assert from 'node:assert/strict'
let tested=0
for(const build of [circuit,extendedCircuit])for(let site=0;site<8;site++){
 const path=build(site)
 for(let model=0;model<names.length;model++)for(let weather=0;weather<conditions.length;weather++){
  if(weather===8&&site!==1||weather===9&&site!==2)continue
  const forecast=new Forecast(site,1,weather)
  for(let j=0;j<90;j++)forecast.step(.5)
  const mode=site===7?6:0
  const r=new Race(path,mode,model),p=r.cars[0]
  r.time=120;r.weatherGrip=forecast.grip
  const rank=1+(tested%r.cars.length)
  r.place(p,path.length*r.goal/8-.06,0)
  p.vx=-Math.sin(p.heading)*24;p.vz=Math.cos(p.heading)*24
  p.gates=r.goal-1;p.last=mode===0?80:0
  for(let i=1;i<rank;i++)r.cars[i].finish=115+i*.1
  const tape=new Highlights()
  tape.sample(r)
  r.step(1/120,{turn:0,gas:1,brake:false,nitro:false},1);tape.sample(r)
  assert(p.finish&&isFinite(p.best),[site,model,weather,p.d,r.goal])
  assert.equal(r.order().indexOf(p)+1,rank)
  assert.equal(podium(mode,rank,0),rank<4?rank:0)
  playFrame(tape.clips().at(-1),1,(id,v)=>{assert(v.every(Number.isFinite));assert.equal(v[0],r.cars[id].X)})
  tested++
 }
}
assert.equal(podium(1,1,0),0);assert.equal(podium(5,1,299),0);assert.equal(podium(5,1,300),1)
const race=new Race(circuit(0),0,0),p=race.cars[0],c=race.cars[1],tape=new Highlights()
for(let i=0;i<150;i++){
 race.time=i/10;p.d=i*2;p.vz=20;c.d=p.d+40-i;c.x=p.x+3
 p.duration=1;p.sliding=i>85;p.drift=100;tape.sample(race)
}
assert.deepEqual(tape.clips().map(c=>c.label),['Close battle','Overtake','Drift','Finish line'])
assert(tape.frames.length<=64)
console.log(tested,'finish fixtures passed, all highlight types and solo classifications passed')
const close=new Race(circuit(1),0,5)
for(const c of close.cars.slice(0,2)){c.finish=50;c.prevD=close.length*3-.1;c.d=close.length*3+.1}
close.cars[1].prevD=close.length*3-.01
assert.equal(close.order()[0].id,1)
for(const mode of [1,3,4,5,6,7]){
 const r=new Race(circuit(mode===6?7:2),mode,10),p=r.cars[0]
 r.time=120;r.place(p,r.length*r.goal/8-.04,0)
 p.gates=r.goal-1;p.vx=-Math.sin(p.heading)*20;p.vz=Math.cos(p.heading)*20
 r.step(1/120,{turn:0,gas:1,brake:false,nitro:false},1)
 assert(p.finish&&Number.isFinite(p.best))
}
console.log('Same-step photo finish, trial, cup, sprint, drift, drag and Apex checks passed')
