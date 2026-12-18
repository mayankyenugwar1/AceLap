import type {Driver} from './race'
let motor:OscillatorNode,rival:OscillatorNode,whine:OscillatorNode,wind:GainNode,other:GainNode,tyre:GainNode,filter:BiquadFilterNode
let ctx:AudioContext,engine:OscillatorNode,volume:GainNode,mix:GainNode,music:GainNode
export function startAudio(){
 if(ctx){void ctx.resume();return}
 ctx=new AudioContext();mix=ctx.createGain();mix.connect(ctx.destination);mix.gain.value=.18
 engine=ctx.createOscillator();engine.type='sawtooth';volume=ctx.createGain();volume.gain.value=0;filter=ctx.createBiquadFilter();filter.frequency.value=340
 engine.connect(filter).connect(volume).connect(mix);engine.start()
 motor=ctx.createOscillator();motor.type='triangle';motor.connect(filter);motor.start()
 other=ctx.createGain();other.gain.value=0;other.connect(mix)
 rival=ctx.createOscillator();rival.type='triangle';rival.connect(other);rival.start()
 tyre=ctx.createGain();tyre.gain.value=0;tyre.connect(mix)
 whine=ctx.createOscillator();whine.connect(tyre);whine.start()
 const buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),samples=buffer.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 const noise=ctx.createBufferSource();noise.buffer=buffer;noise.loop=true
 wind=ctx.createGain();wind.gain.value=0;wind.connect(mix)
 const air=ctx.createBiquadFilter();air.type='bandpass';air.frequency.value=620
 noise.connect(air).connect(wind);noise.start()
 music=ctx.createGain();music.gain.value=0;music.connect(ctx.destination)
 let beat=0;setInterval(()=>{if(music.gain.value)tone([110,165,220,165,98,147,196,147][beat++%8],.34,music)},300)
 tone(84,.6)
}
export function tone(f:number,t=.1,out=mix){
 if(!ctx)return
 const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f;o.type='triangle';o.connect(g).connect(out);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+t);o.start();o.stop(ctx.currentTime+t)
}
export function audio(speed:number,master:number,fx:number,song:number,boost:boolean,p:Driver,cars:Driver[]){
 if(!ctx)return
 mix.gain.value=master*fx;music.gain.value=master*song*.16
 const hz=p.rpm*(2+p.model*.22)/60
 const set=(param:AudioParam,n:number)=>param.setTargetAtTime(n,ctx.currentTime,.043)
 set(engine.frequency,hz);set(motor.frequency,hz*1.51)
 set(filter.frequency,230+hz*2+(boost?480:0))
 set(volume.gain,speed<0?0:p.shift?.028:p.braking?.054:.095)
 set(wind.gain,speed<0?0:speed*.002+(boost?.14:0)+(Math.abs(p.x)>7.5?.08:0))
 set(whine.frequency,860+Math.abs(p.slip)*430)
 set(tyre.gain,speed>=0&&p.sliding?.028:0)
 const near=cars.slice(1).sort((a,b)=>Math.abs(a.d-p.d)-Math.abs(b.d-p.d))[0]
 set(other.gain,near&&speed>=0?.09/(1+Math.abs(near.d-p.d)*.24):0)
 if(near)set(rival.frequency,near.rpm/24)
}
