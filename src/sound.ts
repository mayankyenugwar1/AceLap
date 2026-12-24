import {surfaces} from './tuning.ts'
﻿import type {Driver} from './race.ts'
import {redlines} from './race.ts'
let bank:AudioBuffer|undefined,active=-1,prevGear=0,prevLoad=0,nextHit=0,nextLift=0
let sprayBand:Band,roofBand:Band
let precipitation:Band,habitat:Band
let ambient:Band,air:Band
// Exhaust resonance, intake peak, idle hunting, overrun intensity, starter speed.
const profiles=[
 [128,820,.014,.46,214],[88,600,.022,.72,176],[149,1280,.009,.56,247],
 [116,980,.013,.54,223],[170,1580,.007,.78,268],[109,730,.016,.62,192],
 [74,540,.029,.92,161],[102,920,.011,.59,215],[186,1850,.006,.85,282],
 [117,1850,.017,.92,238],[155,2130,.012,.76,265],[88,1090,.009,.96,163]
]
let exhaust:BiquadFilterNode,flow:BiquadFilterNode,cabin:BiquadFilterNode,ceiling:WaveShaperNode
const turbos:Band[]=[]
let brakeBand:Band,spool:Band,overrun:Band
let firstGarage=true
let ignition=-10,limiting=false,previousPreview=false
const registers=[960,2760,5160,7800]
const layers:{source:AudioBufferSourceNode,g:GainNode}[]=[]
function combustion(id:number,rpm:number,load:number,volume:number){
 if(!bank)return
 const t=ctx.currentTime
 if(active!==id){
  for(const {source,g} of layers){
   g.gain.setTargetAtTime(0,t,.012);source.stop(t+.08)
  }
  layers.length=0;active=id
  for(let i=0;i<4;i++){
   const source=ctx.createBufferSource(),g=bus(exhaust)
   source.buffer=bank;source.loop=true;source.loopStart=id*4+i;source.loopEnd=source.loopStart+1
   source.connect(g);source.start(t,source.loopStart+Math.random()*.95)
   layers.push({source,g})
  }
 }
 for(const [i,{source,g}] of layers.entries()){
  const base=registers[i],delta=rpm-base
  const width=delta<0?base-registers[i-1]:registers[i+1]-base
  const blend=width?Math.cos(Math.min(1,Math.abs(delta)/width)*Math.PI*.5):1
  source.playbackRate.setTargetAtTime(Math.min(1.95,Math.max(.45,rpm/base)),t,.024)
  g.gain.setTargetAtTime(volume*(.235+.245*load)*blend,t,limiting?.006:.024)
 }
}
let ctx:AudioContext,master:GainNode,fx:GainNode,echo:GainNode
let insulation:BiquadFilterNode
let engine:GainNode,tires:GainNode,nitro:GainNode,environment:GainNode,music:GainNode
let crank:OscillatorNode,motor:OscillatorNode,rival:OscillatorNode,body:BiquadFilterNode
let power:GainNode,other:GainNode,noise:AudioBufferSourceNode
type Band={f:BiquadFilterNode,g:GainNode}
let wind:Band,scrub:Band,rubber:Band,resonance:Band,charge:Band,jet:Band
let suspended=false,running=false
let wasOn=false,lastPop=false,selected=-1,previewUntil=0,previewModel=0
let scrape:Band,road:Band,intake:Band,whine:GainNode,gearbox:OscillatorNode,pan:StereoPannerNode
// Combustion events over two turns. Uneven bank weighting leaves subharmonics.
const cylinders=[4,8,6,6,10,6,8,8,12,8,6,16]
function timbre(id:number){
 if(selected===id)return
 selected=id
 const count=cylinders[id]
 for(const [index,source] of [crank,motor].entries()){
 const re=new Float32Array(85),im=new Float32Array(85)
 for(let k=1;k<85;k++)for(let j=0;j<count;j++){
 const bank=id===9?[1,.22,1,1,.24,1,.24,.24][j]:.78+.2*Math.cos(j*(id+1)*1.74)
 const phase=2*Math.PI*k*(j+(index?.026:0)+.012*Math.sin(j*5+id))/count
 const weight=(index?1.1-bank*.8:bank)*Math.exp(-k/(count*(index?1.04:1.8+id*.071)))/(1+k*.018)
 re[k]+=weight*Math.cos(phase);im[k]+=weight*Math.sin(phase)
 }
 source.setPeriodicWave(ctx.createPeriodicWave(re,im))
 }
}
export function rev(id:number){startAudio();previewUntil=ctx.currentTime+2.15;previewModel=id}
export function crash(p:Driver){
 if(!ctx)return
 if(ctx.currentTime<nextHit)return
 nextHit=ctx.currentTime+(p.kind==='side'?.22:.14)
 const v=Math.min(1,p.force/18)
 const panel=p.kind==='wall'?128:p.kind==='side'?326:196
 thump(fx,panel*(.91+Math.random()*.18),.045+.32*v,.075+v*.24)
 burst(fx,panel,.18+v*.97,.1+v*.43)
 if(v>.35)thump(fx,panel*1.78,v*.083,.12,.033)
 burst(fx,p.kind==='side'?2200:980,.11+v*.58,.09+v*.17)
 if(v>.5)burst(fx,3900,.25,.41)
}
function bus(dest:AudioNode){
 const g=ctx.createGain();g.gain.value=0;g.connect(dest);return g
}
function band(dest:AudioNode,freq:number,q:number){
 const f=ctx.createBiquadFilter(),g=bus(dest)
 f.type='bandpass';f.frequency.value=freq;f.Q.value=q;noise.connect(f).connect(g)
 return {f,g}
}
function voice(dest:AudioNode,type:OscillatorType){
 const o=ctx.createOscillator();o.type=type;o.connect(dest);o.start();return o
}
export function startAudio(){
 if(ctx){if(ctx.state==='suspended')void ctx.resume();return}
 ctx=new AudioContext()
 const limit=ctx.createDynamicsCompressor()
 limit.threshold.value=-10;limit.knee.value=7;limit.ratio.value=14;limit.attack.value=.003;limit.release.value=.16
 // Identity below -4.4 dBFS, then a smooth bounded knee, even during impact transients.
 ceiling=ctx.createWaveShaper()
 ceiling.curve=Float32Array.from({length:4097},(_,i)=>{
  const x=i/2048-1,a=Math.abs(x)
  return a<.6?x:Math.sign(x)*(.6+.29*Math.tanh((a-.6)/.29))
 })
 limit.connect(ceiling).connect(ctx.destination)
 master=bus(limit);music=bus(master)
 insulation=ctx.createBiquadFilter();insulation.Q.value=-3
 cabin=ctx.createBiquadFilter();cabin.type='peaking';cabin.frequency.value=148;cabin.Q.value=1.3
 insulation.connect(cabin).connect(master);engine=bus(insulation);tires=bus(insulation);nitro=bus(insulation);environment=bus(insulation);fx=bus(insulation)
 const delay=ctx.createDelay();delay.delayTime.value=.114;echo=bus(master)
 const damping=ctx.createBiquadFilter();damping.frequency.value=1600
 insulation.connect(delay).connect(damping).connect(echo);echo.connect(delay)
 exhaust=ctx.createBiquadFilter();exhaust.type='peaking';exhaust.Q.value=1.15
 flow=ctx.createBiquadFilter();flow.Q.value=-2
 exhaust.connect(flow).connect(engine)
 power=bus(engine);body=ctx.createBiquadFilter();body.connect(power)
 crank=voice(body,'sawtooth');motor=voice(body,'triangle')
 pan=ctx.createStereoPanner();pan.connect(engine)
 whine=bus(engine);gearbox=voice(whine,'sine')
 other=bus(pan);rival=voice(other,'triangle')
 // Original broadband excitation. Moving resonances provide tread chatter and turbine noise.
 const buf=ctx.createBuffer(1,ctx.sampleRate*11,ctx.sampleRate),a=buf.getChannelData(0)
 for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 noise=ctx.createBufferSource();noise.buffer=buf;noise.loop=true;noise.start()
 sprayBand=band(environment,1650,.8);roofBand=band(environment,870,1.9)
 precipitation=band(environment,3200,.72);habitat=band(environment,160,2)
 ambient=band(environment,90,2);air=band(environment,650,.8)
 void fetch(new URL('../assets/audio/powertrain.wav',import.meta.url)).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(b=>{
  if(Math.abs(b.duration-48)>.001)throw Error('Unexpected engine bank duration')
  bank=b
 }).catch(e=>console.warn('Using oscillator fallback',e))
 scrape=band(fx,1900,3);road=band(tires,135,1.6);intake=band(engine,410,1.8)
 wind=band(environment,610,.7);scrub=band(tires,430,1.6)
 rubber=band(tires,1120,16);resonance=band(tires,1860,32)
 for(let i=0;i<4;i++)turbos.push(band(engine,680+i*183,6+i))
 brakeBand=band(tires,2200,9);spool=band(nitro,480,2.3);overrun=band(engine,225,2)
 charge=band(nitro,330,.85);jet=band(nitro,1900,3)
 let beat=0
 setInterval(()=>{
  if(music.gain.value<.001||ctx.state!=='running')return
  const root=[55,41.2,49,36.71][Math.floor(beat/8)%4]
  const g=bus(music),o=voice(g,'triangle'),t=ctx.currentTime
  if(beat%8===0)for(const ratio of [2,3,4.75]){
   const pad=bus(music),note=voice(pad,'sine')
   note.frequency.value=root*ratio
   pad.gain.setValueAtTime(0,t);pad.gain.linearRampToValueAtTime(.033,t+.44)
   pad.gain.exponentialRampToValueAtTime(.0001,t+2.75);note.stop(t+2.8)
  }
  o.frequency.value=root*[1,3,2,4,1,2,3,2][beat++%8]
  g.gain.linearRampToValueAtTime(.13,t+.045);g.gain.exponentialRampToValueAtTime(.0001,t+.64);o.stop(t+.66)
 },300)
}
// Short filtered transients for controls, impacts and the pressure valve.
function thump(out:AudioNode,hz:number,amp:number,duration:number,delay=0){
 const t=ctx.currentTime+delay,g=bus(out),o=ctx.createOscillator()
 o.type='triangle';o.connect(g)
 o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(hz*.39,t+duration)
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+.004)
 g.gain.exponentialRampToValueAtTime(.00001,t+duration)
 o.onended=()=>{o.disconnect();g.disconnect()};o.start(t);o.stop(t+duration+.01)
}
function burst(out:AudioNode,hz:number,level:number,duration:number,delay=0){
 const t=ctx.currentTime+delay,{f,g}=band(out,hz,1.1)
 f.frequency.setValueAtTime(hz,t);g.gain.setValueAtTime(0,t)
 f.frequency.exponentialRampToValueAtTime(hz*.26,t+duration)
 g.gain.linearRampToValueAtTime(level,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+duration)
 setTimeout(()=>{noise.disconnect(f);f.disconnect();g.disconnect()},(duration+delay)*1000+200)
}
export function tone(f:number,t=.1){
 if(ctx)burst(fx,Math.max(180,f*2),f<100?.58:t>.2?.25:.08,t)
}
export function audio(speed:number,opt:Record<string,number>,p:Driver,cars:Driver[],tunnel=false,garage=false,paused=false,inside=false,site=0,garageCar=p.model){
 if(!ctx)return
 const t=ctx.currentTime,on=speed>=0,v=Math.max(0,speed),boost=on&&p.boosting
 const set=(param:AudioParam,n:number,tau=.04)=>param.setTargetAtTime(n,t,tau)
 const level=(g:GainNode,n:number,tau=.04)=>set(g.gain,n,tau)
 level(master,opt.Master*opt.Sound/100);level(fx,opt.Effects/100);level(music,paused?0:opt.Music/100)
 set(insulation.frequency,inside?1750:17000,.085);set(cabin.gain,inside?3.1:0,.092)
 level(engine,opt.Engine/100);level(tires,opt.Tires/100);level(nitro,opt.Nitrous/100);level(environment,opt.Environment/100)
 level(echo,tunnel&&on?.24:0)
 const left=previewUntil-t,preview=garage&&left>0&&garageCar===previewModel
 const entering=on&&!running
 const id=garage?garageCar:p.model
 const [pipe,inlet,hunt,pop,starter]=profiles[id]
 if(firstGarage&&garage&&ctx.state==='running'){
   firstGarage=false;ignition=t
   burst(engine,starter*3,.074,.21)
   for(let j=0;j<3;j++)thump(engine,starter*(.52+j*.08),.046,.12,j*.067)
  }
  if((entering&&!suspended)||(preview&&!previousPreview)){
  ignition=t
  burst(engine,starter*4,.24,.19)
  for(let j=0;j<4;j++)thump(engine,starter*(.45+j*.063),.082+j*.012,.105,j*.061)
  burst(engine,pipe,.65,.29,.15)
 }
 previousPreview=preview
 if(running&&!on&&!paused){burst(engine,92,.48,.29);burst(engine,380,.18,.17)}
 suspended=paused;running=on
 timbre(id)
 const load=preview?Math.min(1,left*2):on?p.throttle:0
 const raw=preview?950+(redlines[id]-1150)*Math.pow(Math.max(0,Math.sin(Math.PI*Math.min(1,left/2.15))),2.6):garage?900+id*8:p.rpm
 const variation=Math.sin(t*7.27+id)+.53*Math.sin(t*12.19)+.31*Math.sin(t*3.51)
 const rpm=raw*(1+variation*(raw<1450?hunt:.0019))
 set(exhaust.frequency,pipe*(1+.24*load+.09*rpm/9000))
 set(exhaust.gain,1.2+load*2.2+.24*variation)
 set(flow.frequency,680+rpm*.29+load*inlet*2.6+(boost?1600:0),.032)
 const hz=(preview?1:p.shift?.94:1)*rpm/120*(1+.007*Math.sin(t*38)+.004*Math.sin(t*59))
 set(crank.frequency,hz,.018);set(motor.frequency,hz*(1.003+load*.002),.021)
 set(body.frequency,134+hz*cylinders[id]*(1.25+load*2)+(boost?620:0))
 const cut=on&&load>.6&&raw>=redlines[id]-(p.gear===8?220:48)&&Math.sin(t*(58+cylinders[id]))>0
 if(cut&&!limiting)burst(engine,pipe*2,.31*pop,.066)
 limiting=cut
 const ignitionGain=Math.min(1,Math.max(.12,(t-ignition-.07)*5))
 const volume=ignitionGain*(preview?1:garage?.58:!on?0:cut?.16:p.shift?.4:boost?1.12:1)
 combustion(id,rpm,load,volume)
 level(power,volume*(bank?.024:.07)*(1+.72*load))
 if(on&&!entering&&prevGear!==p.gear){thump(engine,pipe*1.35,.135,.12);burst(engine,prevGear<p.gear?890:510,.28,.095)}
 if(on&&!entering&&prevLoad>.55&&load<.1&&rpm>3400&&t>nextLift){
  for(let j=0;j<(pop>.7?3:2);j++){
   const delay=j*(.085+Math.random()*.049),amp=pop/(1+j*.62)
   thump(engine,pipe*1.32,.128*amp,.13,delay)
   burst(engine,pipe*(2+Math.random()),.47*amp,.105,delay)
  }
  if(id===11)burst(engine,3150,.37,.32)
  nextLift=t+.42
 }
 prevGear=p.gear;prevLoad=load
 const outside=garage||on
 set(ambient.f.frequency,garage?96:[135,278,450,84,308,160,114,236,127][site],.35)
 set(air.f.frequency,garage?550:site===2?2650:site===1?1170:730,.4)
 const gust=.8+.15*Math.sin(t*1.7)+.14*Math.cos(t*.91)
 level(ambient.g,outside?(garage?.12:.084)*gust:0,.24)
 level(air.g,outside?(site===1||site===2?.044:.018)*gust:0,.29)
 set(gearbox.frequency,id===9?110+v*17+rpm*.108:240+v*16+rpm*.043)
 level(whine,on&&id===9?Math.min(.035,v*.00082)*(.59+.41*load):0)
 for(const [i,turbo] of turbos.entries()){
  const pressure=id===11&&(on||preview)?load*Math.min(1,Math.max(0,(rpm-(i<2?1000:3100))/2600)):0
  set(turbo.f.frequency,540+i*213+rpm*(.32+i*.022),.16)
  level(turbo.g,pressure*(boost?.102:.078),pressure?.18:.095)
 }
 set(intake.f.frequency,180+rpm*.116+inlet*load*.53)
 level(overrun.g,on&&load<.15&&rpm>2400?.095*pop*(1+.3*variation):0,.08)
 set(overrun.f.frequency,pipe+rpm*.037)
 level(intake.g,on||preview?.032+load*.135:0)
 if(on&&!entering&&p.pop&&!lastPop){burst(engine,260,.95,.146);burst(engine,1520,.26,.085)}
 lastPop=!!p.pop
 level(scrape.g,on&&p.contact?Math.min(.47,v*.013)*(.8+.2*Math.sin(t*67)):0)
 set(scrape.f.frequency,1020+v*31+230*Math.sin(t*37))
 set(road.f.frequency,surfaces[p.surface].noise+v*.63,.15)
 set(wind.f.frequency,[510,790,910,685,424,610,630,650,620][site],.3)
 level(road.g,on?surfaces[p.surface].volume*Math.min(.22,v*.003)*(1+Math.abs(p.curb)*(1.4+Math.sin(p.d*6))):0)
 level(wind.g,on?v*.002+(p.contact?.22:0)+(Math.abs(p.x)>7.5?.12:0):0)
 const rubberGain=surfaces[p.surface].grip<.8?.14:p.surface==='concrete'?.81:1
 const slide=on?p.squeal*rubberGain*(1-.74*p.water):0,brake=on?p.scrub*rubberGain*(1-.52*p.water):0
 const pitch=670+v*6+Math.abs(p.slip)*550+p.rearSlip*420+21*Math.sin(t*47)+12*Math.sin(t*73)
 set(rubber.f.frequency,pitch*(1-.16*p.water));set(resonance.f.frequency,pitch*(1.57-.27*p.water)+42*Math.sin(t*29))
 set(scrub.f.frequency,360+v*5)
 level(scrub.g,brake*.48+slide*.19)
 set(brakeBand.f.frequency,1720+v*17+47*variation)
 level(brakeBand.g,brake*brake*.24,.045)
 set(rubber.f.Q,10+slide*9)
 set(resonance.f.Q,18+slide*10)
 level(rubber.g,slide*1.55,slide?.032:.09);level(resonance.g,slide*.86,.055)
 if(boost&&!wasOn&&!entering){thump(nitro,116,.21,.36);burst(nitro,2600,.62,.32);burst(nitro,245,.96,.47)}
 set(spool.f.frequency,455+v*8+rpm*.09+variation*37)
 level(spool.g,boost?.22*(1+.06*variation):0,boost?.08:.15)
 if(wasOn&&!boost&&on)burst(nitro,3450,.42,.31)
 wasOn=boost
 level(charge.g,on?.56*p.boostFX:0,boost?.035:.11);level(jet.g,on?.29*p.boostFX:0,boost?.052:.13)
 set(jet.f.frequency,1350+v*18+p.rpm*.07+44*Math.sin(t*18))
 let near:Driver|undefined
 for(const car of cars)if(car!==p&&!car.finish&&(!near||Math.abs(car.d-p.d)<Math.abs(near.d-p.d)))near=car
 level(other,near&&on?.105/(1+Math.hypot(near.d-p.d,near.x-p.x)*.24):0)
 if(near){set(pan.pan,Math.tanh((p.x-near.x)*.33));set(rival.frequency,near.rpm*cylinders[near.model]/120*clampDoppler(near.v-p.v,near.d-p.d))}
}

