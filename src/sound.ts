import type {Driver} from './race'
let ctx:AudioContext,master:GainNode,fx:GainNode,echo:GainNode
let engine:GainNode,tires:GainNode,nitro:GainNode,environment:GainNode,music:GainNode
let crank:OscillatorNode,motor:OscillatorNode,rival:OscillatorNode,body:BiquadFilterNode
let power:GainNode,other:GainNode,noise:AudioBufferSourceNode
type Band={f:BiquadFilterNode,g:GainNode}
let wind:Band,scrub:Band,rubber:Band,resonance:Band,charge:Band,jet:Band
let running=false
let wasOn=false,lastPop=false,selected=-1,previewUntil=0,previewModel=0
let scrape:Band,road:Band,intake:Band,whine:GainNode,gearbox:OscillatorNode,pan:StereoPannerNode
// Combustion events over two turns. Uneven bank weighting leaves subharmonics.
const cylinders=[4,8,6,6,10,6,8,8,12,8,6]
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
 const v=Math.min(1,p.force/18)
 burst(environment,p.kind==='wall'?155:240,.28+v*1.6,.1+v*.43)
 burst(environment,p.kind==='side'?2200:980,.11+v*.58,.09+v*.17)
 if(v>.5)burst(environment,3900,.25,.41)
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
 limit.connect(ctx.destination)
 master=bus(limit);fx=bus(master);music=bus(master)
 engine=bus(fx);tires=bus(fx);nitro=bus(fx);environment=bus(fx)
 const delay=ctx.createDelay();delay.delayTime.value=.114;echo=bus(master)
 const damping=ctx.createBiquadFilter();damping.frequency.value=1600
 fx.connect(delay).connect(damping).connect(echo);echo.connect(delay)
 power=bus(engine);body=ctx.createBiquadFilter();body.connect(power)
 crank=voice(body,'sawtooth');motor=voice(body,'triangle')
 pan=ctx.createStereoPanner();pan.connect(engine)
 whine=bus(engine);gearbox=voice(whine,'sine')
 other=bus(pan);rival=voice(other,'triangle')
 // Original broadband excitation. Moving resonances provide tread chatter and turbine noise.
 const buf=ctx.createBuffer(1,ctx.sampleRate*11,ctx.sampleRate),a=buf.getChannelData(0)
 for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 noise=ctx.createBufferSource();noise.buffer=buf;noise.loop=true;noise.start()
 scrape=band(environment,1900,3);road=band(environment,135,1.6);intake=band(engine,410,1.8)
 wind=band(environment,610,.7);scrub=band(tires,430,1.6)
 rubber=band(tires,1120,16);resonance=band(tires,1860,32)
 charge=band(nitro,330,.85);jet=band(nitro,1900,3)
 let beat=0
 setInterval(()=>{
  if(music.gain.value<.001||ctx.state!=='running')return
  const root=[55,41.2,49,36.71][Math.floor(beat/8)%4]
  const g=bus(music),o=voice(g,'triangle'),t=ctx.currentTime
  o.frequency.value=root*(beat++%2?[2,3,4][Math.floor(Math.random()*3)]:1)
  g.gain.linearRampToValueAtTime(.13,t+.045);g.gain.exponentialRampToValueAtTime(.0001,t+.64);o.stop(t+.66)
 },300)
}
// Short filtered transients for controls, impacts and the pressure valve.
function burst(out:AudioNode,hz:number,level:number,duration:number){
 const t=ctx.currentTime,{f,g}=band(out,hz,1.1)
 f.frequency.exponentialRampToValueAtTime(hz*.26,t+duration)
 g.gain.linearRampToValueAtTime(level,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+duration)
 setTimeout(()=>{noise.disconnect(f);f.disconnect();g.disconnect()},duration*1000+200)
}
export function tone(f:number,t=.1){
 if(ctx)burst(fx,Math.max(180,f*2),f<100?.58:t>.2?.25:.08,t)
}
export function audio(speed:number,opt:Record<string,number>,p:Driver,cars:Driver[],tunnel=false,garage=false,paused=false){
 if(!ctx)return
 const t=ctx.currentTime,on=speed>=0,v=Math.max(0,speed),boost=on&&p.boosting
 const set=(param:AudioParam,n:number,tau=.04)=>param.setTargetAtTime(n,t,tau)
 const level=(g:GainNode,n:number,tau=.04)=>set(g.gain,n,tau)
 level(master,opt.Master*opt.Sound/100);level(fx,opt.Effects/100);level(music,paused?0:opt.Music/100)
 level(engine,opt.Engine/100);level(tires,opt.Tires/100);level(nitro,opt.Nitrous/100);level(environment,opt.Environment/100)
 level(echo,tunnel&&on?.24:0)
 const left=previewUntil-t,preview=garage&&left>0
 if(on&&!running){burst(engine,115,.76,.47);burst(engine,950,.26,.21)}
 running=on
 const id=preview?previewModel:p.model
 timbre(id)
 const load=preview?.84:Math.max(0,Math.min(1,p.accel/10))
 const rpm=preview?950+6300*Math.pow(Math.sin(Math.PI*left/2.15),2.6):p.rpm
 const hz=(preview?1:p.shift?.94:1)*rpm/120*(1+.007*Math.sin(t*38)+.004*Math.sin(t*59))
 set(crank.frequency,hz,.018);set(motor.frequency,hz*(1.003+load*.002),.021)
 set(body.frequency,134+hz*cylinders[id]*(1.25+load*2)+(boost?620:0))
 level(power,preview?.12:!on?0:p.shift?.046:boost?.145:.065+load*.061)
 set(gearbox.frequency,240+v*16+rpm*.043)
 level(whine,on&&id===9?Math.min(.024,v*.00056):0)
 set(intake.f.frequency,180+rpm*.16)
 level(intake.g,on||preview?.032+load*.135:0)
 if(on&&p.pop&&!lastPop){burst(engine,260,.95,.146);burst(engine,1520,.26,.085)}
 lastPop=!!p.pop
 level(scrape.g,on&&p.contact?Math.min(.47,v*.013)*(.8+.2*Math.sin(t*67)):0)
 set(scrape.f.frequency,1020+v*31+230*Math.sin(t*37))
 level(road.g,on?Math.min(.24,v*.003)*(1+p.curb*(1.4+Math.sin(p.d*6))):0)
 level(wind.g,on?v*.002+(p.contact?.22:0)+(Math.abs(p.x)>7.5?.12:0):0)
 const slide=on?p.squeal:0,brake=on?p.scrub:0
 const pitch=670+v*6+Math.abs(p.slip)*550+p.rearSlip*420+21*Math.sin(t*47)+12*Math.sin(t*73)
 set(rubber.f.frequency,pitch);set(resonance.f.frequency,pitch*1.57+42*Math.sin(t*29))
 set(scrub.f.frequency,360+v*5)
 level(scrub.g,brake*.56+slide*.19)
 level(rubber.g,slide*1.55,slide?.032:.09);level(resonance.g,slide*.86,.055)
 if(boost&&!wasOn){burst(nitro,2600,.83,.35);burst(nitro,245,1.1,.47)}
 wasOn=boost
 level(charge.g,boost?.56:0,boost?.035:.11);level(jet.g,boost?.29:0,boost?.052:.13)
 set(jet.f.frequency,1350+v*18+p.rpm*.07+44*Math.sin(t*18))
 let near:Driver|undefined
 for(const car of cars)if(car!==p&&!car.finish&&(!near||Math.abs(car.d-p.d)<Math.abs(near.d-p.d)))near=car
 level(other,near&&on?.08/(1+Math.abs(near.d-p.d)*.24):0)
 if(near){set(pan.pan,Math.tanh((p.x-near.x)*.33));set(rival.frequency,near.rpm/24*clampDoppler(near.v-p.v,near.d-p.d))}
}

function clampDoppler(v:number,d:number){return 343/(343+Math.tanh(d*.3)*Math.max(-60,Math.min(60,v)))}
