import assert from 'node:assert/strict'
import {Race} from './race.ts'
import {circuit} from './world.ts'
import {finishLabel} from './finishPhoto.ts'

const path=circuit(0)
for(let rank=1;rank<=6;rank++){
 const race=new Race(path,0,rank)
 race.time=120
 const p=race.cars[0]
 race.place(p,path.length*race.goal/8-.06,0)
 p.vx=-Math.sin(p.heading)*24;p.vz=Math.cos(p.heading)*24
 p.gates=race.goal-1;p.last=80
 for(let i=1;i<rank;i++)race.cars[i].finish=115+i*.1
 race.step(1/120,{turn:0,gas:1,brake:false,nitro:false},1)
 assert.ok(p.finish)
 const actual=race.order().indexOf(p)+1
 assert.equal(actual,rank)
 const label=finishLabel(actual)
 assert.equal(label.headline,['','1ST PLACE \u2014 VICTORY','2ND PLACE','3RD PLACE','4TH PLACE','5TH PLACE','6TH PLACE'][rank])
 assert.equal(label.color,['','#ffcf64','#d5dfed','#e29967'][rank]??'#ffffff')
}
console.log('Finish photo labels and colors passed for positions 1-6')
