import * as T from 'three'
import {angle,type Driver} from './race'
import type {circuit} from './world'
const V=T.Vector3
let heading=0,arm=7
export function follow(camera:T.PerspectiveCamera,p:Driver,path:ReturnType<typeof circuit>,origin:T.Vector3,mode:number,dt:number,clock:number,shake:number,snap:boolean){
 const intro=clock< -2.5,inside=!intro&&(mode===2||mode===3)
 const speed=p.speed
 const wanted=p.heading+(p.v>3?p.slip*.52:0)+p.omega*.055
 heading=inside?p.heading:snap?wanted:heading+angle(wanted-heading)*(1-Math.exp(-10*dt))
 const forward=new V(-Math.sin(heading),0,Math.cos(heading))
 const side=new V(-forward.z,0,forward.x)
 const grade=path.dir(p.d).y*Math.cos(heading-p.roadAngle)
 forward.y=grade
 const length=intro?9:mode===1?6.1:mode===2?-1.52:mode===3?.12:mode===4?8:7.45
 arm=inside||snap?length:arm+(length-arm)*(1-Math.exp(-dt*6))
 const height=intro?4.5:mode===1?2.06:mode===2?1.12:mode===3?1.19:mode===4?3.65:2.72
 const dest=origin.clone().addScaledVector(forward,-arm).addScaledVector(side,intro?Math.sin(clock*2)*4:mode===4?3.3:mode===3?-.32:0)
 dest.y+=height+p.pitch*.75+shake*(Math.random()-.5)*(p.impact?.11:p.boosting?.04:speed*.00022)
 if(!inside){
 const test=path.pos(p.d-arm*Math.cos(heading-p.roadAngle))
 const t=path.dir(p.d-arm*Math.cos(heading-p.roadAngle)),n=new V(-t.z,0,t.x).normalize()
 const offset=dest.clone().sub(test).dot(n)
 dest.addScaledVector(n,T.MathUtils.clamp(offset,-9,9)-offset)
 dest.y=Math.max(dest.y,test.y+1.15)
 }
 camera.position.copy(dest)
 const focus=origin.clone().addScaledVector(forward,intro?0:inside?28:10).addScaledVector(side,p.wheel*.52)
 focus.y+=inside?1.28:.78
 camera.lookAt(focus)
 if(inside)camera.rotateZ(p.roll*.42)
 const fov=inside?72:mode===4?53:54+Math.min(10,speed*.14)+(p.boosting?5:0)
 camera.fov+=(fov-camera.fov)*(snap?1:1-Math.exp(-dt*5))
}
