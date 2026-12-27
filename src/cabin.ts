import {windshield} from './windshield.ts'
import {cockpitArms,rimAngle} from './driver.ts'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {pigment,detail} from './materials.ts'
import bezel from './bezel.json' with {type:'json'}
const rear=new T.PerspectiveCamera(29,4,.16,380)
const view=new T.WebGLRenderTarget(512,128)
const look=new T.Vector3()
export function mirrors(r:T.WebGLRenderer,scene:T.Scene,car:T.Group,quality=2){
 const width=[256,384,640,896][quality]||512
 if(view.width!==width){
  view.setSize(width,width/4)
  rear.far=[105,155,220,310][quality]||220
  rear.updateProjectionMatrix()
 }
 rear.position.set(0,1.28,-1.9);car.localToWorld(rear.position)
 rear.lookAt(car.localToWorld(look.set(0,.86,-18)))
 const old=r.getRenderTarget(),shadows=r.shadowMap.autoUpdate,dirty=r.shadowMap.needsUpdate,visible=car.visible
 // First mirror frame may precede creation of the sun's shadow texture.
 const initialize=r.shadowMap.enabled&&scene.children.some(o=>o instanceof T.DirectionalLight&&o.castShadow&&!o.shadow.map)
 car.visible=false;r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=initialize
 try{r.setRenderTarget(view);r.render(scene,rear)}
 finally{r.setRenderTarget(old);r.shadowMap.autoUpdate=shadows;r.shadowMap.needsUpdate=dirty;car.visible=visible}
}

// Lock the eye to the interpolated body frame even on steep grades.
export function driverEye(camera:T.PerspectiveCamera,root:T.Group){
 camera.near=.04
 camera.position.set(.32,1.19,-.12).applyQuaternion(root.quaternion).add(root.position)
 camera.quaternion.copy(root.quaternion)
 camera.rotateY(Math.PI)
 camera.fov=T.MathUtils.clamp(2*Math.atan(1.18/camera.aspect)*180/Math.PI,63,84)
}

// Tile in weave space. Mipmaps suppress shimmer along the sloping console.
let twill:T.CanvasTexture|undefined
function weave(){
 if(twill)return twill
 const c=document.createElement('canvas');c.width=c.height=128
 const ctx=c.getContext('2d')!
 const image=ctx.createImageData(128,128)
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const u=(x+y)>>1,v=(x-y+128)>>1
  const warp=(((u>>3)+(v>>3))&3)<2
  const t=(warp?u:v)&7
  const tone=105+(warp?48:12)+Math.sin(t*.45)*60+((t&1)?12:0)
  const i=(128*y+x)*4
  image.data.set([tone,tone+2,tone+4,255],i)
 }
 ctx.putImageData(image,0,0)
 twill=new T.CanvasTexture(c);twill.colorSpace=T.SRGBColorSpace
 twill.wrapS=twill.wrapT=T.RepeatWrapping;twill.repeat.set(6,1);twill.anisotropy=4;twill.userData.shared=true
 return twill
}

