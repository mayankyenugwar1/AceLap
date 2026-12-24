import {tune} from './tuning'
import * as T from 'three'
import {angle,type Driver} from './race'
import type {circuit} from './world'
const V=T.Vector3
const normal=new V()
let grade=0,heading=0,arm=7,height=2.7,time=0,loadShift=0
const forward=new V(),side=new V(),dest=new V(),focus=new V(),aim=new V()
const previous=new V(),motion=new V(),error=new V(),term=new V()
function spring(position:T.Vector3,target:T.Vector3,dt:number){
 const w=tune.cameraSpring,k=Math.exp(-w*dt)
 error.copy(position).sub(target)
 term.copy(motion).addScaledVector(error,w)
 position.copy(target).addScaledVector(error,k).addScaledVector(term,k*dt)
 motion.addScaledVector(term,-w*dt).multiplyScalar(k)
}
export function follow(camera:T.PerspectiveCamera,p:Driver,path:ReturnType<typeof circuit>,origin:T.Vector3,mode:number,dt:number,clock:number,shake:number,snap:boolean,distance=100,baseFov=51,visualHeading=p.heading){
 const intro=mode===0&&clock< -2.5,inside=!intro&&(mode===2||mode===3||mode===5)
 const speed=p.speed
 const slide=inside||intro?0:p.driftFX
 time+=dt; const wanted=visualHeading+(p.v>3?T.MathUtils.clamp(p.slip,-.55,.55)*(.45+.36*slide):0)+p.omega*.036
 heading=inside?visualHeading:snap?wanted:heading+angle(wanted-heading)*(1-Math.exp(-tune.cameraYaw*dt))
 forward.set(-Math.sin(heading),0,Math.cos(heading))
 side.set(-forward.z,0,forward.x)
 const slope=path.dir(p.d).y*Math.cos(heading-p.roadAngle)
 grade=snap?slope:grade+(slope-grade)*(1-Math.exp(-dt*(inside?17:10)))
 camera.near=inside?.045:.19
 forward.y=grade
 const transfer=T.MathUtils.clamp(p.accel/22,-1,1)
 loadShift=snap?transfer:T.MathUtils.lerp(loadShift,transfer,1-Math.exp(-dt*7))
 const length=(intro?9:mode===5?-2.46:mode===1?5.38:mode===2?-1.52:mode===3?.12:mode===4?8:Math.max(5.53*distance/100,5.33*51/baseFov)+Math.min(.48,speed*.009)+.19*loadShift)+(inside||intro?0:p.boostFX*.48)
 const reachTarget=length+.38*slide
 arm=inside||snap?reachTarget:arm+(reachTarget-arm)*(1-Math.exp(-dt*6))
 const desiredHeight=intro?4.5:mode===5?.46:mode===1?1.79:mode===2?1.12:mode===3?1.19:mode===4?3.65:1.91+Math.min(.18,speed*.0024)
 height+=(desiredHeight-height)*(inside||snap?1:1-Math.exp(-dt*8))
 dest.copy(origin).addScaledVector(forward,-arm).addScaledVector(side,intro?Math.sin((clock+2.5)*1.68)*3.6:mode===3?-.32:0)
 if(!inside)dest.addScaledVector(side,shake*p.hitSide*p.impact*.22*Math.sin(37*p.impact))
 dest.y+=height+p.heave*(inside?.8:.4)+p.pitch*(inside?.28:.75)+shake*Math.sin(time*29)*(p.impact*.18+(p.boostFX*.005+speed*.000035+p.driftFX*.008))
 if(!inside){
 const test=path.pos(p.d-arm*Math.cos(heading-p.roadAngle))
 const t=path.dir(p.d-arm*Math.cos(heading-p.roadAngle)),n=normal.set(-t.z,0,t.x).normalize()
 const offset=error.copy(dest).sub(test).dot(n)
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
 focus.lerp(origin,T.MathUtils.clamp((shift.length()-.3)*.25,0,.92)).addScaledVector(side,bend*(.72+Math.min(.33,speed*.006)))
 }
 focus.y+=inside?height-.26+.13*p.pitch:.49+.105*loadShift
 aim.lerp(focus,inside||snap?1:1-Math.exp(-18*dt));camera.lookAt(aim)
 if(inside)camera.rotateZ(p.roll*.42)
 camera.rotateZ(shake*slide*.012*Math.tanh(p.slip*6))
 const fov=(inside?72:mode===4?53:baseFov+Math.min(mode===0?7:14,speed*(mode===0?.112:.21)))+p.boostFX*(inside?4:7)
 camera.fov+=(fov+2.6*slide-camera.fov)*(snap?1:1-Math.exp(-dt*5))
}
