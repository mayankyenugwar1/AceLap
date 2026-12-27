import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Reuse one indexed mesh per rigid section across the grid.
const cache=new Map<string,T.BufferGeometry>()
const ink=0x101520, cloth=0x252d3b, pearl=0xf3f6fd, trim=0xff4823, alloy=0x8997ab
function section(parent:T.Object3D,mat:T.Material,key:string,build:(ball:Shape,box:Shape,add:Add)=>void){
 let geometry=cache.get(key)
 if(!geometry){
  const pieces:T.BufferGeometry[]=[]
  const add:Add=(g,c,x=0,y=0,z=0)=>{
   g.translate(x,y,z)
   const color=new T.Color(c),rgb=new Float32Array(g.attributes.position.count*3)
   for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i)
   g.setAttribute('color',new T.BufferAttribute(rgb,3));pieces.push(g)
  }
  build((c,x,y,z,w,h,d,rx=0,rz=0)=>add(new T.SphereGeometry(1,12,9).scale(w,h,d).rotateX(rx).rotateZ(rz),c,x,y,z),
   (c,x,y,z,w,h,d,rx=0,rz=0)=>add(new T.BoxGeometry(w,h,d).rotateX(rx).rotateZ(rz),c,x,y,z),add)
  geometry=mergeGeometries(pieces);cache.set(key,geometry)
 }
 const m=new T.Mesh(geometry,mat);m.userData.shared=true;m.name='Racer '+key;parent.add(m);return m
}
type Shape=(color:number,x:number,y:number,z:number,w:number,h:number,d:number,rx?:number,rz?:number)=>void
type Add=(g:T.BufferGeometry,c:number,x?:number,y?:number,z?:number)=>void
const fabric=()=>new T.MeshStandardMaterial({vertexColors:true,roughness:.76})
function helmet(parent:T.Group){
 const head=new T.Group();parent.add(head)
 const shell=new T.MeshStandardMaterial({vertexColors:true,roughness:.26,metalness:.16})
 function band(start:number,height:number,r:number,angle=2.72){
  return new T.SphereGeometry(1,32,10,Math.PI/2-angle/2,angle,start,height).scale(.129*r,.145*r,.149*r)
 }
 section(head,shell,'shell',(ball,box,add)=>{
  add(new T.SphereGeometry(1,32,24).scale(.129,.145,.149),pearl)
  ball(pearl,0,-.073,.064,.113,.064,.096,-.16)
  add(band(1.13,.62,1.035),ink)
  add(band(1.04,.084,1.015),trim)
  add(band(.99,.04,1.012),ink)
  add(band(1.77,.068,1.017),trim)
  for(const s of [-1,1]){
   add(new T.SphereGeometry(1,5,26,s===1?1.35:1.66,.13,0,.99).scale(.13,.147,.151),ink)
   ball(ink,s*.041,.105,.091,.019,.009,.02,.67)
   ball(alloy,s*.129,.006,.026,.009,.021,.021)
   ball(ink,s*.136,.006,.026,.004,.012,.012)
   for(let i=0;i<3;i++)box(ink,s*(.016+i*.011),-.074,.16-i*.003,.006,.025,.004,0,-s*.25)
   ball(ink,s*.089,-.066,.112,.013,.006,.016,0,s*.4)
  }
 })
 section(head,new T.MeshStandardMaterial({vertexColors:true,metalness:.76,roughness:.15,envMapIntensity:1.45}),'shield',(_,__,add)=>{
  add(band(1.195,.49,1.05,2.54),0x193753)
  add(band(1.21,.026,1.054,2.42),0x538eb3)
 })
 return head
}
function glove(parent:T.Object3D,material:T.Material,s:number,inside=false){
 const hand=section(parent,material,inside?'racing glove':'glove',(ball,box)=>{
  ball(ink,.017,0,-.013,.037,.054,.035)
  ball(cloth,.025,0,-.029,.029,.05,.024)
  ball(pearl,.036,0,-.043,.015,.045,.011)
  for(let i=0;i<4;i++){
   const y=.033-i*.022
   ball(ink,.026,y,.008,.016,.012,.029,-.04)
   ball(cloth,.006,y,.025,.026,.011,.012)
   ball(ink,-.014,y,.016,.01,.01,.015)
   ball(i===0?trim:pearl,.041,y,.009,.003,.008,.017)
  }
  ball(ink,-.009,.024,-.026,.021,.023,.022)
  ball(cloth,-.018,.044,-.014,.015,.024,.016,.65)
  ball(pearl,-.024,.047,-.018,.01,.017,.009,.65)
  for(let i=0;i<3;i++)box(i?pearl:trim,.012,.012-i*.011,-.05,.024,.005,.004,0,.38)
  ball(ink,.024,0,-.058,.039,.043,.041)
  ball(trim,.024,0,-.063,.04,.044,.012)
  if(inside){
   ball(ink,.023,.003,-.067,.039,.042,.015)
   ball(0xb21e22,.028,.006,-.071,.03,.031,.013)
   for(let j=0;j<4;j++)box(j===0?trim:pearl,.027,.014-j*.006,-.084,.021-j*.002,.002,.002,0,.36)
   for(let j=0;j<10;j++)ball(0x7a7d82,.049,-.02+j*.005,-.078,.001,.0013,.001)
  }
 })
 hand.scale.x=s
 return hand
}
const up=new T.Vector3(0,1,0)
// +Z is forward. Positive road yaw turns left, positive wheel roll turns right.
// The rack is already damped by physics. Ease only the last part of the travel.
export function rimAngle(roadYaw:number){
 return -1.22*Math.tanh(roadYaw*3/1.22)
}

