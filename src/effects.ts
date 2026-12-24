import {surfaces} from './tuning.ts'
﻿import * as T from 'three'
import type {Driver} from './race'
const V=T.Vector3
export function tireCloud(scene:T.Scene){
 const count=112,g=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 const age=new T.BufferAttribute(new Float32Array(count).fill(2),1).setUsage(T.DynamicDrawUsage)
 const strength=new T.BufferAttribute(new Float32Array(count),1)
 g.setAttribute('position',pos);g.setAttribute('age',age);g.setAttribute('strength',strength)
 const velocity=new Float32Array(count*3),decay=new Float32Array(count)
 const last=[new V(),new V()]
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{tint:{value:new T.Color()}},
 vertexShader:`attribute float age,strength;varying float alpha,seed;
 void main(){
 if(age>=1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
 vec4 p=modelViewMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*p;
 seed=float(gl_VertexID);
 alpha=strength*max(0.,1.-age)*max(0.,1.-age)*smoothstep(.5,2.5,-p.z);
 gl_PointSize=clamp((86.+age*370.)*projectionMatrix[1][1]/max(.2,-p.z),1.,152.);
 }`,
 fragmentShader:`uniform vec3 tint;varying float alpha,seed;
 void main(){vec2 q=gl_PointCoord*2.-1.;
 float r=dot(q,q)+.09*sin(q.x*9.+seed)*cos(q.y*7.-seed);
 gl_FragColor=vec4(tint,alpha*(1.-smoothstep(.03,1.,r)));
 #include <colorspace_fragment>
 }`})
 const points=new T.Points(g,m);points.frustumCulled=false;scene.add(points)
 let cursor=0,budget=0,alive=1
 return (dt:number,p:Driver,contacts:T.Vector3[],quality:number,water=0)=>{
 const dirt=['sand','gravel','grass'].includes(p.surface)
 const mist=dirt?0:Math.min(1,water*1.55)
 const spray=mist*Math.min(.6,p.speed*.009)
 const amount=quality&&p.speed>4?Math.max(p.driftFX*(1-.29*mist),p.scrub*.45,dirt?.4:spray):0
 const emitting=points.visible&&alive>0
 if(!amount&&!alive){points.visible=false;budget=0;return}
 m.uniforms.tint.value.set(surfaces[p.surface].tint).lerp(sprayTint,mist)
 alive=0
 for(let i=0;i<count;i++){
 const a=age.getX(i)
 if(a>=1)continue
 alive++;age.setX(i,a+dt*decay[i])
 const k=3*i,drag=Math.exp(-2.6*dt),step=(1-drag)/2.6
 pos.setXYZ(i,pos.getX(i)+velocity[k]*step+.24*dt,pos.getY(i)+velocity[k+1]*dt*(1-.65*a),pos.getZ(i)+velocity[k+2]*step)
 velocity[k]*=drag;velocity[k+2]*=drag
 }
 const added=dt*(quality>=2?46:28)*Math.sqrt(amount)
 budget=amount?budget+added:0
 while(budget>=1){budget--
 for(let j=0;j<contacts.length;j++){
 const v=contacts[j],prev=last[j]
 const i=cursor++%count
 const t=emitting&&v.distanceToSquared(prev)<64?budget/added:0,k=i*3
 pos.setXYZ(i,v.x+(prev.x-v.x)*t,v.y+.055+(prev.y-v.y)*t,v.z+(prev.z-v.z)*t)
 velocity[k]=p.vx*.087+Math.sin(i*7)*1.18
 velocity[k+1]=.69+i%4*.11+mist*.96
 velocity[k+2]=p.vz*.087+Math.cos(i*5)*1.18
 decay[i]=.9+.063*(i%5)+mist*1.3
 age.setX(i,0);strength.setX(i,.65*amount);alive++
 }}
 for(let j=0;j<contacts.length;j++)last[j].copy(contacts[j])
 points.visible=true;pos.needsUpdate=age.needsUpdate=strength.needsUpdate=true
 }
}
const sprayTint=new T.Color(0xabc8db)

