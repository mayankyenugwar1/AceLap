// Weights for clear, partial cloud, overcast, drizzle, rain, downpour,
// thunderstorm, mist, dust and snow. Each row follows the circuit index.
const profiles=[
 [32,22,17,9,8,5,4,3,0,0],
 [72,15,4,1,1,0,0,0,7,0],
 [24,21,15,8,6,3,1,15,0,7],
 [12,16,31,10,9,6,3,13,0,0],
 [16,20,19,12,10,5,3,15,0,0],
 [33,22,15,10,9,6,2,3,0,0],
 [26,23,20,9,8,5,4,5,0,0],
 [60,21,10,4,3,1,0,1,0,0],
 [36,24,13,8,6,4,2,7,0,0]
]
export const conditions=['Clear','Partly cloudy','Overcast','Drizzle','Moderate rain','Heavy rain','Thunderstorm','Fog','Dust','Snow']
export class Forecast {
 kind=0
 remaining=0
 intensity=0
 cover=0
 rain=0
 wet=0
 snow=0
 mist=0
 dust=0
 storm=0
 nextFlash=0
 strike=false
 private random:()=>number
 private weights:number[]
 private dynamic:boolean
 constructor(site:number,mode:number,fixed:number,random=Math.random){
  this.random=random
  this.weights=profiles[site]??profiles[8]
  this.dynamic=mode===0
  const choice=mode===2?0:fixed===8&&site!==1||fixed===9&&site!==2?2:fixed
  this.choose(this.dynamic?this.draw():choice)
  this.nextFlash=3+random()*16
  this.step(0,true)
 }
 private draw(){
  let roll=this.random()*100
  for(let i=0;i<this.weights.length;i++)if((roll-=this.weights[i])<0)return i
  return 0
 }
 private choose(kind:number){
  this.kind=kind
  this.remaining=(kind<3?55:38)+this.random()*(kind<3?122:82)
  this.intensity=[0,0,0,.16,.48,.84,.95,0,0,0][kind]*(this.dynamic?.77+.36*this.random():1)
 }
 get grip(){return 1-.14*this.wet-.18*this.snow-.06*this.dust}
 step(dt:number,initial=false){
  if(this.dynamic&&(this.remaining-=dt)<=0)this.choose(this.draw())
  const k=this.kind
  const mix=(a:number,b:number,t:number)=>initial?b:a+(b-a)*(-Math.expm1(-dt/t))
  // Let clouds gather before precipitation, then dissipate more slowly.
  const cloud=[.035,.4,.86,.76,.87,.96,1,.7,.34,.8][k]
  this.cover=mix(this.cover,cloud,cloud>this.cover?6:16)
  const target=Math.min(1,this.intensity)*Math.min(1,Math.max(0,(this.cover-.46)/.27))
  this.rain=mix(this.rain,target,target>this.rain?6:9)
  this.storm=mix(this.storm,+(k===6),9)
  this.dust=mix(this.dust,+(k===8),12)
  this.snow=mix(this.snow,+(k===9),14)
  this.mist=mix(this.mist,+(k===7),14)
  const water=Math.min(1,this.rain*1.18)
  this.wet=mix(this.wet,water,water>this.wet?19:65)
  this.strike=false
  if(this.storm>.55&&this.rain>.37&&(this.nextFlash-=dt)<=0){
   this.strike=true
   this.nextFlash=7+this.random()*26
  }
 }
}
