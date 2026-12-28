import {cabinOpening} from './interiorShell.ts'
import {e46Lenses,e46Finish} from './e46Lights.ts'
import {detail,pigment,optics,prism} from './materials.ts'
import {fit} from './fit.ts'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const pivots=['Wheel_FL','Wheel_FR','Wheel_RL','Wheel_RR']
const templates:T.Group[]=[]

// Batch only within a rigid assembly, preserving independent wheel pivots.
function batch(source:T.Object3D,id:number){
 let mirror:T.Material|undefined
 const rig=new T.Group()
 rig.name=source.name
 rig.position.copy(source.position)
 const cabin=source.name==='Body'?cabinOpening(id):null
 // E46 seat bolsters were exported with the exterior stripe material.
 const seat=id===9&&cabin?source.getObjectByName('Cabin') as T.Mesh:undefined
 const inv=source.matrixWorld.clone().invert()
 const steering:T.BufferGeometry[]=[]
 const batches=new Map<T.Material,T.BufferGeometry[]>()
 source.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  const label=o.userData.name??o.name
  if(cabin&&label==='Seat shelf')return
  // Apex replaces the old polygonal surround with a continuous duct in coachwork.
  if(id===4&&/^(Intake lip|Rear brake inlet)(\.|$)/.test(label))return
  const g:T.BufferGeometry=o.geometry.clone()
  if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
  g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
  if(id===4&&source.name==='Body'){
   // Blend the hood down into the lights, maintaining the lens and frame as one unit.
   const p=g.getAttribute('position')
   for(let i=0;i<p.count;i++){
    const z=p.getZ(i),y=p.getY(i)
    if(z>1.73&&y>.37)p.setY(i,y-.068*T.MathUtils.smoothstep(z,1.73,2.26)*T.MathUtils.smoothstep(y,.37,.68))
    if(y>.87)p.setY(i,y-.047*T.MathUtils.smoothstep(y,.87,1.38))
   }
  }
  // Keep the original Blender grip, hub and spokes together, independent of the body.
  if(source.name==='Body'&&/^(Leather rim|Wheel spoke|Hub)(\.\d+)?$/.test(o.userData.name??o.name)){
   const colors=new Float32Array(g.attributes.position.count*3)
   for(let i=0;i<colors.length;i+=3)o.material.color.toArray(colors,i)
   g.setAttribute('color',new T.BufferAttribute(colors,3))
   steering.push(g);return
  }
  cabin?.trim(g,label,o.material.name)
  // Divo's two mirror inserts share SmokeGlass with all four windows.
  let material=o.material
  if(seat&&material.name==='Navy'&&/^Navy[.]00[2367]$/.test(label))material=seat.material
  if(id===11&&material.name==='SmokeGlass'){
   g.computeBoundingBox()
   const bounds=g.boundingBox!
   if(bounds.min.x>.95||bounds.max.x<-.95){
    mirror??=o.material.clone() as T.Material
    mirror.userData.mirrorInsert=true
    material=mirror
   }
  }
  const list=batches.get(material)??[]
  list.push(g);batches.set(material,list)
 })
 for(const [material,parts] of batches){
  const geometry=mergeGeometries(parts)
  if(!geometry)throw Error('Incompatible vertex layout for '+material.name)
  // Static cavity shading stays in the shared mesh. The paint colour is still editable.
  if(material.name==='Paint'){
   const p=geometry.attributes.position,n=geometry.attributes.normal,ao=[]
   for(let j=0;j<p.count;j++){
    const height=T.MathUtils.smoothstep(p.getY(j),.14,.77)
    const under=Math.max(0,-n.getY(j))
    const shade=.66+.34*height-.24*under
    ao.push(shade,shade,shade)
   }
   geometry.setAttribute('color',new T.Float32BufferAttribute(ao,3))
   ;(material as T.MeshStandardMaterial).vertexColors=true
  }
  if(['Steel','Forged','StockSpoke','StopLamp','Headlamp'].includes(material.name)){
   const p=geometry.attributes.position,uv=[]
   const lamp=['StopLamp','Headlamp'].includes(material.name)
   for(let j=0;j<p.count;j++){
    const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
    if(lamp)uv.push(.5+.46*x,.5+.43*Math.sin(29*y+z*4))
    else uv.push(3*z+x,3*y+x)
   }
   geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  }
  if(material.name==='Rubber'){
   const p=geometry.attributes.position,uv=[]
   for(let j=0;j<p.count;j++)uv.push((p.getX(j)+.14)/.28,Math.atan2(p.getY(j),p.getZ(j))/(2*Math.PI)+.5)
   geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  }
  const m=new T.Mesh(geometry,material)
  m.name=material.name;m.castShadow=["Paint","SmokeGlass","Rubber","Navy","StockWing"].includes(m.name);rig.add(m)
  parts.forEach(p=>p.dispose())
 }
 if(steering.length){
  const geometry=mergeGeometries(steering)
  const wheel=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.65}))
  wheel.name='DriverRim'
  geometry.computeBoundingBox()
  geometry.boundingBox!.getCenter(wheel.position)
  const tilt=Math.atan2(.038*wheel.position.z/.143,.129)
  geometry.translate(-wheel.position.x,-wheel.position.y,-wheel.position.z).rotateX(-tilt)
  wheel.rotation.x=tilt
  rig.add(wheel)
  steering.forEach(g=>g.dispose())
 }
 cabin?.finish(rig)
 return rig
}

