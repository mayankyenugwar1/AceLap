import * as T from 'three'
import type {circuit} from './world.ts'
import type {roadside} from './roadside.ts'
import type {retail} from './district.ts'

type Route=ReturnType<typeof circuit>
type Add=(color:number,p:T.Vector3,w:number,h:number,d:number,a?:number,type?:number,roll?:number,pitch?:number)=>void
type Lot={p:T.Vector3,t:T.Vector3,u:T.Vector3,w:number,r:number,i:number}

function radius(b:Lot,v:T.Vector3){
 return b.w*Math.abs(v.dot(b.t))+b.r*Math.abs(v.dot(b.u))
}
export function separated(a:Lot,b:Lot){
 const delta=a.p.clone().sub(b.p)
 return [a.t,a.u,b.t,b.u].some(v=>Math.abs(v.dot(delta))>radius(a,v)+radius(b,v)+.65)
}
export function distance(b:Lot,p:T.Vector3){
 const v=p.clone().sub(b.p)
 return Math.hypot(Math.max(0,Math.abs(v.dot(b.t))-b.w),Math.max(0,Math.abs(v.dot(b.u))-b.r))
}
// Reserve the entire footprint including balconies, stairs and overhanging eaves.
export function marinaLots(path:Route){
 const lots:Lot[]=[],samples=Array.from({length:Math.ceil(path.length/3)},(_,i)=>path.pos(i*3))
 for(let i=0,d=12;d<path.length;d+=24,i++){
  const t=path.dir(d),u=new T.Vector3(t.z,0,-t.x)
  for(const shift of [0,16]){
   const b={i,t,u,p:path.pos(d,-(24+i*7%4+shift)),w:8+i*3%4,r:8}
   if(lots.every(o=>separated(o,b))&&samples.every(v=>distance(b,v)>15)){
    lots.push(b);break
   }
  }
 }
 return lots
}

// One shared strip mesh, including the closing segment. No coplanar box ends at bends.
export function quay(path:Route){
 const n=Math.ceil(path.length/2),verts:number[]=[],colors:number[]=[],indices:number[]=[]
 const rows=Array.from({length:n},(_,i)=>{
  const p=path.pos(path.length*i/n),t=path.dir(path.length*i/n)
  return (x:number,y:number)=>new T.Vector3(p.x-t.z*x,y,p.z+t.x*x)
 })
 function push(p:T.Vector3,c:number){
  verts.push(p.x,p.y,p.z);colors.push(...new T.Color(c).toArray())
 }
 function band(x:number,y:number,x2:number,y2:number,color:number,alt=color){
  for(let i=0;i<n;i++){
   const j=(i+1)%n,k=verts.length/3,c=i%4<2?color:alt
   push(rows[i](x,y),c);push(rows[i](x2,y2),c)
   push(rows[j](x,y),c);push(rows[j](x2,y2),c)
   indices.push(k,k+1,k+2,k+1,k+3,k+2)
  }
 }
 const outline=rows.filter((_,i)=>i%2===0).map(row=>row(-11,.12))
 for(const v of outline)push(v,0x798672)
 indices.push(...T.ShapeUtils.triangulateShape(outline.map(v=>new T.Vector2(v.x,v.z)),[]).flat())
 band(-14,.155,-10.4,.155,0xccbfaa,0xc8bca8)
 band(10.4,.155,14.7,.155,0xccbfaa,0xc8bca8)
 band(14.7,.155,14.7,-1.6,0x656f70)
 band(14.5,.19,14.85,.19,0xddd7c6)
 band(14.85,.19,14.85,-.08,0x948978)
 for(const s of [-1,1]){
  const stripe=[0xb62926,0xd6d4c9] as const
  band(s*7,.037,s*7.52,.037,...stripe)
  for(const x of [7,7.52])band(s*x,-.03,s*x,.037,...stripe)
  band(s*9.98,-.08,s*9.98,.79,0x475462)
  band(s*10.44,-.08,s*10.44,.79,0x65727a)
  band(s*9.97,.79,s*10.45,.79,0xa2abb0)
  band(s*10.19,1.13,s*10.19,1.2,0x71848a)
  band(s*10.19,1.2,s*10.27,1.2,0xbdc9ca)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices);g.computeVertexNormals()
 const out=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.86}))
 out.name='Marina quay';out.receiveShadow=true
 return out
}

