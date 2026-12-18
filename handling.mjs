import {Race} from './src/race.ts'
import assert from 'node:assert/strict'
const track={length:16000,pos:d=>({x:0,z:d})}
function measure(speed,turn,gas,profile=0,assist=true,sensitivity=1){
 const r=new Race(track,1,0),p=r.cars[0]
 r.handling=profile;r.assist=assist;r.sensitivity=sensitivity
 r.place(p,100,0);p.vz=speed/3.6
 for(let i=0;i<60;i++)r.step(1/120,{turn,gas,brake:false,nitro:false},1)
 assert(Number.isFinite(p.x)&&p.x*turn>0)
 return p.x
}
for(const v of [20,60,100,150,200,240]){
 const results=[]
 for(let mode=0;mode<3;mode++)for(const assist of [true,false]){
 const left=measure(v,-1,1,mode,assist),right=measure(v,1,1,mode,assist)
 assert(Math.abs(left+right)<.00001)
 results.push(+right.toFixed(3))
 }
 console.log(v,'km/h, displacement m at 0.5 s, Arcade/Sport/Sim (on,off)',results)
 for(const d of [-1,1])measure(v,d,-1)
}
assert(measure(100,1,1,0,true,1.5)>measure(100,1,1,0,true,.5))
console.log('Passed symmetric steering, acceleration, braking and sensitivity')


for(const speed of [65,110,175])for(const turn of [-1,1]){
 const r=new Race(track,1,0),p=r.cars[0]
 r.place(p,100,0);p.vz=speed/3.6
 let peak=0
 for(let i=0;i<285;i++){
  r.integrate(p,1/120,{turn:i<62?turn:0,gas:i<62?.45:0,brake:i<62,nitro:false})
  peak=Math.max(peak,Math.abs(p.slip))
 }
 console.log('Slide/release',speed,turn,'peak rad',peak,'residual',p.slip,'yaw rate',p.omega)
 assert(peak>.075&&Math.abs(p.slip)<.02&&Math.abs(p.omega)<.03)
 assert(Math.abs(Math.atan2(Math.sin(p.heading-Math.atan2(-p.vx,p.vz)),Math.cos(p.heading-Math.atan2(-p.vx,p.vz))))<.02)
}
