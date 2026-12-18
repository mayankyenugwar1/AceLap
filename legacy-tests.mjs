import {Race} from './src/race.ts'
import {circuit} from './src/world.ts'
import assert from 'node:assert/strict'
const h=1/120,gas={gas:1,turn:0,brake:false,nitro:false}
export const stages=[3,0,1,2,4,5,6,3,1,4,0,2,5,6,3]
for(const [mode,track,stage] of [[6,7,0],[4,4,0],[5,5,0],...stages.map((t,i)=>[7,t,i])]){
const r=new Race(circuit(track),mode,stage%8,[],stage),p=r.cars[0]
for(let i=0;i<120*320&&!r.cars.every(c=>c.finish);i++)r.step(h,mode===6?gas:r.pilot(p,1),1)
console.log(mode,track,stage,r.cars.map(c=>[c.finish.toFixed(1),c.gates,Math.round(c.d)]))
if(!r.cars.every(c=>c.finish&&c.gates===r.goal))process.exitCode=1
}
for(let i=0;i<8;i++){
const run=level=>{let r=new Race(circuit(7),6,i,Array(6).fill(level)),p=r.cars[0];for(let j=0;j<360;j++)r.step(h,gas,1);return p}
let a=run(0),b=run(3)
console.log(i,a.speed,b.speed)
assert(b.speed>a.speed&&b.traction>a.traction&&b.tank>a.tank&&b.stats.slice(0,4).every((v,k)=>v>a.stats[k]))
}