export async function loadMeridian(url:string,id=0){
 const {scene}=await new GLTFLoader().loadAsync(url)
 scene.updateMatrixWorld(true)
 const result=new T.Group()
 for(const name of ['Body',...pivots]){
  const source=scene.getObjectByName(name)
  if(!source)throw Error('Missing assembly '+name)
  const rig=batch(source,id)
  if(id===9&&name==="Body")e46Lenses(rig)
  if(name.startsWith('Wheel')){
   const expected=new T.Vector3(name.endsWith('L')?.92:-.92,.38,name.includes('_F')?1.36+fit[id][0]:-1.37-fit[id][1])
   const box=new T.Box3().setFromObject(rig,true)
   if(rig.position.distanceTo(expected)>.002||Math.abs(box.min.y)>.004)
    throw Error('Wheel alignment failed: '+name)
  }
  result.add(rig)
 }
 const bounds=(n:string)=>new T.Box3().setFromObject(result.getObjectByName(n)!,true)
 if(bounds('Headlamp').min.z<(id===11?1.7:2)||bounds('StopLamp').max.z>-2)throw Error('Check vehicle forward axis')
 const size=new T.Box3().setFromObject(result,true).getSize(new T.Vector3())
 if(size.z<4.3||size.z>4.78||size.x>2.3||size.y>1.5)throw Error('Unexpected scale')
 templates[id]=result
 console.info('AceLap GLB verified',id,size.toArray().map(x=>x.toFixed(3)).join(' x '),'m, 4 wheels, +Z forward')
}

