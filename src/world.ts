import {streetLighting,blossom} from './lighting.ts'
import {frontage,concrete,infrastructure} from './district.ts'
import {wetLane} from './wet.ts'
import {towerSkin,terrainShape} from './scenery.ts'
import {sky as addSky,pavement,banner} from './surfaces.ts'
import * as T from 'three'
import {V,mesh,box} from './models.ts'
export function circuit(index:number){
 if(index===7){
 const length=402.336*8 // One timing sector is exactly a quarter mile.
 return {open:true,length,pos:(d:number,x=0)=>new V(-x,0,d),dir:(_d:number)=>new V(0,0,1),bend:(_d:number)=>0}
 }
 const points=[
 [[0,0],[0,145],[72,207],[194,210],[249,159],[206,56],[267,-18],[188,-99],[44,-91]],
 [[0,0],[0,231],[128,316],[296,210],[300,43],[390,-82],[240,-158],[46,-114]],
 [[0,0],[-31,105],[51,197],[132,137],[234,223],[345,110],[240,24],[315,-89],[188,-148],[105,-52],[25,-89]]
 ,[[0,0],[0,185],[65,269],[212,266],[304,191],[310,64],[228,15],[258,-114],[107,-154],[0,-107]]
 ,[[0,0],[75,152],[235,222],[279,165],[212,66],[323,-43],[231,-136],[55,-101]]
 ,[[0,0],[0,275],[91,348],[180,272],[135,143],[220,66],[290,137],[382,41],[298,-102],[64,-120]]
 ,[[0,0],[0,243],[94,332],[248,321],[342,205],[210,107],[324,-32],[234,-145],[46,-104]]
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
export function landscape(scene:T.Scene,index:number,path:ReturnType<typeof circuit>,quality=2,mode=0){
 const site=index
 index=site===3||site===6?0:site>=4?1:index
 const {pos,dir}=path,length=site===7?480:path.length
 const sun=light(scene,site===3||site===6?1:index)
 if(site===3){
 scene.fog=new T.FogExp2(0xf4b568,.0085)
 sun.color.setHex(0xffc274);sun.intensity=3.5
 }
 addSky(scene,site===3?3:site>=4?2:index)
 scene.environmentIntensity=index?.31:.58
 const asphalt=pavement(site===0||site===3?0:1)
 if(site===3){asphalt.color.setHex(0x796852);asphalt.envMapIntensity=.39}
 const center=Array.from({length:Math.ceil(length/6)},(_,i)=>pos(i*6))
 const clear=(p:T.Vector3,r:number)=>center.every(v=>(p.x-v.x)**2+(p.z-v.z)**2>(r+11)**2)
 
 const batches=new Map<string,T.Matrix4[]>(),dummy=new T.Object3D()
 function add(c:number,p:T.Vector3,w:number,h:number,d:number,a=0,type=0,roll=0){
 dummy.position.copy(p);dummy.rotation.set(0,a,roll);dummy.scale.set(w,h,d);dummy.updateMatrix()
 if((type===2||type===3||type===4)&&!clear(p,Math.max(w,d)*.94))return
 const key=c+','+type
 if(!batches.has(key))batches.set(key,[])
 batches.get(key)!.push(dummy.matrix.clone())
 }
 const ground=box(scene,site===4?0x307489:site===5||site===7?0x668255:site===3?0x554c41:[0x080c21,0xc97438,0x315452][index],2000,1,2000,0,index===2?-24:-.62,0);ground.receiveShadow=true;if(ground.material instanceof T.MeshStandardMaterial){ground.material.metalness=0;ground.material.roughness=.99}
 const n=Math.ceil(length/2),step=length/n
 if(site===0)streetLighting(scene,pos,dir,n,step,quality)
 function ribbon(x:number,w:number,y:number,c:number){
 const pts:number[]=[],ix:number[]=[]
 for(let i=0;i<=n;i++){
 for(const side of [x-w/2,x+w/2])pts.push(...pos(i*step,side).add(new V(0,y,0)).toArray())
 const k=i*2;if(i)ix.push(k-2,k-1,k,k-1,k+1,k)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(ix);g.computeVertexNormals()
 const uv:number[]=[]
 for(let i=0;i<=n;i++)uv.push(0,i/n*Math.round(length/14),1,i/n*Math.round(length/14))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const road=mesh(scene,g,c)
 if(w===14){road.material.dispose();road.material=asphalt;if(site===0||site===3)wetLane(scene,g,asphalt,quality)}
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
 ribbon(0,20,-.02,index?0x595360:0x242635);ribbon(0,14,0,0x303443)
 for(const s of [-1,1])ribbon(s*6.8,.14,.018,0xf4f6ff)
 let seed=28;const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<n;i++){
 const d=i*step,t=dir(d),a=Math.atan2(t.x,t.z)
 const here=(x:number,y:number)=>pos(d,x).add(new V(0,y,0))
 if(site===4)add(0x797663,here(0,-.37),29,.64,2.6,a)
 if(site===7&&i===0){
 for(const s of [-1,1])add(0x212431,here(s*10,-.1),.42,1,32,a)
 add(0x353944,here(0,-.09),20,.16,32,a)
 for(const mark of [100,200,300,400]){
  for(const side of [-1,1]){
   const board=pos(mark,side*9).add(new V(0,1.42,0))
   add(0x182434,board,1.9,1,.16,a)
   banner(scene,board.clone().add(new V(0,0,-.1)),a,mark+' M',1.8,'#fff2bd')
  }
 }
 for(let k=0;k<32;k++)add((k+Math.floor(k/16))%2?0xffffff:0x050509,pos(path.length/8+Math.floor(k/16),k%16-7.5).add(new V(0,.06,0)),1,.06,1,a)
 }
 if(i%5===0)for(const lane of (index?[0]:[-2.35,2.35]))add(0xb6bfca,here(lane,.012),.108,.017,2.7,a)
 for(const s of [-1,1]){
 add(index?(i%8<4?0xef2342:0xf1f5fc):i%4?0x555964:0xb9b5a8,here(s*7.24,.013),.55,.067,2.08,a)
 add(0x333847,here(s*10.23,.36),.4,.9,2.25,a)
 add(0x707586,here(s*10.23,.84),.44,.09,2.2,a)
 if(index===0){add(0x41444a,here(s*10.01,.32),.08,.22,2.19,a);if(i%12<2)add(0xe4a855,here(s*9.97,.56),.06,.1,2.12,a,1)}
 if(i%4===0)add(0xfcefc7,here(s*9.99,.74),.12,.15,.45,a,1)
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
 if(site===4&&i%6===0){
 if(s<0&&clear(here(-22,0),7)){
 add(0xc5a27e,here(-26,1.3),18,9+(i%5),16,a,6)
 add(0xf0e7c7,here(-24,7.1),8,5,8,a)
 add(0xbf6948,here(-24,9.9),9,.68,9,a)
 }
 if(i%24===0&&s>0&&clear(here(55,0),13)){
 add(0xebe9dd,here(55,.2),4.5,.9,9,a)
 add(0xffffff,here(55,6),.18,12,.18,a)
 for(let j=0;j<9;j++)add(0xf5e1c3,here(55,1.7+j),.14,1,6-j*.62,a)
 }
 }
 if((site===5||site===7)&&i%4===0){
 if(s<0&&clear(here(-17,0),5)){
 for(let j=0;j<5;j++)add(j%2?0x3e5267:0xb5bcc4,here(-14-j,.53+j*.59),1.2,1.23,8,a)
 add(0xf6f3eb,here(-16,6.8),9,.24,8.1,a)
 add(0x354455,here(-19,3.4),.28,6.8,.27,a)
 }
 if(s>0&&i%16===0)banner(scene,here(10.5,2),a,'APEX   /   MOTORSPORT',5,'#ffcc61')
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
 if(site===3&&i%64===8&&clear(here(s*26,0),10)){
 for(let j=-1;j<=1;j++){
 const tower=here(s*25,0).addScaledVector(t,j*5)
 add(0x854334,tower.clone().add(new V(0,16,0)),3.5,32,3.5,a,17)
 for(let r=0;r<3;r++)add(0xe4ddc7,tower.clone().add(new V(0,30-r*3,0)),3.61,1.3,3.61,a,17)
 }
 banner(scene,here(s*14,8),a-s*Math.PI/2,'FOUNDRY  /  WORKS',10,'#ffc36d')
 }
 if(i%8===0&&clear(here(s*19,0),6)){
 const district=(sector+(s>0?1:0)+(i%24===0?1:0))%4
 add(0x141926,here(s*19,4.5),7,9,14.5,a)
 add(0xffffff,here(s*15.39,2.62),.16,4.8,13.86,a,12+district)
 add(0x25232f,here(s*14.9,5.15),1.52,.29,14.7,a)
 add(trim,here(s*14.08,5.13),.08,.107,14.5,a,1)
 for(const j of [-6.8,6.8])add(0x656172,here(s*15,2.58).addScaledVector(t,j),.29,5.18,.22,a)
 for(const j of [-1.12,1.12])add(0x707586,here(s*15.19,1.75).addScaledVector(t,j),.16,3.5,.12,a)
 add(0x141926,here(s*15.25,1.75),.1,3.5,2.16,a)
 add(0xffe6c5,here(s*15.1,3.5),.1,.08,2.3,a,1)
 if(district===1||district===3){
 add(0x333847,here(s*14.55,5.49),2,.18,10,a)
 for(let j=-5;j<=5;j++)add(0x656172,here(s*13.63,6).addScaledVector(t,j),.06,.95,.08,a)
 add(0x656172,here(s*13.63,6.46),.07,.09,10.1,a)
 }
 if(i%24===0)banner(scene,here(s*15.08,7.04),a-s*Math.PI/2,['ACELAP','EAST   /   02','MARINA','NORTH   LOOP'][sector],9,'#ffdeb1')
 }
 if(i%9===0&&!(i>7&&i<25&&s===-1)&&clear(here(s*12.62,0),1)){
 const tree=s*12.62
 if(site===3){
 for(const fork of [-1,1])add(0x473023,here(tree+fork*.62,4.1),.2,3.2,.2,a,17,fork*.48)
 for(let j=0;j<24;j++)add(j%2?0xbb5e17:0x985021,here(s*(4.1+rand()*5.6),.034).addScaledVector(t,rand()*9),.074,.009,.128,j,0,.06)
 }
 add(0x232431,here(tree,.39),1.5,.84,2.7,a)
 add(0x553e37,here(tree,3.1),.34,5.1,.34,a,17)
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
 if(i%12===0){
 const x=s*(29+rand()*9),h=site===3?10+rand()*19:21+rand()*49+(sector===0?23:0),w=12+rand()*7
 if(clear(here(x,0),13)){
 const kind=8+(sector+(i%36===0?1:0)+(s>0?1:0))%4
 add(0xffffff,here(x,h*.5),w,h,17,a,kind)
 add(0x26293a,here(x,h+.95),w*.7,2.2,11,a)
 add(trim,here(x,h),w+.12,.24,17.1,a,1)
 if(kind===8||kind===10){
 for(const edge of [-1,1])add(trim,here(x-s*w*.51,h*.55).addScaledVector(t,edge*7.75),.21,h*.83,.18,a,1)
 }else add(0x80818b,here(x,h+4),.15,8,.15,a)
 }
 const x2=s*(64+rand()*21)
 if(clear(here(x2,0),17))add(0xffffff,here(x2,h*.85),23,h*1.7,22,a,8+(sector+2)%4)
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
 const h=4+rand()*12
 const terrain=here(s*(55+rand()*38),-3)
 add(0xe6a259,terrain,28,h,26,a,3)
 const base=here(s*(23+rand()*20),0)
 if(clear(base,9)){
 for(let b=0;b<5;b++)add(0x874335,here(s*(14+rand()*6),.22),.7+rand(),.4+rand(),.75,rand(),3)
 for(let j=0;j<4;j++)add([0x983f2b,0xbf6741,0xa94831,0xd78651][j],base.clone().add(new V(0,h*(.12+.24*j),0)),8-j,h*.27,7-j*.7,a,6)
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
 if(s===1&&i%6===0&&i<n*.65){
 const cliff=here(24,4)
 if(clear(cliff,11))add(0x52575a,cliff,11,24+rand()*22,10,a,6)
 }
 if(!clear(p,5))continue
 if(i%6===0)add(0x386344,here(s*14,1),2.5,3,2.5,a,3)
 add(0x453733,p.clone().add(new V(0,-10,0)),.8,30,.8)
 add(i%4?0x115149:0x113c38,p.add(new V(0,h*.45,0)),4,h,4,0,7)
 if(i%10===0)add(0x536574,here(s*8,-21),2,42,2)
 }
 }
 }
 if(index===0)for(let i=0;i<92;i++){
 const a=i*Math.PI/46,r=237+24*Math.cos(5*a),h=39+66*Math.sin(13*a)**2
 const p=new V(130+r*Math.sin(a),h*.5,53+r*Math.cos(a))
 if(clear(p,20))add(0xffffff,p,19,h,21,a,8+i%4)
 }
 if(index!==0&&site!==4)for(let i=0;i<80;i++){
 const a=i*.07854,h=42+rand()*(site===7?65:142)
 const summit=new V(150+510*Math.sin(a),h*.32,80+510*Math.cos(a))
 add(site===5||site===7?0x64846a:index===1?0xad502e:0x536984,summit,110,h,110,a,2)
 if(index===2)add(0xe9faff,summit.clone().add(new V(0,h*.36,0)),32,h*.29,32,a,2)
 }
 for(let i=0;i<32;i++)add((i+Math.floor(i/16))%2?0xffffff:0x050509,pos(Math.floor(i/16),i%16-7.5).add(new V(0,.06,0)),1,.06,1,Math.atan2(dir(0).x,dir(0).z))
 for(let i=0;i<(site===7?2:8);i++){
 const d=i*path.length/8,a=Math.atan2(dir(d).x,dir(d).z)
 for(const s of [-1,1])add(0x101623,pos(d,s*10.36).add(new V(0,4,0)),.6,8,.65,a)
 add(0x0f1c2a,pos(d).add(new V(0,7.65,0)),21.2,1.52,.7,a)
 add(i?0x39efff:0xff1639,pos(d).add(new V(0,6.84,0)),20,.12,.77,a,1)
 banner(scene,pos(d).add(new V(0,7.62,0)).addScaledVector(dir(d),-.41),a,site===7&&i||mode===4&&i===5?'FINISH':i?'SECTOR    0'+i:mode===4||mode===6?'ACELAP    /    START':'ACELAP    /    FINISH',9,i?'#71f5ff':'#ff4258')
 }
 batches.forEach((list,key)=>{
 const [color,type]=key.split(',').map(Number)
 const m=new T.InstancedMesh(type>=8?infrastructure(type):type>=6?terrainShape(type):type===4?new T.CylinderGeometry(.89,1,1,7):type===3?new T.IcosahedronGeometry(1,1):type===2?ridge():new T.BoxGeometry(),type===16?blossom(site===3):type===20?concrete():type>=8&&type<16?frontage(type):type===5?towerSkin():type===1?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.94,flatShading:true}),list.length)
 if(type===1||type>=8&&type<=16||type===20)m.layers.enable(1);if(type===19)m.material.side=T.DoubleSide; m.castShadow=(index===2&&type===7)||(site===3&&type===16);list.forEach((v,i)=>m.setMatrixAt(i,v));scene.add(m)
 })
 return sun
}
function ridge(){
 const g=new T.CylinderGeometry(.12,1,1,19,7,true)
 const p=g.attributes.position
 for(let i=0;i<p.count;i++){
 const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
 const r=1+.19*Math.sin(x*15+z*6)+.12*Math.sin(z*24-y*7)
 p.setXYZ(i,x*r+y*.32,y+(.5+y)*(.089*Math.sin(x*23)+.064*Math.sin(z*31+x*24)),z*r)
 }
 g.computeVertexNormals();return g
}
