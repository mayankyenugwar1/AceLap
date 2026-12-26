import {Forecast,conditions} from './forecast.ts'
import * as T from 'three'
import {climateAudio} from './sound.ts'
import type {circuit} from './world'
const levels=['Low','Medium','High','Ultra']
export const climateLists={
 Time:['Cycle','Sunrise','Morning','Afternoon','Sunset','Night'],
 WeatherMode:['Dynamic','Fixed','Clear only'],FixedWeather:conditions,
 WeatherQuality:levels,Reflections:levels,Vegetation:levels,Lighting:levels,Resolution:levels,PostFX:levels,Textures:levels,Occlusion:levels,AntiAliasing:levels,MotionBlur:levels,Bloom:levels,DrawDistance:levels
}
const clamp=T.MathUtils.clamp
const V=T.Vector3
const skyCode=`
varying vec3 ray;
uniform vec3 sunDir, horizon;
uniform float day,cover,time,gold,flash;
float hash(vec2 p){return fract(sin(dot(p,vec2(41.7,283.3)))*43758.54);}
float noise(vec2 p){
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
void main(){
 vec3 d=normalize(ray);
 float h=max(0.,d.y),s=dot(d,sunDir);
 vec3 top=mix(vec3(.004,.011,.039),vec3(.135,.254,.41),day);
 vec3 col=mix(horizon,top,smoothstep(0.,.66,h));
 col+=vec3(1.,.52,.21)*pow(max(0.,s),12.)*(.14+gold*.69);
 col+=vec3(1.,.87,.58)*(smoothstep(.99977,.9999,s)*3.+.5*pow(max(s,0.),360.));
 col+=vec3(.6,.76,1.)*(smoothstep(.99983,.99992,-s)+.11*pow(max(-s,0.),65.));
 if(h>0.){
 vec2 p=d.xz/(h+.06)*1.7+vec2(time*.017,0.);
 float detail=smoothstep(.03,.19,h);
 float f=.51*noise(p)+.265*noise(2.3*p)+.14*noise(5.7*p)+.085*mix(.5,noise(13.3*p),detail);
 float cloud=smoothstep(.51-.45*cover,.72-.41*cover,f)*smoothstep(0.,.18,h);
 col=mix(col,mix(vec3(.025,.04,.08),vec3(.71,.74,.78),day)*(.34+1.13*f+.07*mix(.5,noise(26.*p),detail)),cloud);
 }
 gl_FragColor=vec4(col+flash,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
export function living(scene:T.Scene,path:ReturnType<typeof circuit>,sun:T.DirectionalLight,opt:Record<string,number>,player?:T.Object3D){
 const site=path.site
 const dome=scene.children.find(o=>o.renderOrder===-5) as T.Mesh<T.SphereGeometry,T.Material>
 const hemi=scene.children.find(o=>o instanceof T.HemisphereLight) as T.HemisphereLight
 const fog=scene.fog as T.FogExp2
 const u={sunDir:{value:new V()},horizon:{value:fog.color},day:{value:1},cover:{value:0},time:{value:0},gold:{value:0},flash:{value:0}}
 ;(dome.material as T.MeshBasicMaterial).map?.dispose();dome.material.dispose()
 // Use only the current pass rotation. Draw at far depth after opaque terrain.
 dome.onBeforeRender=()=>{};dome.frustumCulled=false;dome.renderOrder=10000
 dome.material=new T.ShaderMaterial({uniforms:u,side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 ray; void main(){ray=position;vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=clip.xyww;}',fragmentShader:skyCode})
 const road=scene.getObjectByName('asphalt') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
 const rough=road.material.roughness
 const reflector=scene.userData.puddles=scene.getObjectByName('puddles')
 const lights:T.MeshBasicMaterial[]=[],signals:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>[]=[],ads:T.MeshBasicMaterial[]=[]
 const wind={value:0},heat={value:0}
 const chunks:T.InstancedMesh[]=[]
 if(site===1){
  road.material.onBeforeCompile=shader=>{
   shader.uniforms.wind=wind;shader.uniforms.heat=heat
   shader.fragmentShader='uniform float wind,heat;\n'+shader.fragmentShader.replace('#include <fog_fragment>',
    '#include <fog_fragment>\nfloat shimmer=.5+.5*sin(gl_FragCoord.y*1.3+wind*6.+sin(gl_FragCoord.x*.12+wind));gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.88,.73,.56),heat*shimmer*smoothstep(42.,140.,length(vViewPosition))*.25);')
  }
 }
 scene.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  if(o instanceof T.InstancedMesh&&!o.userData.roadside&&o.frustumCulled&&o.count>30){
   o.computeBoundingSphere()
   if(o.boundingSphere&&o.boundingSphere.radius<205)chunks.push(o)
  }
  if(o.name==='lamps')lights.push(o.material)
  if(o.name==='signal')signals.push(o)
  if(o.name.startsWith('Businesses'))ads.push(o.material)
  if(o.name==='trees'||o.name==='waves'){
   const sea=o.name==='waves'
   // Density is applied to complete plants at placement.
   o.material.onBeforeCompile=(shader:T.WebGLProgramParametersWithUniforms)=>{
    shader.uniforms.wind=wind
    shader.vertexShader='uniform float wind;\n'+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\n'+(sea?'transformed.y+=.045*sin(position.x*.44+wind)*cos(position.z*.19-wind*.53);':
     'transformed.x+=.024*(position.y+.5)*sin(wind*1.7+instanceMatrix[3].x);'))
   }
   o.material.customProgramCacheKey=()=>sea?'sea':'foliage'
  }
 })
 // Local roughness pools work on sloped roads and without a reflection pass.
 const water={value:0}
 const pavementShader=road.material.onBeforeCompile.bind(road.material)
 road.material.onBeforeCompile=(shader,r)=>{
  pavementShader(shader,r)
  shader.uniforms.wetFilm=water
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   vec2 roadSample=vMapUv;
   float second=smoothstep(.13,.83,.5+.33*sin(roadSample.x*2.1+roadSample.y*.47)+.24*sin(roadSample.y*.74));
   diffuseColor*=mix(texture2D(map,roadSample),texture2D(map,roadSample.yx*.82+.29),second);
  `)
  shader.fragmentShader='uniform float wetFilm;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   vec2 roadUv=vMapUv*.25;vec2 uvPool=roadUv*vec2(9.,13.);
   float basin=.5+.26*sin(uvPool.x+sin(uvPool.y))+.24*cos(uvPool.y*.81+sin(uvPool.x*2.));
   float pool=wetFilm*smoothstep(basin,basin+.18,wetFilm*.91);
   roughnessFactor=mix(roughnessFactor,.19,pool);
   diffuseColor.rgb*=1.-.24*pool;
   float along=roadUv.y;
   float lane=abs(fract(roadUv.x*4.+.055*sin(along*.83)+.021*sin(along*2.1))-.5);
   float rubber=1.-smoothstep(.016,.075,abs(lane-.235));
   float streak=smoothstep(-.4,.87,sin(along*.56+floor(roadUv.x*4.)*13.)+.27*sin(23.*lane+along));
   float fleck=fract(sin(dot(floor(roadUv*470.),vec2(12.9898,78.233)))*43758.54);
   diffuseColor.rgb*=1.-rubber*streak*(.19+.16*fleck)-.06*sin(uvPool.x*3.+sin(along*.27));
   float joint=fract(along*.83+.011*sin(roadUv.x*35.)+.021*sin(roadUv.x*9.));
   float repair=smoothstep(.24,.25,joint)*(1.-smoothstep(.26,.27,joint))*smoothstep(.65,.9,sin(floor(along*.83)*37.));
   diffuseColor.rgb*=1.-.19*repair-.065*sin(uvPool.x*.74+sin(along*2.3)+cos(uvPool.y*.3));
   float section=along/${Math.round(path.length/14)}.;
   diffuseColor.rgb*=1.-${path.expanded&&site===2?'.38':'0.'}*smoothstep(.273,.277,section)*(1.-smoothstep(.338,.341,section));
   roughnessFactor=clamp(roughnessFactor-.07*rubber*streak+.035*fleck,.13,1.);
  `)
 }
 road.material.customProgramCacheKey=()=>'road-film-'+site+'-'+path.length
 const count=[180,390,780,1300][opt.WeatherQuality]*(opt.Particles===0?0:opt.Particles===1?.6:1)
 const coords=new Float32Array(count*6),geometry=new T.BufferGeometry()
 // Immutable seed pairs keep precipitation off the frame upload path.
 for(let i=0;i<count;i++){
  const j=i*6
  coords[j]=coords[j+3]=(i*7.741)%34
  coords[j+1]=coords[j+4]=(i*6.217)%15
  coords[j+2]=coords[j+5]=(i*9.313)%34-17
 }
 geometry.setAttribute('position',new T.BufferAttribute(coords,3))
 const fall={value:new T.Vector4()}
 const drops=new T.LineSegments(geometry,new T.LineBasicMaterial({transparent:true,depthWrite:false}))
 drops.material.onBeforeCompile=shader=>{
  shader.uniforms.fall=fall
  shader.vertexShader='uniform vec4 fall;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   'vec3 transformed=vec3(mod(position.x+fall.x,34.)-17.,13.-mod(position.y+fall.y,15.),position.z); transformed.xy+=fall.zw*float(gl_VertexID%2);')
 }
 drops.frustumCulled=false;scene.add(drops)
 const glass=document.createElement('canvas');glass.width=640;glass.height=360
 glass.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;display:none'
 document.body.append(glass)
 const ctx=glass.getContext('2d')!
 ctx.scale(2/3,2/3)
 const beads=Array.from({length:[40,66,98,145][opt.WeatherQuality]},()=>({x:Math.random()*960,y:Math.random()*540,r:1+Math.random()*3}))
 const pool=new T.PointLight(0xffd298,0,21,1.65)
 if(opt.Lighting>1)scene.add(pool)
 const local=new T.PointLight(0xffdcaa,0,28,1.7)
 if(opt.Lighting>0)scene.add(local)
 const activity=new T.Group();scene.add(activity)
 function part(parent:T.Object3D,color:number,x:number,y:number,z:number,w:number,h:number,l:number){
  const m=new T.Mesh(new T.BoxGeometry(w,h,l),new T.MeshStandardMaterial({color}))
  m.position.set(x,y,z);parent.add(m);return m
 }
 // A single rotating batch for the observation wheel, with level gondolas.
 const wheel=new T.Group()
 const gondolas=new T.InstancedMesh(new T.BoxGeometry(2.3,2.1,3),new T.MeshStandardMaterial({color:0x86433a,metalness:.28}),site===4?16:0)
 const cabin=new T.Object3D()
 if(site===4){
  const pier=new T.Group(),t=path.dir(165)
  pier.position.copy(path.pos(165,81));pier.rotation.y=Math.atan2(t.x,t.z)-.42
  scene.add(pier);pier.add(wheel,gondolas);wheel.position.y=26
  part(pier,0x454d59,0,.5,0,54,1.6,14)
  for(const s of [-1,1]){
   part(pier,0xf0dbbf,s*7,13,2.6,.9,29,1).rotation.z=s*.5
   part(pier,0x414e58,s*21,-1,0,1,4,12)
  }
  const rim=new T.MeshStandardMaterial({color:0xc2d6df,emissive:0x3c2526})
  for(const radius of [20,21.6])wheel.add(new T.Mesh(new T.TorusGeometry(radius,.26,6,64),rim))
  const spokes=new T.InstancedMesh(new T.BoxGeometry(.17,42,.17),rim,8)
  for(let j=0;j<8;j++)spokes.setMatrixAt(j,new T.Matrix4().makeRotationZ(j*Math.PI/8))
  wheel.add(spokes);gondolas.computeBoundingSphere();gondolas.boundingSphere=new T.Sphere(new V(0,25,0),25)
 }else{gondolas.geometry.dispose();gondolas.material.dispose();gondolas.dispose()}
 const rotor=new T.Group()
 if(site===3){
  rotor.position.copy(path.pos(125,29));rotor.position.y+=31;scene.add(rotor)
  part(scene,0x834831,rotor.position.x,15,rotor.position.z,3,30,3)
  part(rotor,0xf1ae49,7,0,0,40,1.7,2)
  part(rotor,0x393f44,-10,-1,0,6,4,4)
  part(rotor,0x242428,20,-6,0,.18,12,.18)
  part(rotor,0xbb562b,20,-13,0,7,3,3)
 }
 const birds=site===2||site===4
 part(activity,0x555e69,0,0,0,.7,.52,birds?1:6)
 const wings=[-1,1].map(s=>part(activity,0xced3db,s*(birds?.8:3),0,0,birds?1.7:6,.15,birds?.4:1))
 if(!birds){
  part(activity,0x555e69,0,.55,-2.5,.17,1.48,1.12)
  part(activity,0xced3db,0,.32,-2.4,3,.11,.56)
  activity.scale.setScalar(.67)
 }
 const warm=new T.Color([0xfff5e5,0xffe1b5,0xfff6eb,0xffe8cc,0xfff9ef,0xfff8ed,0xfff5e7][site]??0xffedd9)
 const bounce=new T.Color([0x625c62,0xa27049,0x536451,0x746258,0x516b7b,0x606953,0x656273][site]??0x78695e)
 const lamp=[0xffd4be,0xffd29e,0xffe4be,0xffb770,0xffeedc,0xeaf3ff,0xe7eeff][site]??0xffe5c4
 local.color.setHex(lamp);pool.color.setHex(lamp)
 const axis=new V(),right=new V(),up=new V(),zenith=new V(0,1,0)
 const stride=(sun.shadow.camera.right-sun.shadow.camera.left)/sun.shadow.mapSize.x
 const direct=[1.03,1.15,1.11,.95,1.08,1.04,1.02][site]??1
 const flood=site===5?1.9:site===3?1.28:site===0?1.2:1
 const start=[21,17,7,18,15,12,19,16,10][site]
 const forecast=new Forecast(site,opt.WeatherMode??0,opt.FixedWeather??0)
 let lastPole=NaN,lastPool=NaN
 let time=0,flash=0,inside=0,wiper=0,glassAge=1
 const beadsOnPaint={value:0}
 player?.traverse(o=>{
  if(!(o instanceof T.Mesh)||o.name!=='Paint'||opt.WeatherQuality===0)return
  const m=o.material as T.MeshPhysicalMaterial
  const original=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey()
  m.onBeforeCompile=(shader,r)=>{
   original(shader,r)
   shader.vertexShader='varying vec3 shellPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nshellPos=position;')
   shader.fragmentShader='uniform float droplets; varying vec3 shellPos;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec2 rainCell=(shellPos.xz+shellPos.y*vec2(.51,.84))*43.;
    vec2 bead=fract(rainCell)-.5;
    float seed=fract(sin(dot(floor(rainCell),vec2(17.,97.)))*4132.7);
    float drop=(1.-smoothstep(.055,.18,length(bead)))*smoothstep(seed,seed+.18,droplets);
    normal=normalize(normal+vec3(bead*3.,0.)*drop);
    roughnessFactor=mix(roughnessFactor,.065,drop);
   `)
   shader.uniforms.droplets=beadsOnPaint
  }
  m.customProgramCacheKey=()=> key+'-wet-paint'
 })
 const amber=new T.Color(0xffb77c),blue=new T.Color(0xb9cee0),night=new T.Color(0x243347),grey=new T.Color(0x929daa)
 return {
 forecast,
 advance(dt:number){forecast.step(dt)},
 hideGlass(){glass.style.display='none';climateAudio(0,0,0,false,site)},
 dispose(){glass.remove();climateAudio(0,0,0,false,site)},
 update(dt:number,pos:T.Vector3,speed:number,cockpit:boolean,tunnel:boolean,distance=0){
  scene.userData.updateRoadside?.(pos)
  time+=dt
  const hour=opt.Time?[0,6.3,9,14,17.8,23][opt.Time]:(start+time/20)%24
  const angle=(hour-6)*Math.PI/12
  const dir=u.sunDir.value.set(.82*Math.cos(angle),.91*Math.sin(angle),.42+.12*Math.cos(angle)).normalize()
  const day=u.day.value=T.MathUtils.smoothstep(dir.y,-.17,.28)
  const gold=u.gold.value=1-T.MathUtils.smoothstep(Math.abs(dir.y),0,.36)
  const {rain,snow,dust,mist,wet,strike}=forecast
  inside+=((+tunnel)-inside)*(1-Math.exp(-dt*6))
  const cover=u.cover.value=forecast.cover
  const falling=rain*(1-inside)
  beadsOnPaint.value+=((falling*.65+wet*.35)-beadsOnPaint.value)*(1-Math.exp(-dt*.5))
  heat.value=day*(1-cover)*(1-dust)
  flash=strike?.48:flash*Math.exp(-dt*9)
  const oldSweep=wiper
  if(falling>.035)wiper+=dt*(1.7+falling*5)
  const wipe=Math.floor(wiper/Math.PI)!==Math.floor(oldSweep/Math.PI)
  climateAudio(falling,snow+dust,day,strike,site,wet,speed,cockpit,wipe)
  u.flash.value=flash;u.time.value+=dt*(1+cover*.25);wind.value+=dt*(1+dust)
  fog.color.copy(night).lerp(blue,day).lerp(amber,gold*.77).lerp(grey,cover*.66*day).lerp(amber,dust*.7)
  fog.density=([.006,.0044,.0031,.0026][opt.DrawDistance]??.0031)+(site===3?.002:0)+.002*(1-day)+mist*.014+dust*.011+snow*.008+rain*.004
  const clear=1-.83*cover*cover
  const solar=T.MathUtils.smoothstep(dir.y,-.075,.43)
  const lunar=1-T.MathUtils.smoothstep(dir.y,-.34,-.04)
  hemi.color.setHex(0x839dd4).lerp(blue,day).lerp(grey,cover*.35)
  hemi.groundColor.copy(bounce)
  hemi.intensity=(.48+day*(.59+.42*cover)+flash)*(1-.54*inside)
  // Stabilize the light-space origin to whole shadow texels. Sun and moon
  // exchange direction only at zero direct irradiance.
  axis.copy(dir).multiplyScalar(dir.y<-.075?-1:1)
  axis.y=Math.max(.17,axis.y);axis.normalize()
  right.crossVectors(zenith,axis).normalize();up.crossVectors(axis,right)
  const x=pos.dot(right),y=pos.dot(up)
  sun.target.position.copy(pos).addScaledVector(right,Math.round(x/stride)*stride-x).addScaledVector(up,Math.round(y/stride)*stride-y)
  sun.position.copy(sun.target.position).addScaledVector(axis,90)
  sun.color.setHex(0x9bbcff).lerp(warm,day).lerp(amber,gold*day*.86)
  sun.intensity=(.41*lunar+direct*(3.42*solar+.68*gold*solar))*clear*(1-.92*inside)+flash*2
  sun.shadow.intensity=(.51+.33*day)*(1-.48*cover)
  scene.userData.illuminate?.(day,gold,cover,inside)
  scene.userData.animateWater?.(time,dir,day*(1-cover*.64),pos)
  scene.environmentIntensity=(.57+.23*day)*(1-.57*inside)*(1-.29*cover)*(.78+opt.Reflections*.105)
  water.value=wet;road.material.roughness=T.MathUtils.lerp(rough,.39,wet)
  road.material.envMapIntensity=.4+wet*.69
  if(reflector){
   reflector.visible=wet>.02&&(!cockpit||opt.Reflections===3)
   reflector.userData.water.value=wet
  }
  const dusk=Math.max(1-T.MathUtils.smoothstep(dir.y,-.14,.22),inside,cover*.46)
  const pole=Math.round(distance/20)*20
  const opposite=pole+(distance<pole?-10:10)
  if(lastPole!==pole){local.position.copy(path.pos(pole,8.5)).y+=7;lastPole=pole}
  if(lastPool!==opposite){pool.position.copy(path.pos(opposite,-8.5)).y+=7;lastPool=opposite}
  local.intensity=dusk*flood*(28+opt.Lighting*13)*Math.cos((distance-pole)*Math.PI/20)**2
  pool.intensity=dusk*flood*49*Math.sin((distance-pole)*Math.PI/20)**2

  const range=Math.min((cockpit&&rain>.3?1.83:2.55)/fog.density,240+opt.Graphics*125,([160,290,500,750][opt.DrawDistance]??500))
  for(const chunk of chunks){
   const bound=chunk.boundingSphere!
   chunk.visible=bound.center.distanceToSquared(pos)<(range+bound.radius)**2
  }
  lights.forEach(m=>m.color.setScalar(.23+.77*dusk))
  ads.forEach((m,i)=>m.color.setScalar(.67+.49*dusk+.045*Math.sin(time+i)))
  const phase=time%13
  signals.forEach(m=>m.material.color.set(m.userData.channel===(phase<6?0:phase<8?1:2)?[0x57ff92,0xffb54d,0xff3333][m.userData.channel]:0x242c36))
  if(site===4){
   wheel.rotation.z=time*.072
   for(let i=0;i<16;i++){
    const angle=wheel.rotation.z+i*Math.PI/8
    cabin.position.set(-21*Math.sin(angle),25+21*Math.cos(angle),0)
    cabin.updateMatrix();gondolas.setMatrixAt(i,cabin.matrix)
   }
   gondolas.instanceMatrix.needsUpdate=true
  }
  rotor.rotation.y=.6*Math.sin(time*.18)
  activity.position.set(Math.sin(time*.08)*110,42,Math.cos(time*.08)*110).add(pos)
  activity.rotation.y=time*.08+Math.PI/2
  if(birds)wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*.55*Math.sin(time*6))
  const density=Math.min(1,falling+(snow+dust)*(1-inside))
  const n=Math.floor(count*density*(cockpit?.23:1))
  drops.visible=n>0;drops.position.copy(pos)
  if(n){
   drops.material.color.set(dust>.4?0xffb36b:0xe4f5ff)
   drops.material.opacity=snow>.3?.84:dust>.3?.26:.38
   fall.value.set(time*(dust>.4?14:2)%34,time*(snow>.4?2:dust>.4?.3:22)%15,dust>.4?.87:.065,snow+dust>.4?-.1:-.8)
   geometry.setDrawRange(0,n*2)
  }
  glass.style.display=cockpit&&falling>.05?'block':'none'
  glassAge+=dt
  if(glass.style.display==='block'&&glassAge>=1/30){
   const delta=Math.min(.1,glassAge-glassAge%(1/30));glassAge%=1/30
   ctx.clearRect(0,0,960,540)
   ctx.save();ctx.beginPath();ctx.rect(0,66,960,402);ctx.clip()
   const sweep=.16+1.29*(.5-.5*Math.cos(wiper))
   ctx.strokeStyle='rgba(224,244,255,.62)';ctx.lineWidth=1.4;ctx.beginPath()
   const cos=Math.cos(sweep),sin=Math.sin(sweep)
   for(const b of beads){
    b.y=(b.y+delta*(14+b.r*speed*.32))%540
    const dx=b.x-(b.x<510?170:525),dy=533-b.y
    if(dx*dx+dy*dy<168100&&Math.abs(dy*cos-dx*sin)<.13074*(dx*cos+dy*sin)){b.y=55+Math.random()*120;b.x=Math.random()*960;continue}
    if(b.y<59||b.y>475)continue
    const radius=b.r*(.45+.62*falling);ctx.moveTo(b.x+radius,b.y);ctx.arc(b.x,b.y,radius,0,2.8)
   }
   ctx.stroke()
   for(const base of [170,525]){
    ctx.beginPath();ctx.moveTo(base,533);ctx.lineTo(base+405*Math.cos(sweep),533-405*Math.sin(sweep));ctx.lineWidth=7;ctx.strokeStyle='#16212b';ctx.stroke()
   }
   ctx.restore()
  }
  const temperature=Math.round([24,34,9,21,23,20,24,19,18][site]+6*Math.sin((hour-8)*Math.PI/12)-rain*4-cover*2-snow*16)
  return {hour,temperature,grip:forecast.grip,dusk,wet,rain,night:1-day}
 }}
}
