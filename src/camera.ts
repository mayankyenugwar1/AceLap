import {tune} from './tuning'
import * as T from 'three'
import {angle,type Driver} from './race'
import type {circuit} from './world'
const V=T.Vector3
let heading=0,arm=7,height=2.7,time=0
const forward=new V(),side=new V(),dest=new V(),focus=new V(),aim=new V()
const previous=new V(),motion=new V(),error=new V(),term=new V()
function spring(position:T.Vector3,target:T.Vector3,dt:number){
 const w=tune.cameraSpring,k=Math.exp(-w*dt)
 error.copy(position).sub(target)
 term.copy(motion).addScaledVector(error,w)
 position.copy(target).addScaledVector(error,k).addScaledVector(term,k*dt)
 motion.addScaledVector(term,-w*dt).multiplyScalar(k)
}
export function follow(camera:T.PerspectiveCamera,p:Driver,path:ReturnType<typeof circuit>,origin:T.Vector3,mode:number,dt:number,clock:number,shake:number,snap:boolean,distance=100,baseFov=51){
 const intro=clock< -2.5,inside=!intro&&(mode===2||mode===3)
 const speed=p.speed
 time+=dt; const wanted=p.heading+(p.v>3?T.MathUtils.clamp(p.slip,-.55,.55)*.48:0)+p.omega*.036
 heading=inside?p.heading:snap?wanted:heading+angle(wanted-heading)*(1-Math.exp(-tune.cameraYaw*dt))
 forward.set(-Math.sin(heading),0,Math.cos(heading))
 side.set(-forward.z,0,forward.x)
 const grade=path.dir(p.d).y*Math.cos(heading-p.roadAngle)
 forward.y=grade
 const length=(intro?9:mode===1?6.1:mode===2?-1.52:mode===3?.12:mode===4?8:Math.max(6.24*distance/100,6.21*51/baseFov)+Math.min(.48,speed*.009)+Math.min(.16,p.accel*.013))+(inside||intro?0:p.boostFX*.48)
 arm=inside||snap?length:arm+(length-arm)*(1-Math.exp(-dt*6))
 const desiredHeight=intro?4.5:mode===1?2.06:mode===2?1.12:mode===3?1.19:mode===4?3.65:2.22
 height+=(desiredHeight-height)*(inside||snap?1:1-Math.exp(-dt*8))
 dest.copy(origin).addScaledVector(forward,-arm).addScaledVector(side,intro?Math.sin((clock+2.5)*1.68)*3.6:mode===4?3.3:mode===3?-.32:0)
 dest.y+=height+p.pitch*.75+shake*Math.sin(time*47)*(p.impact*.18+(p.boostFX*.011+speed*.00008+p.driftFX*.018))
 if(!inside){
 const test=path.pos(p.d-arm*Math.cos(heading-p.roadAngle))
 const t=path.dir(p.d-arm*Math.cos(heading-p.roadAngle)),n=new V(-t.z,0,t.x).normalize()
 const offset=dest.clone().sub(test).dot(n)
 // Above the barrier, keep a full boom by pivoting along the road.
 const excess=offset-T.MathUtils.clamp(offset,-9.6,9.6)
 if(excess){dest.addScaledVector(n,-excess);const reach=Math.sqrt(Math.max(0,arm*arm-(p.x-offset+excess)**2));dest.addScaledVector(t,arm*Math.cos(heading-p.roadAngle)-reach*(Math.cos(heading-p.roadAngle)<-.35?-1:1));dest.y+=Math.min(1,Math.abs(excess)*.25)}
 dest.y=Math.max(dest.y,test.y+1.15)
 }
 // Work in a translating frame to prevent speed-dependent chase lag.
 const movement=error.copy(origin).sub(previous)
 if(snap||inside){camera.position.copy(dest);motion.setScalar(0)}
 else{camera.position.add(movement);aim.add(movement);spring(camera.position,dest,dt)}
 previous.copy(origin)
 focus.copy(origin).addScaledVector(forward,intro?0:inside?28:10).addScaledVector(side,p.wheel*.16+p.omega*.46)
 if(!inside&&!intro){
 const shift=error.copy(camera.position).sub(origin).addScaledVector(forward,arm)
 shift.y=0
 const bend=path.dir(p.d+Math.min(24,speed*.52)).dot(side)
 focus.lerp(origin,T.MathUtils.clamp((shift.length()-.3)*.25,0,.92)).addScaledVector(side,bend*.95)
 }
 focus.y+=inside?1.28:.49
 aim.lerp(focus,inside||snap?1:1-Math.exp(-18*dt));camera.lookAt(aim)
 if(inside)camera.rotateZ(p.roll*.42)
 camera.rotateZ(shake*p.driftFX*(.004*Math.sin(time*29)+.009*Math.sign(p.slip)))
 const fov=(inside?72:mode===4?53:baseFov+Math.min(14,speed*.21))+p.boostFX*(inside?4:7)
 camera.fov+=(fov-camera.fov)*(snap?1:1-Math.exp(-dt*5))
}