function arm(parent:T.Group,material:T.Material,s:number,shoulder:T.Vector3,inside:boolean,size=1){
 const upper=inside?null:section(parent,material,'sleeve',(ball,_,add)=>{
  add(new T.CylinderGeometry(.048,.065,1,12),cloth)
  ball(cloth,0,0,0,.066,.18,.066)
  add(new T.CylinderGeometry(.064,.065,.09,12),pearl,0,.16)
  add(new T.CylinderGeometry(.063,.064,.045,12),trim,0,.24)
 })
 const fore=section(parent,material,inside?'cockpit cuff':'gauntlet',(ball,_,add)=>{
  add(new T.CylinderGeometry(.038,.049,1,16),cloth)
  ball(cloth,0,0,0,.049,.16,.049)
  add(new T.CylinderGeometry(.041,.052,.42,16),ink,0,.79)
  if(inside){for(let i=0;i<10;i++){const a=i*Math.PI/5;add(new T.CylinderGeometry(.0012,.0012,.39,5),cloth,.045*Math.cos(a),.79,.045*Math.sin(a))}}
  for(const [y,c,r,h] of [[.58,trim,.053,.06],[.65,pearl,.052,.033],[.91,cloth,.045,.12],[.98,pearl,.043,.025]])
   add(new T.CylinderGeometry(r,r,h,16),c,0,y)
 })
 if(upper)upper.scale.x=upper.scale.z=size
 fore.scale.x=fore.scale.z=size
 const pole=new T.Vector3(s*.52,-.85,-.22),bend=new T.Vector3()
 const upperLength=inside?.322:.26*size,foreLength=inside?.302:.247*size
 const elbow=new T.Vector3(),dir=new T.Vector3(),wrist=new T.Vector3()
 function span(m:T.Mesh,a:T.Vector3,b:T.Vector3){
  dir.subVectors(b,a);m.position.copy(a);m.scale.y=dir.length();m.quaternion.setFromUnitVectors(up,dir.normalize())
 }
 return (hand:T.Mesh)=>{
  wrist.set(s*.024*size,0,-.061*size).applyQuaternion(hand.quaternion).add(hand.position)
  // Two-bone IK in driver space. Project a fixed elbow pole onto the
  // shoulder-to-wrist plane so reversing lock never flips the elbow.
  dir.subVectors(wrist,shoulder)
  const distance=Math.max(1e-6,dir.length())
  dir.multiplyScalar(1/distance)
  bend.copy(pole).addScaledVector(dir,-pole.dot(dir)).normalize()
  const reach=Math.min(distance,upperLength+foreLength)
  const along=(reach*reach+upperLength**2-foreLength**2)/(2*reach)
  elbow.copy(shoulder).addScaledVector(dir,along)
   .addScaledVector(bend,Math.sqrt(Math.max(0,upperLength**2-along**2)))
  if(upper)span(upper,shoulder,elbow)
  span(fore,elbow,wrist)
 }
}

// A fixed point and tangent on the actual (sometimes elliptical) rim.
function gripAt(hand:T.Mesh,wheel:T.Object3D,s:number,rx:number,ry:number,a:number){
 const anchor=new T.Vector3(s*rx*Math.cos(a),ry*Math.sin(a),0)
 const grip=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),s*Math.atan2(rx*Math.sin(a),ry*Math.cos(a)))
 const flex=new T.Quaternion(),axis=new T.Vector3(0,1,0)
 return (shift=0)=>{
  hand.position.copy(anchor).applyQuaternion(wheel.quaternion).add(wheel.position)
  hand.quaternion.copy(wheel.quaternion).multiply(grip)
  if(s*shift>0)hand.quaternion.multiply(flex.setFromAxisAngle(axis,.085*shift))
 }
}