// Cluster width, screen rake depth, vent offset, spoke count, dash crown, console rake.
const layouts=[
 [.445,.57,.315,3,.98,.28],[.53,.65,.355,4,1,.14],[.45,.59,.305,2,.96,.36],
 [.48,.62,.34,3,.99,.25],[.43,.56,.305,3,.97,.41],[.51,.64,.35,4,1,.18],
 [.525,.65,.37,3,1.01,.1],[.48,.61,.343,2,.985,.21],[.47,.575,.32,2,.955,.45],
 [.466,.595,.317,3,.982,.22],[.49,.62,.33,3,.998,.31],[.46,.585,.323,3,.975,.42]
]
const bezelMesh=new T.BufferGeometry()
bezelMesh.setAttribute('position',new T.Float32BufferAttribute(bezel.p,3))
bezelMesh.setIndex(bezel.i);bezelMesh.scale(.001,.001,.001);bezelMesh.computeVertexNormals()
export function trim(g:T.Group,id:number,seat:number,fabric=0,arms?:T.Group){
 g.renderOrder=-20
 const [width,depth,offset,spokes,crown,rake]=layouts[id]
 const accent=[0x42e5fa,0xffad66,0xc3ff48,0xfaa333,0xef4862,0x5bfbd1,0xff5959,0x8ce2ff,0xff982e,0x62adff,0xffdd58,0x009ae9][id]
 const ang=[0,2,4,8].includes(id),tour=[1,5,6,7].includes(id)
 function finish(color:number,roughness=.65,metalness=.06){
  return new T.MeshStandardMaterial({color,roughness,metalness,emissive:color,emissiveIntensity:.064,envMapIntensity:.69})
 }
 function textile(color:number,type:'hide'|'twill',x:number,y:number,r:number){
  const mat=finish(color,r,type==='twill'?.29:.025)
  detail(mat,type,x,y,.24);mat.map=pigment(type,x,y);if(type==='hide'&&r>.84)mat.roughnessMap=null;mat.roughness=r;mat.metalness=type==='twill'?.25:0;return mat
 }
 const suede=textile(0x514b48,'hide',8,3,.96),leather=textile([0x24262a,0x835239,0x7f1d25,0xbdbab1][seat]||0x24262a,fabric===1?'twill':'hide',6,2,fabric===2?.96:.65)
 const carbon=textile(0x585b63,'twill',10,2,.38),metal=finish(0x959699,.31,.75),black=finish(0x090a0c),rubber=finish(0x24252a,.81),stitch=finish(seat?accent:0xac6547),edge=finish(accent,.44),yellow=finish(0xffbb22)
 carbon.map=weave()
 const wheel=new T.Group();wheel.name="CockpitRim";g.add(wheel)
 const batches=new Map<T.Object3D,Map<T.Material,T.BufferGeometry[]>>()
 function part(geo:T.BufferGeometry,m:T.Material,x:number,y:number,z:number,rx=0,ry=0,rz=0,parent:T.Object3D=g){
  if(geo.index)geo=geo.toNonIndexed()
  if(!geo.attributes.uv)geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(geo.attributes.position.count*2),2))
  geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz))).translate(x,y,z)
  if(!batches.has(parent))batches.set(parent,new Map())
  const set=batches.get(parent)!
  if(!set.has(m))set.set(m,[])
  set.get(m)!.push(geo)
 }
 function box(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material,r=.008,rx=0,ry=0,rz=0,parent:T.Object3D=g){
  part(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),m,x,y,z,rx,ry,rz,parent)
 }
 function tube(x:number,y:number,z:number,r:number,d:number,m:T.Material,parent:T.Object3D=g){
  part(new T.CylinderGeometry(r,r,d,32),m,x,y,z,Math.PI/2,0,0,parent)
 }
 // Cowl, upholstered crash pad, recessed fascia and a stitched return.
 box(0,crown-.076,.81,1.96,.152,.665,suede,.042)
 box(0,crown-.172,.654,1.94,.16,.53,black,.025)
 box(0,crown-.138,.445,1.91,.09,.105,carbon,.017)
 box(0,crown-.232,.52,1.95,.12,.32,leather,.02)
 box(0,crown-.092,.393,1.87,.009,.021,tour?metal:black)
 for(let i=-94;i<94;i++)for(const [h,z] of [[.065,.476],[.177,.392]])box(i*.01,crown-h,z,.006,.0013,.0015,stitch,0)
 box(0,crown+.001,.948,1.39,.006,.048,black)
 for(let i=-12;i<=12;i++)box(i*.055,crown+.005,.948,.002,.003,.045,rubber,0)
 box(0,1.682,.274,2.1,.205,.75,black,.035)
 box(.32,1.579,.42,.65,.075,.25,suede,.029,.08)
 box(.32,1.57,.488,.56,.051,.105,leather,.016)
 box(.32,1.65,.823,2.35,.255,.006,new T.MeshBasicMaterial({color:0x060913,transparent:true,opacity:.78,depthWrite:false}),0)
 for(const s of [-1,1]){
  const x=s>0?.882:-.69
  box(x,1.231,s>0?.765:.886,.113,.897,.131,black,.031,-.682)
  box(x*.984,1.229,s>0?.745:.866,.077,.835,.11,suede,.03,-.682)
  if(id===9||id===4)part(new T.CylinderGeometry(.031,.031,.84,24),id===9?rubber:metal,s>0?.802:-.64,1.22,s>0?.704:.825,-.68)
  box(s*.89,.794,.23,.137,.395,1.28,leather,.036)
  box(s*.89,.962,.23,.151,.065,1.28,carbon,.025)
  box(s*.823,.877,.34,.038,.088,.248,black,.01)
  box(s*.803,.896,.334,.018,.023,.159,metal,.005,.13)
  box(s*.831,.793,.154,.095,.066,.56,suede)
 }
 // A single live panorama, cropped and reversed in the glass UVs.
 function mirror(x:number,y:number,z:number,w:number,h:number,u:number,len:number){
  box(x,y,z+.023,w+.024,h+.018,.045,black,.012)
  const shape=new T.Shape(),a=w/2,b=h/2,r=h*.15
  shape.moveTo(-a+r,-b);shape.lineTo(a-r,-b);shape.quadraticCurveTo(a,-b,a,-b+r)
  shape.lineTo(a,b-r);shape.quadraticCurveTo(a,b,a-r,b);shape.lineTo(-a+r,b)
  shape.quadraticCurveTo(-a,b,-a,b-r);shape.lineTo(-a,-b+r);shape.quadraticCurveTo(-a,-b,-a+r,-b)
  const geo=new T.ShapeGeometry(shape,4),uv=geo.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,u+len*(.5-uv.getX(i)/w),.5+uv.getY(i)*4*len/w)
  part(geo,new T.MeshBasicMaterial({map:view.texture,toneMapped:false}),x,y,z,0,Math.PI)
 }
 mirror(.035,1.393,.59,.267,.087,.15,.7)
 box(.035,1.505,.637,.028,.21,.043,rubber)
 box(.035,1.342,.603,.022,.013,.021,black)
 for(const s of [-1,1]){
  mirror(s>0?1.087:-.884,1.063,s>0?.915:1.014,ang?.187:.201,tour?.109:.094,s>0?.616:0,.384)
  box(s>0?.987:-.852,.974,s>0?.957:1.055,.214,.032,.054,black,.01,0,0,s*.32)
 }
 windshield(g)
 // A lightly reflective laminated pane. The glass stops short of the mirrors.
 const flecks=new T.BufferGeometry()
 const spots=[]
 for(let i=1;i<=145;i++){
  const y=(i*.618034%1-.5)*.39
  spots.push(.24+(i*.754877%1-.5)*1.27,1.267+y,.835-y*.797)
 }
 flecks.setAttribute('position',new T.Float32BufferAttribute(spots,3))
 g.add(new T.Points(flecks,new T.PointsMaterial({size:1.4,sizeAttenuation:false,transparent:true,opacity:.086,depthWrite:false})))
 const glass=new T.MeshStandardMaterial({color:0x8faabf,transparent:true,opacity:.032,roughness:.21,envMapIntensity:.35,depthWrite:false,side:T.DoubleSide})
 part(new T.PlaneGeometry(1.71,.745),glass,0,1.265,.838,-.673)
 // Blender-turned bezels, inset barrels and adjustable louvers.
 function vent(x:number,y:number,z:number){
  if(id===0||id===4||id===9||tour){
   box(x,y,z+.023,.119,.076,.124,leather,.018)
   box(x,y,z-.04,.114,.069,.014,metal,.006)
   box(x,y,z-.045,.108,.063,.013,black,.006)
   for(let j=-2;j<=2;j++)box(x,y+j*.011,z-.052,.097-Math.abs(j)*.004,.003,.009,rubber,.001,.13)
   box(x,y,z-.056,.022,.005,.007,metal)
   return
  }
  tube(x,y,z+.034,.07,.083,rubber)
  part(bezelMesh,metal,x,y,z-.006)
  tube(x,y,z,.057,.005,black)
  for(let i=-2;i<=2;i++)box(x,y+i*.02,z-.007,2*Math.sqrt(.055**2-(i*.02)**2),.004,.01,rubber,.001,.26)
  box(x,y,z-.014,.029,.005,.006,metal)
 }
 for(const side of [-1,1])vent(.32+side*offset,crown-.024,.454)
 if(id===11){
  box(-.15,.826,.365,.084,.39,.085,metal,.022,rake)
  for(let i=0;i<4;i++){
   const z=.366-i*.028
   tube(-.15,.95-i*.062,z,.027,.029,rubber)
   tube(-.15,.95-i*.062,z-.016,.021,.006,metal)
   box(-.15,.962-i*.062,z-.02,.003,.011,.002,edge,0)
  }
 }else if(ang){
  for(const side of [-1,1])box(-.201+side*.104,.852,.351,.024,.26,.071,edge,.004,rake,0,side*.27)
  part(new T.CylinderGeometry(.045,.045,.045,6),metal,-.2,.904,.348,Math.PI/2)
  tube(-.2,.904,.324,.027,.019,edge)
 }else if(id===10||tour||id===9||id===0||id===4)vent(.32-offset-.128,crown-.024,.454)
 else{
  box(-.17,.948,.468,.21,.086,.09,black)
  for(let i=-2;i<=2;i++)box(-.17,.948+i*.014,.419,.192,.005,.015,rubber)
 }
 box(-.166,.708,.357,.314,.292,.11,carbon,.023,rake)
 for(let i=0;i<6;i++){
  const x=-.29+i*.05
  box(x,.826,.314,.037,.036,.024,black)
  tube(x,.826,.3,.01,.013,i===2?edge:metal)
  box(x,.817,.286,.005,.021,.016,metal,.002,.52)
 }
 for(const x of [-.253,-.079]){
  tube(x,.74,.285,.037,.058,metal)
  tube(x,.74,.252,.032,.018,rubber)
  tube(x,.755,.242,.003,.003,edge)
  for(let i=-4;i<=4;i++)box(x+.042*Math.sin(i*.49),.74+.042*Math.cos(i*.49),.278,.0016,.005,.002,metal,0,0,0,-i*.49)
 }
 // Padded wheel, aluminium spokes, thumb switches and column paddles.
 wheel.position.set(.32,.849,.36);wheel.rotation.x=.155
 const rim=new T.Mesh(new T.TorusGeometry(.152,.019,16,80),textile(0x343233,'hide',8,2,.96))
 rim.scale.y=ang?.89:1;wheel.add(rim)
 if(ang)wheel.position.y+=.014
 part(new T.TorusGeometry(.152,.0196,12,6,.079).rotateZ(Math.PI/2-.0395).scale(1,rim.scale.y,1),yellow,0,0,0,0,0,0,wheel)
 for(let i=0;i<96;i++){
  const a=i*Math.PI/48
  box(.143*Math.cos(a),.143*Math.sin(a)*rim.scale.y,-.0168,.006,.0013,.0014,stitch,0,0,0,a+Math.PI/2,wheel)
 }
 for(const side of [-1,1]){
  box(side*.104,.018,.049,.026,.135,.009,metal,.004,0,0,side*.17,wheel)
  box(side*.088,.038,0,.138,.033,.014,metal,.006,0,0,side*.48,wheel)
  box(side*.085,.033,-.008,.128,.018,.008,carbon,.003,0,0,side*.48,wheel)
  tube(side*.082,.035,-.014,.007,.008,black,wheel)
  box(side*.096,.003,-.007,.057,.049,.032,leather,.009,0,0,side*.23,wheel)
  for(let j=0;j<2;j++)tube(side*(.085+j*.021),.008,-.026,.008,.009,j?edge:black,wheel)
  if(spokes===4)box(side*.065,-.079,0,.031,.14,.018,metal,.006,0,0,side*.64,wheel)
 }
 if(spokes===3)box(0,-.093,0,.039,.131,.019,metal,.008,0,0,0,wheel)
 tube(0,0,0,.067,.044,black,wheel);tube(0,0,-.025,.058,.015,carbon,wheel)
 tube(0,0,-.036,.032,.008,id===11?edge:rubber,wheel)
 for(let i=0;i<6;i++)tube(.048*Math.cos(i*Math.PI/3),.048*Math.sin(i*Math.PI/3),-.035,.004,.006,metal,wheel)
 const badge=new T.TextureLoader().load(new URL('../assets/textures/badge.png',import.meta.url).href)
 badge.colorSpace=T.SRGBColorSpace
 part(new T.PlaneGeometry(.052,.013),new T.MeshBasicMaterial({map:badge,transparent:true}),0,0,-.041,0,Math.PI,0,wheel)
 // Model-specific trim details visible above the beltline.
 if(id===11){
  for(const side of [-1,1]){
   part(new T.TorusGeometry(.069,.0025,8,48),edge,.32+side*offset,crown-.024,.446)
   box(.32+side*.326,crown-.085,.452,.166,.006,.02,edge)
  }
 }else if(id===8){
  for(const side of [-1,1])part(new T.TorusGeometry(.077,.006,5,6),edge,.32+side*offset,crown-.024,.453)
 }else if(id===10){
  tube(-.184,1.05,.76,.054,.108,black)
  tube(-.184,1.05,.703,.05,.009,metal)
  tube(-.184,1.05,.696,.045,.008,rubber)
  for(let i=0;i<12;i++)box(-.184+.038*Math.sin(i*Math.PI/6),1.05+.038*Math.cos(i*Math.PI/6),.69,.002,.008,.003,stitch,0,0,0,-i*Math.PI/6)
  box(-.171,1.06,.687,.035,.003,.003,yellow,0,0,0,.64)
 }else if(id===9){
  for(let i=0;i<3;i++)box(-.252+i*.013,crown-.131,.39,.011,.032,.003,finish([0x68c7fc,0x3548ad,0xe03542][i]),0,0,0,-.38)
 }
 const h=width*.296
 box(.32,1.044,depth+.045,width,h,.085,black,.015)
 box(.32,1.044,depth+.012,width-.018,h-.012,.026,rubber,.01)
 if(id===10||tour)box(.32,1.044+h*.5,depth+.04,width+.022,.019,.118,leather)

 for(const s of [-1,1]){
  box(.32+s*width*.39,.951,depth+.04,.029,.084,.048,black)
  if(ang)box(.32+s*width*.495,1.042,depth+.014,.018,h,.051,leather,.004,0,0,-s*.11)
 }
 for(const [parent,set] of batches)for(const [material,pieces] of set){
  const mesh=new T.Mesh(mergeGeometries(pieces),material)
  parent.add(mesh)
 }
 const canvas=document.createElement('canvas');canvas.width=576;canvas.height=180
 const ctx=canvas.getContext('2d')!,tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace;tex.minFilter=T.LinearFilter;tex.generateMipmaps=false
 const display=new T.Mesh(new T.PlaneGeometry(width-.052,h-.032),new T.MeshBasicMaterial({map:tex,toneMapped:false}))
 g.add(display);display.rotation.y=Math.PI;display.position.set(.32,1.044,depth-.003)
 const lights=new T.InstancedMesh(new T.BoxGeometry(.005,.003,.003),new T.MeshBasicMaterial({toneMapped:false}),13)
 const led=new T.Color(),mount=new T.Matrix4()
 for(let i=0;i<13;i++)lights.setMatrixAt(i,mount.makeTranslation(.32+(i-6)*.01,1.044+h/2-.008,depth-.004))
 g.add(lights)
 const hands=arms?cockpitArms(arms,wheel,rim):undefined
 const gradient=ctx.createLinearGradient(0,0,0,240)
 gradient.addColorStop(0,'#09101b');gradient.addColorStop(.29,'#203249');gradient.addColorStop(.6,'#040c16');gradient.addColorStop(1,'#0b1923')
 ctx.scale(.75,.75)
 ctx.textAlign='center'
 function label(t:string,x:number,y:number,size:number,c='#fff'){
  ctx.font='bold '+size+'px Arial';ctx.fillStyle=c;ctx.fillText(t,x,y)
 }
 let lastSpeed=-1,lastRev=-1,lastFuel=-1,previous=0,shift=-Infinity,side=1
 return (v:number,rpm:number,limit:number,gear:number,turn:number,tank:number)=>{
  const now=performance.now(),ratio=Math.min(1,rpm/limit),gold=id===9||ang?'#ffab49':'#ffda69'
  if(previous>0&&previous!==gear){shift=now;side=gear>previous?-1:1}
  wheel.rotation.z=rimAngle(turn)
  hands?.(side*Math.sin(Math.min(1,(now-shift)/175)*Math.PI))
  const speed=Math.round(Math.abs(v)*3.6),rev=Math.round(rpm),fuel=Math.round(tank*100),shown=v<-.2?-1:gear
  if(lastSpeed===speed&&lastRev===rev&&lastFuel===fuel&&shown===previous)return
  for(let i=0;i<13;i++){
   const center=Math.abs(i-6)
   lights.setColorAt(i,led.setHex(ratio>.955?0xff2920:ratio*7>=7-center?(center<2?0xff4822:center<4?0xffb549:0xc9f6ff):0x343940))
  }
  lights.instanceColor!.needsUpdate=true
  lastSpeed=speed;lastRev=rev;lastFuel=fuel;previous=shown
  ctx.fillStyle=gradient;ctx.fillRect(0,0,768,240)
  for(let i=0;i<44;i++){
   ctx.fillStyle=i>=ratio*44?'#34404f':i>=39?'#ff3340':gold
   ctx.fillRect(14+i*17,10,13,16)
  }
  if(id!==9&&!ang)for(let i=0;i<37;i++){
   const a=2.45+i*.125
   ctx.beginPath();ctx.arc(145,148,94,a,a+.107)
   ctx.strokeStyle=i>=ratio*37?'#344455':gold;ctx.lineWidth=i%3?8:15;ctx.stroke()
  }
  if(id===9||ang){
   ctx.strokeStyle=gold;ctx.lineWidth=4;ctx.beginPath()
   for(let i=0;i<=6;i++){
    const a=i*Math.PI/3;ctx.lineTo(145+100*Math.cos(a),146+87*Math.sin(a))
   }
   ctx.stroke()
  }
  if(ratio>.95)label('SHIFT',387,55,25,'#ff4851')
  label(String(rev),145,159,46);label('RPM',145,201,22,gold)
  label(String(speed),388,172,146)
  label('KM/H',388,217,30,gold)
  label(v<-.2?'R':String(gear),635,166,111,gold)
  label('N2O  '+fuel+'%',635,219,31)
  tex.needsUpdate=true
 }
}