function clampDoppler(v:number,d:number){return 343/(343+Math.tanh(d*.3)*Math.max(-60,Math.min(60,v)))}

export function climateAudio(rain:number,wind:number,day:number,storm:boolean,site:number,wet=0,speed=0,cockpit=false,wipe=false){
 if(!precipitation)return
 const t=ctx.currentTime
 sprayBand.g.gain.setTargetAtTime(wet*Math.min(1,speed/90)*(cockpit?.083:.18),t,.15)
 roofBand.g.gain.setTargetAtTime(rain*(cockpit?.18:.05)*(.86+.14*Math.sin(t*21)),t,.08)
 if(wipe&&cockpit)burst(environment,530,.064,.21)
 precipitation.g.gain.setTargetAtTime((cockpit?.12:.25)*rain+.045*wind,t,.25)
 const set=(p:AudioParam,v:number,tau:number)=>p.setTargetAtTime(v,t,tau)
 const level=(g:GainNode,v:number,tau:number)=>set(g.gain,v,tau)
 const wave=site===4?.55+.45*Math.sin(t*.93):.76+.18*Math.sin(t*2)
 set(habitat.f.frequency,[230,420,1960,76,320,510,170,250,415][site]+Math.sin(t*2.3)*24,.12)
 level(habitat.g,(rain+wind+day===0?0:(site===4?.16:site===3?.12:.043)*wave*(.5+day*.5)),.27)
 if(storm){const delay=.8+Math.random()*2.7;burst(environment,94,.53,2.3,delay);burst(environment,67,.33,3.1,delay+.42)}
}
let finishTrack:AudioBuffer|undefined,finishSource:AudioBufferSourceNode|undefined
export function prepareFinish(){
 if(ctx&&!finishTrack)void fetch(new URL('../assets/audio/finish.wav',import.meta.url))
  .then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(b=>finishTrack=b).catch(()=>{})
}
export function endCue(){
 if(finishSource){finishSource.stop();finishSource=undefined}
}
export function finishCue(medal:number,reward=false){
 if(!ctx)return
 endCue()
 burst(fx,reward?3400:1200,.19,reward?.18:.54)
 const pitches=reward?[880,1320]:medal===1?[294,440,587,880]:medal?[330,494]:[330]
 pitches.forEach((hz,i)=>{
  const o=ctx.createOscillator(),g=bus(fx),t=ctx.currentTime+i*.105
  o.frequency.value=hz;o.connect(g)
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.092,t+.012)
  g.gain.exponentialRampToValueAtTime(.0001,t+.54)
  o.start(t);o.stop(t+.55);o.onended=()=>g.disconnect()
 })
 if(!reward&&medal===1&&finishTrack){
  const s=finishSource=ctx.createBufferSource()
  s.buffer=finishTrack;s.connect(music);s.start()
 }
}
