import * as T from 'three'
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
import {ImprovedNoise} from 'three/examples/jsm/math/ImprovedNoise.js'
import type {circuit} from './world'

let ripples:T.DataTexture
function normals(){
 if(ripples)return ripples
 const n=256,bytes=new Uint8Array(n*n*4),noise=new ImprovedNoise()
 const height=(x:number,y:number)=>noise.noise(256*x/n,256*y/n,.47)*.19+Math.sin((x*4+y*11)*Math.PI*2/n)+.55*Math.sin((x*12-y*25)*Math.PI*2/n)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const dx=height(i+1,j)-height(i-1,j),dy=height(i,j+1)-height(i,j-1)
  bytes.set([128+dx*56,128+dy*49,255,255],4*(j*n+i))
 }
 ripples=new T.DataTexture(bytes,n,n)
 ripples.wrapS=ripples.wrapT=T.RepeatWrapping;ripples.magFilter=T.LinearFilter;ripples.minFilter=T.LinearMipMapLinearFilter
 ripples.generateMipmaps=true;ripples.needsUpdate=true;ripples.userData.shared=true
 return ripples
}
export function shoreline(scene:T.Scene,path:ReturnType<typeof circuit>,quality:number,islet:(p:T.Vector3,r:number,h:number)=>void){
 const lake=path.site===2,center=lake?path.pos(path.length*.286):new T.Vector3(290,0,190)
 const size=lake?660:2250,level=lake?(path.expanded?-21.74:-16.96):-.13
 const coast=document.createElement('canvas');coast.width=coast.height=1024
 const ctx=coast.getContext('2d')!
 ctx.setTransform(1024/size,0,0,1024/size,512-center.x*1024/size,512-center.z*1024/size)
 ctx.lineCap='round';ctx.lineJoin='round'
 const islands:[number,number,number][]=[]
 if(lake)for(const [f,x,r,h] of [[.23,-90,29,53],[.244,-50,11,22],[.252,-157,46,87],[.269,-77,18,35],[.278,-44,8,16],[.316,-89,31,54],[.275,108,37,72]]){
  const p=path.pos(f*path.length,x)
  let clear=true
  for(let d=0;d<path.length;d+=5)if(path.pos(d).setY(0).distanceTo(p.clone().setY(0))<r*1.4+15)clear=false
  if(clear)islands.push([p.x,p.z,r])
  if(clear)islet(p.setY(level+h*.19),r,h)
 }
 for(let j=10;j>=0;j--){
  ctx.strokeStyle=ctx.fillStyle='rgb('+Array(3).fill(Math.round(246*(1-j/11)**2)).join(',')+')'
  ctx.lineWidth=(lake?71:30)+j*3
  ctx.beginPath()
  for(let d=0;d<=path.length;d+=4){
   const p=path.pos(d)
   if(lake&&d/path.length>.234&&d/path.length<.34)ctx.moveTo(p.x,p.z)
   else ctx.lineTo(p.x,p.z)
  }
  ctx.stroke()
  for(const [x,z,r] of islands){ctx.beginPath();ctx.arc(x,z,r*.85+j*.8,0,Math.PI*2);ctx.fill()}
 }
 const edge=new T.CanvasTexture(coast),w=quality===3?768:384
 const surface=new Reflector(new T.PlaneGeometry(size,size),{textureWidth:w,textureHeight:w*.5625,multisample:0,clipBias:.001})
 surface.position.set(center.x,level,center.z);surface.rotation.x=-Math.PI/2
 const m=surface.material as T.ShaderMaterial
 const fog=scene.fog as T.FogExp2
 const u=m.uniforms
 Object.assign(u,{clock:{value:0},sunRay:{value:new T.Vector3()},skyTint:{value:fog.color},haze:{value:.003},sunPower:{value:0},wave:{value:normals()},shore:{value:edge},reflected:{value:0}})
 m.vertexShader=`
 uniform mat4 textureMatrix;
 varying vec4 projected;varying vec3 point;varying vec2 coastUV;
 void main(){
  coastUV=uv;point=(modelMatrix*vec4(position,1.)).xyz;
  projected=textureMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
 }`
 m.fragmentShader=`
 uniform sampler2D tDiffuse,wave,shore;
 uniform float clock,sunPower,haze,reflected;
 uniform vec3 sunRay,skyTint;
 varying vec4 projected;varying vec3 point;varying vec2 coastUV;
 void main(){
  vec3 v=cameraPosition-point;
  float range=length(v);v=normalize(v);
  vec2 a=texture2D(wave,point.xz*.016+clock*vec2(.011,.018)).rg;
  vec2 b=texture2D(wave,point.zx*.034+clock*vec2(-.009,.022)).rg;
  vec2 slope=(a+b-1.)*.35;
  vec3 n=normalize(vec3(slope.x,1.,slope.y));
  float shallow=texture2D(shore,coastUV+slope*.004).r;
  vec3 water=mix(vec3(.012,.075,.112),vec3(.065,.225,.22),shallow)*(.14+sunPower);
  float fresnel=.022+.978*pow(1.-clamp(dot(n,v),0.,1.),5.);
  vec2 q=projected.xy/max(.001,projected.w)+slope*vec2(.11,.43);
  float confidence=reflected*smoothstep(.0,.08,min(min(q.x,q.y),min(1.-q.x,1.-q.y)));
  vec3 reflectedLight=mix(skyTint*.68,texture2D(tDiffuse,clamp(q,.001,.999)).rgb,confidence);
  vec3 col=mix(water,reflectedLight*vec3(.75,.86,.93),min(.86,fresnel*.73+.065));
  col+=vec3(1.,.89,.68)*sunPower*pow(max(0.,dot(reflect(-v,n),sunRay)),185.)*2.65;
  col+=smoothstep(.65,.98,shallow)*smoothstep(.45,.78,a.y)*.28*sunPower;
  gl_FragColor=vec4(mix(skyTint,col,exp(-haze*haze*range*range)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
 const render=surface.onBeforeRender.bind(surface)
 let frame=0
 surface.onBeforeRender=(...args)=>{
  if(quality<2||args[2].layers.mask===2||args[0].getRenderTarget()!==null)return
  if(frame++%(scene.userData.conserve?10:quality===3?2:5))return
  const cam=(surface as unknown as {getReflectionCamera:(c:T.Camera)=>T.Camera}).getReflectionCamera(args[2])
  cam.layers.set(1)
  // Only the main view needs a fresh shadow atlas.
  const shadows=args[0].shadowMap,auto=shadows.autoUpdate,dirty=shadows.needsUpdate
  shadows.autoUpdate=false;shadows.needsUpdate=false
  try{render(...args);u.reflected.value=1}
  finally{shadows.autoUpdate=auto;shadows.needsUpdate=dirty}
 }
 scene.userData.animateWater=(t:number,sun:T.Vector3,power:number,pos:T.Vector3)=>{
  surface.visible=!lake||pos.distanceTo(center)<size*.72
  u.clock.value=t;u.sunRay.value.copy(sun);u.sunPower.value=power;u.haze.value=fog.density
 }
 surface.userData.release=()=>{surface.getRenderTarget().dispose();edge.dispose()}
 scene.add(surface)
}
