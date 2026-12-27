import {tune,chassis,surfaces,shoulders,type Surface} from './tuning.ts'
import {fit} from './fit.ts'
export const names=['Ace R1','Phantom GT','Vortex X','Nightblade','Apex RS','Vector 36','Ironvale V8','Solace GT','Vortex SVX','BMW M3 GTR E46','Falcon 992 RS','Bugatti Divo']
export const tracks=['Neon District','Desert Velocity','Alpine Rush','Foundry Mile','Marina Link','Crown Raceway','Glass Quarter']
export const modes=['Quick Race','Time Trial','Free Drive','Championship','Sprint','Drift challenge','Drag strip','The Apex List']
export const paints=['#ed2247','#04dcff','#ffac19','#925bff','#eaeffc','#61ff99','#274daa','#4a505a','#ff810c','#194795','#f3f5f8','#878f9c']
// speed, acceleration, steering, brakes, boost capacity, price
export const specs=[[67,16,1,29,4,0],[79,14,.91,31,4,600],[72,22,1.04,32,5,1000],[70,18,1.25,27,6,1300],[80,21,1.12,36,7,2000],[74,19,1.16,32,5,1600],[83,23,.945,33,5,2100],[86,21,1.08,37,6,2650],[89,23,1.05,36,5,0],[82,22.4,1.24,37,7,0],[84,24,1.29,39,6,0],[96,23.6,1.17,39.5,5.6,0]]
export const redlines=[7500,7300,8100,7750,8700,7800,6750,7550,8800,8150,9000,7100]
export const rivals=['Reed','Echo','Nila','Dax','Iris','Juno','Kade','Ember','Milan','Sora','Reva','Jett','Mira','Axel','Vale']
export const rivalCar=(stage:number)=>[0,1,5,2,3,4,1,5,6,2,7,3,6,4,7][stage]
export const stages=[3,0,1,2,4,5,6,3,1,4,0,2,5,6,3]
export function tuneCar(id:number,l:number[]=[]){
 return specs[id].map((v,i)=>i===5?v:v*(1+(l[i]||0)*[.043,.105,.057,.085,.18][i]))
}
// Keep the six original tier indices stable in ace.v1 saves.
export const upgrades=['Engine','Turbo','Suspension','Brakes','Nitrous','Tires','Transmission','Weight reduction','Aero']
export function setup(id:number,l:number[]=[]){
 const base=chassis[id]
 const weight=1-.024*(l[7]||0)
 return {
  mass:Math.round(base.mass*weight),weight,
  spring:base.spring*(1+.055*(l[2]||0)),
  shiftTime:.095-.013*(l[6]||0),
  aero:base.aero+.022*(l[8]||0),
  drag:1+.008*(l[8]||0),
  traction:1+.047*(l[5]||0),
  power:1+.024*(l[0]||0)
 }
}
export function performanceStats(id:number,l:number[]){
 const a=setup(id,l),s=tuneCar(id,l)
 return [s[0],s[1]*a.power/a.weight,s[2],s[3],s[4],a.traction,a.shiftTime*1000,a.mass,a.aero*100]
}
export function buyTier(levels:number[],slot:number,credits:number,expected:number){
 if(!Number.isInteger(slot)||slot<0||slot>=upgrades.length||levels[slot]!==expected||
    !Number.isInteger(expected)||expected<0||expected>=3)return credits
 const price=150*(expected+1)
 if(credits<price)return credits
 levels[slot]++
 return credits-price
}
export const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
export type Input={gas:number,turn:number,brake:boolean,nitro:boolean}
type Path={site?:number,open?:boolean,length:number,pos:(s:number,x?:number)=>{x:number,z:number}}
export const angle=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))

