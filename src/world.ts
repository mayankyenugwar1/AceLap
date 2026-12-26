import {shoreline} from './shoreline.ts'
import {roadside} from './roadside.ts'
import {streetLighting,blossom} from './lighting.ts'
import {retail,frontage,concrete,infrastructure} from './district.ts'
import {wetLane} from './wet.ts'
import {towerSkin,terrainShape} from './scenery.ts'
import {sky as addSky,pavement,banner} from './surfaces.ts'
import {detail,normal,pigment} from './materials.ts'
import * as T from 'three'
import {V,mesh,box} from './models.ts'
// Long routes share the grid and timing system with the club circuits.
const routes = [
 [[0,0],[0,310],[144,425],[310,400],[470,480],[591,362],[498,196],[542,12],[408,-185],[210,-120],[75,-204]],
 [[0,0],[0,470],[261,665],[598,440],[640,173],[823,-129],[617,-357],[365,-235],[135,-290]],
 [[0,0],[-71,235],[104,416],[282,290],[492,476],[720,222],[506,50],[676,-190],[412,-323],[231,-112],[57,-202]],
 [[0,0],[0,390],[125,560],[445,571],[663,410],[680,162],[472,35],[563,-240],[240,-345],[18,-222]],
 [[0,0],[152,325],[397,528],[599,370],[457,140],[728,-87],[507,-291],[312,-171],[112,-249]],
 [[0,0],[0,588],[195,747],[390,580],[287,310],[463,144],[634,295],[816,90],[646,-222],[376,-149],[128,-271]],
 [[0,0],[0,522],[208,723],[535,694],[724,451],[460,229],[705,-76],[496,-316],[267,-202],[96,-249]]
]
export function extendedCircuit(index:number){return buildCircuit(index,index<7)}
export function circuit(index:number){return buildCircuit(index,false)}
function buildCircuit(index:number,expanded:boolean){
 if(index===7){
 const length=402.336*8 // One timing sector is exactly a quarter mile.
 return {expanded,site:index,open:true,length,pos:(d:number,x=0)=>new V(-x,0,d),dir:(_d:number)=>new V(0,0,1),bend:(_d:number)=>0}
 }
 const points=(expanded?routes[index]:[
 [[0,0],[0,145],[72,207],[194,210],[249,159],[206,56],[267,-18],[188,-99],[44,-91]],
 [[0,0],[0,231],[128,316],[296,210],[300,43],[390,-82],[240,-158],[46,-114]],
 [[0,0],[-31,105],[51,197],[132,137],[234,223],[345,110],[240,24],[315,-89],[188,-148],[105,-52],[25,-89]]
 ,[[0,0],[0,185],[65,269],[212,266],[304,191],[310,64],[228,15],[258,-114],[107,-154],[0,-107]]
 ,[[0,0],[75,152],[235,222],[279,165],[212,66],[323,-43],[231,-136],[55,-101]]
 ,[[0,0],[0,275],[91,348],[180,272],[135,143],[220,66],[290,137],[382,41],[298,-102],[64,-120]]
 ,[[0,0],[0,243],[94,332],[248,321],[342,205],[210,107],[324,-32],[234,-145],[46,-104]]
 ,[[0,0],[0,182],[44,235],[107,190],[85,112],[143,57],[195,113],[231,210],[329,156],[309,35],[211,-45],[62,-80]]
 ][index===8?7:index]).map(([x,z],i)=>new V(x,index===2?(expanded?21:16)*Math.sin(i*1.3):0,z))
 const path=new T.CatmullRomCurve3(points,true);path.arcLengthDivisions=1800
 const length=path.getLength()
 const at=(d:number)=>((d/length)%1+1)%1
 const dir=(d:number)=>path.getTangentAt(at(d))
 const pos=(d:number,x=0)=>{const t=dir(d);return path.getPointAt(at(d)).addScaledVector(new V(-t.z,0,t.x).normalize(),x)}
 const bend=(d:number)=>dir(d-2).cross(dir(d+2)).y/ -4
 return {expanded,site:index,pos,dir,length,bend}
}
export function light(scene:T.Scene,index:number){
 const sky=[0x142336,0xffd3ac,0xa4ccdc,0x101721][index]
 scene.background=new T.Color(sky);scene.fog=new T.FogExp2(sky,index===3?.024:index===0?.007:.005)
 scene.add(new T.HemisphereLight(index===0?0x8daaff:0xffffff,0x464a53,index===0?.86:1.55))
 const sun=new T.DirectionalLight(index===1?0xffca81:0xe5f6ff,index===0?.84:2.3);sun.position.set(30,55,20);scene.add(sun,sun.target);for(const o of scene.children)if(o instanceof T.Light)o.layers.enable(1);return sun
}
export function studio(scene:T.Scene){
 light(scene,3)
 const floor=box(scene,0x182030,70,.2,70,0,-.11,0);floor.receiveShadow=true
 for(let i=0;i<48;i++){
 const a=i*Math.PI/24,x=Math.sin(a),z=Math.cos(a)
 box(scene,0x101622,1.8,12,.4,16*x,5,16*z).rotation.y=a
 box(scene,i%4?0x3e566a:0x77ffff,.06,8,.1,15.6*x,4,15.6*z,true)
 if(i%2===0)box(scene,0xbdffff,.12,.05,10,9*x,6,9*z,true).rotation.y=a
 }
 for(const r of [3.6,3.72,8,14]){
 mesh(scene,new T.RingGeometry(r,r+.035,128),r===3.6?0x51faff:0x516575,0,.01,0,true).rotation.x=-Math.PI/2}
 const rim=new T.PointLight(0x00ecff,65,16);rim.position.set(-3,3,3);scene.add(rim)
 const red=new T.PointLight(0xff1234,25,9);red.position.set(1,1,-3);scene.add(red)
 return rim
}
export function landscape(scene:T.Scene,index:number,path:ReturnType<typeof circuit>,quality=2,mode=0,reflections=quality,vegetation=3){
 const shops=retail(scene,index)
 const kit=roadside(scene,quality)
 const site=index
 const grow=(i:number,s:number)=>Math.abs(Math.sin(i*67.31+19*s)*7467)%1<[.45,.7,.9,1][vegetation]
 index=site===3||site===6?0:site>=4?1:index
 const {pos,dir}=path,length=site===7?480:path.length
 const sun=light(scene,site===3||site===6?1:index)
 if(site===3){
 scene.fog=new T.FogExp2(0xf4b568,.0085)
 sun.color.setHex(0xffc274);sun.intensity=3.5
 }
 addSky(scene,site===3||site===7?3:site===6?1:site>=4?2:index)
 scene.environmentIntensity=index?.31:.58
 if(site>=4){
 const fog=[0xb0dde7,0xc9d8dd,0x868bbb,0xfac492,0x93bdc6][site-4]
 scene.fog=new T.FogExp2(fog,site===6?.005:.0038)
 sun.color.setHex([0xfff2da,0xfffaff,0xffc1ba,0xd0f3ff][site-4])
 }
 const asphalt=pavement(site===0||site===3?0:1)
 if(site===3){asphalt.roughness=.78;asphalt.color.setHex(0x796852);asphalt.envMapIntensity=.39}
 const center=Array.from({length:Math.ceil(length/6)},(_,i)=>pos(i*6))
 const clear=(p:T.Vector3,r:number)=>center.every(v=>(p.x-v.x)**2+(p.z-v.z)**2>(r+11)**2)

 // Reserve oriented footprints for buildings on the insides of bends.
 const plots:{p:T.Vector3,w:number,d:number,a:number}[]=[]
 function reserve(p:T.Vector3,w:number,d:number,a:number){
  for(const b of plots){
   if(p.distanceToSquared(b.p)>(w+d+b.w+b.d)**2)continue
   const dx=p.x-b.p.x,dz=p.z-b.p.z
   const separate=[a,b.a,a+Math.PI/2,b.a+Math.PI/2].some(r=>
    Math.abs(dx*Math.cos(r)-dz*Math.sin(r))>
    w*Math.abs(Math.cos(a-r))+d*Math.abs(Math.sin(a-r))+b.w*Math.abs(Math.cos(b.a-r))+b.d*Math.abs(Math.sin(b.a-r))+.08)
   if(!separate)return false
  }
  plots.push({p,w,d,a});return true
 }
 const colors=new Map<string,number[]>(),batches=new Map<string,T.Matrix4[]>(),dummy=new T.Object3D()
 function add(c:number,p:T.Vector3,w:number,h:number,d:number,a=0,type=0,roll=0,pitch=0){
 dummy.position.copy(p);dummy.rotation.set(pitch,a,roll,"YXZ");dummy.scale.set(w,h,d);dummy.updateMatrix()
 if((type===2||type===3||type===4)&&!clear(p,Math.max(w,d)*.94))return
 if(type===6&&kit.ready){
  const sandstone=site===1
  const variant=Math.cos(p.x*3+p.z*4)>0
  kit.place(sandstone?(variant?'Bluff':'Butte'):(variant?'Crag':'Spire'),p,w,h,d,a,c)
  return
 }
 // Let Three.js frustum-cull dense blocks independently.
 const cell=type===2?','+Math.floor(p.x/420)+','+Math.floor(p.z/420):path.expanded&&(type<2||type===3||type===7)?','+Math.floor(p.x/190)+','+Math.floor(p.z/190):''
 const key=(type<2?0xffffff:c)+','+type+cell
 if(type<2){if(!colors.has(key))colors.set(key,[]);colors.get(key)!.push(c)}
 if(!batches.has(key))batches.set(key,[])
 batches.get(key)!.push(dummy.matrix.clone())
 }
 const ground=box(scene,site===4?0x307489:site===8?0x456958:site===5||site===7?0x668255:site===3?0x554c41:[0x080c21,0xc97438,0x315452][index],2600,1,2600,0,index===2?-24:site===4?-.62:-.53,0);if(site===4)ground.position.y=-6
 ground.renderOrder=9000;ground.receiveShadow=true;if(ground.material instanceof T.MeshStandardMaterial){ground.material.metalness=0;ground.material.roughness=.99}
 const n=Math.ceil(length/2),step=length/n
 if(site===0)streetLighting(scene,pos,dir,n,step,quality)
 function ribbon(x:number,w:number,y:number,c:number){
 const pts:number[]=[],ix:number[]=[]
 const apron=site===7?8:0
 for(let i=0;i<=n+apron;i++){
 for(const side of [x-w/2,x+w/2])pts.push(...pos((i-apron)*step,side).add(new V(0,y,0)).toArray())
 const k=i*2;if(i)ix.push(k-2,k-1,k,k-1,k+1,k)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(ix);g.computeVertexNormals()
 const uv:number[]=[]
 for(let i=0;i<=n+apron;i++)uv.push(0,i/n*Math.round(length/14),1,i/n*Math.round(length/14))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const road=mesh(scene,g,c)
 if(w===14){road.material.dispose();road.material=asphalt;road.name='asphalt';if(site!==2&&site!==3&&site!==7)wetLane(scene,g,asphalt,reflections)}
 else if(road.material instanceof T.MeshStandardMaterial){road.material.roughness=.95;road.material.metalness=0
  road.material.map=pigment('cement',w<1?1:7,5)
  if(w<1)road.material.color.setHex(0xffffff)
  else detail(road.material,'cement',7,5,.28)}
 road.material.side=T.DoubleSide;road.receiveShadow=true
 }
 if(index===2){
 for(let i=Math.ceil(n*.234);i<n*.34;i+=8)for(const s of [-1,1])add(0x536574,pos(i*step,s*8).add(new V(0,-22.4,0)),2,44,2)
 // Graded verges follow changes in road elevation and drop away at the bridge.
 for(const s of [-1,1]){
 const pts:number[]=[],ix:number[]=[]
 for(let i=0;i<=n;i++){
 const p=pos(i*step,s*9.8),outer=pos(i*step,s*34)
 outer.y-=4+3*Math.cos(i*.06)
 pts.push(p.x,p.y-.21,p.z,...outer.toArray())
 const k=2*i
 if(i&&(i<n*.234||i>n*.34))ix.push(k-2,k,k-1,k-1,k,k+1)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(ix);g.computeVertexNormals()
 const verge=mesh(scene,g,0x345749);verge.material.side=T.DoubleSide
 // Close the outer edge down to the valley floor, including the abutments.
 const banks:number[]=[],faces:number[]=[]
 for(let i=0;i<=n;i++){
  const k=banks.length/3,offset=i*6+3
  const bottom=pos(i*step,s*42)
  banks.push(...pts.slice(offset,offset+3),bottom.x,-26,bottom.z)
  if(i&&(i<n*.234||i>n*.34)){const last=k-(i===Math.floor(n*.34)+1?4:2);faces.push(last,k,last+1,k,k+1,last+1)}
  if(i===Math.ceil(n*.234)-1||i===Math.floor(n*.34)){
   const j=k+2;banks.push(...pts.slice(offset-3,offset),pts[offset-3],-26,pts[offset-1])
   faces.push(k,k+1,j,j,k+1,j+1)
  }
 }
 const bankGeo=new T.BufferGeometry();bankGeo.setAttribute('position',new T.Float32BufferAttribute(banks,3));bankGeo.setIndex(faces);bankGeo.computeVertexNormals()
 mesh(scene,bankGeo,0x454d40).material.side=T.DoubleSide
 }
 }
 ribbon(0,20,-.02,site===1?0xb68554:site===5||site===8?0x617748:site===2||site===3?0x756958:index?0x595360:0x242635);ribbon(0,14,0,0x303443)
 for(const s of [-1,1])ribbon(s*6.8,.14,.018,0xf4f6ff)
 let seed=28;const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<n;i++){
 const d=i*step,t=dir(d),a=Math.atan2(t.x,t.z)
 const here=(x:number,y:number)=>pos(d,x).add(new V(0,y,0))
 if(path.expanded){
  const accent=[0x57e5ff,0xffb044,0x9befff,0xff692e,0xfff5bd,0xf53345,0xda89ff][site]
  // Portal galleries follow the road grade. Keep the timing gantries clear.
  const phase=d/length
  if(site===2&&phase>.234&&phase<.34){
   add(0x515858,here(0,-.41),20.5,.64,2.48,a)
   if(phase>.275){
    add(0x343940,here(0,7.4),22,.42,2.55,a)
    if(i%4===0)add(0x252930,here(0,6.96),21,.52,.48,a)
    for(const s of [-1,1]){
     add(0x303741,here(10.35*s,7),.41,.96,2.58,a)
     add(0x191e24,here(9.95*s,6.55),.72,.12,2.55,a)
     if(i%4===0){
      add(0x4b5255,here(s*9.56,3.23),.58,6.81,.66,a)
      add(0x838483,here(s*9.56,.56),.91,1.5,1.02,a)
      add(0x30343b,here(s*9.56,6.42),.86,.5,.89,a)
     }
     if(i%2===1){
      add(0x171c23,here(s*4,7.03),5,.29,.61,a)
      add(0xfff5e2,here(s*4,6.86),4.8,.08,.39,a,1)
     }
    }
   }
  }else if(phase>.275&&phase<.34&&site!==4&&site!==5){
   add(0x313b46,here(0,9.8),23,1.3,2.5,a)
   for(const side of [-1,1]){
    add(0x46505a,here(side*10.6,4.5),1,9.4,2.5,a)
    add(accent,here(side*10,1.2),.22,.18,2.4,a,1)
    add(0x202832,here(side*9,8.5),3,1.6,2.5,a)
    if(i%4===0)add(0xfff2da,here(side*4,9),6,.2,.45,a,1)
    if(i%6===0)add(accent,here(side*9.88,4.5),.32,7,.36,a,1)
   }
  }
  if(site===4&&d<300){
   for(const side of [-1,1]){
    const rise=6+28*((d-150)/150)**2
    add(0xc05039,here(side*10,rise),.52,.75,2.6,a)
    if(i%3===0)add(0xdfd5b6,here(side*10,rise/2),.14,rise,.16,a)
    if(i===8||i===142){
     add(0xb74331,here(side*10.6,19),2,40,4,a)
     add(0xffedbc,here(side*10.6,39.3),2.1,.6,4.1,a,1)
     for(const h of [15,26,36])add(0xbe4937,here(0,h),21,1.6,3,a)
    }
   }
  }
  // Grade-separated crossing with open sightlines under the deck.
  if(i===48&&site!==4&&site!==2){
   add(0x434957,here(0,11),104,1.6,14,a)
   for(const side of [-1,1]){
    if(site===1&&clear(here(side*60,0),15))add(0xba8161,here(side*60,4),13,13,14,a,6)
    for(const z of [-5.6,-2,2,5.6])add(0x383c40,here(side*26,9.95).addScaledVector(t,z),52,.55,.37,a)
    for(const x of [31,50])if(clear(here(side*x,0),7)){
     add(0x697684,here(side*x,4.8),2.5,12,10,a)
     add(0x434957,here(side*x,9.7),4,1,13,a)
    }
    add(0x697684,here(side*13,5),2.5,11,11,a)
    add(0x88919a,here(0,12.4).addScaledVector(t,side*6.8),104,1.2,.38,a)
    add(accent,here(0,11).addScaledVector(t,side*7.1),104,.3,.18,a,1)
   }
  }
 }
 if(site===4&&i%8===0){
  for(const side of [-1,1]){
   add(0x283842,here(side*10.14,.72),.12,1.5,.12,a)
   add(0xc9f1ff,here(side*10.14,1.47),.17,.13,.17,a,1)
   for(const h of [.48,1.24])add(0x647786,here(side*10.14,h).addScaledVector(t,step*4),.066,.068,step*8.1,a)
  }
 }
 if(site===4)add(0x797663,here(0,-.37),29,.64,2.6,a)
 if(site===7&&i===0){
 for(const s of [-1,1])add(0x212431,here(s*10,-.1),.42,1,32,a)

 for(const mark of [100,200,300,400]){
  for(const side of [-1,1]){
   const board=pos(mark,side*9).add(new V(0,1.42,0))
   add(0x182434,board,1.9,1,.16,a)
   banner(scene,board.clone().add(new V(0,0,-.1)),a,mark+' M',1.8,'#fff2bd')
  }
 }
 for(let k=0;k<32;k++)add((k+Math.floor(k/16))%2?0xffffff:0x050509,pos(path.length/8+Math.floor(k/16),k%16-7.5).add(new V(0,.026,0)),1,.012,1,a)
 }
 // Low edge markers and fitted service kerbs follow the elevation of the circuit.
 if(i%6===0)for(const side of [-1,1]){
  add(0x454b53,here(side*6.98,.023),.125,.036,.28,a)
  add(site===1||site===3?0xffbc51:0xeee7d6,here(side*6.98,.046),.095,.022,.11,a,1)
 }
 const pitch=-Math.asin(t.y)
 if(i%5===0)for(const lane of (index?[0]:[-2.35,2.35]))add(0xb6bfca,here(lane,.012),.108,.017,2.7,a,0,0,pitch)
 for(const s of [-1,1]){
 add(index?(i%4<2?0xb62926:0xd6d4c9):i%4?0x555964:0xb9b5a8,here(s*7.24,.013),.55,.047,2.08,a,0,0,pitch)
 if(site===7||site===5||site===2){
  add(0xb4b4af,here(s*10.23,.38),.48,.96,2.08,a,20,0,pitch)
  if(i%3===0)add(0x646463,here(s*9.987,.4),.016,.85,.027,a)
 }else add(0x333847,here(s*10.23,.36),.4,.9,2.25,a)
 add(0x707586,here(s*10.23,.84),.44,.09,2.2,a,0,0,pitch)
 if(index===0){add(0x41444a,here(s*10.01,.32),.08,.22,2.19,a);if(i%12<2)add(0xe4a855,here(s*9.97,.56),.06,.1,2.12,a,1)}
 if(i%4===0)add(0xfcefc7,here(s*9.99,.74),.12,.15,.45,a,1)
 if(i%18===0&&site!==2){
 add(0x273240,here(s*10.5,1.21),.13,2.5,.14,a)
 add(0xeceadb,here(s*10.5,2.33),.45,.42,.16,a,1)
 }
 const shift=(x:number,y:number,z=0)=>here(s*x,y).addScaledVector(t,z)
 const panel=(x:number,y:number,w:number,h:number,z=0)=>{
  add(0x202836,shift(x,y,z),.19,h+.14,w+.16,a)
  shops.sign(shift(x-.105,y,z),a-s*Math.PI/2,w,h)
 }
 // Reserve gaps between retail blocks for parking and site services.
 const lot=site!==7&&site!==5&&site!==2&&site!==4&&i%80===32&&clear(shift(20,0),8)&&reserve(shift(19,0),5,7,a)
 if(lot){
  add(0x444957,shift(19,-.07),10,.2,14,a)
  for(let j=-6;j<=6;j+=3)add(0xdbd6b8,shift(18,.04,j),5,.015,.085,a)
  for(const j of [-4.5,1.5,4.5]){
   const color=[0xb94530,0xd1c9bd,0x2d5573,0x363746][(i/8+Math.round(j+5))%4]
   add(0x20232e,shift(18,.16,j),4.32,.26,1.62,a)
   add(color,shift(18,.62,j),4.35,.67,1.84,a)
   add(0x253848,shift(18.27,1.13,j),2.42,.53,1.61,a)
   add(color,shift(18.27,1.42,j),2.47,.1,1.65,a)
   for(const e of [-1,1]){
    add(0xffe9ba,shift(15.78,.74,j+e*.59),.09,.16,.44,a,1)
    for(const u of [-1,1])add(0x141926,shift(18+u*1.34,.38,j+e*.84),.72,.29,.72,a+Math.PI/2,17,Math.PI/2)
   }
  }
  add(0x80818b,shift(13.5,.76,-5),1.19,1.48,.74,a)
 }
 if(site===3&&i%80===17&&clear(shift(34,0),13)&&reserve(shift(34,0),7,10,a)){
  for(const z of [-4.8,4.8]){
   add(0x9fa5a4,shift(34,6,z),7.8,12.4,7.8,a,17)
   for(const y of [1,4,7,10,12.2])add(0x4d5b63,shift(34,y,z),8,.21,8,a,17)
   add(0xd18542,shift(30,6,z),.22,12,.22,a,17)
   add(0x505859,shift(34,12.6,z),2.1,1,2.1,a,17)
  }
  add(0xf4c477,shift(34,13.2),.53,9.8,.53,a+Math.PI/2,17,Math.PI/2)
 }
 if(site===3&&i%32===7&&clear(here(s*14,0),1)){
  add(0x404452,here(s*13.88,2.2),.22,4.68,.22,a)
  for(let j=0;j<5;j++)add(0xe5a12d,here(s*13.88,.37+j*.32),.24,.14,.24,a)
  add(0xffc36c,here(s*13.88,4.58),.29,.19,.29,a,1)
 }
 if(site===3&&i%64===8&&clear(shift(37,0),15)){
  for(const j of [-1,1]){
   add(0x804f36,shift(24,3.1,j*4.8),1.28,6.2,1.28,a,17)
   if(j===1)add(0xb58962,shift(24,6.16,0),1.31,9.6,1.31,a+Math.PI/2,17,Math.PI/2)
   if(j===1)for(const q of [-4,0,4])add(0x46464c,shift(24,6.16,q),1.48,1.48,.25,a)
  }
  // Rail crane above the rear loading yard.
  for(const j of [-9,9]){
   add(0xcc7036,shift(35,10,j),1.45,20,1.45,a)
   for(let q=0;q<5;q++)add(0x323841,shift(35,2+4*q,j),1.54,.45,1.54,a)
  }
  add(0xd57532,shift(35,19.8),2.45,1.37,28,a)
  add(0x293342,shift(35,18.35,-4),2.1,1.61,3.25,a)
  for(const j of [-5,-3])add(0x25232f,shift(35,14,j),.09,8,.09,a)
  add(0x8f4438,shift(35,8.62,-4),3,2.8,8,a)
 }
 if(site===3&&i%32===2){
  for(let j=0;j<3;j++){
   add(0xf57823,shift(11.46,.54,j*1.46),.49,.97,.49,a,17)
   add(0xf4e9db,shift(11.46,.64,j*1.46),.51,.24,.51,a,17)
  }
 }
 if((site===5||site===7)&&i%4===2){
  add(0x454e56,shift(10.62,1.57),.09,3.27,.09,a)
  for(const h of [1.42,2.81])add(0x454e56,shift(10.62,h),.05,.05,8.27,a)
  if(i%32===2){
   add(0x303343,shift(11.08,6.13),.27,12.6,.27,a)
   for(const h of [11.88,12.87]){
    add(0x454e56,shift(11.08,h),.19,.19,3.85,a)
    for(let q=-1;q<=1;q++){
     add(0x303343,shift(10.88,h,q*1.32),.53,.88,1.17,a)
     add(0xfff3d9,shift(10.6,h,q*1.32),.05,.63,.94,a,1)
    }
   }
  }
 }
 if(!kit.ready&&site===8&&s<0&&i%12===3&&clear(shift(19,0),6)){
  add(0x27544c,shift(19,1.24),7,2.68,13,a)
  for(let j=0;j<3;j++)add(0x295443,shift(19,3.2,j*4-4),4,7+j*1.4,4,a,7)
 }
 // Forward-facing signs stand on two posts outside the barrier.
 if(!(site===2&&i>n*.227&&i<n*.35)&&i%48===(s>0?12:36)&&!(site===0&&i>=90&&i<137)&&clear(shift(14.6,0),3.3)){
  const y=site===3?5.1:site===0||site===6?6.45:3.45
  for(const dx of [-1.93,1.93])add(0x354455,shift(14.6+dx,y/2-1),.14,y+2,.16,a)
  add(0x182532,shift(14.6,y),6.53,1.48,.24,a)
  shops.sign(shift(14.6,y,-.134),a,6.3,1.25)
 }
 if((site===0||site===6)&&i%96===30&&clear(shift(12,0),.8)){
  add(0x303343,shift(12,2.68),2.42,.17,5.41,a)
  for(const j of [-2.44,2.44])add(0x707586,shift(12.9,1.35,j),.13,2.7,.13,a)
  add(0x344c66,shift(12.98,1.53),.09,1.98,4.9,a)
  add(0xadb3b6,shift(12.42,.54),.65,.13,4.4,a)
  for(const j of [-1.9,1.9])add(0x303343,shift(12.42,.26,j),.32,.52,.16,a)
  add(0x205548,shift(12,.51,3.2),.67,.96,.67,a)
  add(0x141926,shift(12,1.02,3.2),.71,.1,.71,a)
 }
 if((site===0||site===6)&&i%147===19){
  if(s===1)for(let j=-8;j<=8;j++)add(0xc9ced1,here(j*.74,.013),.39,.009,2.84,a)
  add(0x303343,shift(10.7,2.43),.15,4.9,.15,a)
  add(0x101623,shift(10.7,4.3),.48,1.4,.36,a)
  for(let j=0;j<3;j++){
   const bulb=new T.Mesh(new T.SphereGeometry(.13,7,5),new T.MeshBasicMaterial())
   bulb.name='signal';bulb.userData.channel=j;bulb.position.copy(shift(10.7,3.89+.41*j,-.19));scene.add(bulb)
  }
 }
 if(site===4){
  if(i%10===3&&grow(i,s)&&clear(shift(12.55,0),1)){
   const h=5.4+Math.sin(i)*1.04
   add(0xa29989,shift(12.55,.2),1.37,.5,1.37,a,17)
   add(0x433c2f,shift(12.55,.46),1.21,.08,1.21,a,17)
   if(!kit.place('Palm',shift(12.55,0),5.3,h,5.3,a+i,0xffffff)){
   add(0x865739,shift(12.55,h/2-.24),.34,h+1.1,.34,a,17)
   for(let j=0;j<10;j++){
    const b=j*2.4+a
    add(j%2?0x397849:0x529851,shift(12.55,h+j%3*.18).add(new V(Math.cos(b)*1.2,0,-Math.sin(b)*1.2)),3.65,2.1,1.24,b,19,-.16)
   }
  }
  }
  if(s>0&&i%48===12&&clear(shift(26,0),14)){
   add(0x72523b,shift(24,.34),20,.32,3.4,a)
   add(0x73583e,shift(34,.34),3.6,.32,17,a)
   for(const z of [-7,-3,3,7]){
    for(const x of [32.6,35.4]){
     add(0x523e30,shift(x,.12,z),.37,2.3,.37,a,17)
     add(0xeee5d2,shift(x,1.18,z),.39,.2,.39,a,17)
    }
   }
   for(let x=15;x<=32;x+=3){
    add(0x977157,shift(x,.51),2.93,.06,3.33,a)
    for(const z of [-1.48,1.48])add(0x49382a,shift(x,.16,z),.24,2,.24,a)
   }
   for(let z=-8;z<=8;z++)add(0x9c8063,shift(34,.51,z),3.56,.05,.89,a)
  }
  if(s<0&&i%12===0&&clear(shift(23,0),10)&&reserve(shift(23,0),7.3,9.4,a)){
   add(0xb9afa3,shift(22,-.22),16,1,20,a)
   const floors=2+(i/12*7)%4,wall=[0xffd5b4,0xa9e3df,0xffedad,0xe5d4df][floors-2]
   add(wall,shift(23,floors*1.6-.45),13,floors*3.2+1,18,a)
   for(let j=0;j<floors;j++){
    if(j>0){
    for(const z of [-5,5]){
     add(0xefe8da,shift(15.5,j*3.2,z),2.35,.16,6.7,a)
     add(0x46535e,shift(14.38,j*3.2+1,z),.08,.09,6.63,a)
     for(let u=-3;u<=3;u++)add(0xdedcd4,shift(14.38,j*3.2+.51,z+u),.052,1,.052,a)
    }
   }
   add(0x365064,shift(16.44,1.64+j*3.2),.21,1.9,16,a)
    add(0xfaf7ed,shift(16.26,3.17+j*3.2),1.39,.24,18.7,a)
    for(let q=-7;q<=7;q+=2)add(wall,shift(16.2,1.64+j*3.2,q),.37,2.22,.19,a)
   }
   add(0xfff7e3,shift(16.15,floors*1.6),1,floors*3.2+1,2.4,a)
   panel(15.37,3.45,8.5,1.6)
  }
 }
 if((site===1||site===2)&&i%104===(s<0?8:60)&&clear(shift(21,0),9)&&!(site===2&&i>n*.23&&i<n*.36)){
  const pine=site===2
  add(pine?0x645041:0xecd2a1,shift(21,-2),10,12,14,a)
  for(let j=-5;j<=5;j+=2)add(0x284355,shift(15.96,1.78,j),.12,1.95,1.55,a)
  if(pine){
   for(const side of [-1,1])add(0x41373a,shift(21+side*2.9,5.43),7,.34,15,a,0,side*s*.48)
   for(const z of [-6.7,-4,0,4,6.7])add(0x432d1e,shift(15.1,1.97,z),.26,4.36,.27,a)
   for(let r=0;r<14;r++)add(0x885d39,shift(16,1+r*.215),.17,.14,13.98,a)
   add(0x676363,shift(22,6,4),1.1,4,1.1,a,20)
   add(0x655047,shift(21,4.67),4,3.12,13.98,a)
  }else{
   add(0xc14729,shift(18.8,4.14),15,.3,15,a)
   for(const j of [-6,6])add(0xe8dccb,shift(12.3,1.93,j),.27,4.15,.27,a)
  }
  panel(15.73,3.39,7.45,1.35)
 }
 if((site===5||site===7||site===8)&&i%3===0&&grow(i,s)){
  if(quality>=1)for(let j=0;j<6;j++){
   const p=shift(10.78+.38*Math.cos(i*j+3),-.045,j-2.5)
   if(clear(p,-.7))kit.place('Scrub',p,.43,.18+.09*Math.sin(i+j),.59,i+j,j%2?0x6c823a:0x869251)
  }
  for(const x of [11.3,28,30])if(clear(shift(x,0),.25))
   kit.place('Scrub',shift(x,-.04),.55,.24+.11*Math.sin(i),.96,a+i,0x8aab4e)
  if(s<0&&i%9===0&&clear(shift(34,0),5)){
   const h=8+4*Math.cos(i)
   kit.place('Fir',shift(34,-.16),h*.22,h,h*.22,i,0xf4f4e9)
  }
 }
 if((site===5||site===7||site===8)&&s>0&&i%(site===8?60:24)===6&&clear(shift(20,0),8)&&reserve(shift(20,0),7.5,10,a)){
  const h=site===7?4.6:site===8?10:7.6
  if(site===5&&i%120===6||site===8&&i%180===6){
   add(0x4c535f,shift(20,h+2),8,4,9,a)
   for(let j=0;j<2;j++){
    const y=h+5.5+j*3.1
    add(0x2a4252,shift(19,y),11,3,13,a)
    add(0xc6cdd2,shift(19,y+1.5),12,.28,14,a)
    for(let z=-6;z<=6;z+=2)add(0x616769,shift(13.4,y,z),.27,3,.18,a)
   }
   add(0x36414b,shift(20,h+13),.18,6,.18,a)
   add(0xe72839,shift(20,h+16),.31,.32,.31,a,1)
   panel(15.92,h+2,7.7,1.45)
  }
  add(0xc3c8cb,shift(20,h/2-.14),12,h+.3,19,a)
  for(const j of [-6,0,6]){
   add(0x213243,shift(13.93,1.76,j),.23,3.5,5.42,a)
   for(let k=0;k<8;k++)add(0x354455,shift(13.8,.4*k+.22,j),.05,.044,5.3,a)
   add(0x616e7a,shift(13.36,.44,j+1.52),.61,.88,1.11,a)
   for(const dz of [-2,2])add(0xff6556,shift(13.78,1.78,j+dz),.15,3.57,.21,a)
  }
  if(site!==7)add(0x314d63,shift(13.85,5.96),.44,1.76,18.68,a)
  add(0x313f51,shift(19,h),15,.24,20,a)
  for(const z of [-8,0,8]){
   add(0x616874,shift(12.1,h/2-.08,z),.16,h+.16,.18,a)
   add(0xf5f2da,shift(12.87,h-.19,z),.18,.08,2.65,a,1)
  }
  if(site!==7){
   add(0x555f6b,shift(12.88,4.89),2.92,.21,18.9,a)
   for(let z=-9;z<=9;z+=2)add(0x919ba3,shift(11.6,5.41,z),.07,1,.07,a)
   add(0xb2b8c3,shift(11.6,5.91),.08,.08,18.6,a)
   for(const z of [-6,6])add(0x505a62,shift(19,h+.76,z),3.1,1.36,3,a)
  }
  panel(13.56,4.1,7.19,1.31)
 }
 if(i%20===0){
 const change=dir(d).cross(dir(d+26)).y
 if(Math.abs(change)>.34&&Math.sign(change)===s){
 banner(scene,here(s*10.4,2.35),a,s===1?'<<<   <<<':'>>>   >>>',3.5,'#ffd94c')
 }
 }
 if(site===4&&i%6===0){
 if(i%72===0&&s>0&&clear(here(55,0),13)){
 add(0xebe9dd,here(55,.2),4.5,.9,9,a)
 add(0x394657,here(55,.6),4.52,.19,9.1,a)
 add(0xe3dfd6,here(55,1.03).addScaledVector(t,-2),3,.84,3.4,a)
 add(0x243e50,here(55,1.31).addScaledVector(t,-2),3.05,.28,3.46,a)
 add(0xffffff,here(55,6),.18,12,.18,a)
 const sail=new T.BufferGeometry()
 const start=here(55,1.67)
 sail.setFromPoints([start,start.clone().addScaledVector(t,4.05),here(55,11.6)])
 sail.computeVertexNormals()
 const cloth=mesh(scene,sail,0xf5e1c3);cloth.material.side=T.DoubleSide
 }
 }
 if((site===5||site===7)&&i%4===0){
 if(s<0&&(site===7?i<68:i%96<52)&&clear(here(-17,0),5)){
 for(let j=0;j<5;j++)add(j%2?0x3e5267:0xb5bcc4,here(-14-j,.53+j*.59),1.2,1.23,8,a)
 if(i%12===0){
  for(const h of [1.94,3.12])add(0x616e7a,here(-13.42,h),.08,.08,8,a)
  add(0xfff7db,here(-14,6.61),.28,.08,6.6,a,1)
 }
 add(0x757b80,here(-16,6.8),9,.24,8.1,a)
 for(const z of [-3.8,0,3.8])add(0x333847,shift(16,6.57,z),8.97,.24,.14,a)
 for(const x of [12,15,18])add(0x454e56,shift(x,6.41),.13,.17,8.1,a)
 for(const x of [14,17,19]){
  add(0x363f45,shift(x,6.08),.12,.11,8,a)
  for(const z of [-3,-1,1,3])add(0x535d64,shift(x,6.29,z),.09,.47,.09,a)
 }
 for(let row=0;row<5;row++){
  add(0x354455,shift(14+row,1.23+row*.59),1.15,.14,8,a)
  if(quality>0)for(let k=-5;k<=5;k++)add((row+k)%3?0x3e5267:0xb5bcc4,shift(14.36+row,1.49+row*.59,k*.66),.14,.41,.56,a)
 }
 if(i%12===4){
  for(let k=0;k<14;k++){
   const z=k*.37-2.6,h=.19*k
   add(0x616e7a,shift(12.36,h,z),1.84,.19,.39,a)
   if(k%3===0)add(0x454e56,shift(11.51,h+.52,z),.065,1.1,.065,a)
   add(0x616e7a,shift(11.51,h+1.05,z),.08,.12,.45,a)
  }
  add(0x616e7a,shift(12.36,2.46,3),1.84,.2,1.42,a)
 }
 add(0x354455,here(-19,3.4),.28,6.8,.27,a)
 }
 }
 if(index===0){
 const tunnel=site===0&&i>=90&&i<137
 const sector=Math.floor(d/165)%4
 const trim=site===3?0xd49038:[0xf67451,0x69dcff,0xffbc72,0xbad2ed][sector]
 if(i%6===2){
 add(0x141926,here(s*9.47,.004),.52,.04,1.04,a)
 for(let j=-4;j<=4;j++)add(0x707586,here(s*9.47,.03).addScaledVector(t,j*.11),.48,.024,.038,a)
 }
 if(tunnel){
 for(const x of [7.2,7.52,7.84])add(0x161b28,here(s*x,7.92),.17,.19,2.34,a)
 if(i%16===6){
 add(0x161b28,here(s*10.08,2.45),.26,3.27,1.95,a)
 add(0xad502e,here(s*9.9,2.37),.13,2.99,1.66,a)
 add(0xffebba,here(s*9.79,2.13),.12,.11,1.33,a,1)
 banner(scene,here(s*9.75,4.42),a-s*Math.PI/2,'EXIT   /   '+(1+Math.floor((i-90)/16)),2.56,'#80ffbc')
 }
 add(0x424756,here(s*10.85,4),1.2,9,2.65,a,20)
 add(0x302f39,here(s*9.95,6.94),1.5,2.6,2.6,a,20,-s*.64)
 add(0x31333d,here(s*6,7.49),.43,.45,2.8,a)
 add(0xffd6a1,here(s*9.91,1.45),.11,.12,2.5,a,1)
 if(s===1)add(0x23283b,here(0,8.6),23,.48,2.6,a,20)
 if(i%4===0){
 add(0x161b28,here(s*10,3.4),.52,6.8,.34,a)
 add(0x101424,here(0,7.96),20,.43,.28,a)
 add(0xffebba,here(s*5.8,7.19),.42,.11,4.1,a,1)
 add(0x9bcfff,here(s*3.8,7.86),2.6,.09,.29,a,1)
 }
 if(i%12===0){
 add(0x161b28,here(s*2,7.85),.28,1.06,.38,a)
 add(0x738091,here(s*2,6.56),1.84,1.84,1.84,a,18)
 for(let k=0;k<8;k++)add(0x738091,here(s*2,6.56),1.42,.12,.12,a,0,k*.3927)
 banner(scene,here(s*9.12,3.43),a,s>0?'<<<':'>>>',1.82,'#ffc35e')
 }
 continue
 }
 add(0x373745,here(s*13,-.08),5.5,.28,2.32,a)
 if(i>7&&i<25&&s===-1&&i%4===0&&clear(here(s*16,0),4)){
 for(let row=0;row<4;row++){
 const x=s*(11.8+.78*row),y=1+row*.52
 add(0x333847,here(x,y/2),.8,y,7.94,a)
 for(let seat=0;seat<10;seat++)add([0x656172,0x303343,0x115149][(row+seat)%3],here(x,y+.27).addScaledVector(t,(seat-4.5)*.78),.41,.54,.63,a)
 }
 continue
 }
 if(i%18===4){
 for(const j of [-.85,.85])add(0x141926,here(s*12.2,.31).addScaledVector(t,j),.55,.55,.12,a)
 for(const x of [12,12.24,12.48])add(0x656172,here(s*x,.6),.2,.09,2.42,a)
 add(0x656172,here(s*12.58,.94),.09,.68,2.42,a)
 }
 if(i%10===0){
 add(0x303343,here(s*10.77,3.65),.17,7.3,.17,a)
 add(0x303343,here(s*9.46,7.26),2.82,.12,.16,a)
 add(0xffe6c5,here(s*8.52,7.16),1.24,.13,.31,a,1)
 }
 if(site===3&&i%64===8&&clear(here(s*19,0),5)){
 for(let j=-1;j<=1;j++){
 const tower=here(s*19,0).addScaledVector(t,j*5)
 add(0x854334,tower.clone().add(new V(0,16,0)),3.5,32,3.5,a,17)
 for(let r=0;r<3;r++)add(0xe4ddc7,tower.clone().add(new V(0,30-r*3,0)),3.61,1.3,3.61,a,17)
 }
 }
 if(!lot&&i%8===0&&clear(here(s*19,0),6)&&!(site===3&&i%64===8)&&reserve(shift(19.5,0),4.7,7.45,a)){
 const district=(sector+(s>0?1:0)+(i%24===0?1:0))%4
 const k=(i/8+(s>0?3:0))%5
 if(site===3){
  const h=8+k*.87
  add(0x854334,shift(20,h/2),9,h,14.85,a,21)
  for(let j=-6;j<=6;j+=3)add(0x454650,shift(15.46,h/2,j),.38,h,.26,a)
  for(const j of [-3,3]){
   add(0x373745,shift(15.29,2.1,j),.22,4.2,5.26,a)
   for(let r=0;r<7;r++)add(0x656172,shift(15.14,.42+.57*r,j),.15,.09,5.24,a)
  }
  add(0x303343,shift(15.2,h-1.28),.48,1.44,14,a)
  for(let j=-6;j<=6;j++)add(0xffdfa6,shift(14.92,h-1.28,j),.1,1.18,.82,a,1)
  add(0x434957,shift(19.4,h),11,.47,15.25,a)
  // Roof exhaust stacks, insulated feed pipes and maintenance access.
  for(const z of [-4,0,4]){
   add(0x494d51,shift(20,h+.48,z),1.8,.92,1.8,a,17)
   add(0xb2b3a7,shift(20,h+.98,z),2.2,.19,2.2,a,17)
  }
  for(const x of [18,22]){
   add(0x955434,shift(x,h+.46),.41,14.6,.41,a+Math.PI/2,17,Math.PI*.5)
   for(const z of [-6,-2,2,6])add(0x414950,shift(x,h+.38,z),.55,.78,.18,a)
  }
  for(const z of [-5.8,-5.3]){
   add(0x827f79,shift(15.05,h*.5,z),.31,h+.6,.31,a,17)
   for(let y=1;y<h;y+=2.7)add(0x49494a,shift(15.05,y,z),.41,.13,.41,a,17)
  }
  for(const z of [6.12,6.84])add(0xe19d33,shift(15.02,h*.5,z),.075,h+.7,.075,a)
  for(let y=.35;y<h;y+=.45)add(0xbcbab1,shift(15.02,y,6.48),.07,.06,.75,a)
  panel(15.03,5.34,8+k*.62,1.71)
 }else{
  const h=site===6?12+k*3.2:8.5+k*1.77
  const wall=site===6?0x75859a:[0x673e39,0x485068,0x512f3d,0x756558][district]
  add(wall,shift(19.5,h/2),8,h,14.45,a,21)
  add(0xffffff,shift(15.39,2.48),.16,4.8,13.86,a,12+district)
  const door=(k-2)*1.84
  for(const z of [-.55,.55]){
   add(0x233343,shift(15.11,1.44,door+z),.18,2.88,1.08,a)
   add(0x506470,shift(14.99,1.59,door+z),.08,2.26,.91,a)
  }
  add(0x888588,shift(14.73,.08,door),1.51,.17,2.94,a)
  if(k%3===1)for(let floor=6;floor<h-1.3;floor+=6){
   add(0x838581,shift(14.82,floor),1.58,.22,5.4,a)
   add(0x354557,shift(14.07,floor+1),.07,.09,5.39,a)
   for(let z=-2.6;z<=2.65;z+=.65)add(0x444951,shift(14.07,floor+.53,z),.049,1,.049,a)
  }
  const style=(i/8+district+Math.floor(i/40)+(s>0?2:0))%4
  const canopy=style===0?4.2:style===1?5.6:3.3
  add(0x374254,shift(14.3,3.41,door),2.62,.14,canopy,a)
  for(const z of [-1,1]){
   add(0xb5bac2,shift(13.12,1.72,door+z*(canopy*.5-.13)),.12,3.45,.12,a)
   add(0xf6d5a3,shift(14.31,3.3,door+z*.74),1.86,.08,.09,a,1)
  }
  for(const z of [-.45,.45])add(0x9faab1,shift(14.94,1.42,door+z),.12,.56,.05,a)
  if(style===0||site===6){
   for(const z of [-6.78,-4.74,4.74,6.78])add(0x71798b,shift(14.83,h*.5+2.55,z),1.38,h-4.67,.21,a)
  }else if(style===2){
   add(0x423d47,shift(19.64,h+1.39),6.72,2.81,9.84,a)
   add(0x263d54,shift(16.19,h+1.42),.26,1.76,9.66,a,1)
   add(0x778189,shift(19.45,h+2.87),7.65,.22,10.2,a)
  }
  if(style!==2)for(const z of [-5,5]){
   add(0x626976,shift(18,h+.56,z),2.4,1.13,2.5,a)
   for(let n=-2;n<=2;n++)add(0x262c35,shift(16.76,h+.56+n*.17,z),.06,.09,2.24,a)
  }
  add(0x141926,shift(15.19,1.78,door),.31,3.56,2.01,a)
  for(const j of [-1,0,1])add(0x9297a1,shift(14.99,1.78,door+j),.13,3.56,.08,a)
  add(0x25232f,shift(14.9,3.84),1.52,.22,14.7,a)
  add(trim,shift(14.08,3.84),.08,.084,14.5,a,1)
  panel(15.11,4.98,8.4+k*.96,1.75)
  for(let level=6.97;level<h-.71;level+=3.08){
   const bays=site===6?1:3+k%3
   for(let j=0;j<bays;j++){
    const z=(j+.5-bays/2)*13/bays
    add((j+i+Math.floor(level))%4?0x213449:0xffd39f,shift(15.39,level,z),.25,1.87,12/bays-.29,a,1)
   }
   if(k%2||site===6){
    add(0x333847,shift(14.73,level-1.06),1.91,.16,13,a)
    add(0x8996a1,shift(13.83,level-.26),.09,.09,13,a)
    for(let j=-6;j<=6;j+=2)add(0x8996a1,shift(13.83,level-.65,j),.07,.84,.07,a)
   }
  }
  add(0x353748,shift(19,h+.55,k-2),3.8,1.1,4.55,a)
  if(site===6)for(const j of [-6.85,6.85])add(0x85eeff,shift(15.22,h/2,j),.31,h,.13,a,1)
 }
 }
 if(i%(site===3?29:11)===0&&grow(i,s)&&!(i>=43&&i<=53)&&!(i%8===0||i%8===1||i%8===7)&&!(i>7&&i<25&&s===-1)&&clear(here(s*12.62,0),1)){
 const tree=s*12.62
 if(site===3){
 for(const fork of [-1,1])add(0x473023,here(tree+fork*.62,4.1),.2,3.2,.2,a,17,fork*.48)
 for(let j=0;j<24;j++)add(j%2?0xbb5e17:0x985021,here(s*(4.1+rand()*5.6),.034).addScaledVector(t,rand()*9),.074,.009,.128,j,0,.06)
 }
 add(0x232431,here(tree,.39),1.5,.84,2.7,a)
 add(0x553e37,here(tree,2.99),.34,5.78,.34,a,17)
 if(site===3||sector%2===0&&s===-1){
 for(let k=0;k<8;k++){
 const b=a+k*2.4
 add(site===3?(k%2?0xe98121:0xb93912):k%2?0xf39da6:0xc6507a,here(tree,4.84+k%3*.54+Math.sin(i)*.49).add(new V(Math.cos(b)*1.1,0,Math.sin(b)*1.1)),site===3?4.6+Math.sin(i*7+k):3.2,site===3?4.6+Math.sin(i+k):2.66,1,b,16)
 }
 }else for(let k=0;k<7;k++){
 const b=a+k*2.4
 add(k%2?0x346f53:0x287359,here(tree,5.7+k%3*.25).add(new V(Math.cos(b)*.85,0,-Math.sin(b)*.85)),2.9,2.7,1.1,b,19,-.32)
 }
 for(let k=0;k<8;k++)add(0xffbb68,here(tree,1+k*.34),.36,.042,.36,a,1)
 }
 if(site!==3&&i%12===0){
 const x=s*(29+rand()*9),h=site===3?10+rand()*19:21+rand()*49+(sector===0?23:0),w=12+rand()*7
 if(clear(here(x,0),13)&&reserve(here(x,0),w/2,8.55,a)){
 const kind=8+(sector+(i%36===0?1:0)+(s>0?1:0))%4
 add(0xffffff,here(x,h*.5),w,h,17,a,kind)
 add(0x26293a,here(x,h+.95),w*.7,2.2,11,a)
 add(trim,here(x,h),w+.12,.24,17.1,a,1)
 if(kind===8||kind===10){
 for(const edge of [-1,1])add(trim,here(x-s*w*.51,h*.55).addScaledVector(t,edge*7.75),.21,h*.83,.18,a,1)
 }else add(0x80818b,here(x,h+4),.15,8,.15,a)
 if(i%36===0||site===6){
   for(let j=0;j<3;j++){
    const tier=3-j
    add(0x303747,here(x,h+2+j*3.9),tier*w*.24,4.1,tier*4.4,a)
    add(trim,here(x,h+4+j*3.9),tier*w*.24+.12,.19,tier*4.4+.13,a,1)
   }
  }
 }
 const x2=s*(64+rand()*21)
 if(clear(here(x2,0),17)&&reserve(here(x2,0),11.5,11,a))add(0xffffff,here(x2,h*.85),23,h*1.7,22,a,8+(sector+2)%4)
 }
 if(i===28||i===222||i===396){
 add(0x303847,here(s*11.78,4),1.52,8,4.4,a,20)
 if(s===1){
 add(0x353748,here(0,8),28,1.36,6,a,20)
 add(0x232534,here(0,9.4),28,1.6,5,a)
 for(let j=-12;j<=12;j+=2)add(0xffd39f,here(j,9.4).addScaledVector(t,-2.55),1.72,.83,.09,a,1)
 banner(scene,here(0,8.38).addScaledVector(t,-3.19),a,site===3?'ACELAP    /    FOUNDRY  MILE':site===6?'ACELAP    /    GLASS  QUARTER':'ACELAP    /    NIGHT  SERIES',13,'#ffd5cf')
 for(const j of [-2,0,2])add(0xfff6dd,here(0,7.25).addScaledVector(t,j),19,.12,.1,a,1)
 }
 }
 }else if(site===1&&i%8===0){
 if(path.expanded&&Math.abs(i-48)<11||lot||Math.abs(i%104-(s<0?8:60))<8)continue
 const h=5+rand()*17
 const terrain=here(s*(55+rand()*38),-3)
 if(clear(terrain,30))add(0xca9063,terrain,26,h*1.72,23,a+i,6)
 const base=here(s*(23+rand()*20),0)
 if(clear(base,9)){
 for(let b=0;b<5;b++)add(0xb07e59,here(s*(14+rand()*6),.17),.7+rand(),.54+rand(),.75,rand(),6)
 const yaw=a+h*1.7
 add(h>11?0xb67f60:0xc6906c,base.clone().add(new V(0,h*.46,0)),6+h*.12,h,5.7,yaw,6)
 add(0xa26b52,base.clone().addScaledVector(t,4).add(new V(0,h*.21,0)),4.1,h*.51,3.6,yaw+2,6)
 add(0xb7825f,base.clone().addScaledVector(t,-4).add(new V(0,h*.12,0)),3.5,h*.34,4.2,yaw-1,6)
 }
 const scrub=here(s*(14+rand()*6),0)
 if(clear(scrub,2)){
 if(kit.ready){
  for(let r=0;r<4;r++){
   const q=scrub.clone().addScaledVector(t,r*2.1-3),w=.49+.64*Math.abs(Math.cos(i+r))
   if(grow(i+r,s)&&clear(q,1))kit.place('Scrub',q,w,w*.87,w,r+i,r%2?0x7a803c:0xada058)
  }
 }else{
 add(0x5e6833,scrub.clone().add(new V(0,1.45,0)),.32,3,.34,a)
 add(0x748044,scrub.clone().add(new V(.34,1.25,0)),.84,.26,.25)
 add(0x748044,scrub.clone().add(new V(.65,1.63,0)),.24,.9,.26)
 }
 }
 if(i%24===0&&clear(here(s*13,0),1)){
  const trunk=here(s*13,0)
  add(0x525e2d,trunk.clone().setY(1.54),.23,3.17,.25,a,4)
  for(const side of [-1,1]){
   const y=side<0?1.34:1.78
   add(0x525e2d,here(s*13+side*.24,y),.48,.17,.19,a)
   add(0x596531,here(s*13+side*.46,y+.4),.19,.97,.19,a,4)
  }
 }
 if(i%24===0)add(0xffefaa,here(s*11,1.5),.22,3,.2,a,1)
 }else if(index===2&&i%2===0){
 const span=16+rand()*15,p=here(s*span,-(span-9.8)/24.2*(4+3*Math.cos(i*.06))),h=6+rand()*12
 if(i>=n*.234&&i<=n*.34)continue
 if(s===1&&i%6===0&&i<n*.65&&Math.abs(i%104-60)>8&&!(path.expanded&&i>=42&&i<=54)){
 const cliff=here(25+3*Math.cos(i*.11),2)
 if(clear(cliff,11)){
  const height=13+rand()*23+10*Math.cos(i*.18)+5*Math.sin(i*.065)
  add(i%18===0?0x928880:0x949598,cliff,8.6+Math.cos(i),height,10.8,a+Math.sin(i*.44)*1.37,6)
  const bluff=here(38,1)
  if(i%12===0&&clear(bluff,17))add(0x777977,bluff,15,32+height*.74,15,a+i*.12,6)
 }
 }
 if(Math.abs(i%104-(s<0?8:60))<6)continue
 if(kit.ready){
  if(s===-1&&i%12===0){
   const hill=here(-74,-25)
   if(i%36===0&&clear(hill,40))add(0x556256,hill,39,64+18*Math.sin(.036*i),38,a+i,2)
  }
  const slope=(x:number)=>here(s*x,-.21-(x-9.8)/24.2*(3.79+3*Math.cos(i*.06)))
  const rockWall=s===1&&i<n*.65&&Math.abs(i%104-60)>8
  if(i%4===0&&grow(i,s)){
   const x=12.4+Math.abs(Math.sin(i))*1.35,b=slope(x)
   if(clear(b,1)){
    kit.place('Scrub',b,1.3,.65+Math.sin(i)*.22,1.5,i,0x657541)
    if(i%12===0)kit.place('Crag',slope(x+1.9),1.3,1.76,1.04,i,0x818377)
   }
  }
  if(rockWall){
   if(i%12===4&&clear(slope(13.8),1.5))kit.place("Fir",slope(13.8),1.2,6+1.7*Math.sin(i),1.2,i,0xdaead3)
   if(i%4===0&&clear(slope(15.5),3))kit.place(i%8?'Crag':'Spire',slope(15.5),2.3,3+Math.sin(i)*1.25,3.2,i,0x757575)
   continue
  }
  for(let j=0;j<2;j++){
   const x=j?28+Math.sin(i)*4:17.4+Math.sin(i*2.22)*2.35
   const q=slope(x),height=h*(j?1.56:1.1),width=height*(.165+.043*Math.sin(i))
   if(grow(i+j*59,s)&&clear(q,width))kit.place('Fir',q,width,height,width,i*2.4+j,[0xd6dfce,0xffffff,0xc0d5c9][i%3])
  }
  continue
 }
 if(!clear(p,5)||!grow(i,s))continue
 if(i%6===0&&i%104!==6&&i%104!==60)add(i%12?0x386344:0xc47139,here(s*14,-.5),1.6,1.8,1.98,a,3)
 add(0x453733,p.clone().add(new V(0,h*.19-12,0)),.42,24+h*.38,.42)
 const spread=1.45+h*.122
 add([0x295040,0x20453b,0x305646,0x173e38][Math.floor(h)%4],p.add(new V(0,h*.62,0)),spread,h,spread*.94,h*2,7)
 if(i%12===0){
  add(0xd5dad9,here(s*9.57,.51),.14,1.12,.19,a)
  add(0xe49238,here(s*9.57,.91),.16,.16,.2,a,1)
 }

 }
 }
 }
 if(site===1){
  const wires:T.Vector3[]=[]
  let last:number|undefined
  for(let d=0;d<length;d+=49){
   if((path.expanded&&d/length>.268&&d/length<.35)||!clear(pos(d,-12.9),1.5)){last=undefined;continue}
   const t=dir(d),yaw=Math.atan2(t.x,t.z)
   add(0x49362c,pos(d,-12.9).setY(4.7),.21,9.5,.21,yaw)
   add(0x49362c,pos(d,-12.9).setY(8.86),3,.16,.2,yaw)
   for(const x of [-14,-12.9,-11.8]){
    const end=pos(d,x).setY(9.12)
    add(0x5a534c,end,.125,.45,.125,yaw)
    if(last===undefined)continue
    const start=pos(last,x).setY(9.12)
    const point=(t:number)=>start.clone().lerp(end,t).setY(9.3-3.8*t*(1-t))
    for(let j=0;j<10;j++)wires.push(point(j/10),point((j+1)/10))
   }
   last=d
  }
  scene.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(wires),new T.LineBasicMaterial({color:0x322d2b})))
 }
 if(index===0&&site!==3)for(let i=0;i<92;i++){
 const a=i*Math.PI/46,r=237+24*Math.cos(5*a),h=39+66*Math.sin(13*a)**2
 const p=new V(130+r*Math.sin(a),h*.5,53+r*Math.cos(a))
 if(clear(p,20)&&reserve(p,10,10.5,a)){
  const w=13+i%5*2
  add(0xffffff,p,w,h,21,a,8+i%4)
  if(i%3!==1){
   add(0x182338,p.clone().add(new V(0,h*.54,0)),w*.71,h*.09,14,a)
   add(i%2?0xe99472:0x64aec7,p.clone().add(new V(0,h*.58,0)),w*.73,.35,14.3,a,1)
  }
 }
 }
 if((index!==0||site===3)&&site!==4)for(let i=0;i<80;i++){
 const a=i*.07854,h=42+rand()*(site===7?65:142)
 const radius=(path.expanded?755:395)+47*Math.sin(a*5)
 const summit=new V((path.expanded?372:150)+radius*Math.sin(a),h*.32,(path.expanded?200:80)+radius*Math.cos(a))
 add(site===8?0x467064:site===5||site===7?0x64846a:index===1?0xad502e:0x536984,summit,106+37*Math.sin(i*2.31),h,104+32*Math.cos(i*3),a+i*.65,2)

 }
 for(let i=0;i<32;i++)add((i+Math.floor(i/16))%2?0xd7d6d0:0x232323,pos(Math.floor(i/16),i%16-7.5).add(new V(0,.021,0)),1,.01,1,Math.atan2(dir(0).x,dir(0).z))
 for(let i=0;i<(site===7?2:8);i++){
 const d=i*path.length/8,a=Math.atan2(dir(d).x,dir(d).z)
 for(const s of [-1,1])add(0x101623,pos(d,s*10.36).add(new V(0,4,0)),.6,8,.65,a)
 add(0x0f1c2a,pos(d).add(new V(0,7.65,0)),9.15,1.52,.7,a)
 const beam=(x:number,y:number,z=0)=>pos(d,x).add(new V(0,y,0)).addScaledVector(dir(d),z)
 for(const s of [-1,1]){
  for(const y of [6.96,8.32])add(0x445467,beam(s*7.5,y),6.24,.14,.56,a)
  for(let j=0;j<6;j++){
   for(const sign of [-1,1])add(0x485465,beam(s*(5+j),7.64,sign*.14),.09,1.67,.09,a,0,sign*.63)
   add(0x233347,beam(s*(5.5+j),7.64),.12,1.34,.42,a)
  }
  for(const x of [10.01,10.71])add(0x506079,beam(s*x,3.47,-.34),.092,6.96,.12,a)
  for(let j=0;j<8;j++)add(0x435165,beam(s*10.36,.43+.86*j,-.4),.088,1.1,.08,a,0,j%2?.68:-.68)
  add(0xb9c2cc,beam(s*10.36,.54),1,1.14,1.15,a)
  add(0xcb1c39,beam(s*10.36,.68),1.02,.24,1.16,a)
  add(0xffedcd,beam(s*8.85,6.79),1.45,.11,.54,a,1)
 }
 if(!i){
  add(0x101521,beam(0,6.61,-.45),2.5,.81,.44,a)
  for(let j=-1;j<=1;j++){
   const lamp=new T.Mesh(new T.CylinderGeometry(.235,.235,.09,20),new T.MeshBasicMaterial({color:0x303541}))
   lamp.rotation.set(Math.PI/2,a,0,'YXZ');lamp.position.copy(beam(j*.71,6.62,-.72));lamp.name='gridLamp';scene.add(lamp)
  }
  for(let j=0;j<(site===7?2:6);j++){
   const offset=2.55-Math.floor(j/2)*7.4-(site===7?0:(j%2)*1.8),side=j%2?3:-3
   const axis=dir(offset),angle=Math.atan2(axis.x,axis.z)
   add(0xd3d0bd,pos(offset,side).add(new V(0,.017,0)),2.56,.008,.115,angle)
   for(const edge of [-1,1])add(0xd3d0bd,pos(offset-.39,side+edge*1.23).add(new V(0,.017,0)),.095,.008,.8,angle)
  }
 }
 add(i?0x39efff:0xff1639,pos(d).add(new V(0,6.84,0)),20,.12,.77,a,1)
 banner(scene,pos(d).add(new V(0,7.62,0)).addScaledVector(dir(d),-.41),a,site===7&&i||mode===4&&i===5?'FINISH':i?'SECTOR    0'+i:mode===4||mode===6?'ACELAP    /    START':'ACELAP    /    FINISH',9,i?'#71f5ff':'#ff4258')
 }
 if((site===5||site===7)&&quality>0){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128
  const ctx=canvas.getContext('2d')!
  ctx.strokeStyle='#45494d';ctx.lineWidth=2.5
  for(let i=-128;i<=256;i+=32){ctx.moveTo(i,0);ctx.lineTo(i+128,128);ctx.moveTo(i,0);ctx.lineTo(i-128,128)}
  ctx.stroke()
  const map=new T.CanvasTexture(canvas);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace
  const v:number[]=[],uv:number[]=[],indices:number[]=[]
  for(const side of [-1,1]){
   for(let i=0;i<=n;i++){
    const d=i*length/n,p=pos(d,side*10.62),k=v.length/3
    v.push(p.x,p.y+.73,p.z,p.x,p.y+2.81,p.z)
    uv.push(d,0,d,2)
    if(i)indices.push(k-2,k-1,k,k,k-1,k+1)
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices)
  scene.add(new T.Mesh(geo,new T.MeshBasicMaterial({map,transparent:true,opacity:.66,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})))
 }
 if(site===2||site===4){
  shoreline(scene,path,reflections,(p,r,h)=>kit.place('Spire',p,r,h,r,p.x,0x949697))
 }
 kit.finish()
 shops.finish()
 batches.forEach((list,key)=>{
 const [color,type]=key.split(',').map(Number)
 const m=new T.InstancedMesh(type>=8?infrastructure(type):type>=6?terrainShape(type):type===4?new T.CylinderGeometry(.89,1,1,7):type===3?new T.IcosahedronGeometry(1,quality>=2?1:0):type===2?ridge(site):new T.BoxGeometry(),type===16?blossom(site===3):type===20?concrete():type>=8&&type<16?frontage(type):type===5?towerSkin():type===1?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.94,flatShading:type!==2}),list.length)
 if(type===21&&m.material instanceof T.MeshStandardMaterial){
  m.material.map=pigment('brick',2,3)
  detail(m.material,'brick',2,3,.53)
 }
 if((type===2||type===6)&&m.material instanceof T.MeshStandardMaterial){
  if(site===2&&type===2&&color===0x536984){
   // The snowline is part of the ridge surface, including steep slopes.
   m.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying float cap;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ncap=smoothstep(.21,.37,position.y+.09*sin(position.x*30.)+.052*cos(position.z*48.)+.07*normal.y);')
    shader.fragmentShader='varying float cap;\n'+shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.83,.91),cap);')
   }
  }
  m.material.map=pigment('stone',type===6?4:7,3)
  detail(m.material,'stone',type===6?4:7,3,type===6?.55:.31)
 }
 if(type===1)m.name='lamps'
 if(type===7||type===16)m.name='trees'
 if(type===1||type===2||type===6||type>=8&&type<=16||type===20)m.layers.enable(1);if(type===19)m.material.side=T.DoubleSide; m.castShadow=(index===2&&type===7)||(site===3&&type===16)
 // Reuse spatially batched structural meshes in the nearby shadow atlas.
 if(quality>0&&(type===0||type===5||type===20||type===21)){
  m.castShadow=list.some(v=>v.elements[5]>2.3)
  m.receiveShadow=quality>=3
 }
 list.forEach((v,i)=>m.setMatrixAt(i,v));colors.get(key)?.forEach((c,i)=>m.setColorAt(i,new T.Color(c)));scene.add(m)
 })
 return sun
}
function ridge(site:number){
 const g=new T.CylinderGeometry(site===1?.38:.13,1,1,26,10,false)
 const p=g.attributes.position
 for(let i=0;i<p.count;i++){
 const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
 const r=1+.19*Math.sin(x*15+z*6)+.12*Math.sin(z*24-y*7)+.046*Math.sin(57*x+31*z-y*11)
 const strata=site===1?1+.052*Math.cos(y*46)+.027*Math.sin(y*87+x):1+.14*Math.sin(z*9+x*6)
 const peak=.085*Math.sin(x*23)+.042*Math.sin(z*31+x*24)+.082*Math.sin(z*10+x*13)
 p.setXYZ(i,x*r*strata+y*.29,y+(.5+y)*peak*(site===1?.35:1),z*r*strata+.13*y)
 }
 g.computeVertexNormals();return g
}
