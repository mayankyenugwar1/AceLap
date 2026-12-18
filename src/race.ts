export const names=['Ace R1','Phantom GT','Vortex X','Nightblade','Apex RS']
export const tracks=['Neon District','Desert Velocity','Alpine Rush']
export const modes=['Quick Race','Time Trial','Free Drive','Championship']
export const paints=['#ed2247','#04dcff','#ffac19','#925bff','#eaeffc','#61ff99']
// speed, acceleration, steering, brakes, boost capacity, price
export const specs=[[67,16,1,29,4,0],[79,14,.91,31,4,600],[72,22,1.04,32,5,1000],[70,18,1.25,27,6,1300],[80,21,1.12,36,7,2000]]
export const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
export type Input={gas:number,turn:number,brake:boolean,nitro:boolean}
type Path={length:number,pos:(s:number,x?:number)=>{x:number,z:number}}
export const angle=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))

// A metre-spaced spatial index. Nearest segment queries stay local so two
// adjacent sections of road can never cause a checkpoint jump.
class Road {
 points:{x:number,z:number}[]
 ds:number
 constructor(track:Path){
 const count=Math.ceil(track.length)
 this.ds=track.length/count
 this.points=Array.from({length:count},(_,i)=>track.pos(i*this.ds))
 }
 point(i:number){const n=this.points.length;return this.points[(i%n+n)%n]}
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
 id:number;model:number;tank:number
 X=0;Z=0;vx=0;vz=0;heading=0;omega=0;roadAngle=0
 x=0;d=0;v=0;safe=0;wheel=0;slip=0;roll=0;pitch=0
 finish=0;gates=0;last=0;best=Infinity;drift=0;boosting=false;sliding=false;impact=0
 gear=1;rpm=900;shift=0;braking=false;combo=1;chain=0;stuck=0;distance=0
 constructor(i:number,m:number){this.id=i;this.model=m;this.tank=specs[m][4]}
 get laps(){return Math.floor(this.gates/8)}
 get speed(){return Math.hypot(this.vx,this.vz)}
 get yaw(){return angle(this.heading-this.roadAngle)}
}
export class Race {
 cars:Driver[];time=0;length:number;mode:number;road:Road
 constructor(track:Path,mode:number,model:number){
 this.road=new Road(track);this.length=track.length;this.mode=mode
 this.cars=Array.from({length:mode===0||mode===3?6:1},(_,i)=>{
 const c=new Driver(i,i?(i+model)%5:model)
 c.safe=c.d=-Math.floor(i/2)*8
 this.place(c,c.d,i%2?3:-3)
 return c
 })
 }
 place(c:Driver,d:number,x:number){
 const p=this.road.sample(d,x)
 c.X=p.x;c.Z=p.z;c.heading=c.roadAngle=p.heading;c.d=d;c.x=x
 c.v=c.vx=c.vz=c.wheel=c.omega=c.slip=c.stuck=0
 }
 recover(c:Driver){
 const d=Math.min(c.safe,c.d,c.gates*this.length/8+this.length/8-.5)
 const lane=[0,-3,3,-5,5].find(x=>this.cars.every(o=>o===c||Math.abs(o.d-d)>6||Math.abs(o.x-x)>2.4))??0
 this.place(c,d,lane)
 }
 order(){return [...this.cars].sort((a,b)=>a.finish&&b.finish?a.finish-b.finish:b.d-a.d)}
 pilot(c:Driver,difficulty:number):Input{
 const v=c.speed,look=7+v*.31
 const front=this.cars.find(o=>o!==c&&!o.finish&&o.d>c.d&&o.d-c.d<22&&Math.abs(o.x-c.x)<2.65)
 const aggression=[1,.99,.87,.93,1,.96][c.id]
 let lane=Math.sin(c.d/94+c.id*2.3)*2.1
 if(front)lane=front.x>0?-3.6:3.6
 const aim=this.road.sample(c.d+look,lane)
 const err=angle(Math.atan2(c.X-aim.x,aim.z-c.Z)-c.heading)
 let limit=specs[c.model][0]*(.72+.115*difficulty)*aggression
 for(let i=0;i<=120;i+=10){
 const a=this.road.sample(c.d+i-6),b=this.road.sample(c.d+i+6)
 const bend=Math.abs(angle(b.heading-a.heading))/12
 limit=Math.min(limit,Math.sqrt((10+difficulty*2)*aggression/Math.max(.0001,bend)+Math.max(0,i-9)*31))
 }
 const turn=clamp(2*Math.sin(err)*Math.max(1,v*v/19)/look,-1,1)
 return {turn:clamp(turn*(v<9?5:1)+err*.55,-1,1),gas:clamp((limit-v)/4,-1,1),brake:false,nitro:!front&&limit>60&&v>53&&Math.abs(err)<.06}
 }
 // Integrate longitudinal traction and lateral tyre forces in the body frame.
 // Heading is driven solely by steering, yaw inertia and physical impacts.
 integrate(c:Driver,h:number,u:Input){
 const [top,acc,handling,brakes,capacity]=specs[c.model]
 const sin=Math.sin(c.heading),cos=Math.cos(c.heading)
 const f=-sin*c.vx+cos*c.vz,l=-cos*c.vx-sin*c.vz,v=Math.abs(f)
 const dirt=Math.abs(c.x)>7.55,grip=dirt?.53:1
 const drift=u.brake&&v>8
 c.wheel+=(clamp(u.turn,-1,1)-c.wheel)*(1-Math.exp(-h*9))
 c.braking=u.brake||u.gas*f<0
 c.boosting=u.nitro&&f>6&&c.tank>.01&&!c.braking
 c.tank=clamp(c.tank+h*(c.boosting?-1:c.sliding?.68:u.nitro?0:.15),0,capacity)
 const ratios=[0,14,24,35,47,60,top+4,top+24]
 c.shift=Math.max(0,c.shift-h)
 if(!c.shift){
 const g=c.gear
 if(v>ratios[g]&&g<7)c.gear++
 else if(g>1&&v<ratios[g-1]*.82)c.gear--
 if(c.gear!==g)c.shift=.11
 }
 c.rpm=clamp(950+v/ratios[c.gear]*6650,900,7900)
 const draft=this.cars.some(o=>o!==c&&!o.finish&&o.d>c.d+4&&o.d<c.d+17&&Math.abs(o.x-c.x)<1.6)
 const torque=acc*(.91+.11*Math.sin(c.rpm/2500))*(c.shift?.32:1)
 let drive=u.gas*(u.gas*f<0?brakes:f<0?9:torque)*grip+(c.boosting?19:0)
 drive-=f*(.032+v*.00145*(draft?.77:1)+(dirt?.44:0)+(!u.gas?.084:0)+(u.brake?.38:0))
 if(f>top&&!c.boosting)drive-=Math.min(21,(f-top)*10)
 if(!u.gas&&v<.18)drive=-f/h
 const steering=.52*handling/(1+v*v*.008)
 const maxGrip=(19.8+handling*1.8)*grip*(c.braking?.87:1)
 const desired=f*Math.tan(c.wheel*steering)/2.68
 const yawMax=maxGrip/Math.max(6,v)
 const target=clamp(desired,-yawMax,yawMax)*(drift?(c.model===3?2.2:1.85):1)
 c.omega+=(target-c.omega)*(1-Math.exp(-h*(drift?4.3:8)))
 const lateral=clamp(-l*(drift?1.8:10),-maxGrip,maxGrip)
 const forward=clamp(f+drive*h,-13,top+20)
 c.vx=-sin*forward-cos*(l+lateral*h);c.vz=cos*forward-sin*(l+lateral*h)
 c.heading=angle(c.heading+c.omega*h)
 c.X+=c.vx*h;c.Z+=c.vz*h;c.distance+=c.speed*h;c.v=forward
 c.roll+=(-lateral*.004-c.roll)*h*6;c.pitch+=(clamp(drive*.003,-.085,.065)-c.pitch)*h*5
 c.slip=Math.atan2(l,Math.max(1,v));c.sliding=Math.abs(c.slip)>.17&&v>8&&!dirt
 if(c.sliding){c.chain=.75;c.combo=Math.min(4,c.combo+h*.45);c.drift+=h*v*Math.abs(c.slip)*c.combo*3}
 else if((c.chain-=h)<0)c.combo=1
 }
 wall(c:Driver){
 this.road.project(c)
 const limit=9.05-1.15*Math.abs(Math.sin(c.yaw))
 if(Math.abs(c.x)<=limit)return
 const s=Math.sign(c.x),nx=-Math.cos(c.roadAngle)*s,nz=-Math.sin(c.roadAngle)*s
 const penetration=Math.abs(c.x)-limit
 c.X-=nx*penetration;c.Z-=nz*penetration;c.x=s*limit
 const speed=c.vx*nx+c.vz*nz
 if(speed>0){
 c.vx=(c.vx-1.24*nx*speed)*.994;c.vz=(c.vz-1.24*nz*speed)*.994
 c.omega-=s*Math.min(.75,speed*.036);if(speed>2)c.impact=.32
 }
 }
 collide(a:Driver,b:Driver){
 if(a.finish||b.finish||Math.abs(a.X-b.X)>5||Math.abs(a.Z-b.Z)>5)return
 // Two contact circles per chassis. Impulses act along contact normals.
 for(const i of [-1.08,1.08])for(const j of [-1.08,1.08]){
 const dx=a.X-b.X-i*Math.sin(a.heading)+j*Math.sin(b.heading)
 const dz=a.Z-b.Z+i*Math.cos(a.heading)-j*Math.cos(b.heading)
 const r=Math.hypot(dx,dz)
 if(r>=2.1||r<.00001)continue
 const x=dx/r,z=dz/r,p=(2.1-r)*.5
 a.X+=p*x;a.Z+=p*z;b.X-=p*x;b.Z-=p*z
 const speed=(b.vx-a.vx)*x+(b.vz-a.vz)*z
 if(speed<=0)continue
 const force=speed*.59
 a.vx+=force*x;a.vz+=force*z;b.vx-=force*x;b.vz-=force*z
 a.omega-=i*force*.033*(Math.cos(a.heading)*x+Math.sin(a.heading)*z)
 b.omega+=j*force*.033*(Math.cos(b.heading)*x+Math.sin(b.heading)*z)
 if(speed>2)a.impact=b.impact=.3
 }
 }
 step(h:number,input:Input,difficulty:number){
 this.time+=h
 for(const c of this.cars)if(!c.finish){
 c.impact=Math.max(0,c.impact-h)
 this.integrate(c,h,c.id?this.pilot(c,difficulty):input)
 }
 for(const a of this.cars)for(const b of this.cars)if(a.id<b.id)this.collide(a,b)
 for(const c of this.cars)if(!c.finish){
 this.wall(c)
 if(Math.abs(c.x)<5.5&&Math.abs(c.yaw)<.42&&c.v>0)c.safe=c.d
 if(c.id){
 c.stuck=c.speed<4||Math.abs(c.yaw)>1.3||Math.abs(c.x)>8?c.stuck+h:0
 if(c.stuck>2.4)this.recover(c)
 }
 if(c.d>=(c.gates+1)*this.length/8){
 c.gates++
 if(c.gates%8===0){
 c.best=Math.min(c.best,this.time-c.last);c.last=this.time
 if(this.mode!==2&&c.laps===(this.mode===1?1:3))c.finish=this.time
 }
 }
 }
 }
}