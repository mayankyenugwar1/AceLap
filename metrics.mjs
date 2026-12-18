import {Race} from './src/race.ts'
import assert from 'node:assert/strict'
const path={length:20000,pos:d=>({x:0,z:d})},h=1/120
function sample(hz){
 const r=new Race(path,1,0),p=r.cars[0]
 let t100=0,t200=0,remaining=0,peak=0,center=0,response=0
 for(let i=0;i<hz*36;i++){
 remaining+=1/hz
 while(remaining+1e-10>=h){
 const t=Math.round(r.time*120)
 const turn=t<3000?0:t<3060?1:t<3120?-1:t<3180?1:0
 r.step(h,{gas:t<2400?1:t<2760?-1:t<3180?1:0,turn,nitro:false,brake:false},1)
 if(!t100&&p.speed*3.6>=100)t100=r.time
 if(!t200&&p.speed*3.6>=200)t200=r.time
 if(turn&&!response&&p.wheel>.05)response=r.time-25
 if(t>=3180&&!center&&Math.abs(p.wheel)<.05)center=r.time-26.5
 peak=Math.max(peak,Math.abs(p.roll))
 remaining-=h
 }
 }
 return [t100,t200,response,center,peak*180/Math.PI,p.X,p.Z].map(n=>+n.toFixed(4))
}
const stop=new Race(path,1,0),c=stop.cars[0]
c.vz=100/3.6
for(let i=0;i<600&&c.speed>0.001;i++)stop.step(h,{gas:-1,turn:0,brake:false,nitro:false},1)
assert(c.speed<.01)
console.log('100-0 distance',c.distance)
const base=sample(30)
assert(base[0]>=5&&base[0]<=6&&base[1]>=15&&base[1]<=20)
assert(c.distance>=35&&c.distance<=45)
for(let step=0;step<25;step++)stop.step(h,{gas:-1,turn:0,brake:false,nitro:false},1)
assert(Math.abs(c.v)<.01)
for(let step=0;step<40;step++)stop.step(h,{gas:-1,turn:0,brake:false,nitro:false},1)
assert(c.v<0)
const wall=new Race(path,1,0),w=wall.cars[0]
wall.place(w,30,9.04);w.vz=28;w.vx=-2
for(let j=0;j<95;j++)wall.step(h,{gas:1,turn:-1,brake:false,nitro:false},1)
console.log('steering away from right wall, offset',w.x)
assert(w.x<7)

console.log('0-100s 0-200s onsetS centerS peakRollDeg finalXZ',base)
for(const hz of [60,90,120,144])assert.deepEqual(sample(hz),base)
console.log('identical 30/60/90/120/144 Hz schedule replays')
