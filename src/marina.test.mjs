import assert from 'node:assert/strict'
import * as T from 'three'
import {extendedCircuit,circuit} from './world.ts'
import {marina,marinaLots,separated,distance} from './marina.ts'

for(const path of [circuit(4),extendedCircuit(4)]){
 assert.ok(Math.abs(path.length-(path.expanded?2653.42:1149.724))<.001)
 const lots=marinaLots(path),scene=new T.Scene()
 let signs=0,berths=0
 marina(scene,path,(c,p,w,h,d)=>{
  assert.ok([...p.toArray(),w,h,d].every(Number.isFinite)&&Math.min(w,h,d)>0)
  if(c===0x654932)berths++
 },{place:()=>true},{sign:()=>signs++},()=>true,2)
 assert.equal(signs,lots.length)
 assert.ok(berths>3&&lots.length>path.length/38)
 const surface=scene.getObjectByName('Marina quay')
 surface.updateMatrixWorld()
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
 function solid(p){
  ray.ray.origin.copy(p).setY(3)
  return ray.intersectObject(surface).length>0
 }
 for(const [i,b] of lots.entries()){
  for(const other of lots.slice(i+1))assert.ok(separated(b,other))
  for(const s of [-1,1])for(const t of [-1,1])
   assert.ok(solid(b.p.clone().addScaledVector(b.t,s*b.w).addScaledVector(b.u,t*b.r)))
 }
 for(let d=0;d<path.length;d+=1){
  const p=path.pos(d)
  assert.ok(lots.every(b=>distance(b,p)>14.8))
  if(d%30===0){
   for(const x of [-15,-12,13])assert.ok(solid(path.pos(d,x)))
   assert.ok(!solid(path.pos(d,16)))
  }
 }
 console.log(path.length.toFixed(2)+'m',lots.length,'grounded shops',berths,'berths')
}
