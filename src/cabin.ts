import {cockpitArms} from './driver.ts'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
const rear=new T.PerspectiveCamera(31,4,.1,420)
const view=new T.WebGLRenderTarget(512,128)
const look=new T.Vector3()
export function mirrors(r:T.WebGLRenderer,scene:T.Scene,car:T.Group){
 rear.position.set(0,1.28,-2.48);car.localToWorld(rear.position)
 rear.lookAt(car.localToWorld(look.set(0,1.05,-18)))
 const old=r.getRenderTarget(),shadows=r.shadowMap.autoUpdate,dirty=r.shadowMap.needsUpdate
 car.visible=false;r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=false
 try{r.setRenderTarget(view);r.render(scene,rear)}
 finally{r.setRenderTarget(old);r.shadowMap.autoUpdate=shadows;r.shadowMap.needsUpdate=dirty;car.visible=true}
}
import {detail,normal,pigment,art} from './materials.ts'
let leather:T.Texture,emblem:T.Texture
export function trim(g:T.Group,id:number,seat:number,fabric=0){
 // Write cockpit depth before shading scenery hidden behind the dash.
 g.renderOrder=-20
 if(!leather){
  leather=normal('hide',4,2)
  leather.wrapS=leather.wrapT=T.RepeatWrapping;leather.repeat.set(4,2);leather.anisotropy=4;leather.userData.shared=true
  emblem=new T.TextureLoader().load(new URL('../assets/textures/badge.png',import.meta.url).href);emblem.userData.shared=true;emblem.colorSpace=T.SRGBColorSpace
 }
 const accent=[0x42e5fa,0xffad66,0xc3ff48,0xfaa333,0xef4862,0x5bfbd1,0xff5959,0x8ce2ff,0xff982e,0x62adff,0xffdd58,0x009ae9][id]
 const trim=[0x232936,0xbc8556,0xa51824,0xdadbd5][seat]
 const charcoal=0x131720,metal=0x858f99
 const [rise,width,depth,spokes]=[[.01,.49,.62,3],[.028,.56,.66,4],[-.012,.46,.57,2],[.023,.51,.61,3],[0,.47,.59,3],[.032,.54,.67,4],[.02,.58,.65,3],[.016,.52,.64,2],[-.016,.48,.58,2],[.025,.5,.63,3],[.012,.55,.61,3],[.022,.518,.584,3]][id]
 function pad(x:number,y:number,z:number,w:number,h:number,d:number,c:number,parent:T.Object3D=g){
  const m=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(.025,h*.25)),new T.MeshStandardMaterial({color:c,metalness:c===metal?.8:.09,roughness:c===metal?.25:.62,emissive:c,emissiveIntensity:c===accent?.85:.09}))
  if(c===trim||c===charcoal){detail(m.material,'hide',4,2,.28);m.material.map=pigment('hide',4,2)}
  if(c===trim&&fabric){
   const type=fabric===1?'twill':'hide'
   detail(m.material,type,8,4,.36);m.material.map=pigment(type,8,4)
   m.material.roughness=fabric===1?.32:.94;m.material.metalness=fabric===1?.28:0
  }
  if(c===metal)detail(m.material,'alloy',2,1,.08)
  parent.add(m);m.position.set(x,y,z);return m
 }
 const top=pad(0,.81,.79,2.16,.26,.66,charcoal)
 if(id===11){
  detail(top.material,'twill',8,3,.25);top.material.map=pigment('twill',8,3)
  for(const side of [-1,1]){
   pad(side*.815,.91,.03,.038,.08,.66,accent)
   pad(side*.82,.802,.051,.065,.047,.54,metal)
   pad(side*.395,.865,-.341,.34,.71,.168,accent)
   for(const k of [-1,1])pad(side*.395+k*.159,.747,-.269,.09,.56,.19,trim)
  }
  const console=pad(-.053,.719,.241,.15,.505,.084,metal)
  console.rotation.x=.52
  for(let i=0;i<4;i++){
   const dial=new T.Mesh(new T.CylinderGeometry(.025,.026,.046,18),new T.MeshStandardMaterial({color:0x293442,metalness:.64}))
   dial.position.set(-.053,.886-i*.073,.264-i*.042);dial.rotation.x=1.99;g.add(dial)
  }
  pad(-.052,.61,.034,.052,.164,.069,accent).rotation.x=.24
 }
 pad(0,.84,.435,1.94,.105,.09,trim)
 pad(0,.887,.381,1.91,.007,.01,accent)
 pad(-.06,.7,.34,.28,.39,.28,charcoal).rotation.x=.3
 for(const x of [-.12,.005,.676]){
  pad(x,.926,.467,.115,.079,.065,metal)
  for(let i=0;i<4;i++)pad(x,.902+i*.016,.43,.108,.012,.015,charcoal)
 }
 for(const s of [-1,1]){
  pad(s*.39,.85,-.33,.42,.68,.16,trim)
  pad(s*.84,1.21,.615,.085,1.44,.1,charcoal).rotation.x=-.63-rise*6
  pad(s*.87,.87,0,.15,.32,1.27,trim)
 }
 pad(0,1.733,.45,1.84,.18,.78,charcoal)
 function mirror(x:number,y:number,z:number,w:number,h:number,u:number,len:number){
  pad(x,y,z+.022,w+.024,h+.022,.04,charcoal)
  const geom=new T.PlaneGeometry(w,h),uv=geom.attributes.uv
  for(let i=0;i<4;i++)uv.setX(i,u+len*(1-uv.getX(i)))
  const m=new T.Mesh(geom,new T.MeshBasicMaterial({map:view.texture,toneMapped:false}))
  m.position.set(x,y,z);m.rotation.y=Math.PI;g.add(m)
 }
 mirror(-.015,1.442,.507,.297,.098,.12,.76)
 mirror(.956,1.084,.652,.169,.089,.53,.47)
 mirror(-.956,1.084,.652,.169,.089,0,.47)
 pad(.32,.999+rise,depth+.058,width,.204,.128,charcoal)
 pad(.32,1.097+rise,depth,width+.008,.024,.104,trim)
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=288
 const ctx=canvas.getContext('2d')!,tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace;tex.minFilter=T.LinearFilter;tex.generateMipmaps=false
 const display=new T.Mesh(new T.PlaneGeometry(width-.028,.168),new T.MeshBasicMaterial({map:tex,toneMapped:false}))
 g.add(display);display.rotation.y=Math.PI;display.position.set(.32,.999+rise,depth-.012)
 if(id===9){
  top.material.map=pigment('twill',7,3);detail(top.material,'twill',7,3,.21)
  for(const s of [-1,1]){
   pad(s*.68,1.182,.494,.048,.873,.048,0xd3d6dc).rotation.x=-.78
   pad(s*.72,.669,.05,.054,.053,1.47,0xd3d6dc).rotation.x=.23
   pad(s*.738,.67,.039,.054,.053,1.48,0xd3d6dc).rotation.x=-.23
  }
  pad(-.052,.583,.091,.196,.186,.713,0xb9bec5)
  pad(-.054,.728,.086,.025,.195,.025,metal)
  pad(-.054,.821,.086,.062,.064,.062,charcoal)
  for(let i=0;i<6;i++){
   pad(-.194+i*.045,.825,.362,.033,.043,.021,[0xcc2031,0xf1a223,0x2366ad][i%3])
   pad(-.194+i*.045,.814,.344,.01,.021,.024,metal)
  }
  for(let i=0;i<3;i++)pad(.235+i*.095,.355,.732,.065,.124,.022,metal).rotation.x=-.24
 }
 const wheel=new T.Group();g.add(wheel);wheel.position.set(.32,.845,.342);wheel.rotation.x=.18
 const rim=new T.Mesh(new T.TorusGeometry(.152,.018,10,64),new T.MeshStandardMaterial({color:charcoal,roughness:.48}))
 if(id===9)rim.material.color.set(0x083e78)
 wheel.add(rim);rim.scale.y=id===8||id===2?.86:1
 pad(0,.15*rim.scale.y,0,.013,.04,.039,id===9?0xffc600:accent,wheel)
 for(let i=0;i<spokes;i++){
  const a=i*2*Math.PI/spokes+(spokes===3?Math.PI/6:0)
  pad(.085*Math.cos(a),.085*Math.sin(a),0,.14,.028,.024,metal,wheel).rotation.z=a
 }
 pad(0,0,-.015,.132,.093,.055,trim,wheel)
 const logo=new T.Mesh(new T.PlaneGeometry(.078,.0195),new T.MeshBasicMaterial({map:emblem,transparent:true,color:0xd6dae0}))
 logo.rotation.y=Math.PI;logo.position.z=-.045;wheel.add(logo)
 if(id===11){
  for(const s of [-1,1]){
   const grip=new T.Mesh(new T.TorusGeometry(.152,.020,12,32,1.53),new T.MeshStandardMaterial({color:accent,roughness:.72}))
   grip.rotation.z=(s>0?0:Math.PI)-.765;wheel.add(grip)
   pad(s*.107,.014,-.019,.054,.044,.021,trim,wheel)
   pad(s*.113,.055,.048,.031,.166,.016,metal,wheel)
  }
  const hub=new T.Mesh(new T.CylinderGeometry(.067,.067,.056,48),new T.MeshStandardMaterial({color:accent}))
  hub.rotation.x=Math.PI/2;hub.position.z=-.021;wheel.add(hub);logo.position.z=-.051
  const ring=new T.Mesh(new T.TorusGeometry(.064,.004,8,48),new T.MeshStandardMaterial({color:metal}))
  ring.position.z=-.05;wheel.add(ring)
 }
 rim.material.normalMap=leather;rim.material.normalScale.set(.36,.36)
 const thread=new T.InstancedMesh(new T.BoxGeometry(.007,.0016,.0018),new T.MeshStandardMaterial({color:accent,roughness:.7}),276)
 const needle=new T.Object3D()
 for(let i=0;i<276;i++){
  if(i<180)needle.position.set(-.9+i*.01,.861,.388)
  else{
   const a=(i-180)*Math.PI/48
   needle.position.set(.143*Math.cos(a),.143*Math.sin(a)*rim.scale.y,-.016)
   needle.rotation.z=a+Math.PI/2
  }
  needle.updateMatrix();thread.setMatrixAt(i,needle.matrix)
 }
 // Split the static dash seam from the steering-wheel seam.
 thread.count=180;g.add(thread)
 const seam=new T.InstancedMesh(thread.geometry.clone(),thread.material.clone(),96)
 for(let i=0;i<96;i++){thread.getMatrixAt(180+i,needle.matrix);seam.setMatrixAt(i,needle.matrix)}
 wheel.add(seam)
 for(const s of [-1,1]){
  pad(.32+s*.102,.858,.403,.032,.136,.014,metal)
  for(let j=0;j<2;j++)pad(s*(.065+j*.018),.011,-.024,.013,.016,.008,charcoal,wheel)
 }
 pad(0,.936,.751,1.59,.018,.074,metal)
 pad(0,.946,.75,1.55,.014,.048,charcoal)
 const redesigned=id!==9&&id!==11
 const raceStyle=[0,2,4,8].includes(id)
 const badge=['R1 CLUB','PHANTOM','VX • 10','NIGHTBLADE','APEX RS','V36','IRONVALE','SOLACE','SVX • 12','','992 RS'][id]
 if(redesigned){
  const dashWidth=[.55,.61,.548,.568,.51,.6,.64,.61,.543,0,.59][id]
  const binnacle=pad(.32,1.11+rise,depth+.035,dashWidth,.029,.178,trim)
  detail(binnacle.material,'twill',4,2,.16)
  if(raceStyle||id===10){
   top.material.map=pigment('twill',5,2);detail(top.material,'twill',5,2,.26)
   rim.scale.y=id===8?.74:.87
  }
  const brushed=pad(-.19,.842,.369,.53,.102,.045,metal)
  brushed.material.roughness=.44
  pad(-.19,.841,.341,.501,.084,.02,trim)
  pad(-.055,.67,.148,.172,.153,.54,trim)
  pad(-.055,.764,.196,.096,.047,.176,metal)
  pad(-.055,.812,.183,.023,.107,.029,metal).rotation.x=-.27
  pad(-.055,.879,.168,.063,.061,.074,charcoal)
  for(let i=0;i<3;i++)pad(.217+i*.094,.356,.715,.065,i===2?.166:.109,.024,metal).rotation.x=-.27
  for(const s of [-1,1]){
   pad(s*.39,1.179,-.349,.231,.186,.121,trim)
   for(const edge of [-1,1])pad(s*.39+edge*.169,.859,-.29,.073,.53,.115,trim)
   pad(s*.11,.034,.036,.037,.16,.019,metal,wheel).rotation.z=s*.18
   pad(s*.083,.002,-.028,.043,.051,.013,trim,wheel)
   pad(s*.082,.006,-.037,.023,.009,.005,accent,wheel)
   pad(.32+s*(dashWidth/2-.008),1.004+rise,depth-.012,.023,.192,.051,trim).rotation.z=-s*(raceStyle?.18:.06)
  }
  // Compact switch row, common geometry and a single draw call.
  const switches=new T.InstancedMesh(new T.BoxGeometry(.022,.033,.012),new T.MeshStandardMaterial({metalness:.52,roughness:.32}),9)
  for(let i=0;i<9;i++){
   switches.setMatrixAt(i,new T.Matrix4().makeTranslation(-.34+i*.036,.842,.324))
   switches.setColorAt(i,new T.Color(i===7?accent:i%2?0x737a85:0x343941))
  }
  g.add(switches)
  if([1,5,6,7,10].includes(id)){
   for(const s of [-1,1]){
    const ring=new T.Mesh(new T.TorusGeometry(.063,.008,6,28),new T.MeshStandardMaterial({color:metal,metalness:.71,roughness:.33}))
    ring.position.set(.32+s*(dashWidth*.5+.064),.941,.412);g.add(ring)
    pad(ring.position.x,.941,.434,.115,.112,.041,charcoal)
   }
  }
 }
 const color='#'+accent.toString(16).padStart(6,'0')
 let lastDraw=-Infinity,lastGear=-1,lastSpeed=-1,lastRpm=-1,lastTank=-1
 const hands=cockpitArms(g,wheel,rim)
 return (v:number,rpm:number,limit:number,gear:number,turn:number,tank:number)=>{
  wheel.rotation.z=turn*3;hands()
  const now=performance.now(),speed=Math.round(Math.abs(v)*3.6),rev=Math.round(rpm),fuel=Math.round(tank*100)
  if(gear===lastGear&&(now-lastDraw<32||speed===lastSpeed&&rev===lastRpm&&fuel===lastTank))return
  lastDraw=now;lastSpeed=speed;lastRpm=rev;lastTank=fuel;lastGear=gear
  const gradient=ctx.createLinearGradient(0,0,0,288)
  gradient.addColorStop(0,'#243748');gradient.addColorStop(.54,'#080d16');gradient.addColorStop(1,'#111a22')
  ctx.fillStyle=gradient;ctx.fillRect(0,0,768,288)
  const ratio=Math.min(1,rpm/limit)
  ctx.textAlign='center'
  function label(t:string,x:number,y:number,size:number,c='#fff'){
   ctx.font='bold '+size+'px Arial';ctx.fillStyle=c;ctx.fillText(t,x,y)
  }
  ctx.fillStyle='#05090f';ctx.fillRect(10,6,748,39)
  for(let i=0;i<44;i++){
   ctx.fillStyle=i>ratio*44?'#263444':i>36?'#ff3444':color
   ctx.fillRect(22+i*16.5,13,13,20)
  }
  if([1,3,5,6,9,10].includes(id)){
   for(let i=0;i<=36;i++){
    ctx.beginPath();ctx.arc(146,161,98,2.52+i*.12,2.62+i*.12)
    ctx.strokeStyle=i>36*ratio?'#34455a':color;ctx.lineWidth=i%3?8:16;ctx.stroke()
   }
  }
  if(id===8){
   ctx.strokeStyle=color;ctx.lineWidth=5;ctx.beginPath()
   for(let k=0;k<=6;k++){const a=k*Math.PI/3;ctx.lineTo(146+104*Math.cos(a),155+108*Math.sin(a))}
   ctx.stroke()
  }
  if(id===11){
   ctx.strokeStyle=color;ctx.lineWidth=5;ctx.beginPath();ctx.arc(390,152,105,0,2*Math.PI);ctx.stroke()
   for(let i=0;i<=32;i++){
    const a=2.43+i*.142;ctx.beginPath();ctx.arc(390,150,94,a,a+.043);ctx.lineWidth=i%4?6:16
    ctx.strokeStyle=i>ratio*32?'#586474':i>28?'#ff3024':color;ctx.stroke()
   }
   label('DIVO',390,111,21,color);label('W16',146,95,29,color)
  }
  if(redesigned&&ratio<=.95)label(badge,390,75,22,color)
  if(id===9&&ratio<=.95)label('M3   GTR    /    P60',390,71,22,'#f5cb41')
  if(ratio>.95)label('SHIFT',390,75,31,'#ff6351')
  label(String(Math.round(rpm/10)*10),146,173,52);label('RPM',146,211,25,color)
  label(String(Math.round(Math.abs(v)*3.6)),390,181,id===11?72:147)
  label('KM/H',390,223,30,color);label(v<-.2?'R':String(gear),622,177,114,color)
  label('N2O  '+Math.round(tank*100)+'%',624,228,30)
  ctx.fillStyle=color;ctx.fillRect(27,257,714*tank,8);tex.needsUpdate=true
 }
}