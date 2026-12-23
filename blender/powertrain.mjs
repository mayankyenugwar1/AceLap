// Original two-revolution combustion patterns. One second per register, little-endian PCM.
import {writeFileSync} from 'node:fs'
const rate=24000, cylinders=[4,8,6,6,10,6,8,8,12,8,6]
const registers=[8,23,43,65],pcm=Buffer.alloc(44+rate*2*44)
pcm.write('RIFF');pcm.writeUInt32LE(pcm.length-8,4);pcm.write('WAVEfmt ',8)
for(const [pos,v] of [[16,16],[20,65537],[24,rate],[28,rate*2],[32,1048578],[40,pcm.length-44]])pcm.writeUInt32LE(v,pos)
pcm.write('data',36)
let offset=44
for(const [id,n] of cylinders.entries())for(const [layer,hz] of registers.entries()){
 const a=new Float64Array(rate)
 let seed=1+id*77+layer
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const pipe=[127,93,143,121,162,109,78,104,186,97,152][id]
 for(let j=0;j<hz*n;j++){
  const k=j%n, bank=id===9?[1,.28,1,1,.38,1,.32,.26][k]:id===10?[1,.56,.86,.64,.98,.51][k]:.76+.21*Math.sin(k*3.04+id)
  const start=Math.round(rate*(j+.021*Math.sin(k*id+2*k)+(.035-.008*layer)*(rand()-.5))/(hz*n))
  const amp=bank*(.85+rand()*.29)
  for(let i=0;i<rate*.065;i++){
   const t=i/rate,phase=2*Math.PI*t,attack=1-Math.exp(-3200*t)
   const bass=Math.sin(phase*pipe)*Math.exp(-t*105)
   const bark=Math.sin(phase*(pipe*2.72+layer*53))*Math.exp(-t*236)
   const edge=(rand()-.5)*Math.exp(-t*470)
   a[(start+i+rate)%rate]+=amp*attack*(bass+(.31+layer*.18)*bark+(.18+layer*.11)*edge)
  }
 }
 const dc=a.reduce((s,v)=>s+v,0)/rate
 const scale=23600/a.reduce((s,v)=>Math.max(s,Math.abs(v-dc)),0)
 for(const sample of a){pcm.writeInt16LE(Math.round(scale*(sample-dc)),offset);offset+=2}
}
writeFileSync(new URL('../assets/audio/powertrain.wav',import.meta.url),pcm)
