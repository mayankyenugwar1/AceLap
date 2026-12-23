import {spawnSync} from 'node:child_process'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const bundled='C:/Program Files/AI ExpertMeet/resources/bindings/FFmpeg/ffmpeg.exe'
const bin=process.env.FFMPEG_EXE||(existsSync(bundled)?bundled:'ffmpeg')
const source=readFileSync('assets/audio/audacity-master.wav')
const off=source.indexOf('data')+8
assert(off>8&&source.readUInt32LE(24)===48000&&source.readUInt16LE(22)===1&&source.readUInt16LE(34)===16&&source.readUInt32LE(off-4)===44*96000)
// Wrap each register before filtering so EQ and resampling never mix neighboring cars.
const pieces=[]
for(let i=0;i<44;i++){
 const b=source.subarray(off+i*96000,off+(i+1)*96000)
 pieces.push(b.subarray(-24000),b,b.subarray(0,24000))
}
const result=spawnSync(bin,['-v','error','-f','s16le','-ar','48000','-ac','1','-i','pipe:0','-af','highpass=f=32,equalizer=f=125:t=q:w=1:g=1.4,equalizer=f=1450:t=q:w=0.7:g=2.2,aresample=24000','-f','s16le','pipe:1'],{input:Buffer.concat(pieces),maxBuffer:6000000,windowsHide:true})
if(result.error)throw result.error
assert.equal(result.status,0,result.stderr.toString())
assert.equal(result.stdout.length,44*72000)
const out=Buffer.alloc(44+48*48000)
out.write('RIFF');out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8)
for(const [p,v] of [[16,16],[20,65537],[24,24000],[28,48000],[32,1048578],[40,out.length-44]])out.writeUInt32LE(v,p)
out.write('data',36)
let peak=0
for(let i=0;i<44;i++){
 const b=result.stdout.subarray(i*72000+12000,i*72000+60000)
 let energy=0
 for(let j=0;j<b.length;j+=2){const v=b.readInt16LE(j);peak=Math.max(peak,Math.abs(v));energy+=v*v}
 assert(energy>24000*1000000&&peak<32000)
 b.copy(out,44+i*48000)
}
// P60-inspired equal-length V8 headers over the dedicated Audacity V8 bed.
// Use integer cycle counts so delayed runner pulses wrap seamlessly.
for(const [layer,hz] of [8,23,43,65].entries()){
 const start=44+(36+layer)*48000,mix=new Float64Array(24000)
 for(let pulse=0;pulse<8*hz;pulse++){
  const port=pulse%8, gain=[1,.54,.86,.68,.96,.53,.89,.62][port]
  const t0=Math.round(pulse*3000/hz)+[2,13,4,10,1,15,3,11][port]
  for(let i=0;i<1200;i++){
   const t=i/24000,f=2*Math.PI*t
   mix[(i+t0)%24000]+=gain*(1-Math.exp(-t*3300))*(
     Math.sin(119*f)*Math.exp(-t*98)+(.31+layer*.17)*Math.sin((431+layer*41)*f)*Math.exp(-t*147)
     +(.16+layer*.1)*Math.sin((1060+port*8)*f)*Math.exp(-t*250))
  }
 }
 const mean=mix.reduce((a,b)=>a+b,0)/24000
 const scale=12400/Math.max(...mix.map(x=>Math.abs(x-mean)))
 for(let j=0;j<24000;j++){
  const at=start+j*2,val=Math.round(.56*out.readInt16LE(at)+(mix[j]-mean)*scale)
  assert(Math.abs(val)<32000);peak=Math.max(peak,Math.abs(val));out.writeInt16LE(val,at)
 }
}
// W16: staggered exhaust groups with independent runners, plus a quiet
// mechanical bed from the Audacity-processed bank at matching crank speed.
for(const [idx,hz] of [8,23,43,65].entries()){
 const mix=new Float64Array(24000)
 let seed=9263+idx
 const random=()=> (seed=seed*16807%2147483647)/2147483647-.5
 for(let j=0;j<hz*16;j++){
  const group=[0,2,1,3,2,1,3,0][j%8]
  const t0=Math.round(24000*(j+.02*random())/(16*hz))+[1,19,7,32][group]
  const amp=[1,.56,.73,.38][group]*(1+.22*random())
  for(let k=0;k<1680;k++){
   const t=k/24000,q=t*2*Math.PI
   mix[(t0+k)%24000]+=amp*(1-Math.exp(-t*3800))*(Math.sin(q*(85+group*7))*Math.exp(-t*82)+.46*Math.sin(q*(206+idx*53))*Math.exp(-t*175)+(.23+.09*idx)*random()*Math.exp(-t*350))
  }
 }
 const dc=mix.reduce((a,b)=>a+b)/24000,scale=17500/Math.max(...mix.map(v=>Math.abs(v-dc)))
 for(let i=0;i<24000;i++){
  const v=Math.round((mix[i]-dc)*scale+.21*out.readInt16LE(44+48000*(24+idx)+i*2))
  peak=Math.max(peak,Math.abs(v));out.writeInt16LE(v,44+48000*(44+idx)+i*2)
 }
}
console.log('48 registers, dBFS',20*Math.log10(peak/32768))
writeFileSync('assets/audio/powertrain.wav',out)
