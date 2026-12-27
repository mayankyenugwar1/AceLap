import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Work in body space before batching. Preserve the original livery coordinates,
// normals and winding on every triangle outside the inner window sills.
export function cabinOpening(id:number){
 const bmw=id===9, divo=id===11
 const [width,rear,front]=bmw?[.778,-1.38,.741]:divo?[.697,-.79,.702]:[.68,-.715,.47]
 const walls:number[]=[]
 const floor=.232
 const planes=[[0,1,-width],[0,-1,-width],[2,1,rear],[2,-1,-front]]
 function trim(g:T.BufferGeometry,name:string,material:string){
  const glass=name==='Panoramic glazing'
  if(!glass&&material!=='Paint')return
  if(!glass&&!['Monocoque','Sculpted shell',...(bmw||divo?['Paint',bmw?'Paint.009':'Paint.003']:[])].includes(name))return
  const attrs=Object.entries(g.attributes).map(([key,a])=>({key,size:a.itemSize,data:Array.from(a.array)}))
  const pos=attrs.find(a=>a.key==='position')!.data
  const coord=(i:number,k:number)=>pos[3*i+k]
  function split(a:number,b:number,t:number){
   const next=pos.length/3
   for(const {data,size} of attrs)for(let k=0;k<size;k++){
    const x=data[size*a+k]
    data.push(x+t*(data[size*b+k]-x))
   }
   return next
  }
  const out:number[]=[],ix=g.index!.array
  for(let i=0;i<ix.length;i+=3){
   const tri=[ix[i],ix[i+1],ix[i+2]]
   // The generated wraparound glass is a closed loft with a horizontal base.
   if(glass){
    if(!(tri.every(j=>coord(j,1)<.87)&&tri.some(j=>coord(j,0)<-.62)&&tri.some(j=>coord(j,0)>.62)))out.push(...tri)
    continue
   }
   if(tri.some(j=>coord(j,1)<.55)||planes.some(([k,s,d])=>tri.every(j=>s*coord(j,k)<=d))){
    out.push(...tri);continue
   }
   let poly=tri
   for(const [k,s,d] of planes){
    const inside:number[]=[],outside:number[]=[]
    for(let j=0;j<poly.length;j++){
     const a=poly[j],b=poly[(j+1)%poly.length]
     const u=s*coord(a,k)-d,v=s*coord(b,k)-d
     if(u>=0)inside.push(a)
     if(u<=0)outside.push(a)
     if(u*v<0){
      const cut=split(a,b,u/(u-v))
      inside.push(cut);outside.push(cut)
     }
    }
    for(let j=2;j<outside.length;j++)out.push(outside[0],outside[j-1],outside[j])
    poly=inside
   }
   // Extrude only the cut edge, so the opaque liner meets the curved lip exactly.
   for(let j=0;j<poly.length;j++){
    const a=poly[j],b=poly[(j+1)%poly.length]
    if(!planes.some(([k,s,d])=>Math.abs(s*coord(a,k)-d)<1e-6&&Math.abs(s*coord(b,k)-d)<1e-6))continue
    const [x,y,z]=pos.slice(a*3,a*3+3),[u,v,w]=pos.slice(b*3,b*3+3)
    walls.push(x,y,z,u,v,w,x,floor,z,u,v,w,u,floor,w,x,floor,z)
   }
  }
  if(!glass)for(const {key,size,data} of attrs)g.setAttribute(key,new T.Float32BufferAttribute(data,size))
  g.setIndex(out)
 }
 function finish(body:T.Group){
  if(!walls.length)return
  const edges=new T.BufferGeometry()
  edges.setAttribute('position',new T.Float32BufferAttribute(walls,3))
  edges.computeVertexNormals()
  const pieces=[edges]
  function add(part:T.BufferGeometry,x:number,y:number,z:number){
   const g=part.toNonIndexed().translate(x,y,z)
   g.deleteAttribute('uv');pieces.push(g)
  }
  add(new T.BoxGeometry(2*width,.028,front-rear),0,floor,(rear+front)/2)
  if(bmw||divo){
   // Extend the stock lower dash up to the cowl, behind the steering sweep.
   add(new T.BoxGeometry(width*2,.175,front-.32),0,bmw?.838:.768,(front+.32)/2)
   add(new T.CylinderGeometry(.145,.145,.23,24).rotateZ(Math.PI/2),.36,.842,.458)
   if(bmw)for(const x of [-.375,.375])add(new T.SphereGeometry(1,16,10).scale(.142,.125,.073),x,1.066,-.354)
  }
  add(new T.CylinderGeometry(.034,.044,.25,12).rotateX(Math.PI/2+.29),.36,.918,bmw||divo?.31:.276)
  const liner=new T.Mesh(mergeGeometries(pieces),new T.MeshStandardMaterial({
   color:0x202329,roughness:.83,side:T.DoubleSide
  }))
  liner.name='CabinLiner'
  body.add(liner)
 }
 return {trim,finish}
}
