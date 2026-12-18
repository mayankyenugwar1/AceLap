import {sky as addSky,pavement,banner} from './surfaces.ts'
import * as T from 'three'
import {V,mesh,box} from './models.ts'
export function circuit(index:number){
 const points=[
 [[0,0],[0,145],[72,207],[194,210],[249,159],[206,56],[267,-18],[188,-99],[44,-91]],
 [[0,0],[0,231],[128,316],[296,210],[300,43],[390,-82],[240,-158],[46,-114]],
 [[0,0],[-31,105],[51,197],[132,137],[234,223],[345,110],[240,24],[315,-89],[188,-148],[105,-52],[25,-89]]
 ][index].map(([x,z],i)=>new V(x,index===2?16*Math.sin(i*1.3):0,z))
 const path=new T.CatmullRomCurve3(points,true);path.arcLengthDivisions=1800
 const length=path.getLength()
 const at=(d:number)=>((d/length)%1+1)%1
 const dir=(d:number)=>path.getTangentAt(at(d))
 const pos=(d:number,x=0)=>{const t=dir(d);return path.getPointAt(at(d)).addScaledVector(new V(-t.z,0,t.x).normalize(),x)}
 const bend=(d:number)=>dir(d-2).cross(dir(d+2)).y/ -4
 return {pos,dir,length,bend}
}
export function light(scene:T.Scene,index:number){
 const sky=[0x182047,0xffd3ac,0xa4ccdc,0x101721][index]
 scene.background=new T.Color(sky);scene.fog=new T.FogExp2(sky,index===3?.024:.005)
 scene.add(new T.HemisphereLight(index===0?0x8daaff:0xffffff,0x696685,1.55))
 const sun=new T.DirectionalLight(index===1?0xffca81:0xe5f6ff,2.3);sun.position.set(30,55,20);scene.add(sun,sun.target);return sun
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
export function landscape(scene:T.Scene,index:number,path:ReturnType<typeof circuit>){
 const {length,pos,dir}=path
 const sun=light(scene,index)
 addSky(scene,index)
 scene.environmentIntensity=.31
 const asphalt=pavement(index)
 const center=Array.from({length:Math.ceil(length/6)},(_,i)=>pos(i*6))
 const clear=(p:T.Vector3,r:number)=>center.every(v=>(p.x-v.x)**2+(p.z-v.z)**2>(r+11)**2)
 const batches=new Map<string,T.Matrix4[]>(),dummy=new T.Object3D()
 function add(c:number,p:T.Vector3,w:number,h:number,d:number,a=0,type=0){
 dummy.position.copy(p);dummy.rotation.set(0,a,0);dummy.scale.set(w,h,d);dummy.updateMatrix()
 if((type===2||type===3||type===4)&&!clear(p,Math.max(w,d)*.94))return
 const key=c+','+type
 if(!batches.has(key))batches.set(key,[])
 batches.get(key)!.push(dummy.matrix.clone())
 }
 const ground=box(scene,[0x080c21,0xc97438,0x315452][index],2000,1,2000,0,index===2?-24:-.62,0);ground.receiveShadow=true
 const n=Math.ceil(length/2),step=length/n
 function ribbon(x:number,w:number,y:number,c:number){
 const pts:number[]=[],ix:number[]=[]
 for(let i=0;i<=n;i++){
 for(const side of [x-w/2,x+w/2])pts.push(...pos(i*step,side).add(new V(0,y,0)).toArray())
 const k=i*2;if(i)ix.push(k-2,k,k-1,k-1,k,k+1)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(ix);g.computeVertexNormals()
 const uv:number[]=[]
 for(let i=0;i<=n;i++)uv.push(0,i*step/14,1,i*step/14)
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const road=mesh(scene,g,c)
 if(w===14){road.material.dispose();road.material=asphalt}
 else if(road.material instanceof T.MeshStandardMaterial){road.material.roughness=.95;road.material.metalness=0}
 road.material.side=T.DoubleSide;road.receiveShadow=true
 }
 if(index===2){
 // Graded verges follow changes in road elevation and drop away at the bridge.
 for(const s of [-1,1]){
 const pts:number[]=[],ix:number[]=[]
 for(let i=0;i<=n;i++){
 const p=pos(i*step,s*9.8),outer=pos(i*step,s*34)
 outer.y-=4+3*Math.cos(i*.06)
 pts.push(p.x,p.y-.21,p.z,...outer.toArray())
 const k=2*i
 if(i&&(i<n*.25||i>n*.34))ix.push(k-2,k,k-1,k-1,k,k+1)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(ix);g.computeVertexNormals()
 const verge=mesh(scene,g,0x345749);verge.material.side=T.DoubleSide
 }
 }
 ribbon(0,20,-.02,0x595360);ribbon(0,14,0,0x303443)
 for(const s of [-1,1])ribbon(s*6.8,.14,.018,0xf4f6ff)
 let seed=28;const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<n;i++){
 const d=i*step,t=dir(d),a=Math.atan2(t.x,t.z)
 const here=(x:number,y:number)=>pos(d,x).add(new V(0,y,0))
 if(i%6===0)add(0xe6edff,here(0,.025),.13,.045,3,a)
 for(const s of [-1,1]){
 add(i%8<4?0xef2342:0xf1f5fc,here(s*7.35,.025),.73,.08,2.12,a)
 add(0x333847,here(s*10,.36),.4,.9,2.25,a)
 add(index?0xffffff:s>0?0xff2359:0x15ebff,here(s*10,.84),.42,.11,2.2,a,1)
 if(i%4===0)add(0xfcefc7,here(s*9.75,.74),.12,.15,.45,a,1)
 if(i%18===0){
 add(0x273240,here(s*10.5,1.21),.13,2.5,.14,a)
 add(0xeceadb,here(s*10.5,2.33),.45,.42,.16,a,1)
 }
 if(i%50===0&&s===1){
 const p=here(13,3)
 if(clear(p,1)){banner(scene,p,a,i%100?'///   APEX   ///':'ACE LAP',5,'#70faff')
 add(0x182532,here(13,1.4),.26,2.8,.26,a)}
 }
 if(i%20===0){
 const change=dir(d).cross(dir(d+26)).y
 if(Math.abs(change)>.34&&Math.sign(change)===s){
 banner(scene,here(s*10.4,2.35),a,s===1?'<<<   <<<':'>>>   >>>',3.5,'#ffd94c')
 }
 }
 if(index===0){
 if(i%12===0){
 add(0x25283f,here(s*11,4),.24,8,.24,a);add(0xb5faff,here(s*9,8),4,.17,.28,a,1)
 }
 if(i>90&&i<136){add(0x121628,here(s*11,4),1,9,2.6,a);if(s===1)add(i%5?0x161935:0x45ffff,here(0,8.6),23,.4,2.5,a,i%5?0:1)}
 if(i%10===0){
 const x=s*(25+rand()*22),h=18+rand()*84
 if(!clear(here(x,0),11))continue
 add(0x111632,here(x,h/2),15,h,14,a)
 for(let j=3;j<h;j+=3)add(j%2?0x6071c9:0x22afeb,here(x-s*7.55,j),.13,.54,11,a,1)
 add(i%30?0x24f4ff:0xff2366,here(x-s*7.7,h*.65),.24,h*.6,.42,a,1)
 }
 }else if(index===1&&i%8===0){
 const h=4+rand()*12
 const terrain=here(s*(55+rand()*38),-3)
 add(0xe6a259,terrain,28,h,26,a,3)
 const base=here(s*(23+rand()*20),0)
 if(clear(base,9)){
 for(let j=0;j<4;j++)add([0x983f2b,0xbf6741,0xa94831,0xd78651][j],base.clone().add(new V(0,h*(.12+.24*j),0)),8-j,h*.27,7-j*.7,a,4)
 }
 const scrub=here(s*(14+rand()*6),0)
 if(clear(scrub,2)){
 add(0x5e6833,scrub.clone().add(new V(0,1.45,0)),.32,3,.34,a)
 add(0x748044,scrub.clone().add(new V(.34,1.25,0)),.84,.26,.25)
 add(0x748044,scrub.clone().add(new V(.65,1.63,0)),.24,.9,.26)
 }
 if(i%64===0){
 const pole=here(s*19,0)
 if(clear(pole,3)){
 add(0x4d3330,here(s*19,6),.33,12,.34,a)
 add(0x392d2a,here(s*19,11),5,.24,.25,a)
 }
 }
 if(i%24===0)add(0xffefaa,here(s*11,1.5),.22,3,.2,a,1)
 }else if(index===2&&i%2===0){
 const p=here(s*(16+rand()*27),0),h=6+rand()*12
 if(!clear(p,5))continue
 add(0x453733,p.clone().add(new V(0,-10,0)),.8,30,.8)
 add(i%4?0x115149:0x113c38,p.add(new V(0,h*.45,0)),4,h,4,0,2)
 if(i%10===0)add(0x536574,here(s*8,-21),2,42,2)
 }
 }
 }
 for(let i=0;i<80;i++){
 const a=i*.07854,h=50+rand()*155
 const summit=new V(150+510*Math.sin(a),h*.32,80+510*Math.cos(a))
 add(index===1?0xad502e:0x536984,summit,110,h,110,a,2)
 if(index===2)add(0xe9faff,summit.clone().add(new V(0,h*.36,0)),32,h*.29,32,a,2)
 }
 for(let i=0;i<32;i++)add((i+Math.floor(i/16))%2?0xffffff:0x050509,pos(Math.floor(i/16),i%16-7.5).add(new V(0,.06,0)),1,.06,1,Math.atan2(dir(0).x,dir(0).z))
 for(let i=0;i<8;i++){
 const d=i*length/8,a=Math.atan2(dir(d).x,dir(d).z)
 for(const s of [-1,1])add(0x101623,pos(d,s*9.6).add(new V(0,4,0)),.6,8,.65,a)
 add(0x0f1c2a,pos(d).add(new V(0,7.65,0)),20,1.52,.7,a)
 add(i?0x39efff:0xff1639,pos(d).add(new V(0,6.84,0)),20,.12,.77,a,1)
 banner(scene,pos(d).add(new V(0,7.62,0)).addScaledVector(dir(d),-.41),a,i?'SECTOR    0'+i:'ACE LAP    /    FINISH',9,i?'#71f5ff':'#ff4258')
 }
 batches.forEach((list,key)=>{
 const [color,type]=key.split(',').map(Number)
 const m=new T.InstancedMesh(type===4?new T.CylinderGeometry(.89,1,1,7):type===3?new T.IcosahedronGeometry(1,1):type===2?new T.ConeGeometry(1,1,7):new T.BoxGeometry(),type===1?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.94,flatShading:true}),list.length)
 list.forEach((v,i)=>m.setMatrixAt(i,v));scene.add(m)
 })
 return sun
}