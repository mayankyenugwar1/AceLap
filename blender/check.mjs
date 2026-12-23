import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {Box3,Vector3} from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'

import {fit} from '../src/fit.ts'
let id=-1
for(const model of ['AceR1','PhantomGT','VortexX','Nightblade','ApexRS','Vector36','Ironvale','Solace','VortexSVX','E46','Falcon992']){
id++;const raw=readFileSync(new URL('../assets/models/'+model+'.glb',import.meta.url))
const {scene}=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),'')
scene.updateMatrixWorld(true)
const size=new Box3().setFromObject(scene,true).getSize(new Vector3())
assert(size.z>4.3&&size.z<4.78&&size.y<1.5&&size.x<2.3)
const lamps=new Map()
scene.traverse(o=>{
 if(o.isMesh)lamps.set(o.material.name,o)
})
assert(lamps.get('Paint').material.metalness>.5)
assert(lamps.get('SmokeGlass').material.roughness<.2)
assert(new Box3().setFromObject(lamps.get('StopLamp'),true).max.z < -2)
scene.traverse(o=>{if(o.material?.name==='Headlamp')assert(new Box3().setFromObject(o,true).min.z>2,model+' '+o.name)})
for(const side of ['L','R'])for(const axle of ['F','R']){
 const wheel=scene.getObjectByName('Wheel_'+axle+side)
 const expected=new Vector3(side==='L'?.92:-.92,.38,axle==='F'?1.36+fit[id][0]:-1.37-fit[id][1])
 assert(wheel.position.distanceTo(expected)<.002)
 for(const spin of [0,1.4,2.9]){
  wheel.rotation.set(spin,axle==='F'?.36:0,0,'YXZ')
  const box=new Box3().setFromObject(wheel,true)
  assert(Math.abs(box.min.y)<.004)
  assert(wheel.getWorldPosition(new Vector3()).distanceTo(expected)<.002)
 }
}
console.log('PASS: +Z nose, materials, scale, four rolling pivots, ground height. Metres:',size.toArray())


}