function radial(){
 const c=document.createElement('canvas');c.width=256;c.height=1024
 const g=c.getContext('2d')!;g.fillStyle='#ddd';g.fillRect(0,0,256,1024)
 for(let j=0;j<64;j++){
  for(const side of [-1,1]){
   g.strokeStyle='#555';g.lineWidth=3
   g.beginPath();g.moveTo(128+side*124,j*16-5);g.lineTo(128+side*60,j*16+4);g.lineTo(128+side*13,j*16+11);g.stroke()
  }
 }
 for(let j=1;j<4;j++){g.fillStyle='#333';g.fillRect(64*j-4,0,8,1024)}
 for(const x of [9,245]){
  g.fillStyle='#767676';g.fillRect(x,0,2,1024)
  for(let i=0;i<4;i++){
   g.save();g.translate(x+2,i*256+54);g.rotate(Math.PI/2)
   g.font='bold 13px Arial';g.fillStyle='#999';g.fillText('ACE   /   SPORT   ZR',0,0);g.restore()
  }
 }
 const tex=new T.CanvasTexture(c);tex.anisotropy=4;tex.userData.shared=true;tex.wrapT=T.RepeatWrapping;return tex
}
const film=typeof document==='undefined'?new T.Texture():new T.TextureLoader().load(new URL('../assets/textures/e46.png',import.meta.url).href)
film.flipY=false;film.anisotropy=8;film.userData.shared=true
let tireMap:T.CanvasTexture
export function meridian(paint:string,id=0,finish=0,rim=0){
 const template=templates[id]
 if(!template)return
 const clone=template.clone(true)
 clone.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  if(o.name==='Carbon')o.geometry=o.geometry.clone()
  else o.userData.shared=true
  o.material=o.material.clone()
  if(id===11||id===9)o.material.side=T.DoubleSide
  if(o.name==='Paint'){
   const m=o.material
   if(id===9)m.map=film
   m.color.set(id===9&&paint.toLowerCase()==='#194795'?'#d0d5e0':paint);m.roughness=[.26,.69,.21,.235][finish];m.metalness=[.58,.15,.14,.46][finish]
   m.clearcoat=[.94,.06,.98,.97][finish];m.clearcoatRoughness=finish===1?.48:.135
   m.envMapIntensity=[1.06,1.12,1.04,.98,1.09,1.02,.94,1.11,1.14,1.01,1.08,1.16][id]
   m.metalness=finish===0?[.44,.55,.42,.51,.38,.47,.53,.57,.39,.46,.34,.63][id]:m.metalness
   m.clearcoatRoughness=finish===1?.48:[.17,.2,.16,.19,.15,.18,.23,.165,.13,.195,.155,.146][id]
   if(finish===2){m.iridescence=.19;m.iridescenceIOR=1.34;m.iridescenceThicknessRange=[185,330]}
  }
  if(o.name==='Rubber'){
   tireMap??=radial()
   detail(o.material,'rubber',2,9,.18)
   Object.assign(o.material,{map:tireMap,bumpMap:tireMap,bumpScale:.0014,roughness:.95,metalness:0})
  }
  if(['Steel','Forged','StockSpoke'].includes(o.name))detail(o.material,'alloy',1,1,.085)
  if(id===9){
   e46Finish(o.name,o.material)
   if(o.name==='Navy'){o.material.metalness=.51;o.material.roughness=.235;o.material.envMapIntensity=.91}
   if(o.name==='StockWing'||o.name==='WingKit'){
    const p=o.geometry.attributes.position,uv=[]
    for(let i=0;i<p.count;i++)uv.push(8*p.getX(i),8*(p.getY(i)+p.getZ(i)))
    o.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    o.material.map=pigment('twill',1,1);o.material.color.setHex(0x27292d);o.material.roughness=.32
   }
  }
  if((id===9||id===11)&&(o.name==='Headlamp'||id===11&&o.name==='StopLamp')){
   const lamp=optics(o.name==='Headlamp')
   o.material.map=lamp
   o.material.emissiveMap=lamp
   o.material.onBeforeCompile=(shader:T.WebGLProgramParametersWithUniforms)=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= mix(vec3(1.0),texture2D(emissiveMap,vEmissiveMapUv).rgb,0.32);')
   }
  }
  if(o.name==='Forged'||o.name==='StockSpoke'){o.material.roughness=id===11||id===9?.32:.88;o.material.envMapIntensity=1.04}
  if(o.name==='SmokeGlass'){o.material.roughness=.108;o.material.metalness=.03;o.material.envMapIntensity=1.08}
  if(o.name==='Carbon'){o.material.roughness=.31;o.material.metalness=.33}
  if(o.name==='Coachline')o.material.color.set([0xec1635,0xe7f2ff,0x121623,0xffb101,0x23ebfc,0xe3e7ff,0xffc620,0xcab685,0x121620,0xe4e8f0,0x171a23,0x008dc8][id])
  if(o.name==='SmokeGlass'){o.material.transparent=true;o.material.opacity=.68;o.material.depthWrite=false}
  if(o.name==='Forged')o.material.color.set([0,0xdce2eb,0xac733d,0x222531][rim]||[0x576374,0xbaccd8,0x242735,0xc38b4a,0x414958,0xb3c1ce,0x48474c,0xdbd6c1,0x242734,0xdde2ec,0x24262a,0x232833][id])
  if(id!==9&&id!==11){
   const m=o.material
   if(o.name==='Paint'){
    m.roughness=[.29,.69,.225,.29][finish];m.metalness=[.48,.13,.19,.38][finish]
    m.clearcoat=[.91,.06,.93,.88][finish];m.clearcoatRoughness=finish===1?.48:.165
    m.envMapIntensity=.96
   }
   if(o.name==='SmokeGlass'){m.roughness=.16;m.envMapIntensity=.84}
   if(o.name==='Crystal'||o.name==='Ruby'){
    const red=o.name==='Ruby',p=o.geometry.attributes.position,uv=[]
    for(let i=0;i<p.count;i++)uv.push(9*p.getX(i),7*p.getY(i))
    o.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    Object.assign(m,{transparent:true,opacity:red?.24:.12,depthWrite:false,metalness:.16,
     roughness:.115,envMapIntensity:1.65,roughnessMap:prism(),side:T.FrontSide})
    m.color.setHex(red?0xdb0711:0xc2d8e7)
    // Keep the cavity readable through the cover, with stronger reflection at grazing angles.
    m.onBeforeCompile=(shader:T.WebGLProgramParametersWithUniforms)=>{
     shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float incidence=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      float rim=pow(1.-incidence,3.);
      float glint=smoothstep(.025,.32,max(outgoingLight.b,outgoingLight.g));
      diffuseColor.a=min(.76,diffuseColor.a*(.6+glint*2.)+.58*rim);
      #include <opaque_fragment>`)
    }
    o.renderOrder=2
   }
   if(o.name==='Headlamp')m.emissiveIntensity=1.28
   if(o.name==='StockSpoke'||o.name==='Forged'){m.roughness=.35;m.metalness=.78}
   if(o.name==='Steel'){m.roughness=.41;m.metalness=.73}
   if(o.name==='Rubber')m.roughness=.81
   if(o.name==='StockWing'){
    const p=o.geometry.attributes.position,uv=[]
    for(let i=0;i<p.count;i++)uv.push(7*(p.getX(i)+p.getY(i)),7*p.getZ(i))
    o.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    m.map=pigment('twill',.5,.5);detail(m,'twill',.5,.5,.22);m.roughness=.36
   }
  }
  if(o.parent?.name==='Body'){
   const pos=o.geometry.attributes.position
   if(o.name==='Carbon'){
    const uv=[]
    for(let j=0;j<pos.count;j++)uv.push(pos.getX(j)*9,(pos.getZ(j)+pos.getY(j))*9)
    o.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    o.material.map=pigment('twill',.45,.45);detail(o.material,'twill',.45,.45,.18)
   }
   o.geometry.computeBoundingSphere()
  }
 })
 return {body:clone.getObjectByName('Body') as T.Group,
 wheels:pivots.map(n=>clone.getObjectByName(n) as T.Group),
 brake:(clone.getObjectByName('StopLamp') as T.Mesh).material as T.MeshStandardMaterial}
}
