import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {cabinOpening} from './interiorShell.ts'

const fleet=['AceR1','PhantomGT','VortexX','Nightblade','ApexRS','Vector36','Ironvale','Solace','VortexSVX','E46','Falcon992','Divo']
for(const [id,model] of fleet.entries()){
 const data=readFileSync(new URL('../assets/models/'+model+'.glb',import.meta.url))
 const {scene}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'')
 scene.updateMatrixWorld(true)
 const body=scene.getObjectByName('Body'),opening=cabinOpening(id)
 const inv=body.matrixWorld.clone().invert()
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.54)
 body.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
  const label=o.userData.name??o.name
  if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
  const old=g.index.count
  opening.trim(g,label,o.material.name)
  if(old===g.index.count)return
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}))
  for(const x of [-.53,-.36,.02,.36,.53])for(const z of [-.4,-.19,.14,.28]){
   ray.ray.origin.set(x,1.06,z)
   assert.equal(ray.intersectObject(mesh).length,0,model+' '+label+' at '+x+','+z)
  }
  for(const a of Object.values(g.attributes))assert.equal(a.count,g.attributes.position.count)
 })
 opening.finish(body)
 const liner=body.getObjectByName('CabinLiner')
 assert(liner?.material.depthWrite&& !liner.material.transparent,model)
 assert(Array.from(liner.geometry.attributes.position.array).every(Number.isFinite))
 console.log(model,'cabin clear')
}
