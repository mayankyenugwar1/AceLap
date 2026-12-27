import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const tau=2*Math.PI
const park=.042,travel=1.57,inner=.085,outer=.555
const mounts=[.665,.075]
export const angleAt=(phase:number)=>park+travel*(.5-.5*Math.cos(phase))

// Motor continues through the return stroke after leaving rain or entering cover.
export class WiperMotor{
 phase=0
 wait=0
 low=park
 high=park
 step(dt:number,rain:number){
  const start=this.phase
  this.low=this.high=angleAt(start)
  this.wait=Math.max(0,this.wait-dt)
  if(start===0&&(rain<.035||this.wait>0))return false
  const end=Math.min(tau,start+dt*(3.85+4.1*rain))
  const reversal=start<Math.PI&&end>=Math.PI
  this.low=Math.min(this.low,angleAt(end))
  this.high=reversal?park+travel:Math.max(this.high,angleAt(end))
  this.phase=end===tau?0:end
  if(!this.phase)this.wait=Math.max(0,.33-rain)*3
  return reversal||!this.phase
 }
}

export function swept(x:number,y:number,low:number,high:number,r:number){
 for(const mount of mounts){
  const dx=mount-x,d2=dx*dx+y*y
  if(d2<(inner-r)**2||d2>(outer+r)**2)continue
  const a=Math.atan2(y,dx),margin=(r+.003)/Math.sqrt(d2)
  if(a>=low-margin&&a<=high+margin)return true
 }
 return false
}

