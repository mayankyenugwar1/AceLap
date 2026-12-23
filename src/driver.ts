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
function glove(parent:T.Object3D,material:T.Material,s:number){
 const hand=section(parent,material,'glove',(ball,box)=>{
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
 })
 hand.scale.x=s
 return hand
}
const up=new T.Vector3(0,1,0)
function arm(parent:T.Group,material:T.Material,s:number,shoulder:T.Vector3,inside:boolean){
 const upper=inside?null:section(parent,material,'sleeve',(ball,_,add)=>{
  add(new T.CylinderGeometry(.048,.065,1,12),cloth)
  ball(cloth,0,0,0,.066,.18,.066)
  add(new T.CylinderGeometry(.064,.065,.09,12),pearl,0,.16)
  add(new T.CylinderGeometry(.063,.064,.045,12),trim,0,.24)
 })
 const fore=section(parent,material,'gauntlet',(ball,_,add)=>{
  add(new T.CylinderGeometry(.038,.049,1,16),cloth)
  ball(cloth,0,0,0,.049,.16,.049)
  add(new T.CylinderGeometry(.041,.052,.42,16),ink,0,.79)
  for(const [y,c,r,h] of [[.58,trim,.053,.06],[.65,pearl,.052,.033],[.91,cloth,.045,.12],[.98,pearl,.043,.025]])
   add(new T.CylinderGeometry(r,r,h,16),c,0,y)
 })
 const elbow=new T.Vector3(),dir=new T.Vector3(),wrist=new T.Vector3()
 function span(m:T.Mesh,a:T.Vector3,b:T.Vector3){
  dir.subVectors(b,a);m.position.copy(a);m.scale.y=dir.length();m.quaternion.setFromUnitVectors(up,dir.normalize())
 }
 return (hand:T.Mesh)=>{
  wrist.set(s*.024,0,-.061).applyQuaternion(hand.quaternion).add(hand.position)
  // Bend away from the torso and down, straightening as the far hand reaches across.
  elbow.lerpVectors(shoulder,wrist,.47)
  const bend=Math.sqrt(Math.max(.001,.305**2-shoulder.distanceToSquared(wrist)*.25))
  elbow.x+=s*bend*.52;elbow.y-=bend*.85+(inside?.072:0);elbow.z-=.052
  if(upper)span(upper,shoulder,elbow)
  span(fore,elbow,wrist)
 }
}

// Exterior wheel centres measured from the Blender rims, in vehicle coordinates.
const depth=[.143,.157,.150,.130,.135,.148,.154,.152,.160,.18,.128,.18]
const eye=[1.064,1.017,1.005,1.139,1.126,1.149,1.095,1.073,.977,1.148,1.133,1.048]
export function racer(chassis:T.Group,id:number){
 const group=new T.Group();group.name='Driver';chassis.add(group)
 const y=eye[id]??1.04,z=depth[id]??.15
 const suit=fabric(),head=helmet(group)
 head.position.set(.36,y,-.077)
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
 // The two closed cabin shells omit the exterior rim from their GLBs.
 const extra=id===9||id===11?section(group,suit,'wheel',(_,box,add)=>{
  add(new T.TorusGeometry(.145,.016,8,40),ink)
  box(cloth,0,0,0,.29,.028,.022)
  box(cloth,0,-.073,0,.029,.143,.023)
  box(ink,0,0,-.01,.081,.062,.038)
  box(trim,0,.145,0,.014,.035,.034)
 }):null
 const arms=[-1,1].map(s=>{
  const hand=glove(group,suit,s)
  const pose=arm(group,suit,s,new T.Vector3(.36+s*.17,y-.195,-.122),false)
  return (angle:number)=>{
   angle+=s*.28
   const a=s*Math.sin(angle)
   hand.position.set(.36+s*.145*Math.cos(angle),.954+.129*a,z+.038*z/.143*a)
   hand.rotation.set(.29,0,angle);pose(hand)
  }
 })
 let last=NaN
 return {group,steer(turn:number){
  if(!group.visible||turn===last)return
  if(extra){
   extra.position.set(.36,.954,z);extra.rotation.set(.29,0,turn*3)
  }
  last=turn;head.rotation.set(.025,-turn*.3,turn*.073)
  for(const pose of arms)pose(turn*3)
 }}
}

export function cockpitArms(cabin:T.Group,wheel:T.Group,rim:T.Mesh){
 const suit=fabric()
 const arms=[-1,1].map(s=>{
  const hand=glove(cabin,suit,s)
  const pose=arm(cabin,suit,s,new T.Vector3(.32+s*.185,.93,-.135),true)
  const grip=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),s*.28)
  return ()=>{
   hand.quaternion.copy(wheel.quaternion).multiply(grip)
   hand.position.set(s*.152*Math.cos(.28),.152*Math.sin(.28)*rim.scale.y,0).applyQuaternion(hand.quaternion).add(wheel.position)
   pose(hand)
  }
 })
 return ()=>{for(const pose of arms)pose()}
}