// A metre-spaced spatial index. Nearest segment queries stay local so two
// adjacent sections of road can never cause a checkpoint jump.
class Road {
 points:{x:number,z:number}[]
 ds:number
 open=false
 constructor(track:Path){this.open=!!track.open
 const count=Math.ceil(track.length)
 this.ds=track.length/count
 this.points=Array.from({length:count},(_,i)=>track.pos(i*this.ds))
 }
 point(i:number){if(this.open)return {x:0,z:i*this.ds};const n=this.points.length;return this.points[(i%n+n)%n]}
 sample(d:number,offset=0){
 const i=Math.floor(d/this.ds),a=this.point(i),b=this.point(i+1),f=d/this.ds-i
 const heading=Math.atan2(a.x-b.x,b.z-a.z)
 return {x:a.x+(b.x-a.x)*f-offset*Math.cos(heading),z:a.z+(b.z-a.z)*f-offset*Math.sin(heading),heading}
 }
 project(c:Driver){
 let best=Infinity
 const base=Math.floor(c.d/this.ds)
 for(let i=base-4;i<=base+4;i++){
 const a=this.point(i),b=this.point(i+1),dx=b.x-a.x,dz=b.z-a.z
 const t=clamp(((c.X-a.x)*dx+(c.Z-a.z)*dz)/(dx*dx+dz*dz),0,1)
 const x=c.X-a.x-t*dx,z=c.Z-a.z-t*dz,r=x*x+z*z
 if(r<best){best=r;c.d=(i+t)*this.ds;c.x=(z*dx-x*dz)/Math.hypot(dx,dz);c.roadAngle=Math.atan2(-dx,dz)}
 }
 }
}
export class Driver {
 build:ReturnType<typeof setup>
 stats:number[];traction=1;splits:number[]=[];reverseUntil=0;id:number;model:number;tank:number
 X=0;Z=0;vx=0;vz=0;heading=0;omega=0;roadAngle=0
 event=0;kind='';force=0;hx=0;hz=0;cool=0;pop=0;curb=0
 strike(kind:string,force:number,x:number,z:number){
 this.cancelSlide()
 if(this.cool>0&&force<this.force*1.7)return
 this.cool=.19;this.kind=kind;this.force=force;this.hx=x;this.hz=z;this.event++
 if(force>2){
 this.hitSide=clamp((x-this.X)*Math.cos(this.heading)+(z-this.Z)*Math.sin(this.heading),-1,1)
 this.impact=Math.min(.32,.075+force*.017)
 this.rollRate+=clamp(((x-this.X)*Math.cos(this.heading)+(z-this.Z)*Math.sin(this.heading))*force*.043,-.83,.83)
 this.pitchRate+=clamp(((z-this.Z)*Math.cos(this.heading)-(x-this.X)*Math.sin(this.heading))*force*.02,-.58,.58)
 }
 }
 surface:Surface='dry';off=0;heave=0;pedal=0;duration=0;lastDrift=0;hitSide=0
 travel=new Float64Array(4);spring=new Float64Array(4);rate=new Float64Array(4)
 rearSlip=0;boostFX=0;driftFX=0
 entry=0;chainPoints=0;water=0;lockout=0
 cancelSlide(){
  this.entry=this.chain=this.chainPoints=this.duration=this.loose=0
  this.combo=1;this.sliding=false;this.lockout=.23
 }
 get squeal(){
  if(!this.sliding)return 0
  const loss=.56*Math.abs(this.slip)+.44*this.rearSlip
  return clamp((this.speed-6)/11,0,1)*clamp((loss-.065)*3.9,0,1)
 }
 get scrub(){return this.braking?clamp((-this.accel-5)/5,0,1)*clamp((this.speed-4)/13,0,1):0}
 x=0;d=0;v=0;safe=0;wheel=0;slip=0;roll=0;pitch=0
 finish=0;gates=0;last=0;best=Infinity;drift=0;boosting=false;sliding=false;impact=0
 prevX=0;prevZ=0;prevD=0;prevHeading=0;input=0;delta=0;loose=0;reverseWait=0;throttle=0;accel=0;grip=1;side=0;latAccel=0;rollRate=0;pitchRate=0;contact=0
 lane=0;pass=0;gear=1;rpm=900;shift=0;braking=false;combo=1;chain=0;stuck=0;distance=0
 constructor(i:number,m:number){this.id=i;this.model=m;this.build=setup(m);this.stats=specs[m];this.tank=specs[m][4]}
 get laps(){return Math.floor(this.gates/8)}
 get speed(){return Math.hypot(this.vx,this.vz)}
 get yaw(){return angle(this.heading-this.roadAngle)}
}
export class Race {
 weatherGrip=1
 wetness=0
 base:Surface='dry';edge:Surface='gravel';driftAssist=.7
 handling=0;assist=true;sensitivity=1
 cars:Driver[];time=0;length:number;mode:number;road:Road
 goal=24;stage=0
 constructor(track:Path,mode:number,model:number,levels:number[]=[],stage=0){
 this.base=track.site===3?'concrete':'dry'
 this.edge=shoulders[track.site??2]
 this.stage=stage;this.goal=[24,8,Infinity,24,5,8,1,stage===14?24:8][mode]
 this.road=new Road(track);this.length=track.length;this.mode=mode
 this.cars=Array.from({length:[6,1,1,6,6,1,2,stage===14?6:2][mode]},(_,i)=>{
 const c=new Driver(i,i?mode===7&&i===1?rivalCar(stage):(i+model)%names.length:model)
 if(!i){c.stats=tuneCar(model,levels);c.tank=c.stats[4];c.build=setup(model,levels);c.traction=c.build.traction}
 if(mode===7&&i===1){c.stats=tuneCar(c.model,[0,1,2,3,4].map(()=>Math.floor(stage/5)));c.tank=c.stats[4]}
 const slot=mode===6||mode===7&&stage<14?0:[0,3,4,7].includes(mode)?[4,1,2,3,0,5][i]:0
 c.safe=c.d=-Math.floor(slot/2)*7.4-(slot%2)*1.8
 this.place(c,c.d,i%2?3:-3)
 return c
 })
 }
 place(c:Driver,d:number,x:number){
 c.cancelSlide();c.lockout=c.lastDrift=0
 const p=this.road.sample(d,x)
 c.X=p.x;c.Z=p.z;c.heading=c.roadAngle=p.heading;c.d=d;c.x=x
 c.travel.fill(0);c.spring.fill(0);c.rate.fill(0);c.surface=this.base;c.grip=1
 c.hitSide=c.heave=c.off=c.duration=c.chain=c.pedal=0;c.combo=1;c.rpm=900
 c.rearSlip=c.boostFX=c.driftFX=c.delta=c.input=c.pass=c.side=c.latAccel=c.throttle=c.accel=0;c.lane=x;c.boosting=c.sliding=c.braking=false
 c.cool=c.pop=c.curb=c.contact=c.impact=c.shift=0;c.gear=1;c.prevX=c.X;c.prevZ=c.Z;c.prevD=d;c.prevHeading=c.heading;c.reverseWait=c.loose=c.pitch=c.roll=c.rollRate=c.pitchRate=0
 c.v=c.vx=c.vz=c.wheel=c.omega=c.slip=c.stuck=0
 }
 recover(c:Driver){
 const d=Math.min(c.safe,c.d,c.gates*this.length/8+this.length/8-.5)
 const lane=[0,-3,3,-5,5].find(x=>this.cars.every(o=>o===c||Math.abs(o.d-d)>6||Math.abs(o.x-x)>2.4))??0
 this.place(c,d,lane)
 }
 order(){
 // Two drivers can cross during the same physics step. Compare the portion
 // of the step each drove before the line, without changing recorded times.
 const crossing=(c:Driver)=>(this.length*this.goal/8-c.prevD)/Math.max(.000001,c.d-c.prevD)
 return [...this.cars].sort((a,b)=>a.finish&&b.finish?a.finish-b.finish||crossing(a)-crossing(b):a.finish?-1:b.finish?1:b.d-a.d)
 }
 pilot(c:Driver,difficulty:number):Input{
 if(c.id&&this.time<c.reverseUntil)return {gas:-1,turn:Math.sign(c.yaw),brake:false,nitro:false}
 if(this.mode===6)return {gas:1,turn:0,brake:false,nitro:c.v>16}
 if(this.mode===7)difficulty=.15+this.stage*.15
 const v=c.speed,look=7+v*.31
 let front:Driver|undefined
 for(const o of this.cars)if(o!==c&&!o.finish&&o.d>c.d&&o.d-c.d<15+v*.34&&Math.abs(o.x-c.x)<2.55&&(!front||o.d<front.d))front=o
 const aggression=[1,.99,.935,.965,1,.98][c.id]
 const bendAhead=angle(this.road.sample(c.d+look+12).heading-this.road.sample(c.d+look-8).heading)
 let desired=clamp(bendAhead*5,-2,2)+Math.sin(c.id*4.5)*1.15
 if(front&&c.pass<=this.time){
 const side=[-3.5,3.5].filter(x=>Math.abs(front!.x-x)>2.6&&!this.cars.some(o=>o!==c&&Math.abs(o.x-x)<2.3&&Math.abs(o.d-c.d)<8))
 if(side.length){c.lane=side.sort((a,b)=>Math.abs(a-c.x)-Math.abs(b-c.x))[0];c.pass=this.time+1.1}
 }
 if(c.pass<this.time)c.lane+=(desired-c.lane)*.024
 const lane=c.lane
 const aim=this.road.sample(c.d+look,lane)
 const err=angle(Math.atan2(c.X-aim.x,aim.z-c.Z)-c.heading)
 let limit=c.stats[0]*(.83+.102*difficulty)*aggression
 for(let i=0;i<=120;i+=10){
 const a=this.road.sample(c.d+i-6),b=this.road.sample(c.d+i+6)
 const bend=Math.abs(angle(b.heading-a.heading))/12
 limit=Math.min(limit,Math.sqrt((14+difficulty*3.35)*aggression*Math.sqrt(this.weatherGrip*c.grip*chassis[c.model].grip)/Math.max(.0001,bend)+Math.max(0,i-8)*39*this.weatherGrip))
 }
 if(front&&front.d-c.d<8&&Math.abs(front.x-c.x)<2.2&&v>front.speed)limit=Math.min(limit,front.speed+Math.max(0,front.d-c.d-5))
 const turn=clamp(2*Math.sin(err)*Math.max(1,v*v/19)/look,-1,1)
 return {turn:clamp(turn*(v<9?5:1)+err*.55,-1,1),gas:clamp((limit-v)/4,-1,1),brake:false,nitro:!front&&limit>60&&v>53&&Math.abs(err)<.06}
 }
 // Sample the same 0.55 m kerbs and 14 m pavement as the road mesh.
 // Tyre positions follow the road. Sprung corner masses lag in compression and rebound.
 contactPatch(c:Driver,h:number){
 const yaw=c.yaw,co=Math.cos(yaw),si=Math.sin(yaw)
 const road=surfaces[this.base],edge=surfaces[this.edge]
 let dirt=0,curb=0
 for(let i=0;i<4;i++){
 const x=i%2?-.92:.92,z=i<2?1.36+fit[c.model][0]:-1.37-fit[c.model][1]
 const a=Math.abs(c.x-x*co+z*si),d=c.d+z*co+x*si
 const outside=clamp((a-7.34)/.38,0,1)
 const kerb=clamp((.355-Math.abs(a-7.24))/.158,0,1)
 const rough=road.rough+(edge.rough-road.rough)*outside
 const height=kerb*(.046+.003*Math.sin(d*3))-.02*outside+rough*(.6*Math.sin(2.9*d+x)+.4*Math.sin(6.3*d-x))
 c.travel[i]=height
 const f=18*c.build.spring,err=height-c.spring[i]
 c.rate[i]+=h*(f*f*err-(err>0?1.42:1.69)*f*c.rate[i])
 c.spring[i]+=h*c.rate[i]
 dirt+=outside*.25;curb=Math.max(curb,kerb)
 }
 const s=c.spring
 c.heave=(s[0]+s[1]+s[2]+s[3])*.25
 c.curb=curb;c.off=dirt
 c.surface=dirt>.12?this.edge:curb>.6?'concrete':this.base
 const grip=road.grip+(edge.grip-road.grip)*dirt
 c.grip=grip-.046*curb-Math.min(.06,Math.max(0,Math.abs(c.rate[0]+c.rate[1]-c.rate[2]-c.rate[3])-.09)*.03)
 return road.drag+(edge.drag-road.drag)*dirt
 }
 // Integrate longitudinal traction and lateral tyre forces in the body frame.
 // Heading is driven solely by steering, yaw inertia and physical impacts.
 integrate(c:Driver,h:number,u:Input){
 const [top,acc,handling,brakes,capacity]=c.stats
 const sin=Math.sin(c.heading),cos=Math.cos(c.heading)
 const f=-sin*c.vx+cos*c.vz,l=-cos*c.vx-sin*c.vz,v=Math.abs(f)
 const cfg=tune,wb=cfg.front+cfg.rear
 c.prevX=c.X;c.prevZ=c.Z;c.prevHeading=c.heading;c.prevD=c.d
 const rolling=this.contactPatch(c,h),grip=c.grip*this.weatherGrip,car=chassis[c.model]
 const aid=c.id?1:clamp(this.driftAssist,0,1)
 const requested=clamp(u.turn,-1,1)
 c.input=requested
 const profile=c.id?0:this.handling
 const assisted=c.id!==0||this.assist
 const arcade=profile===0
 const response=(!requested||requested*c.wheel<0?cfg.steerOut:cfg.steerIn)*car.response*(arcade?2.06:profile===1?1.25:.92)
 c.wheel+=(requested-c.wheel)*(1-Math.exp(-h*response))
 const range=(arcade?.60:.56)*Math.sqrt(handling)/(1+(arcade?.0041:profile===1?.0058:.0065)*v*v)
 c.delta=clamp(c.wheel*range*(c.id?1:this.sensitivity),-.67,.67)
 c.lockout=Math.max(0,c.lockout-h)
 c.water=Math.max(this.base==='wet'?1:0,this.wetness)
 // Break rear traction on turn-in. Throttle can carry an established slide
 // after the handbrake is released. Countersteering progressively hooks up.
 const speedGate=clamp((f-6)/4,0,1)
 const steer=Math.abs(c.wheel),counter=clamp(c.wheel*c.slip*5,0,1)
 const drift=u.brake&&f>6&&!c.lockout
 const carry=c.sliding&&!c.id?clamp(u.gas,0,1)*clamp(steer*2,0,1)*(.68+.12*c.water)*(1-counter):0
 const demand=speedGate*(drift?Math.min(1,.29+.9*steer+Math.abs(c.slip))*(1-.32*counter):carry)
 const responseRate=(demand>c.loose?11*car.response:(4+aid*3+counter*5)/car.release)*(1380/car.mass)**.32
 c.loose+=(demand-c.loose)*(1-Math.exp(-h*responseRate))
 const stop=u.gas<0&&f>=0&&c.reverseWait<cfg.reverseDelay
 c.reverseWait=u.gas<0&&v<.15?c.reverseWait+h:0
 c.braking=u.brake||stop||u.gas*f<0
 c.boosting=u.nitro&&f>6&&c.tank>0&&u.gas>=0&&!stop
 c.boostFX+=((c.boosting?1:0)-c.boostFX)*(1-Math.exp(-h*(c.boosting?15:8)))
 c.tank=clamp(c.tank+h*(c.boosting?-1:u.nitro?0:c.sliding?.68:.15),0,capacity)
 const ratios=cfg.gearSpeeds
 c.shift=Math.max(0,c.shift-h)
 if(!c.shift){
 const g=c.gear
 if(v>ratios[g]&&g<8)c.gear++
 else if(g>1&&v<ratios[g-1]*.82)c.gear--
 if(c.gear!==g){c.shift=c.build.shiftTime;if(c.rpm>4000)c.pop=.112}
 }
 const redline=redlines[c.model]
 const idle=900+8*c.model+23*Math.sin(this.time*11+c.model)
 const targetRPM=clamp(idle+v/ratios[c.gear]*(redline-1100),850,redline)
 c.rpm+=(targetRPM-c.rpm)*(1-Math.exp(-h*(c.shift?22:46)))
 const draft=this.cars.some(o=>o!==c&&!o.finish&&o.d>c.d+4&&o.d<c.d+17&&Math.abs(o.x-c.x)<1.6)
 const torque=c.build.power/c.build.weight*(1-.255*clamp((v-22)/18,0,1))*cfg.acceleration*(acc/16)**.65*(.92+.13*Math.sin(c.rpm/2530))*(1-.39*Math.sin(Math.PI*c.shift/c.build.shiftTime))
 const decel=this.weatherGrip*cfg.braking*brakes/29*(1-.075*Math.abs(c.wheel))
 const braking=stop||u.gas*f<0
 c.pedal+=((braking?Math.abs(u.gas):0)-c.pedal)*(1-Math.exp(-h*24))
 const thrust=braking?Math.sign(u.gas)*decel*c.pedal:u.gas<0?4*u.gas:u.gas*(1-.13*c.loose)*torque
 const boost=c.boostFX*car.boost*(braking||f<1?0:clamp((top+20-v)/6,0,1)*(1-.24*c.loose))
 let drive=(thrust+boost)*grip
 drive-=f*(.009+v*.00094*c.build.drag*(draft?.76:1)+rolling+(!u.gas?.021+.032/c.gear:0)+(u.brake?.12:0)+.0027*Math.abs(c.latAccel))
 if(f>top)drive-=Math.min(16,(f-top)*2.6)*(1-c.boostFX)
 if((stop||u.gas*f<0)&&f*(f+drive*h)<=0||!u.gas&&v<.18)drive=-f/h
 c.throttle=clamp(u.gas,0,1);c.accel=drive
 // Axle slip forces with load transfer and combined braking/cornering limits.
 const load=clamp(cfg.rear/wb-drive*.32/(wb*9.81),.42,.68)
 const limit=car.grip*(1+c.build.aero*clamp((v/top)**2,0,1))*c.traction*(arcade?23.5:profile===1?cfg.lateralLimit:14.7)*grip*Math.sqrt(handling)*Math.sqrt(1-.32*Math.min(1,(drive/decel)**2))
 const ref=Math.max(v,5)
 const frontSlip=c.delta*clamp(f/5,-1,1)-Math.atan2(l+c.omega*cfg.front,ref)
 const rearSlip=-Math.atan2(l-c.omega*cfg.rear,ref)
 const breakaway=clamp(car.release*c.loose*(1+.09*c.water),0,1.18)
 const capF=limit*load,capR=limit*(1-load)*(1-.53*breakaway)
 const front=capF*Math.tanh(cfg.stiffnessF*frontSlip/(cfg.mass*capF))
 const rear=capR*Math.tanh(cfg.stiffnessR*(1-.89*Math.min(1,breakaway))*rearSlip/(cfg.mass*capR))
 const blend=clamp((f-4)/7,0,1),mix=blend*blend*(3-2*blend)
 const yawAccel=(cfg.front*front-cfg.rear*rear)*cfg.mass*car.response/cfg.inertia
 const slip=Math.atan2(l,ref)
 const stability=clamp((Math.abs(slip)-.11)/.23,0,1)
 const restoring=slip*stability*(19+4*aid-(14+aid)*c.loose)
 const dynam=c.omega+h*(yawAccel+restoring-c.omega*(.85+stability*3))
 const crawl=c.omega+(f*Math.tan(c.delta)/wb-c.omega)*(1-Math.exp(-16*h))
 c.omega=clamp(crawl*(1-mix)+dynam*mix,-1.85,1.85)
 // Blend a bounded turn-rate demand into the physical response. No path or road angle input.
 const help=assisted?mix*(1-c.loose)*(arcade?.86:profile===1?.42:.16):0
 const yaw=clamp(f*Math.tan(c.delta)/wb,-limit/Math.max(1,v),limit/Math.max(1,v))
 c.omega+=(yaw-c.omega)*help*(1-Math.exp(-h*22))
 if((assisted||aid>0&&c.loose>.01)&&f>6){
 // Limit excess spin and restore grip progressively as the handbrake comes off.
 const excess=clamp((Math.abs(slip)-.075-(.303-.107*aid)*breakaway)/.22,0,1)
 c.omega+=(slip*2.7-c.omega)*excess*(1-Math.exp(-h*(9+6*aid)))
 }
 const lateral=(front+rear)*mix+(1-mix)*clamp(-l*18,-limit,limit)
 const force=lateral+help*(clamp(f*c.omega-l*15,-limit,limit)-lateral)
 c.grip=grip;c.side=l;c.latAccel=force
 const forward=clamp(f+drive*h,-13,top+20)
 c.vx=-sin*forward-cos*(l+force*h);c.vz=cos*forward-sin*(l+force*h)
 c.heading=angle(c.heading+c.omega*h)
 c.X+=c.vx*h;c.Z+=c.vz*h;c.distance+=c.speed*h;c.v=forward
 const k=c.build.spring
 c.rollRate+=h*(190*k*k*(clamp(-force*(.0024+.00065*c.driftFX)/k,-.066,.066)-c.roll)-23*k*c.rollRate)
 c.pitchRate+=h*(165*k*k*(clamp(drive*.0045/k,-.059,.042)-c.pitch)-22*k*c.pitchRate)
 c.roll+=c.rollRate*h;c.pitch+=c.pitchRate*h
 c.rearSlip=Math.abs(rearSlip);c.slip=slip
 const degrees=Math.abs(slip)*180/Math.PI
 const valid=f>7&&degrees<48&&c.off<.15&&!c.contact&&!c.impact&&!c.lockout&&Math.cos(c.yaw)>.12
 const lost=valid&&degrees>(c.sliding?5:7.5)&&c.rearSlip>(c.sliding?.075:.115)&&Math.abs(l)>1.25
 c.entry=lost&&(c.sliding||c.loose>.12||degrees>16&&Math.abs(c.omega)>.28)?c.entry+h:0
 c.sliding=c.entry>=.05
 c.driftFX+=(c.squeal-c.driftFX)*(1-Math.exp(-h*(c.sliding?14:8)))
 if(c.sliding){
 c.duration+=h;c.chain=.32
 const quality=clamp((degrees-5)/23,0,1)*clamp(c.rearSlip/.29,0,1)
 c.combo=Math.min(4,c.combo+h*(.26+.51*quality))
 const points=h*Math.min(Math.abs(l),v*.61)*c.combo*(2.3+quality+Math.min(.7,c.duration*.3))
 c.chainPoints+=points;c.drift+=points
 }else{
 if(c.duration)c.lastDrift=c.duration
 c.duration=0;c.chain=valid?Math.max(0,c.chain-h):0
 if(!c.chain){c.combo=1;c.chainPoints=0}
 }
 }
 wall(c:Driver){
 this.road.project(c)
 const limit=9.96-1.14*Math.abs(Math.cos(c.yaw))-2.36*Math.abs(Math.sin(c.yaw))
 if(Math.abs(c.x)<=limit)return
 const s=Math.sign(c.x),nx=-Math.cos(c.roadAngle)*s,nz=-Math.sin(c.roadAngle)*s
 const penetration=Math.abs(c.x)-limit
 c.X-=nx*penetration;c.Z-=nz*penetration;c.x=s*limit
 const speed=c.vx*nx+c.vz*nz
 if(speed>0){
 const fresh=c.contact<=0
 const bounce=fresh&&speed>2?.105:0
 const friction=Math.min(.15,speed*.004+(fresh?0:.0011))
 c.vx=(c.vx-(1+bounce)*nx*speed)*(1-friction)
 c.vz=(c.vz-(1+bounce)*nz*speed)*(1-friction)
 if(fresh&&speed>2){c.omega=c.omega*.36-s*Math.min(.34,speed*.017)*Math.sign(c.v)}
 const extent=9.96-limit
 const along=1.14*Math.sign(s*Math.sin(c.yaw))*Math.cos(c.yaw)-s*1.04*Math.sin(c.yaw)
 c.hx=c.X+nx*extent-along*Math.sin(c.roadAngle)
 c.hz=c.Z+nz*extent+along*Math.cos(c.roadAngle)
 if(!fresh&&Math.abs(c.yaw)<1.54&&c.yaw*s>0){
 // Wall reaction straightens the nose during sustained rubbing.
 c.omega+=clamp(-c.yaw*.84-c.omega,-.09,.09)
 }
 if(fresh&&speed>.65)c.strike('wall',speed,c.hx,c.hz)
 c.contact=.08;c.cancelSlide()
 }
 }
 collide(a:Driver,b:Driver){
 if(a.finish||b.finish||Math.abs(a.X-b.X)>5||Math.abs(a.Z-b.Z)>5)return
 // Three contact circles per chassis. Impulses act along contact normals.
 for(const i of [-1.18,0,1.18])for(const j of [-1.18,0,1.18]){
 const dx=a.X-b.X-i*Math.sin(a.heading)+j*Math.sin(b.heading)
 const dz=a.Z-b.Z+i*Math.cos(a.heading)-j*Math.cos(b.heading)
 const r=Math.hypot(dx,dz)
 if(r>=2.19)continue
 const x=r>.00001?dx/r:Math.cos(a.heading),z=r>.00001?dz/r:Math.sin(a.heading)
 const ma=a.build.mass,mb=b.build.mass
 const p=(2.19-r)/(ma+mb)
 a.X+=p*mb*x;a.Z+=p*mb*z;b.X-=p*ma*x;b.Z-=p*ma*z
 const speed=(b.vx-a.vx)*x+(b.vz-a.vz)*z
 if(speed<=0)continue
 const impulse=speed*1.12/(ma+mb)
 const fa=impulse*mb,fb=impulse*ma
 a.vx+=fa*x;a.vz+=fa*z;b.vx-=fb*x;b.vz-=fb*z
 a.omega=clamp(a.omega-i*fa*.028*(Math.cos(a.heading)*x+Math.sin(a.heading)*z),-1.25,1.25)
 b.omega=clamp(b.omega+j*fb*.028*(Math.cos(b.heading)*x+Math.sin(b.heading)*z),-1.25,1.25)
 if(speed>.65){
 const hx=a.X-i*Math.sin(a.heading)-x*1.095,hz=a.Z+i*Math.cos(a.heading)-z*1.095
 const kind=Math.abs(x*Math.cos(a.heading)+z*Math.sin(a.heading))>.65?'side':'bumper'
 a.strike(kind,speed,hx,hz);b.strike(kind,speed,hx,hz)
 }
 }
 }
 step(h:number,input:Input,difficulty:number){
 this.time+=h
 for(const c of this.cars)if(!c.finish){
 c.cool-=h;c.pop=Math.max(0,c.pop-h)

 c.contact=Math.max(0,c.contact-h);c.impact=Math.max(0,c.impact-h)
 this.integrate(c,h,c.id?this.pilot(c,difficulty):input)
 }
 for(const a of this.cars)for(const b of this.cars)if(a.id<b.id)this.collide(a,b)
 for(const c of this.cars)if(!c.finish){
 this.wall(c)
 c.v=-Math.sin(c.heading)*c.vx+Math.cos(c.heading)*c.vz
 if(c.impact>0)c.rpm=Math.min(c.rpm,950+Math.abs(c.v)/tune.gearSpeeds[c.gear]*(redlines[c.model]-950))
 if(this.road.open&&c.d < -10)this.place(c,0,c.id?3:-3)
 if(Math.abs(c.x)<5.5&&Math.abs(c.yaw)<.42&&c.v>0)c.safe=c.d
 if(!c.id){
 // A stationary car pointing into a barrier cannot steer at zero wheel speed.
 // Release it in its own lane after sustained throttle, never advance a gate.
 c.stuck=c.contact>0&&c.speed<1.2&&input.gas>.7&&Math.abs(c.yaw)>1.26?c.stuck+h:0
 if(c.stuck>1.6)this.recover(c)
 }
 if(c.id){
 c.stuck=c.speed<4||Math.abs(c.yaw)>1.3||Math.abs(c.x)>8?c.stuck+h:0
 if(c.stuck>4.5){this.recover(c);c.reverseUntil=0}
 else if(c.stuck>1.55&&c.speed<6&&c.reverseUntil<this.time){c.reverseUntil=this.time+1.25}
 }
 const sector=Math.floor(c.d/10)
 if(sector>=0&&sector>=c.splits.length)c.splits[sector]=this.time
 if(c.d>=(c.gates+1)*this.length/8){
 c.gates++
 if(c.gates===this.goal&&c.gates%8){c.best=this.time;c.finish=this.time}
 if(c.gates%8===0){
 c.best=Math.min(c.best,this.time-c.last);c.last=this.time
 if(c.gates===this.goal)c.finish=this.time
 }
 }
 }
 }
}
