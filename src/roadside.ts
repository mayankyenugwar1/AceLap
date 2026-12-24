import {rockScan} from './materials.ts'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'

const assets=new Map<string,T.BufferGeometry>()
export async function loadRoadside(){
 const glb=await new GLTFLoader().loadAsync(new URL('../assets/models/Roadside.glb',import.meta.url).href)
 glb.scene.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  if(/^(Bluff|Butte|Crag|Spire)/.test(o.name)){
   const p=o.geometry.attributes.position,uv=[]
   const sums=new Map<string,T.Vector3>(),n=o.geometry.attributes.normal
   const key=(i:number)=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*10000)).join(',')
   for(let i=0;i<p.count;i++){
    const k=key(i),sum=sums.get(k)??new T.Vector3()
    sums.set(k,sum.add(new T.Vector3().fromBufferAttribute(n,i)))
   }
   for(let i=0;i<p.count;i++){
    const v=new T.Vector3().fromBufferAttribute(n,i).lerp(sums.get(key(i))!.normalize(),.56).normalize()
    n.setXYZ(i,v.x,v.y,v.z)
   }
   for(let i=0;i<p.count;i++)uv.push(p.getX(i)+.72*p.getZ(i),p.getY(i)+.12*p.getX(i))
   o.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  }
  assets.set(o.name,o.geometry)
  o.material.dispose()
 })
}
type Placement={matrix:T.Matrix4,p:T.Vector3,c:T.Color}
export function roadside(scene:T.Scene,quality:number){
 const groups=new Map<string,Placement[]>()
 const dummy=new T.Object3D()
 function place(key:string,p:T.Vector3,x:number,y:number,z:number,yaw:number,color:number){
  if(!assets.has(key+'Near'))return false
  dummy.position.copy(p);dummy.scale.set(x,y,z);dummy.rotation.y=yaw;dummy.updateMatrix()
  // Spatial buckets let each mirror, shadow and main pass cull independently.
  const size=key==='Fir'||key==='Scrub'?56:132
  const cell=key+','+Math.floor(p.x/size)+','+Math.floor(p.z/size)
  const list=groups.get(cell)??[]
  list.push({matrix:dummy.matrix.clone(),p:p.clone(),c:new T.Color(color).multiplyScalar(/^(Crag|Spire|Bluff|Butte)/.test(key)?2.7:1)})
  groups.set(cell,list)
  return true
 }
 function finish(){
  const tasks:((pos:T.Vector3)=>void)[]=[]
  for(const [cell,list] of groups){
   const key=cell.split(',')[0]
   const plant=['Fir','Scrub','Palm'].includes(key)
   const near=([32,46,68,100][quality]??70)*(plant?1:1.6)
   const far=key==='Scrub'?112:plant?250:430
   const pair=['Near','Far'].map(s=>{
    const geo=assets.get(key+s)!
    const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.96})
    if(!plant){const scan=rockScan();mat.map=scan.map;if(s==='Near'){mat.normalMap=scan.normalMap;mat.roughnessMap=scan.roughnessMap;mat.normalScale.setScalar(.62)}}
    const mesh=new T.InstancedMesh(geo,mat,list.length)
    if(!plant)mesh.layers.enable(1)
    if(key==='Fir'&&s==='Near'&&quality>=2)mesh.castShadow=true
    mesh.userData.shared=true
    mesh.name=plant?'trees':key
    // Retain a conservative bound for every possible subset of this LOD.
    list.forEach((item,i)=>mesh.setMatrixAt(i,item.matrix))
    mesh.computeBoundingSphere()
    mesh.boundingSphere!.radius+=1
    mesh.userData.roadside=true
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.count=0;scene.add(mesh)
    return mesh
   })
   const bound=pair[0].boundingSphere!
   tasks.push(pos=>{
    const distance=scene.userData.conserve?near*.67:near
    const maxDistance=scene.userData.conserve&&plant?far*.78:far
    if(bound.center.distanceToSquared(pos)>(maxDistance+bound.radius+30)**2){
     for(const mesh of pair)mesh.visible=false
     return
    }
    pair[0].count=pair[1].count=0
    for(const item of list){
     const d=item.p.distanceToSquared(pos)
     if(d>maxDistance*maxDistance)continue
     const mesh=pair[+(d>distance*distance)]
     mesh.setMatrixAt(mesh.count,item.matrix);mesh.setColorAt(mesh.count++,item.c)
    }
    for(const m of pair){
     m.visible=m.count>0
     if(!m.visible)continue
     for(const a of [m.instanceMatrix,m.instanceColor!]){
      a.clearUpdateRanges();a.addUpdateRange(0,m.count*a.itemSize);a.needsUpdate=true
     }
    }
   })
  }
  const previous=new T.Vector3(Infinity,0,0)
  let conserve=false
  scene.userData.updateRoadside=(pos:T.Vector3)=>{
   if(previous.distanceToSquared(pos)<36&&conserve===!!scene.userData.conserve)return
   conserve=!!scene.userData.conserve
   previous.copy(pos);for(const update of tasks)update(pos)
  }
  scene.userData.updateRoadside(new T.Vector3())
 }
 return {place,finish,ready:assets.has('FirNear')}
}