// Sample the rendered frame only during boost. Keep the road centre and HUD sharp.
export function optics(r:T.WebGLRenderer){
 const size=new T.Vector2(),screen=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
 let image=new T.FramebufferTexture(1,1)
 const u={blurScale:{value:1},halo:{value:0},frameTex:{value:image},power:{value:0},clock:{value:0},leftJet:{value:new T.Vector2()},rightJet:{value:new T.Vector2()}}
 const mat=new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 v;uniform sampler2D frameTex;uniform float blurScale,halo;uniform float power,clock;uniform vec2 leftJet,rightJet;
 float heat(vec2 p){vec2 d=(v-p)*vec2(22.,13.);return max(0.,1.-dot(d,d));}
 void main(){
 vec2 d=v-vec2(.5,.51);float edge=smoothstep(.32,.61,length(d));
 float h=heat(leftJet)+heat(rightJet);
 vec2 uv=v+power*h*.0024*vec2(sin(v.y*244.-clock*39.),cos(v.x*173.+clock*28.));
 vec3 c=texture2D(frameTex,uv).rgb;
 if(edge>.001){
 vec2 stepUV=d*edge*power*.009*blurScale;
 c=(c+texture2D(frameTex,uv-stepUV).rgb+texture2D(frameTex,uv-2.*stepUV).rgb+texture2D(frameTex,uv-3.*stepUV).rgb)*.25;
 float a=atan(d.y,d.x);
 float stripe=pow(max(0.,cos(113.*a+sin(31.*a)*3.)),32.);
 c+=vec3(.12,.15,.18)*power*edge*stripe*max(0.,sin(length(d)*29.-clock*13.+floor(a*18.)));
 }
 if(halo>0.){
   vec2 ix=vec2(.002,.003);
   vec3 glow=texture2D(frameTex,uv+ix).rgb+texture2D(frameTex,uv-ix).rgb+texture2D(frameTex,uv+vec2(-ix.x,ix.y)).rgb+texture2D(frameTex,uv+vec2(ix.x,-ix.y)).rgb;
   c+=max(glow-vec3(2.7),vec3(0.))*halo;
 }
 gl_FragColor=vec4(c,1.);
 }`})
 screen.add(new T.Mesh(new T.PlaneGeometry(2,2),mat))
 const v=new V()
 return (power:number,camera:T.Camera,chassis:T.Group,visible:boolean,blur=2,bloom=2)=>{
 if(power<.01)return
 r.getDrawingBufferSize(size)
 if(image.image.width!==size.x||image.image.height!==size.y){
 image.dispose();image=new T.FramebufferTexture(size.x,size.y);image.magFilter=image.minFilter=T.LinearFilter;u.frameTex.value=image
 }
 for(const s of [-1,1]){
 const pt=s<0?u.leftJet.value:u.rightJet.value
 ;(chassis.userData.sideExit?v.set(-1.21,.193,-.385+s*.065):v.set(s*(chassis.userData.pipe??.696),.39,-2.59)).applyMatrix4(chassis.matrixWorld).project(camera)
 if(visible&&Math.abs(v.z)<1)pt.set(.5+.5*v.x,.5+.5*v.y);else pt.set(-2,-2)
 }
 u.blurScale.value=blur*.5;u.halo.value=bloom*.033;u.power.value=power;u.clock.value=performance.now()*.001
 r.copyFramebufferToTexture(image)
 const auto=r.autoClear;r.autoClear=false;r.render(screen,cam);r.autoClear=auto
 }
}

export function sparks(scene:T.Scene){
 const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(72*6),3)
 geo.setAttribute('position',pos)
 const streaks=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xffb051,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 streaks.frustumCulled=false;scene.add(streaks)
 const pool=Array.from({length:72},()=>({v:new T.Vector3(),at:new T.Vector3(),ttl:0}))
 let cursor=0
 return (dt:number,p:import('./race').Driver,y:number,emit:boolean,hit:boolean)=>{
 if(emit)for(let i=0;i<(hit?26:4);i++){
 const s=pool[cursor++%pool.length]
 s.at.set(p.hx,y+.31,p.hz);s.ttl=.13+Math.random()*.28
 s.v.set(Math.random()*5-2.5,.8+Math.random()*3,Math.random()*5-2.5)
 s.v.x+=p.vx*.21;s.v.z+=p.vz*.21
 }
 let n=0
 for(const s of pool)if((s.ttl-=dt)>0){
 s.v.y-=14*dt;s.at.addScaledVector(s.v,dt)
 const l=Math.min(.026,s.ttl*.2),{x,y,z}=s.at
 pos.setXYZ(n++,x,y,z);pos.setXYZ(n++,x-s.v.x*l,y-s.v.y*l,z-s.v.z*l)
 }
 streaks.visible=n>0;geo.setDrawRange(0,n);pos.needsUpdate=true
 }
}

// A single draw call at the physical timing gate, including sprint and drag finishes.
export function streamers(scene:T.Scene,centre:T.Vector3,tangent:T.Vector3,count:number){
 const sheets=new T.InstancedMesh(new T.PlaneGeometry(.055,.125),
  new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false}),count)
 sheets.frustumCulled=false
 const chip=new T.Object3D()
 sheets.position.copy(centre);sheets.rotation.y=Math.atan2(tangent.x,tangent.z)
 sheets.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const colours=[0xffd060,0xfff2b4,0xc9892f,0xffefce,0xffce59].map(n=>new T.Color(n))
 for(let i=0;i<count;i++)sheets.setColorAt(i,colours[i%5])
 scene.add(sheets)
 return {
  update(t:number){
   for(let i=0;i<count;i++){
    const phase=i*2.39996,age=(t*.52+(i*.618)%1*2.25)%2.25
    const speed=1.45+1.32*Math.sin(phase*3)
    chip.position.set((i%2?1:-1)*(6.3-speed*age)+.3*Math.sin(phase+t),
     Math.max(.04,1.3+age*(7.8+Math.cos(phase))-4.35*age*age),Math.sin(phase)*5+age-2)
    chip.rotation.set(phase+age*8,age*4+phase*2,phase+age*5)
    chip.updateMatrix();sheets.setMatrixAt(i,chip.matrix)
   }
   sheets.instanceMatrix.needsUpdate=true
  },
  dispose(){scene.remove(sheets);sheets.dispose();sheets.geometry.dispose();sheets.material.dispose()}
 }
}
