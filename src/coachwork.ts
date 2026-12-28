import * as T from 'three'
import {fit} from './fit.ts'
import type {Kit} from './workshop.ts'

// Body-local deck heights at x=.44 and z=-1.99 measured on the Blender shells.
// Wing height, half-span and bumper depth follow the individual silhouettes.
export const decks=[
 [.912,1.23,.976,2.29],[.913,1.16,.938,2.29],[.845,1.19,1.016,2.28],
 [.984,1.31,.89,2.26],[.891,1.36,1.014,2.28],[.998,1.33,.964,2.28],
 [1.007,1.29,.997,2.28],[.933,1.21,.954,2.28],[.982,1.239,1.036,2.28],
 [1.014,1.39,.982,2.24],[.89,1.41,1.004,2.27],[.934,1.21,.958,2.29]
]
type Point=[number,number,number]
const graphite=0x242832,edge=0x48505a,black=0x10141a,steel=0x9099a1
// One indexed batch per rigid assembly, with flat facets and closed ends.
class Batch{
 vertices:number[]=[];colors:number[]=[];index:number[]=[]
 strip(rows:Point[][],color:number){
  const c=new T.Color(color)
  const face=(points:Point[])=>{
   const n=this.vertices.length/3
   for(const p of points){this.vertices.push(...p);this.colors.push(c.r,c.g,c.b)}
   for(let i=1;i<points.length-1;i++)this.index.push(n,n+i,n+i+1)
  }
  face(rows[0].slice().reverse());face(rows[rows.length-1])
  rows.slice(1).forEach((b,i)=>{
   const a=rows[i]
   a.forEach((v,j)=>{const k=(j+1)%a.length;face([v,a[k],b[k],b[j]])})
  })
 }
 beam(a:Point,b:Point,w:number,d:number,color:number){
  const u=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
  const v=new T.Vector3(0,Math.abs(u.y)>.9?0:1,Math.abs(u.y)>.9?1:0).cross(u).normalize()
  const t=u.clone().cross(v)
  this.strip([a,b].map(p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>
   new T.Vector3(...p).addScaledVector(v,i*w/2).addScaledVector(t,j*d/2).toArray() as Point)),color)
 }
 attach(parent:T.Object3D,name:string){
  if(!this.index.length)return
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.vertices,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
  g.setIndex(this.index);g.computeVertexNormals()
  const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.54,roughness:.34}))
  m.name=name;m.castShadow=true;parent.add(m)
 }
}

