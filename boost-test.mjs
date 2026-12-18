import {Race} from './src/race.ts'
import {circuit} from './src/world.ts'
import assert from 'node:assert/strict'
for(const id of [0,1,2,3,4,5,6,7,8,9,10]){
 const run=(turn,brake,nitro,gas=1)=>{
 const r=new Race(circuit(7),1,id),p=r.cars[0]
 const step=(turn,brake,nitro,gas)=>r.step(1/120,{turn,brake,nitro,gas},1)
 for(let i=0;i<400;i++)step(0,false,false,1)
 let tire=0,boost=0,both=false,scrub=0
 for(let i=0;i<73;i++){
 step(turn,brake,nitro,gas)
 tire=Math.max(tire,p.squeal);boost=Math.max(boost,p.boostFX);scrub=Math.max(scrub,p.scrub)
 both||=p.sliding&&p.boosting
 }
 const v=p.speed,tank=p.tank
 for(let i=0;i<120;i++)step(0,false,false,1)
 assert(p.boostFX<.001)
 return {tire,boost,both,scrub,v,tank}
 }
 const a=run(0,false,false),b=run(0,false,true),c=run(1,true,false),d=run(1,true,true),e=run(0,false,true,-1)
 console.log(id,a.v,b.v,c.tire,d.both,e.scrub)
 assert(a.tire===0&&run(.18,false,false).tire===0&&b.tire===0&&b.v>a.v&&b.tank<a.tank)
 assert(c.tire>.1&&c.boost===0&&d.both&&d.tire>.1&&d.tank<a.tank)
 assert(e.boost===0&&e.scrub>0)
}
