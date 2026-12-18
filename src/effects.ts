import * as T from 'three'
import type {Driver} from './race'
const V=T.Vector3
export function tireCloud(scene:T.Scene){
 const count=112,g=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 const age=new T.BufferAttribute(new Float32Array(count).fill(2),1).setUsage(T.DynamicDrawUsage)
 const strength=new T.BufferAttribute(new Float32Array(count),1)
 g.setAttribute('position',pos);g.setAttribute('age',age);g.setAttribute('strength',strength)
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{tint:{value:new T.Color()}},
 vertexShader:`attribute float age,strength;varying float alpha,seed;
 void main(){
 if(age>=1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
 vec4 p=modelViewMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*p;
 seed=float(gl_VertexID);
 alpha=strength*max(0.,1.-age)*max(0.,1.-age)*smoothstep(.5,2.5,-p.z);
 gl_PointSize=clamp((30.+age*149.)*projectionMatrix[1][1]/max(.2,-p.z),1.,118.);
 }`,
 fragmentShader:`uniform vec3 tint;varying float alpha,seed;
 void main(){vec2 q=gl_PointCoord*2.-1.;
 float r=dot(q,q)+.09*sin(q.x*9.+seed)*cos(q.y*7.-seed);
 gl_FragColor=vec4(tint,alpha*(1.-smoothstep(.03,1.,r)));
 #include <colorspace_fragment>
 }`})
 const points=new T.Points(g,m);points.frustumCulled=false;scene.add(points)
 let cursor=0,budget=0,alive=1
 return (dt:number,p:Driver,contacts:T.Vector3[],quality:number)=>{
 const dirt=Math.abs(p.x)>7.5
 const amount=quality&&p.speed>4?Math.max(p.squeal,p.scrub*.45,dirt?.4:0,p.contact?.5:0):0
 if(!amount&&!alive){points.visible=false;return}
 m.uniforms.tint.value.set(dirt?0xcda87b:0xe3e9ef)
 alive=0
 for(let i=0;i<count;i++){
 const a=age.getX(i)
 if(a>=1)continue
 alive++;age.setX(i,a+dt*(.86+.09*(i%5)))
 pos.setXYZ(i,pos.getX(i)+Math.sin(i)*dt*.53,pos.getY(i)+dt*(.59+i%4*.11),pos.getZ(i)+Math.cos(i)*dt*.38)
 }
 budget+=dt*(quality===2?48:30)*Math.sqrt(amount)
 while(budget>=1){budget--
 for(const v of contacts){
 const i=cursor++%count
 pos.setXYZ(i,v.x,v.y+.086,v.z);age.setX(i,0);strength.setX(i,.62*amount);alive++
 }}
 points.visible=true;pos.needsUpdate=age.needsUpdate=strength.needsUpdate=true
 }
}

// Sample the rendered frame only during boost. Keep the road centre and HUD sharp.
export function optics(r:T.WebGLRenderer){
 const size=new T.Vector2(),screen=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
 let image=new T.FramebufferTexture(1,1)
 const u={frameTex:{value:image},power:{value:0},clock:{value:0},leftJet:{value:new T.Vector2()},rightJet:{value:new T.Vector2()}}
 const mat=new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 v;uniform sampler2D frameTex;uniform float power,clock;uniform vec2 leftJet,rightJet;
 float heat(vec2 p){vec2 d=(v-p)*vec2(22.,13.);return max(0.,1.-dot(d,d));}
 void main(){
 vec2 d=v-vec2(.5,.51);float edge=smoothstep(.32,.61,length(d));
 float h=heat(leftJet)+heat(rightJet);
 vec2 uv=v+power*h*.0024*vec2(sin(v.y*244.-clock*39.),cos(v.x*173.+clock*28.));
 vec3 c=texture2D(frameTex,uv).rgb;
 if(edge>.001){
 vec2 stepUV=d*edge*power*.009;
 c=(c+texture2D(frameTex,uv-stepUV).rgb+texture2D(frameTex,uv-2.*stepUV).rgb+texture2D(frameTex,uv-3.*stepUV).rgb)*.25;
 float a=atan(d.y,d.x);
 float stripe=pow(max(0.,cos(113.*a+sin(31.*a)*3.)),32.);
 c+=vec3(.12,.15,.18)*power*edge*stripe*max(0.,sin(length(d)*29.-clock*13.+floor(a*18.)));
 }
 gl_FragColor=vec4(c,1.);
 }`})
 screen.add(new T.Mesh(new T.PlaneGeometry(2,2),mat))
 const v=new V()
 return (power:number,camera:T.Camera,chassis:T.Group,visible:boolean)=>{
 if(power<.01)return
 r.getDrawingBufferSize(size)
 if(image.image.width!==size.x||image.image.height!==size.y){
 image.dispose();image=new T.FramebufferTexture(size.x,size.y);image.magFilter=image.minFilter=T.LinearFilter;u.frameTex.value=image
 }
 for(const s of [-1,1]){
 const pt=s<0?u.leftJet.value:u.rightJet.value
 v.set(s*.696,.39,-2.59).applyMatrix4(chassis.matrixWorld).project(camera)
 if(visible&&Math.abs(v.z)<1)pt.set(.5+.5*v.x,.5+.5*v.y);else pt.set(-2,-2)
 }
 u.power.value=power;u.clock.value=performance.now()*.001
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