export function coachwork(body:T.Object3D,id:number,k:Kit){
 const [y,h,span,z]=decks[id],b=new Batch(),accent=k.Accent??edge
 if(id===4)apexAero(b,k)
 const wing=k.WingKit||0
 const stock=body.getObjectByName('StockWing') as T.Mesh
 if(stock&&!Array.isArray(stock.material))stock.material.side=T.DoubleSide
 if(wing===3){
  // Cambered blade, tapered trailing edge and curved tips.
  b.strip(Array.from({length:17},(_,i)=>{
   const u=(i-8)/8,x=u*span,v=h+.038*u*u,a=-2.066+.082*u*u
   return [[x,v+.044,a-.15],[x,v+.023,a-.15],[x,v-.016,a+.065],[x,v,a+.134],[x,v+.019,a+.091]] as Point[]
  }),graphite)
 }
 for(const s of [-1,1]){
  const x=s*.44
  if(wing===3||(!wing&&id===3)){
   const tip=wing===3?h:1.263,top=wing===3?s*.516:s*.619
   const end=wing===3?-2.031:-1.87
   b.beam([x,y-.028,-1.99],[x,y+.021,-1.99],.122,.208,edge)
   b.beam([x,y,-1.99],[top,tip,end],.041,.105,graphite)
   b.beam([top,tip-.018,end],[top,tip+.008,end],.092,.15,black)
   for(const a of [-2.067,-1.913])b.beam([x,y+.019,a],[x,y+.026,a],.017,.017,steel)
   if(wing===3){
    const f=s*span
    b.strip([f-s*.016,f+s*.009].map(q=>[[q,h-.051,-2.16],[q,h+.127,-2.16],[q,h+.082,-1.884],[q,h+.003,-1.835],[q,h-.037,-1.943]]),graphite)
    b.beam([f,h+.116,-2.16],[f,h+.074,-1.884],.029,.008,accent)
   }
  }
  if(wing===1&&id!==9&&id!==11){
   // Existing GT neck slopes rearwards as it rises.
   const foot=[.904,.926,.848,.989,.915,.996,1.016,.995,.932,0,.892][id]
   const a=-1.87-fit[id][1]-(foot-.852)*.5
   b.beam([s*.525,foot-.055,a],[s*.525,foot+.018,a],.134,.204,graphite)
  }
  if(id!==9&&id!==11){
   // Recessed valance lip, fin returns and machined exhaust surrounds.
   b.strip([0,.42,.81,.955].map(u=>{
    const a=-z+.113*u*u
    return [[s*u,.112,a-.035],[s*u,.138,a-.019],[s*u,.173,a+.13],[s*u,.114,a+.134]]
   }),black)
   for(const r of fit[id].slice(2)){
    const rad=k.PipeKit?.096:.09,depth=k.PipeKit?-2.328:-2.303
    b.strip(Array.from({length:25},(_,i)=>{
     const t=i*Math.PI/12
     return [[rad,depth+.04],[rad,depth+.004],[rad-.004,depth],[rad-.009,depth],[rad-.009,depth+.04]].map(([a,d])=>[s*r+a*Math.cos(t),.338+a*Math.sin(t),d] as Point)
    }),k.PipeKit===2?0xb56638:k.PipeKit===1?0x5771ab:steel)
   }
  }
  if(k.DiffuserKit===2){
   for(const u of [.102,.285,.466,.666,.853]){
    if(id!==9&&fit[id].slice(2).some(r=>Math.abs(r-u)<.113))continue
    b.strip([u-.012,u+.012].map(q=>[[s*q,.092,-z-.067],[s*q,.205,-z-.03],[s*q,.246,-z+.259],[s*q,.133,-z+.35]]),graphite)
   }
   b.beam([0,.102,-z-.046],[s*.91,.108,-z+.024],.11,.032,black)
  }
  if(k.LipKit===2){
   const nose=id===11?2.407:id===9?2.38:2.34
   b.strip([0,.51,.88,1.032].map(u=>{
    const a=nose-.156*u*u
    return [[s*u,.077,a],[s*u,.111,a-.013],[s*u,.141,a-.214],[s*u,.09,a-.213]]
   }),graphite)
   b.beam([s*1.02,.094,nose-.163],[s*1.022,.204,nose-.28],.026,.129,accent)
  }
  if(k.SillKit===2){
   b.strip([[-.93-fit[id][1],.29],[-.69,.161],[.68,.144],[.92+fit[id][0],.2]].map(([a,t])=>
    [[s*.932,.115,a],[s*1.095,.107,a],[s*1.082,t,a],[s*.936,t-.018,a]]),graphite)
   b.beam([s*1.092,.118,-.91-fit[id][1]],[s*1.092,.118,.905+fit[id][0]],.014,.017,accent)
  }
 }
 b.attach(body,'Coachwork')
}

export function wheelTrim(w:T.Group,id:number,k:Kit,alloy:number){
 const s=Math.sign(w.position.x),b=new Batch()
 const face=id===9?.144:id===11?.139:.14
 const at=(r:number,angle:number,x:number):Point=>[s*x,r*Math.cos(angle),r*Math.sin(angle)]
 if(id===4&&!k.WheelKit){
  for(let i=0;i<10;i++){
   const t=i*Math.PI/5
   b.strip([[.041,.21,.165],[.089,.128,.149],[.177,.061,.122],[.272,.046,.151],[.29,.05,.154]].map(([r,a,x])=>
    [at(r,t-a,x-.028),at(r,t+a,x-.028),at(r,t+a,x),at(r,t-a,x)]),k.RimColor??(alloy===0xb5bac5?0x363a43:alloy))
  }
  b.strip(Array.from({length:7},(_,i)=>{
   const t=i*Math.PI/3
   return [at(.011,t,.176),at(.044,t,.176),at(.037,t,.185),at(.011,t,.185)]
  }),graphite)
 }
 if(k.WheelKit===3||k.WheelKit===4){
  const split=k.WheelKit===3,n=split?5:8+id%3
  for(let i=0;i<n;i++){
   const t=i*2*Math.PI/n
   for(const q of split?[-1,1]:[1]){
    b.strip([[.042,t,.148,face],[.137,t+q*.056,.065,face-.024],[.275,t+q*(split?.189:.215),split?.033:.068,face]].map(([r,a,d,x])=>
     [at(r,a-d,x-.026),at(r,a+d,x-.026),at(r,a+d,x),at(r,a-d,x)]),alloy)
   }
   b.beam(at(.056,t,face),at(.056,t,face+.012),.014,.014,steel)
  }
 }
 if(k.SideRing>=3){
  const n=k.SideRing===3?36:16
  for(let i=0;i<n;i++){
   const t=i*Math.PI*2/n
   b.strip([t,t+Math.PI/n].map(a=>[at(.315,a,face-.024),at(.331,a+.024,face-.024),at(.331,a+.024,face+.004),at(.315,a,face+.004)]),k.SideRing===3?0xdddcd1:0xebaf24)
  }
 }
 b.attach(w,'WheelTrim')
}

