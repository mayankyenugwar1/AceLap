import type {Race} from './race'
type Shot={time:number,poses:number[][]}
export type Clip={label:string,frames:Shot[]}

// Keep a rolling four-second buffer and one short clip per kind of highlight.
export class Highlights {
 frames:Shot[]=[]
 moments=new Map<string,Clip>()
 pending=new Map<string,number>()
 peak=0
 private ahead=new Set<number>()
 sample(r:Race){
  const p=r.cars[0],t=r.time
  this.peak=Math.max(this.peak,p.speed)
  if(!p.finish&&t-(this.frames.at(-1)?.time??-1)<1/15)return
  this.frames.push({time:t,poses:r.cars.map(c=>[c.X,c.Z,c.heading,c.d,c.x,c.v,c.delta,c.roll,c.pitch,+c.braking,c.boostFX,+!!c.finish])})
  if(this.frames.length>64)this.frames.shift()
  const mark=(key:string)=>{
   if(!this.moments.has(key)&&!this.pending.has(key)&&t>1.25)this.pending.set(key,t)
  }
  for(const c of r.cars){
   if(!c.id||c.finish)continue
   const gap=c.d-p.d
   if(gap>1)this.ahead.add(c.id)
   if(gap< -1&&this.ahead.delete(c.id)&&gap> -9&&p.speed>9)mark('Overtake')
   if(Math.abs(gap)<4&&Math.abs(c.x-p.x)<5&&p.speed>14)mark('Close battle')
  }
  if(p.sliding&&p.duration>.42&&p.drift>0)mark('Drift')
  for(const [key,start] of this.pending)if(t-start>1.15||p.finish){
   this.moments.set(key,{label:key,frames:this.frames.filter(f=>f.time>=start-1.45)})
   this.pending.delete(key)
  }
 }
 clips(){
  return [...this.moments.values(),{label:'Finish line',frames:this.frames.slice(-43)}]
 }
}

export function playFrame(clip:Clip,fraction:number,apply:(id:number,pose:number[])=>void){
 const frames=clip.frames,first=frames[0],last=frames[frames.length-1]
 const t=first.time+(last.time-first.time)*Math.min(1,Math.max(0,fraction))
 const end=frames.findIndex(f=>f.time>=t)
 const b=frames[end]??last,a=frames[Math.max(0,end-1)]
 const u=(t-a.time)/(b.time-a.time||1)
 a.poses.forEach((v,i)=>{
  const to=b.poses[i]
  const values=v.map((x,j)=>{
   const d=to[j]-x
   if(j===2)return x+u*Math.atan2(Math.sin(d),Math.cos(d))
   if(j===9||j===11)return u<.5?x:to[j]
   return x+d*u
  })
  apply(i,values)
 })
}
export function podium(mode:number,rank:number,drift:number){
 if(mode===1)return 0
 if(mode===5)return drift>=300?1:0
 return rank<=3?rank:0
}
