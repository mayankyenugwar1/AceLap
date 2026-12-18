import {tune} from './tuning.ts'
export const names=['Ace R1','Phantom GT','Vortex X','Nightblade','Apex RS','Vector 36','Ironvale V8','Solace GT','Vortex SVX','Bavarian M46 GTR','Falcon 992 RS']
export const tracks=['Neon District','Desert Velocity','Alpine Rush','Foundry Mile','Marina Link','Crown Raceway','Glass Quarter']
export const modes=['Quick Race','Time Trial','Free Drive','Championship','Sprint','Drift challenge','Drag strip','The Apex List']
export const paints=['#ed2247','#04dcff','#ffac19','#925bff','#eaeffc','#61ff99','#274daa','#4a505a','#145342']
// speed, acceleration, steering, brakes, boost capacity, price
export const specs=[[67,16,1,29,4,0],[79,14,.91,31,4,600],[72,22,1.04,32,5,1000],[70,18,1.25,27,6,1300],[80,21,1.12,36,7,2000],[74,19,1.16,32,5,1600],[83,23,.945,33,5,2100],[86,21,1.08,37,6,2650],[89,23,1.05,36,5,0],[78,21,1.23,34,7,0],[84,24,1.29,39,6,0]]
export const redlines=[7500,7300,8100,7750,8700,7800,6750,7550,8800,8150,9000]
export const rivals=['Reed','Echo','Nila','Dax','Iris','Juno','Kade','Ember','Milan','Sora','Reva','Jett','Mira','Axel','Vale']
export const rivalCar=(stage:number)=>[0,1,5,2,3,4,1,5,6,2,7,3,6,4,7][stage]
export const stages=[3,0,1,2,4,5,6,3,1,4,0,2,5,6,3]
export function tuneCar(id:number,l:number[]=[]){
 return specs[id].map((v,i)=>i===5?v:v*(1+(l[i]||0)*[.043,.105,.057,.085,.18][i]))
}
export const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
export type Input={gas:number,turn:number,brake:boolean,nitro:boolean}
type Path={open?:boolean,length:number,pos:(s:number,x?:number)=>{x:number,z:number}}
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
 stats:number[];traction=1;splits:number[]=[];reverseUntil=0;id:number;model:number;tank:number
 X=0;Z=0;vx=0;vz=0;heading=0;omega=0;roadAngle=0
 event=0;kind='';force=0;hx=0;hz=0;cool=0;pop=0;curb=0
 strike(kind:string,force:number,x:number,z:number){
 if(this.cool>0&&force<this.force*1.7)return
 this.cool=.19;this.kind=kind;this.force=force;this.hx=x;this.hz=z;this.event++
 if(force>2){
 this.impact=Math.min(.32,.075+force*.017)
 this.chain=0;this.combo=1
 this.rollRate+=clamp(((x-this.X)*Math.cos(this.heading)+(z-this.Z)*Math.sin(this.heading))*force*.043,-.83,.83)
 this.pitchRate+=clamp(((z-this.Z)*Math.cos(this.heading)-(x-this.X)*Math.sin(this.heading))*force*.02,-.58,.58)
 }
 }
 rearSlip=0;boostFX=0;driftFX=0
 get squeal(){
  const loss=Math.max(Math.abs(this.slip)-.122,this.rearSlip-.145)
  return clamp((this.speed-5)/11,0,1)*clamp(loss*5.7,0,1)
 }
 get scrub(){return this.braking?clamp((-this.accel-5)/5,0,1)*clamp((this.speed-4)/13,0,1):0}
 x=0;d=0;v=0;safe=0;wheel=0;slip=0;roll=0;pitch=0
 finish=0;gates=0;last=0;best=Infinity;drift=0;boosting=false;sliding=false;impact=0
 prevX=0;prevZ=0;prevD=0;prevHeading=0;input=0;delta=0;loose=0;reverseWait=0;accel=0;grip=1;side=0;latAccel=0;rollRate=0;pitchRate=0;contact=0
 lane=0;pass=0;gear=1;rpm=900;shift=0;braking=false;combo=1;chain=0;stuck=0;distance=0
 constructor(i:number,m:number){this.id=i;this.model=m;this.stats=specs[m];this.tank=specs[m][4]}
 get laps(){return Math.floor(this.gates/8)}
 get speed(){return Math.hypot(this.vx,this.vz)}
 get yaw(){return angle(this.heading-this.roadAngle)}
}
export class Race {
 handling=0;assist=true;sensitivity=1
 cars:Driver[];time=0;length:number;mode:number;road:Road
 goal=24;stage=0
 constructor(track:Path,mode:number,model:number,levels:number[]=[],stage=0){
 this.stage=stage;this.goal=[24,8,Infinity,24,5,8,1,stage===14?24:8][mode]
 this.road=new Road(track);this.length=track.length;this.mode=mode
 this.cars=Array.from({length:[6,1,1,6,6,1,2,stage===14?6:2][mode]},(_,i)=>{
 const c=new Driver(i,i?mode===7&&i===1?rivalCar(stage):(i+model)%names.length:model)
 if(!i){c.stats=tuneCar(model,levels);c.tank=c.stats[4];c.traction=1+(levels[5]||0)*.047}
 if(mode===7&&i===1){c.stats=tuneCar(c.model,[0,1,2,3,4].map(()=>Math.floor(stage/5)));c.tank=c.stats[4]}
 const slot=mode===6||mode===7&&stage<14?0:[0,3,4,7].includes(mode)?[4,1,2,3,0,5][i]:0
 c.safe=c.d=-Math.floor(slot/2)*7.4-(slot%2)*1.8
 this.place(c,c.d,i%2?3:-3)
 return c
 })
 }
 place(c:Driver,d:number,x:number){
 const p=this.road.sample(d,x)
 c.X=p.x;c.Z=p.z;c.heading=c.roadAngle=p.heading;c.d=d;c.x=x
 c.rearSlip=c.boostFX=c.driftFX=c.delta=c.input=c.pass=c.side=c.latAccel=c.accel=0;c.lane=x;c.boosting=c.sliding=c.braking=false
 c.cool=c.pop=c.curb=c.contact=c.impact=c.shift=0;c.gear=1;c.prevX=c.X;c.prevZ=c.Z;c.prevD=d;c.prevHeading=c.heading;c.reverseWait=c.loose=c.pitch=c.roll=c.rollRate=c.pitchRate=0
 c.v=c.vx=c.vz=c.wheel=c.omega=c.slip=c.stuck=0
 }
 recover(c:Driver){
 const d=Math.min(c.safe,c.d,c.gates*this.length/8+this.length/8-.5)
 const lane=[0,-3,3,-5,5].find(x=>this.cars.every(o=>o===c||Math.abs(o.d-d)>6||Math.abs(o.x-x)>2.4))??0
 this.place(c,d,lane)
 }
 order(){return [...this.cars].sort((a,b)=>a.finish&&b.finish?a.finish-b.finish:a.finish?-1:b.finish?1:b.d-a.d)}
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
 limit=Math.min(limit,Math.sqrt((14+difficulty*3.35)*aggression/Math.max(.0001,bend)+Math.max(0,i-8)*39))
 }
 if(front&&front.d-c.d<8&&Math.abs(front.x-c.x)<2.2&&v>front.speed)limit=Math.min(limit,front.speed+Math.max(0,front.d-c.d-5))
 const turn=clamp(2*Math.sin(err)*Math.max(1,v*v/19)/look,-1,1)
 return {turn:clamp(turn*(v<9?5:1)+err*.55,-1,1),gas:clamp((limit-v)/4,-1,1),brake:false,nitro:!front&&limit>60&&v>53&&Math.abs(err)<.06}
 }
 // Integrate longitudinal traction and lateral tyre forces in the body frame.
 // Heading is driven solely by steering, yaw inertia and physical impacts.
 integrate(c:Driver,h:number,u:Input){
 const [top,acc,handling,brakes,capacity]=c.stats
 const sin=Math.sin(c.heading),cos=Math.cos(c.heading)
 const f=-sin*c.vx+cos*c.vz,l=-cos*c.vx-sin*c.vz,v=Math.abs(f)
 const cfg=tune,wb=cfg.front+cfg.rear
 c.prevX=c.X;c.prevZ=c.Z;c.prevHeading=c.heading;c.prevD=c.d
 const shoulder=clamp((Math.abs(c.x)-7.1)/1.5,0,1),grip=1-.32*shoulder
 const requested=clamp(u.turn,-1,1)
 c.input=requested
 const profile=c.id?0:this.handling
 const assisted=c.id!==0||this.assist
 const arcade=profile===0
 const response=(!requested||requested*c.wheel<0?cfg.steerOut:cfg.steerIn)*(arcade?1.85:profile===1?1:.75)
 c.wheel+=(requested-c.wheel)*(1-Math.exp(-h*response))
 const range=(arcade?.60:.56)*Math.sqrt(handling)/(1+(arcade?.0041:profile===1?.0058:.0065)*v*v)
 c.delta=c.wheel*range*(c.id?1:this.sensitivity)
 const drift=u.brake&&f>6
 c.loose+=((drift?clamp((f-6)/3,0,1):0)-c.loose)*(1-Math.exp(-h*(drift?9:10)))
 const stop=u.gas<0&&f>=0&&c.reverseWait<cfg.reverseDelay
 c.reverseWait=u.gas<0&&v<.15?c.reverseWait+h:0
 c.braking=u.brake||stop||u.gas*f<0
 c.boosting=u.nitro&&f>6&&c.tank>.01&&u.gas>=0&&!stop
 c.boostFX+=((c.boosting?1:0)-c.boostFX)*(1-Math.exp(-h*(c.boosting?15:8)))
 c.tank=clamp(c.tank+h*(c.boosting?-1:u.nitro?0:c.sliding?.68:.15),0,capacity)
 const ratios=cfg.gearSpeeds
 c.shift=Math.max(0,c.shift-h)
 if(!c.shift){
 const g=c.gear
 if(v>ratios[g]&&g<8)c.gear++
 else if(g>1&&v<ratios[g-1]*.82)c.gear--
 if(c.gear!==g){c.shift=.095;if(c.rpm>4000)c.pop=.112}
 }
 const redline=redlines[c.model]
 const idle=900+8*c.model+23*Math.sin(this.time*11+c.model)
 c.rpm=clamp(idle+v/ratios[c.gear]*(redline-1100),850,redline)
 const draft=this.cars.some(o=>o!==c&&!o.finish&&o.d>c.d+4&&o.d<c.d+17&&Math.abs(o.x-c.x)<1.6)
 const torque=(1-.255*clamp((v-22)/18,0,1))*cfg.acceleration*(acc/16)**.65*(.92+.13*Math.sin(c.rpm/2530))*(c.shift?.62:1)
 const decel=cfg.braking*brakes/29*(1-.075*Math.abs(c.wheel))
 let drive=(u.gas>0?u.gas*(1-.14*c.loose):u.gas)*(stop||u.gas*f<0?decel:u.gas<0?4:torque)*grip+(c.boosting?10:0)
 drive-=f*(.009+v*.00094*(draft?.76:1)+shoulder*.083+(!u.gas?.026:0)+(u.brake?.17:0))
 if(f>top&&!c.boosting)drive-=Math.min(14,(f-top)*3)
 if((stop||u.gas*f<0)&&f*(f+drive*h)<=0||!u.gas&&v<.18)drive=-f/h
 c.accel=drive
 // Axle slip forces with load transfer and combined braking/cornering limits.
 const load=clamp(cfg.rear/wb-drive*.32/(wb*9.81),.42,.68)
 const limit=c.traction*(arcade?23.5:profile===1?cfg.lateralLimit:14.7)*grip*Math.sqrt(handling)*Math.sqrt(1-.32*Math.min(1,(drive/decel)**2))
 const ref=Math.max(v,5)
 const frontSlip=c.delta*clamp(f/5,-1,1)-Math.atan2(l+c.omega*cfg.front,ref)
 const rearSlip=-Math.atan2(l-c.omega*cfg.rear,ref)
 const capF=limit*load,capR=limit*(1-load)*(1-.52*c.loose)
 const front=capF*Math.tanh(cfg.stiffnessF*frontSlip/(cfg.mass*capF))
 const rear=capR*Math.tanh(cfg.stiffnessR*(1-.88*c.loose)*rearSlip/(cfg.mass*capR))
 const blend=clamp((f-4)/7,0,1),mix=blend*blend*(3-2*blend)
 const yawAccel=c.loose*c.wheel*(c.model===3?2.8:1.85)+(cfg.front*front-cfg.rear*rear)*cfg.mass/cfg.inertia
 const slip=Math.atan2(l,ref)
 const stability=clamp((Math.abs(slip)-.11)/.23,0,1)
 const restoring=slip*stability*(21-13*c.loose)
 const dynam=c.omega+h*(yawAccel+restoring-c.omega*(.85+stability*3))
 const crawl=c.omega+(f*Math.tan(c.delta)/wb-c.omega)*(1-Math.exp(-16*h))
 c.omega=clamp(crawl*(1-mix)+dynam*mix,-1.85,1.85)
 // Blend a bounded turn-rate demand into the physical response. No path or road angle input.
 const help=assisted?mix*(1-c.loose)*(arcade?.86:profile===1?.42:.16):0
 const yaw=clamp(f*Math.tan(c.delta)/wb,-limit/Math.max(1,v),limit/Math.max(1,v))
 c.omega+=(yaw-c.omega)*help*(1-Math.exp(-h*22))
 if(assisted&&f>6){
 // Limit excess spin and restore grip progressively as the handbrake comes off.
 const excess=clamp((Math.abs(slip)-.065-.21*c.loose)/.22,0,1)
 c.omega+=(slip*2.7-c.omega)*excess*(1-Math.exp(-h*13))
 }
 const lateral=(front+rear)*mix+(1-mix)*clamp(-l*18,-limit,limit)
 const force=lateral+help*(clamp(f*c.omega-l*15,-limit,limit)-lateral)
 c.grip=grip;c.side=l;c.latAccel=force
 const forward=clamp(f+drive*h,-13,top+20)
 c.vx=-sin*forward-cos*(l+force*h);c.vz=cos*forward-sin*(l+force*h)
 c.heading=angle(c.heading+c.omega*h)
 c.X+=c.vx*h;c.Z+=c.vz*h;c.distance+=c.speed*h;c.v=forward
 c.rollRate+=h*(190*(clamp(-force*.0024,-.063,.063)-c.roll)-23*c.rollRate)
 c.pitchRate+=h*(165*(clamp(drive*.0045,-.059,.042)-c.pitch)-22*c.pitchRate)
 c.roll+=c.rollRate*h;c.pitch+=c.pitchRate*h
 c.rearSlip=Math.abs(rearSlip);c.slip=slip;c.sliding=Math.abs(slip)>.16&&f>7&&shoulder<.15&&c.loose>.05
 c.driftFX+=(c.squeal-c.driftFX)*(1-Math.exp(-h*12))
 if(c.sliding){c.chain=.75;c.combo=Math.min(4,c.combo+h*.45);c.drift+=h*v*Math.abs(c.slip)*c.combo*3}
 else if((c.chain-=h)<0)c.combo=1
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
 const friction=Math.min(.12,speed*.0035)
 c.vx=(c.vx-(1+bounce)*nx*speed)*(1-friction)
 c.vz=(c.vz-(1+bounce)*nz*speed)*(1-friction)
 if(fresh&&speed>2){c.omega=c.omega*.36-s*Math.min(.34,speed*.017)*Math.sign(c.v)}
 const extent=9.96-limit
 const along=1.14*Math.sign(s*Math.sin(c.yaw))*Math.cos(c.yaw)-s*1.04*Math.sin(c.yaw)
 c.hx=c.X+nx*extent-along*Math.sin(c.roadAngle)
 c.hz=c.Z+nz*extent+along*Math.cos(c.roadAngle)
 if(fresh&&speed>.65)c.strike('wall',speed,c.hx,c.hz)
 c.contact=.08
 }
 }
 collide(a:Driver,b:Driver){
 if(a.finish||b.finish||Math.abs(a.X-b.X)>5||Math.abs(a.Z-b.Z)>5)return
 // Three contact circles per chassis. Impulses act along contact normals.
 for(const i of [-1.18,0,1.18])for(const j of [-1.18,0,1.18]){
 const dx=a.X-b.X-i*Math.sin(a.heading)+j*Math.sin(b.heading)
 const dz=a.Z-b.Z+i*Math.cos(a.heading)-j*Math.cos(b.heading)
 const r=Math.hypot(dx,dz)
 if(r>=2.19||r<.00001)continue
 const x=dx/r,z=dz/r,p=(2.19-r)*.5
 a.X+=p*x;a.Z+=p*z;b.X-=p*x;b.Z-=p*z
 const speed=(b.vx-a.vx)*x+(b.vz-a.vz)*z
 if(speed<=0)continue
 const force=speed*.59
 a.vx+=force*x;a.vz+=force*z;b.vx-=force*x;b.vz-=force*z
 a.omega-=i*force*.033*(Math.cos(a.heading)*x+Math.sin(a.heading)*z)
 b.omega+=j*force*.033*(Math.cos(b.heading)*x+Math.sin(b.heading)*z)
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
 c.curb=c.speed>5&&Math.abs(Math.abs(c.x)-6.12)<.24?1:0
 c.contact=Math.max(0,c.contact-h);c.impact=Math.max(0,c.impact-h)
 this.integrate(c,h,c.id?this.pilot(c,difficulty):input)
 }
 for(const a of this.cars)for(const b of this.cars)if(a.id<b.id)this.collide(a,b)
 for(const c of this.cars)if(!c.finish){
 this.wall(c)
 if(this.road.open&&c.d < -10)this.place(c,0,c.id?3:-3)
 if(Math.abs(c.x)<5.5&&Math.abs(c.yaw)<.42&&c.v>0)c.safe=c.d
 if(c.id){
 c.stuck=c.speed<4||Math.abs(c.yaw)>1.3||Math.abs(c.x)>8?c.stuck+h:0
 if(c.stuck>1.55&&c.speed<6){c.reverseUntil=this.time+1.25;c.stuck=0}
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