// Factory Apex RS parts use body-local coordinates and share the existing trim batch.
function apexAero(b:Batch,k:Kit){
 const weave=0x20232a
 for(const s of [-1,1]){
  // Swept intake surround from the sill into the flared rear shoulder.
  b.strip([[.247,-.446,-.631,1.023],[.282,-.52,-.69,1.042],[.49,-.63,-.79,1.076],
   [.638,-.673,-.85,1.091],[.712,-.65,-.83,1.089],[.76,-.61,-.76,1.059],[.819,-.506,-.626,.995]].map(([y,a,z,x])=>
   [[s*.91,y,a],[s*(x-.066),y,a],[s*x,y,z+.032],[s*(x-.012),y,z],[s*.93,y,z]]),weave)
  for(const y of [.34,.42,.5]){
   const z=-.516-(y-.26)*.5
   b.beam([s*.976,y,z+.012],[s*1.041,y+.01,z-.09],.022,.012,black)
  }
  if(!k.LipKit){
   b.strip([[0,2.386],[.67,2.36],[.87,2.28],[.982,2.15],[1.012,1.81]].map(([u,z])=>
    [[s*u,.105,z],[s*u,.135,z],[s*u,.166,z-.19],[s*u,.11,z-.22]]),weave)
   for(const y of [.27,.38]){
    b.strip([[2.192,.77,0],[2.118,.948,.008],[1.97,.99,.024],[1.845,1.02,.079]].map(([z,x,l])=>
     [[s*(x-.154),y+l,z],[s*x,y+l,z],[s*x,y+l+.016,z],[s*(x-.154),y+l+.028,z]]),black)
   }
  }
  if(!k.WingKit){
   const x=s*.49
   b.beam([x,.87,-1.985],[x,.921,-1.985],.123,.196,weave)
   b.strip([[.895,-2,.067],[1.229,-1.816,.046],[1.35,-1.775,.042],[1.377,-1.833,.06],[1.37,-1.962,.056]].map(([y,z,d],i)=>
    i<3?[[x-.024,y,z-d],[x+.024,y,z-d],[x+.024,y,z+d],[x-.024,y,z+d]]:
    [[x-.024,y-d/2,z],[x+.024,y-d/2,z],[x+.024,y+d/2,z],[x-.024,y+d/2,z]]),weave)
   b.strip([1.005,1.028].map(u=>[[u*s,1.388,-2.168],[u*s,1.415,-1.912],[u*s,1.376,-1.835],
    [u*s,1.287,-1.87],[u*s,1.257,-2.096],[u*s,1.28,-2.18]]),black)
  }
  if(!k.DiffuserKit)b.strip([[-1.83,.963,.18],[-1.935,1.014,.307],[-2.147,.976,.344],[-2.274,.898,.394]].map(([z,x,y])=>
   [[s*(x-.17),.148,z],[s*x,.118,z],[s*(x+.013),.17,z],[s*(x-.026),y,z],[s*(x-.17),y,z]]),weave)
 }
 if(!k.WingKit)b.strip(Array.from({length:17},(_,i)=>{
  const x=(i-8)*.127,v=1.335+.016*x*x
  return [[x,v+.035,-2.157],[x,v-.004,-2.088],[x,v-.016,-1.914],[x,v+.014,-1.862],[x,v+.031,-1.993],[x,v+.058,-2.157]]
 }),weave)
}
