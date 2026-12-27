import {racer} from './driver.ts'
import {trim} from './cabin.ts'
import {fit} from './fit.ts'
import {blackGlass,brakes,dress,type Kit} from './workshop.ts'
import {meridian} from './meridian.ts'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {assembly} from './automotive.ts'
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
export function bake(group:T.Group,skip:Set<T.Object3D>){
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
export function feather(){
 const c=document.createElement('canvas');c.width=c.height=64
 const ctx=c.getContext('2d')!,g=ctx.createRadialGradient(32,32,0,32,32,32)
 g.addColorStop(0,'white');g.addColorStop(.31,'#ffffff8c');g.addColorStop(1,'#ffffff00')
 ctx.fillStyle=g;ctx.fillRect(0,0,64,64);return new T.CanvasTexture(c)
}
export function vehicle(id:number,paint:string,finish=0,rim=0,kit:Kit={},plate=""){
 const root=new T.Group(),black=0x090d16,glass=0x162636
 const imported=meridian(paint,id,finish,rim)
 const wheels:T.Group[]=[],tails:T.MeshBasicMaterial[]=[],jets:T.Mesh[]=[]
 const chassis=new T.Group()
 if(imported){
  root.name='AceLap_'+id
  chassis.add(imported.body)
  wheels.push(...imported.wheels)
  root.add(chassis,...wheels)
  const pipes=fit[id].slice(2)
  chassis.userData.pipe=pipes.reduce((a,b)=>a+b)/pipes.length
  chassis.userData.sideExit=false
   for(const x of pipes.flatMap(x=>[x,-x])){
   const outlet=id===11?(kit.PipeKit?-2.343:-2.333):kit.PipeKit?-2.324:-2.298
   const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:T.AdditiveBlending,uniforms:{fire:{value:0},phase:{value:0},intensity:{value:0}},
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform float fire,phase,intensity;
    void main(){
     float z=v.y;float core=1.-smoothstep(.0,.75,z);
     float ripple=.82+.14*sin(phase+z*19.)+.04*cos(z*46.-phase);
     vec3 col=fire>.5?vec3(1.,.29,.045):mix(vec3(.028,.22,1.),vec3(.54,.91,1.),core*core);
     gl_FragColor=vec4(col,intensity*(1.-z)*ripple*.74);
    }`})
   const plume=new T.Mesh(new T.CylinderGeometry(.003,id===11?.047:.068,1,12,5,true).translate(0,.5,0),material)
   plume.rotation.x=-Math.PI/2;plume.position.set(x,.338,outlet);chassis.add(plume);jets.push(plume)
   const tip=mesh(chassis,new T.PlaneGeometry(.204,.204),0x76dfff,x,.338,outlet,true)
   Object.assign(tip.material,{map:feather(),transparent:true,blending:T.AdditiveBlending,depthWrite:false})
   tip.rotation.y=Math.PI
   if(id===9){
    plume.position.set(x,.139,kit.PipeKit?-2.352:-2.34);plume.scale.x=.7;plume.scale.z=.7
    tip.position.copy(plume.position)
   }
   jets.push(tip)
  }
 }else{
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
 if(color===glass&&id!==9&&kit.Tint!==1&&body.material instanceof T.MeshStandardMaterial){body.name="SmokeGlass";blackGlass(body.material,kit.Tint)}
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
 for(const obj of [...root.children])if(!wheels.includes(obj as T.Group))chassis.add(obj)
 root.add(chassis)
 const keep=new Set<T.Object3D>(jets)
 for(const o of chassis.children)if(o instanceof T.Mesh&&(tails.includes(o.material)||o.name==="SmokeGlass"))keep.add(o)
 bake(chassis,keep)
 wheels.forEach(w=>bake(w,keep))
 }
 const shadow=mesh(root,imported?new T.PlaneGeometry(2.92,5.54):new T.PlaneGeometry(2.16,4.6),0x04060a,0,imported?.022:.035,0,true)
 if(imported){
  const canvas=document.createElement('canvas')
  canvas.width=128;canvas.height=256
  const ctx=canvas.getContext('2d')!
  ctx.filter='blur(8px)';ctx.fillStyle='#fff'
  ctx.beginPath();ctx.roundRect(15,18,98,220,23);ctx.fill()
  ctx.filter='blur(2px)'
  for(const w of wheels){
   const x=64+w.position.x*128/2.92,y=128+w.position.z*256/5.54
   ctx.beginPath();ctx.ellipse(x,y,10,15,0,0,Math.PI*2);ctx.fill()
  }
  shadow.material.map=new T.CanvasTexture(canvas)
  shadow.material.depthWrite=false
 }
 shadow.renderOrder=2;shadow.rotation.x=-Math.PI/2;shadow.material.transparent=true;shadow.material.opacity=.86
 const cockpit=new T.Group();root.add(cockpit)
 // First-person hands are built lazily with the instrument panel.
 const arms=new T.Group();arms.name='CockpitDriver';cockpit.add(arms)
 let instruments:ReturnType<typeof trim>|undefined
 function dashboard(...args:Parameters<ReturnType<typeof trim>>){
  if(!instruments){
   instruments=trim(cockpit,id,kit.Cabin||0,kit.Fabric||0)
   for(const child of [...cockpit.children])if(child.name.startsWith('Racer '))arms.add(child)
  }
  instruments(...args)
 }
 const reverse=root.getObjectByName('ReverseLamp') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
 const signals=id===9||id===11?[]:['SignalL','SignalR'].map(n=>root.getObjectByName(n) as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>)
 const calipers=imported?brakes(root,wheels,kit,rim,id):[]
 if(imported)dress(root,kit,plate,finish,rim,id)
 const paintMesh=root.getObjectByName('Paint') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
 const scar=paintMesh?.material.userData.scar?.value as T.Vector4
 const reflection=new T.Group()
 if(imported)for(const x of [-.64,.64]){
 const patch=mesh(reflection,new T.PlaneGeometry(1.12,3.1),0xff2411,x,.041,-2.81,true)
 patch.rotation.x=-Math.PI/2;patch.renderOrder=3
 Object.assign(patch.material,{map:feather(),depthWrite:false,transparent:true,blending:T.AdditiveBlending})
 }
 const driver=racer(chassis,id)
 // BMW and Divo supply the steering wheel as part of the driver rig.
 // Keep that vehicle part visible when the seat is empty.
 driver.steer(0)
 const wheel=driver.group.getObjectByName('Racer wheel')
 if(wheel)chassis.add(wheel)
 let active=false,near=true
 function setDriving(value:boolean){
  active=value
  driver.group.visible=active&&near&&!cockpit.visible
  arms.visible=active&&cockpit.visible
 }
 const lamps=assembly(root,reflection,id)
 const flare=new T.PointLight(0x338bff,0,2.4)
 flare.position.set(0,.36,-2.45)
 function animate(speed=0,turn=0,brake=false,boost=0,roll=0,pitch=0,inside=false,pop=0,travel?:Float64Array,springs?:Float64Array,sceneLighting=false){
 if(!lamps&&reflection.parent)for(const m of reflection.children)if(m instanceof T.Mesh)m.material.opacity=brake?.42:.084
 if(signals.length){
  const blink=Math.floor(performance.now()/395)%2===0
  for(let i=0;i<2;i++)if(signals[i]){
   const active=blink&&(i===0?turn>.14:turn<-.14)
   signals[i].material.emissive.setHex(active?0xff7805:0)
   signals[i].material.emissiveIntensity=active?2.8:0
  }
  if(reverse)reverse.material.emissiveIntensity=1.85
 }
 if(reverse)reverse.material.emissive.setHex(speed<0?0xe2edff:0)
 if(flare.parent){flare.intensity=boost*2+pop;flare.color.setHex(boost>.1?0x338bff:0xff7834)}
 const overrun=pop>0&&boost<.05
 if(overrun)boost=pop*.52
 chassis.visible=!inside;cockpit.visible=inside
 setDriving(active)
 if(driver.group.visible)driver.steer(turn)
 if(springs){
  const [fl,fr,rl,rr]=springs
  roll+=(fl+rl-fr-rr)/3.68
  pitch+=(fl+fr-rl-rr)/5.46
 }
 chassis.position.y=(springs?(springs[0]+springs[1]+springs[2]+springs[3])*.25:0)+[0,-.025,.048][kit.Ride||0]-Math.abs(roll)*.17-Math.abs(pitch)*.14;chassis.rotation.z=roll;chassis.rotation.x=-pitch

 wheels.forEach((w,i)=>{
 const index=(w.position.z>0?0:2)+(w.position.x<0?1:0)
 w.position.y=.38+(travel?.[index]??0)
 w.rotation.order='YXZ';w.rotation.x=(w.rotation.x+speed/.38)%(2*Math.PI);if(w.position.z>0)w.rotation.y=turn*(1+.19*Math.sign(w.position.x)*turn)
 if(calipers[i]){calipers[i].position.copy(w.position);calipers[i].rotation.y=w.rotation.y}
 })
 if(lamps){if(!sceneLighting)lamps(0,0,brake)}
 else if(imported)imported.brake.emissiveIntensity=brake?5:1.1
 tails.forEach(m=>m.color.set(brake?0xff9282:0xff0033));jets.forEach((m,i)=>{
  m.visible=boost>.012
  if(!m.visible)return
  const phase=performance.now()*.042+i*7
  if(m.material instanceof T.ShaderMaterial){
   m.material.uniforms.fire.value=+overrun;m.material.uniforms.phase.value=phase;m.material.uniforms.intensity.value=boost
   m.scale.y=(.39+.065*Math.sin(phase)+.038*Math.sin(phase*.49))*boost
  }else if(imported&&m.material instanceof T.Material)m.material.opacity=boost*(.8+.17*Math.sin(phase))
  else m.scale.y=.55*boost
 })
 }

 const small:T.Mesh[]=[],medium:T.Mesh[]=[]
 root.traverse(o=>{
 if(!(o instanceof T.Mesh))return
 if(['Paint','SmokeGlass','StopLamp','Rubber','Headlamp'].includes(o.name))o.layers.enable(1)
 if(['Ceramic','Steel','Coachline','Carbon'].includes(o.name))small.push(o)
 if(['Forged','Intake','Graphite'].includes(o.name))medium.push(o)
 })
 const detail=(distance:number,quality:number)=>{
 near=distance<28+quality*6
 for(const o of small)o.visible=distance<24+quality*8
 for(const o of medium)o.visible=distance<49+quality*13
 root.visible=root.visible&&distance<245
 }
 animate();return {setDriving,dashboard,lamps,root,reflection,cockpit,scar,flare,animate,detail,chassis,rear:wheels.filter(w=>w.position.z<0)}
}