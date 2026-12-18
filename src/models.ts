import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import * as T from 'three'
export const V=T.Vector3
export function mesh(parent:T.Object3D,g:T.BufferGeometry,color:T.ColorRepresentation,x=0,y=0,z=0,lit=false){
 const m=new T.Mesh(g,lit?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,metalness:.39,roughness:.31}))
 m.position.set(x,y,z);parent.add(m);return m
}
export function box(p:T.Object3D,c:T.ColorRepresentation,w:number,h:number,d:number,x:number,y:number,z:number,lit=false){
 return mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z,lit)
}
// Bake rigid mesh details into two vertex-colour batches per moving assembly.
function bake(group:T.Group,skip:Set<T.Object3D>){
 for(const lit of [true,false]){
 const parts:T.BufferGeometry[]=[]
 for(const o of [...group.children]){
 if(!(o instanceof T.Mesh)||skip.has(o)||!!o.material.isMeshBasicMaterial!==lit)continue
 o.updateMatrix()
 const g:T.BufferGeometry=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
 g.deleteAttribute('uv');g.applyMatrix4(o.matrix)
 const color=new Float32Array(g.attributes.position.count*3)
 for(let n=0;n<color.length;n+=3)o.material.color.toArray(color,n)
 g.setAttribute('color',new T.BufferAttribute(color,3));parts.push(g)
 o.geometry.dispose();o.material.dispose();group.remove(o)
 }
 if(!parts.length)continue
 const g=mergeGeometries(parts)
 for(const p of parts)p.dispose()
 const mat=lit?new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}):new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.42,roughness:.3})
 const m=new T.Mesh(g,mat);m.castShadow=!lit;group.add(m)
 }
}
export function vehicle(id:number,paint:string){
 const root=new T.Group(),black=0x090d16,glass=0x162636
 const width=[1,1.04,1.09,.97,1.06][id],roof=[1.27,1.18,1.1,1.35,1.22][id]
 // Transverse sections form the fenders, shoulders and raked glasshouse.
 function shell(color:string|number,rows:number[][]){
 const pts:number[]=[],idx:number[]=[]
 rows.forEach(([z,w,b,t],i)=>{
 ;[[-w,b],[-w,t-.12],[-.8*w,t],[.8*w,t],[w,t-.12],[w,b]].forEach(([x,y],j)=>{
 pts.push(x*width,y,z)
 const a=i*6+j,k=i*6+(j+1)%6
 if(i)idx.push(a-6,k-6,k,k,a,a-6)
 })
 })
 for(const s of [0,rows.length*6-6])for(let j=1;j<5;j++)idx.push(s,s+j,s+j+1)
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(idx);g.computeVertexNormals()
 const body=mesh(root,g,color);body.material.side=T.DoubleSide;body.castShadow=true
 }
 const nose=2.2+id*.045,tail=[.88,.77,.92,1,.94][id]
 shell(paint,[[-2.22,.76,.33,tail-.08],[-2.13,.93,.23,tail],[-1.82,.99,.2,tail+.05],[-1.37,1.015,.18,1.01],[-.7,.96,.18,.88],[.05,.91,.16,.79],[.89,.968,.17,.82],[1.36,1,.18,.89],[1.75,.98,.19,.81],[nose-.18,.91,.22,.65],[nose,.76,.24,.54]])
 box(root,black,1.52,.22,.07,0,.395,nose)
 box(root,black,1.86,.06,.33,0,.185,nose-.06)
 box(root,black,1.65,.32,.13,0,.565,-2.19)
 box(root,0xff0835,1.49,.025,.018,0,.64,-2.268,true)
 box(root,0xb7beca,.45,.115,.025,0,.475,-2.272)
 for(let i=-3;i<=3;i++)box(root,black,.035,.14,.34,i*.17,.18,-2.12)
 for(const side of [-1,1]){
 box(root,black,.055,.39,.11,side*.72,1,-.39).rotation.z=side*.2
 box(root,black,.07,.11,1.68,side*.953,.26,0)
 box(root,0x161b24,.05,.26,.45,side*.952,.51,-.72).rotation.x=.28
 box(root,0xff1639,.07,.18,.04,side*.78,.62,-2.265,true)
 for(let i=0;i<3;i++)box(root,0xff3841,.105,.075,.035,side*(.49+.12*i),.73,-2.28,true)
 }
 shell(glass,[[-1.66,.83,.8,.94],[-.65,.74,.81,roof],[.24,.72,.79,roof],[1.25,.85,.65,.83]])
 box(root,paint,1.24,.044,.88,0,roof,-.21)
 box(root,black,1.8,.24,.1,0,.56,-2.17)
 box(root,black,1.93,.1,.27,0,.21,-2.12)
 const wheels:T.Group[]=[],tails:T.MeshBasicMaterial[]=[],jets:T.Mesh[]=[]
 for(const s of [-1,1]){
 box(root,black,.14,.11,3,s*.95*width,.21,0)
 box(root,glass,.28,.1,.17,s*.99,.98,.59)
 box(root,0xdcffff,.57,.088,.19,s*.56,.54,2.18+id*.045,true)
 tails.push(box(root,0xff1437,.77,.074,.08,s*.48,.71,-2.29,true).material as T.MeshBasicMaterial)
 box(root,0x667689,.28,.14,.14,s*.65,.32,-2.23)
 jets.push(mesh(root,new T.ConeGeometry(.105,.95,12),0x36ecff,s*.65,.32,-2.74,true))
 jets.at(-1)!.rotation.x=-Math.PI/2
 if(id!==1)box(root,black,.07,.23,.1,s*.62,.99,-1.91)
 for(const z of [-1.37,1.36]){
 const pivot=new T.Group();root.add(pivot);pivot.position.set(s*.92*width,.38,z);wheels.push(pivot)
 for(const [r,d,c,x] of [[.38,.28,black,0],[.273,.29,0x647889,0],[.236,.3,black,0],[.083,.32,0xff2344,0]]){
 mesh(pivot,new T.CylinderGeometry(r,r,d,24),c,x).rotation.z=Math.PI/2}
 mesh(pivot,new T.CylinderGeometry(.196,.196,.012,28),0x545b63,s*.151).rotation.z=Math.PI/2
 for(let n=0;n<5+id;n++)box(pivot,0xb2bfca,.035,.045,.48,s*.154,0,0).rotation.x=n*Math.PI/(5+id)
 }
 }
 if(id!==1)box(root,id===3?paint:black,2,.075,.31,0,1.1,-1.94)
 const shadow=mesh(root,new T.PlaneGeometry(2.16,4.6),0x04060a,0,.035,0,true);shadow.rotation.x=-Math.PI/2;shadow.material.transparent=true;shadow.material.opacity=.65
 const chassis=new T.Group()
 for(const obj of [...root.children])if(obj!==shadow&&!wheels.includes(obj as T.Group))chassis.add(obj)
 root.add(chassis)
 const keep=new Set<T.Object3D>(jets)
 for(const o of chassis.children)if(o instanceof T.Mesh&&tails.includes(o.material))keep.add(o)
 bake(chassis,keep)
 wheels.forEach(w=>bake(w,keep))
 const cockpit=new T.Group();root.add(cockpit)
 box(cockpit,black,1.92,.24,.6,0,.81,.64)
 box(cockpit,0x39e6ff,.36,.07,.02,.32,.898,.326,true)
 const steering=mesh(cockpit,new T.TorusGeometry(.185,.025,8,32),black,.32,.865,.345)
 box(steering,0x424758,.35,.043,.038,0,0,0)
 for(const s of [-1,1])box(cockpit,black,.065,1.45,.086,s*.76,1.1,.69).rotation.x=-.77
 function animate(speed=0,turn=0,brake=false,boost=false,roll=0,pitch=0,inside=false){
 chassis.visible=!inside;cockpit.visible=inside;steering.rotation.z=turn*3
 chassis.rotation.z=roll;chassis.rotation.x=-pitch

 wheels.forEach(w=>{w.rotation.order='YXZ';w.rotation.x+=speed/.38;if(w.position.z>0)w.rotation.y=turn})
 tails.forEach(m=>m.color.set(brake?0xff9282:0xff0033));jets.forEach(m=>m.visible=boost)
 }
 animate();return {root,animate}
}