// Glass plane in car space, +Y along the rake, +Z outside.
export function windshield(cabin:T.Group){
 const plane=new T.Group()
 plane.name='Laminated windshield'
 plane.rotation.x=-.673
 plane.position.set(0,.963,1.079)
 cabin.add(plane)
 const mounts3D=mounts.map(x=>{
  const pivot=new T.Group()
  pivot.position.x=x;plane.add(pivot);pivot.name='Wiper pivot'
  const parts:T.BufferGeometry[]=[],colors:number[]=[]
  function add(g:T.BufferGeometry,color:number,x:number,y:number,z:number,ry=0,rz=0){
   const geo=g.toNonIndexed().rotateY(ry).rotateZ(rz).translate(x,y,z)
   const c=new T.Color(color)
   for(let i=0;i<geo.attributes.position.count;i++)colors.push(c.r,c.g,c.b)
   parts.push(geo)
  }
  function strip(a:number,b:number,w:number,h:number,z:number,c:number,ry=0,y=0,rz=0){
   add(new T.BoxGeometry(b-a,w,h),c,-(a+b)/2,y,z,ry,rz)
  }
  add(new T.CylinderGeometry(.015,.017,.028,16).rotateX(Math.PI/2),0x262729,0,0,.014)
  add(new T.CylinderGeometry(.008,.009,.006,6).rotateX(Math.PI/2),0x626263,0,0,.031)
  strip(0,.081,.017,.013,.023,0x242529,0,-.004,.1)
  strip(.07,.32,.008,.006,.023,0x343538,-.022,-.009,.03)
  strip(.074,.312,.0015,.001,.026,0x79746b,-.022,-.012,.03)
  strip(.301,.341,.016,.017,.014,0x202123)
  strip(inner,outer,.0038,.004,.002,0x101113)
  strip(inner,outer,.006,.003,.005,0x555350)
  for(const s of [-1,1]){
   strip(.32+s*.114-.115,.32+s*.114+.115,.008,.005,.009,0x393838,-s*.022)
   for(const d of [.074,.164])strip(.311+s*d,.329+s*d,.01,.006,.007,0x151618)
  }
  const g=mergeGeometries(parts)
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  pivot.add(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,metalness:.34,roughness:.51,envMapIntensity:.52})))
  pivot.rotation.z=-park
  return pivot
 })

 // Refract the opaque road scene only inside droplets. One framebuffer copy,
 // no extra scene pass. Keep a cheap specular-only path on the low preset.
 const size=new T.Vector2()
 let frame:T.FramebufferTexture|undefined
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  uniforms:{behind:{value:null as T.Texture|null},extent:{value:size},refractScene:{value:false}},
  vertexShader:`
   varying vec2 uvDrop;
   void main(){
    uvDrop=uv*2.-1.;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   uniform sampler2D behind;
   uniform vec2 extent;
   uniform bool refractScene;
   varying vec2 uvDrop;
   void main(){
    vec2 p=uvDrop;
    p.x*=1.+.16*p.y;
    float d=dot(p,p);
    if(d>1.)discard;
    vec2 uv=gl_FragCoord.xy/extent;
    vec3 c=vec3(.44,.52,.58);
    if(refractScene)c=texture2D(behind,clamp(uv+vec2(p.x,-p.y)*vec2(.005,.012)*(1.3-d),.001,.999)).rgb;
    float shine=exp(-28.*dot(p-vec2(-.28,.48),p-vec2(-.28,.48)));
    float rim=smoothstep(.49,.92,d);
    c=c*(.85-.36*rim)+vec3(.88,.94,1.)*(shine*.8+rim*max(0.,-p.y)*.59);
    gl_FragColor=vec4(c,(refractScene?.82:.32)*(1.-smoothstep(.84,1.,d)));
   }`
 })
 mat.forceSinglePass=true
 const drops=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,1250)
 drops.name='Rain on glass';drops.frustumCulled=false;drops.visible=false
 drops.renderOrder=3;drops.instanceMatrix.setUsage(T.DynamicDrawUsage)
 plane.add(drops)
 drops.userData.release=()=>frame?.dispose()
 let quality=0
 drops.onBeforeRender=r=>{
  r.getDrawingBufferSize(size)
  mat.uniforms.refractScene.value=quality>0&&!r.getRenderTarget()
  if(!mat.uniforms.refractScene.value)return
  if(!frame||frame.image.width!==size.x||frame.image.height!==size.y){
   frame?.dispose();frame=new T.FramebufferTexture(size.x,size.y)
   mat.uniforms.behind.value=frame
  }
  r.copyFramebufferToTexture(frame)
 }
 const matrix=new T.Matrix4()
 const water=Array.from({length:drops.instanceMatrix.count},()=>({x:0,y:0,r:0,v:0}))
 let first=true
 cabin.userData.rain=(dt:number,rain:number,speed:number,motor:WiperMotor,q:number)=>{
  for(const arm of mounts3D)arm.rotation.z=-angleAt(motor.phase)
  quality=q
  if(rain<.001&&!drops.visible)return
  const limit=[240,480,840,1250][q]??480
  const chance=1-Math.exp(-(rain<.001?0:rain)*(first?1.45:dt*1.8))
  let count=0
  for(let i=0;i<limit;i++){
   const b=water[i]
   if(b.r<=0){
    if(Math.random()>=chance)continue
    b.x=Math.random()*1.68-.829;b.y=.014+.672*Math.random()
    b.r=.00118+.0039*Math.random()**3
   }
   b.v=(.002+Math.max(0,b.r-.002)*29)*(1-speed*.026)
   b.y-=dt*b.v;b.x+=dt*b.v*.19*Math.sin(62*b.y+i)
   b.r-=dt*(rain>.02?.00014:.00078)
   if(b.r<=0||b.y<.008||b.y>.689||b.x<-.666||b.x>.82||swept(b.x,b.y,motor.low,motor.high,b.r)){
    b.r=0;continue
   }
   matrix.makeScale(2*b.r,2*b.r+Math.abs(b.v)*.16,1).setPosition(b.x,b.y,.0004)
   drops.setMatrixAt(count++,matrix)
  }
  first=false;drops.count=count;drops.visible=count>0
  if(count){
   drops.instanceMatrix.clearUpdateRanges()
   drops.instanceMatrix.addUpdateRange(0,count*16)
   drops.instanceMatrix.needsUpdate=true
  }
 }
}