export function marina(scene:T.Scene,path:Route,add:Add,kit:ReturnType<typeof roadside>,shops:ReturnType<typeof retail>,grow:(i:number,s:number)=>boolean,quality:number){
 scene.add(quay(path))
 const lots=marinaLots(path)
 const ivory=0xf6ead7,metal=0x35444a
 for(const {p,t,u,w,i} of lots){
  const a=Math.atan2(t.x,t.z),width=2*w-1,levels=[2,4,1,3,2,5,3][i%7]
  const wall=[0xd8906c,0x91babc,0xe9dabc,0xefbe84,0xb5b9c8,0xe7c1ae][i%6]
  const accent=[0x146868,0x974034,0x294463,0xc18844,0x48674e][i%5]
  const top=4.2+levels*3
  const at=(x:number,y:number,z=0)=>p.clone().addScaledVector(u,x-5.7).addScaledVector(t,z).setY(y)
  add(0x908474,at(5.4,.18),13.5,.36,width+.8,a)
  add(wall,at(6,top/2+.18),12,top-.36,width,a)
  add(ivory,at(6,top+.19),12.7,.38,width+.7,a)
  add(i%2?accent:0xb6aca0,at(7,top+.98,i%2?3:-3),5.3,1.2,6,a)
  // Recessed shop bays and threshold, with sign mounted under the first balcony.
  add(0x243944,at(-.08,1.65),.2,2.56,width-1,a)
  for(let k=-2;k<=2;k++)add(ivory,at(-.23,1.65,k*(width-1)/4),.38,2.58,.24,a)
  add(0x476474,at(-.27,1.54,1.26),.19,2.34,2.14,a)
  add(0xc8c7ae,at(-.41,1.41,.56),.12,.66,.07,a)
  add(0xb5aa93,at(-1.57,.18,1.26),.66,.22,3.4,a)
  add(accent,at(-.86,2.85),1.86,.19,width-.44,a)
  add(metal,at(-.195,3.49),.43,1.02,8.76,a)
  shops.sign(at(-.42,3.49),a+Math.PI/2,8.45,.92)
  for(const z of [-1,1]){
   add(0xffe3a8,at(-1.61,2.73,z*width*.26),.15,.08,width*.36,a,1)
   add(accent,at(6,top*.5+.4,z*(width/2+.03)),.82,top-.9,.14,a)
  }
  const bays=3+i%3,span=(width-1)/bays
  for(let j=0;j<levels;j++){
   const y=4.2+j*3
   for(let k=0;k<bays;k++){
    const z=(k-(bays-1)*.5)*span,lit=(i*5+7*k+j*3)%9===0
    add(lit?0xffd79b:j%2?0x426073:0x294355,at(-.06,y+1.37,z),.16,2,span-.58,a,lit?1:0)
    if(quality>0)add(ivory,at(-.17,y+1.37,z),.09,2,.09,a)
   }
   for(const side of [-1,1])for(const x of [3,9])
    add(0x395062,at(x,y+1.39,side*width/2),4.3,1.7,.17,a)
   const balcony=(i+j)%3!==0,b=balcony?1.68:.42
   add(ivory,at(-b/2+.04,y),b+.12,.2,width+.22,a)
   if(balcony){
    add(accent,at(-b,y+.9),.11,.12,width,a)
    add(0x738d90,at(-b,y+.47),.09,.76,width,a)
    for(const end of [-1,1])add(ivory,at(-b/2,y+.52,end*(width/2-.08)),b,.86,.18,a)
   }
  }
 }
 const count=Math.ceil(path.length/5)
 const sails:number[]=[]
 const gardens:T.Vector3[]=[],shore=Array.from({length:count},(_,i)=>path.pos(path.length*i/count))
 const occupied:Lot[]=[]
 const wheel=path.pos(165,81)
 for(let i=0;i<count;i++){
  const d=path.length*i/count,t=path.dir(d),a=Math.atan2(t.x,t.z)
  const at=(x:number,y:number,z=0)=>path.pos(d,x).addScaledVector(t,z).setY(y)
  for(const s of [-1,1]){
   add(metal,at(s*10.23,.99),.12,.46,.12,a)
   if(i%2===0)add(0xffedcc,at(s*9.96,.66),.09,.11,.38,a,1)
   if(path.expanded&&d<300)continue
   if(i%8===(s<0?0:4)){
    add(metal,at(s*11,3.43),.17,6.6,.17,a)
    add(metal,at(s*10.06,6.72),2.1,.14,.23,a)
    add(0xffe3ba,at(s*9.5,6.62),1,.1,.31,a,1)
   }else if(i%4===2&&grow(i,s)){
    const x=12.58*s,h=5.8+Math.sin(i)*1.13
    add(0xad9781,at(x,.38),1.58,.5,1.58,a,17)
    add(0x45372a,at(x,.626),1.37,.06,1.37,a,17)
    if(!kit.place('Palm',at(x,.6),5,h,5,a+i,0xffffff)){
     add(0x846043,at(x,.58+h/2),.33,h,.33,a,17)
     for(let k=0;k<7;k++){
      const b=k*Math.PI*2/7
      add(0x387150,at(x,h+.49).add(new T.Vector3(Math.cos(b),0,-Math.sin(b))),2.6,.85,1,b,19,-.24)
     }
    }
   }else if(s<0&&i%3===1&&grow(i,s)){
    kit.place('Scrub',at(-12.8,.145),2.1,.85,2.2,a+i,i%2?0x618341:0x49744b)
   }
  }
  // Fill the wide inner bends with planted courtyards. Space by world distance:
  // the inside of a hairpin is much shorter than the race line.
  if(i%2===0&&grow(i,-1)){
   const p=at(-21-i%5,.12)
   if(lots.every(b=>distance(b,p)>3.8)&&gardens.every(q=>p.distanceToSquared(q)>49)
      &&shore.every(q=>p.distanceToSquared(q)>18*18)){
    gardens.push(p)
    add(0x8b7964,p.clone().setY(.3),5,.45,5,a,17)
    add(0x495938,p.clone().setY(.52),4.7,.1,4.7,a,17)
    kit.place('Palm',p.clone().setY(.54),6,6+i%4,6,a+i,0xfff4dc)
    for(let j=0;j<4;j++){
     const b=a+j*Math.PI/2
     kit.place('Scrub',p.clone().setY(.55).add(new T.Vector3(Math.cos(b)*1.48,0,Math.sin(b)*1.48)),1.6,.88,1.55,b,0x52743f)
    }
   }
  }
  // Keep the whole pier and its moored yacht clear of the wheel, other berths and bends.
  if(i%20!==10)continue
  const lot={p:path.pos(d,31),u:new T.Vector3(-t.z,0,t.x),t,w:10,r:18,i}
  if(distance(lot,wheel)<29||occupied.some(b=>!separated(lot,b)))continue
  let ok=true
  for(let j=0;j<count;j++)if(Math.abs(j-i)>4&&Math.abs(j-i)<count-4&&distance(lot,shore[j])<17){ok=false;break}
  if(!ok)continue
  occupied.push(lot)
  add(0x654932,at(23,.24),18,.24,3.4,a)
  add(0x73583e,at(34,.24),4,.24,17,a)
  for(let k=0;k<18;k++)add(k%3?0xa38060:0xb58a69,at(14.5+k,.402),.98,.09,3.4,a)
  for(let z=-8;z<=8;z++)add(0xb28d6c,at(34,.402,z),4,.09,.98,a)
  for(const x of [16,21,26,30,33,35])for(const s of [-1,1]){
   const z=s*(x<32?1.55:7.75)
   add(0x5c4937,at(x,.04,z),.34,2,.34,a)
   add(ivory,at(x,1.06,z),.4,.14,.4,a)
  }
  const hull=i%60===10?0x245073:ivory
  add(hull,at(41,.16),3.8,.89,9,a)
  add(0x384555,at(41,.63),3.88,.15,9.08,a)
  add(ivory,at(41,1.04,-1),3,.72,4,a)
  add(0x254053,at(41,1.35,-1),3.1,.36,4.08,a)
  add(ivory,at(41,1.56,-1),3.26,.11,4.28,a)
  if(i%60!==30){
   add(metal,at(41,6),.14,11,.14,a)
   add(ivory,at(41,1.88,2),.11,.11,4,a)
   for(const v of [at(41,1.9),at(41,1.9,4),at(41,11.36)])sails.push(...v.toArray())
  }
 }
 if(sails.length){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(sails,3));g.computeVertexNormals()
  scene.add(new T.Mesh(g,new T.MeshStandardMaterial({color:ivory,side:T.DoubleSide})))
 }
 if(path.expanded){
  for(const d of [16,284]){
   const t=path.dir(d),a=Math.atan2(t.x,t.z)
   for(const s of [-1,1]){
    add(0xb74331,path.pos(d,s*11.55).setY(19),2,40,4,a)
    add(0xffedbc,path.pos(d,s*11.55).setY(38.5),2.1,.6,4.1,a,1)
   }
   for(const y of [15,26,36])add(0xbe4937,path.pos(d).setY(y),22,1.6,3,a)
  }
  for(const s of [-1,1]){
   const cable=(j:number)=>path.pos(16+268*j/68,s*11.55).setY(6+30*((j-34)/34)**2)
   for(let j=0;j<68;j++){
    const start=cable(j),v=cable(j+1).sub(start)
    if(j%2===0&&j)add(0xdfd5b6,start.clone().multiply(new T.Vector3(1,.5,1)),.14,start.y,.16)
    add(0xc05039,start.addScaledVector(v,.5),.52,.64,v.length()+.035,Math.atan2(v.x,v.z),0,0,-Math.asin(v.y/v.length()))
   }
  }
 }
}