// Exterior wheel centres measured from the Blender rims, in vehicle coordinates.
const depth=[.143,.157,.150,.130,.135,.148,.154,.152,.160,.18,.128,.18]
// Helmet centre height, fore/aft seat offset and suit scale in GLB metres.
// The low windscreens need a reclined seat and a smaller helmet envelope.
const seats=[
 [1.063,-.164,.91],[1.021,-.178,.85],[1.008,-.164,.86],[1.132,-.155,.96],
 [1.111,-.150,.94],[1.143,-.163,.97],[1.079,-.169,.90],[1.056,-.162,.89],
 [.997,-.143,.82],[1.116,-.198,.92],[1.117,-.146,.93],[1.035,-.177,.86]
]
export function driverWheel(chassis:T.Group,id:number){
 // The two closed cabin shells omit the exterior rim from their GLBs.
 const original=chassis.getObjectByName('DriverRim')
 const wheel=original??section(chassis,fabric(),'wheel',(_,box,add)=>{
  add(new T.TorusGeometry(.145,.016,8,40),ink)
  box(cloth,0,0,0,.29,.028,.022)
  box(cloth,0,-.073,0,.029,.143,.023)
  box(ink,0,0,-.01,.081,.062,.038)
  box(trim,0,.145,0,.014,.035,.034)
 })
 if(!original) {wheel.position.set(.36,.954,depth[id]??.15);wheel.rotation.x=.29}
 return wheel
}
export function racer(chassis:T.Group,id:number,wheel=driverWheel(chassis,id)){
 const group=new T.Group();group.name='Driver';chassis.add(group)
 const [y,z,size]=seats[id]
 const suit=fabric(),head=helmet(group)
 head.position.set(wheel.position.x,y,z)
 head.scale.setScalar(size)
 const body=section(group,suit,'suit',(ball,box)=>{
  ball(cloth,0,-.237,-.02,.193,.224,.119,-.17)
  ball(ink,0,-.131,0,.099,.082,.092)
  ball(cloth,0,-.425,.053,.166,.103,.158)
  for(const s of [-1,1]){
   ball(pearl,s*.151,-.193,-.044,.067,.062,.088)
   box(trim,s*.078,-.261,.089,.046,.263,.015,.025,-s*.19)
   box(ink,s*.078,-.261,.098,.026,.248,.006,.025,-s*.19)
   ball(cloth,s*.088,-.409,.223,.084,.087,.218,.19)
   ball(ink,s*.088,-.535,.448,.057,.184,.065,-.48)
   ball(cloth,s*.088,-.67,.565,.054,.049,.1)
  }
  ball(alloy,0,-.391,.146,.045,.043,.018)
 })
 body.position.copy(head.position)
 body.scale.setScalar(size)
 const ry=wheel.name==='DriverRim'?.129/Math.cos(wheel.rotation.x):.145
 const arms=[-1,1].map(s=>{
  const hand=glove(group,suit,s)
  hand.scale.multiplyScalar(size)
  const shoulder=new T.Vector3(wheel.position.x+s*.17*size,y-.195*size,z-.025*size)
  const pose=arm(group,suit,s,shoulder,false,size)
  const grip=gripAt(hand,wheel,s,.145,ry,.28)
  return ()=>{grip();pose(hand)}
 })
 let last=NaN
 return {group,steer(turn:number){
  if(!group.visible||turn===last)return
  wheel.rotation.z=rimAngle(turn)
  last=turn;head.rotation.set(.025,turn*.3,turn*.073)
  for(const pose of arms)pose()
 }}
}

export function cockpitArms(cabin:T.Group,wheel:T.Group,rim:T.Mesh){
 const suit=fabric()
 suit.roughness=.87
 const arms=[-1,1].map(s=>{
  const hand=glove(cabin,suit,s,true)
  const pose=arm(cabin,suit,s,new T.Vector3(.32+s*.212,.885,-.135),true)
  const grip=gripAt(hand,wheel,s,.152,.152*rim.scale.y,.58)
  return (shift:number)=>{grip(shift);pose(hand)}
 })
 return (shift:number)=>{for(const pose of arms)pose(shift)}
}
