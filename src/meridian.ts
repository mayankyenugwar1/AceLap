import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const pivots=['Wheel_FL','Wheel_FR','Wheel_RL','Wheel_RR']
const templates:T.Group[]=[]

// Batch only within a rigid assembly, preserving independent wheel pivots.
function batch(source:T.Object3D){
 const rig=new T.Group()
 rig.name=source.name
 rig.position.copy(source.position)
 const inv=source.matrixWorld.clone().invert()
 const batches=new Map<T.Material,T.BufferGeometry[]>()
 source.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  const g:T.BufferGeometry=o.geometry.clone()
  if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
  g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
  const list=batches.get(o.material)??[]
  list.push(g);batches.set(o.material,list)
 })
 for(const [material,parts] of batches){
  const geometry=mergeGeometries(parts)
  if(!geometry)throw Error('Incompatible vertex layout for '+material.name)
  const m=new T.Mesh(geometry,material)
  m.name=material.name;m.castShadow=["Paint","SmokeGlass","Rubber"].includes(m.name);rig.add(m)
  parts.forEach(p=>p.dispose())
 }
 return rig
}

export async function loadMeridian(url:string,id=0){
 const {scene}=await new GLTFLoader().loadAsync(url)
 scene.updateMatrixWorld(true)
 const result=new T.Group()
 for(const name of ['Body',...pivots]){
  const source=scene.getObjectByName(name)
  if(!source)throw Error('Missing assembly '+name)
  const rig=batch(source)
  if(name.startsWith('Wheel')){
   const expected=new T.Vector3(name.endsWith('L')?.92:-.92,.38,name.includes('_F')?1.36:-1.37)
   const box=new T.Box3().setFromObject(rig,true)
   if(rig.position.distanceTo(expected)>.002||Math.abs(box.min.y)>.004)
    throw Error('Wheel alignment failed: '+name)
  }
  result.add(rig)
 }
 const bounds=(n:string)=>new T.Box3().setFromObject(result.getObjectByName(n)!,true)
 if(bounds('Headlamp').min.z<2||bounds('StopLamp').max.z>-2)throw Error('Check vehicle forward axis')
 const size=new T.Box3().setFromObject(result,true).getSize(new T.Vector3())
 if(size.z<4.3||size.z>4.78||size.x>2.3||size.y>1.5)throw Error('Unexpected scale')
 templates[id]=result
 console.info('AceLap GLB verified',id,size.toArray().map(x=>x.toFixed(3)).join(' x '),'m, 4 wheels, +Z forward')
}

export function meridian(paint:string,id=0,finish=0,rim=0){
 const template=templates[id]
 if(!template)return
 const clone=template.clone(true)
 clone.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  if(o.name==='Carbon')o.geometry=o.geometry.clone()
  else o.userData.shared=true
  o.material=o.material.clone()
  if(o.name==='Paint'){o.material.color.set(paint);o.material.roughness=[.24,.67,.19,.2][finish];o.material.metalness=[.62,.18,.12,.55][finish];o.material.clearcoat=[.96,.035,1,1][finish];o.material.clearcoatRoughness=.105}
  if(o.name==='Coachline')o.material.color.set([0xec1635,0xe7f2ff,0x121623,0xffb101,0x23ebfc,0xe3e7ff,0xffc620,0xcab685,0x121620,0xe4e8f0,0x171a23][id])
  if(o.name==='SmokeGlass'){o.material.transparent=true;o.material.opacity=.59;o.material.depthWrite=false}
  if(o.name==='Forged')o.material.color.set([0,0xdce2eb,0xac733d,0x222531][rim]||[0x576374,0xbaccd8,0x242735,0xc38b4a,0x414958,0xb3c1ce,0x48474c,0xdbd6c1,0x242734,0xdde2ec,0x24262a][id])
  if(o.parent?.name==='Body'){
   const pos=o.geometry.attributes.position
   if(o.name==='Carbon'){
    const uv=[]
    for(let j=0;j<pos.count;j++)uv.push(pos.getX(j)*9,(pos.getZ(j)+pos.getY(j))*9)
    o.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    const bytes=new Uint8Array(16*16*4)
    for(let j=0;j<256;j++){
     const x=j%16,y=j>>4,v=((x>>2)+(y>>2))%2?130+30*(x%4):190+15*(y%4)
     bytes.set([v,v,v,255],4*j)
    }
    const weave=new T.DataTexture(bytes,16,16)
    weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.generateMipmaps=true;weave.minFilter=T.LinearMipMapLinearFilter;weave.needsUpdate=true;o.material.map=weave
   }
   o.geometry.computeBoundingSphere()
  }
 })
 return {body:clone.getObjectByName('Body') as T.Group,
 wheels:pivots.map(n=>clone.getObjectByName(n) as T.Group),
 brake:(clone.getObjectByName('StopLamp') as T.Mesh).material as T.MeshStandardMaterial}
}
