import * as T from 'three'
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
import {concrete} from './district.ts'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {box,mesh,bake,feather} from './models.ts'

// Bake a skyline into the panoramic glass, with a separate foreground steel frame.
function skyline(){
 const c=document.createElement('canvas');c.width=4096;c.height=768
 const g=c.getContext('2d')!
 let seed=181
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 const sky=g.createLinearGradient(0,0,0,740)
 sky.addColorStop(0,'#050917');sky.addColorStop(.5,'#274163');sky.addColorStop(1,'#86627b')
 g.fillStyle=sky;g.fillRect(0,0,4096,768)
 for(let layer=0;layer<3;layer++){
 for(let x=0;x<4096;){
 const w=25+Math.floor(random()*90),y=120+random()*420+layer*38
 g.fillStyle=['#1c2d47','#101d31','#080f1f'][layer]
 g.fillRect(x,y,w,768-y)
 g.fillRect(x+w*.21,y-14,w*.56,14)
 g.fillStyle=random()<.5?'#e9486d':'#91ebff';g.fillRect(x,y,w,2)
 for(let row=y+8;row<768;row+=9){
 for(let col=x+3;col<x+w-5;col+=7){
 if(random()<.51)continue
 g.globalAlpha=.25+random()*.72
 g.fillStyle=random()<.24?'#ffce98':'#b4ddff'
 g.fillRect(col,row,4,3)
 }}
 g.globalAlpha=1;x+=w+5
 }}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
let rig:T.Group|undefined
export async function loadRig(){
 rig=(await new GLTFLoader().loadAsync(new URL('../assets/models/WorkshopRig.glb',import.meta.url).href)).scene
 rig.traverse(o=>{if(o instanceof T.Mesh){o.userData.shared=true;o.material.color.setHex(0x343a43);o.material.roughness=.68;o.material.metalness=.52}})
}
export function showroomScene(scene:T.Scene,quality:number){
 scene.background=new T.Color(0x080b14)
 scene.fog=new T.FogExp2(0x121827,.013)
 scene.environmentIntensity=.48
 const panorama=new T.Mesh(new T.CylinderGeometry(30,30,24,96,1,true),new T.MeshBasicMaterial({map:skyline(),side:T.BackSide,toneMapped:false}))
 scene.add(panorama)
 // Offset office towers give the skyline parallax behind the mullions.
 const city=new T.Group();city.rotation.y=1.025;scene.add(city)
 for(let j=0;j<18;j++){
  const x=(j%2?1:-1)*(8+j*.96),h=2.6+2.08*Math.sin(j*7.3),z=-14-(j*17%7)
  box(city,0x152131,2.2,14,2.18,x,h-7,z,true)
  box(city,0x233345,1.52,.23,1.3,x,h,z,true)
  box(city,0xfd3153,.058,.082,.058,x-.54,h+.15,z+.52,true)
  for(let y=0;y<11;y++)for(let k=0;k<6;k++){
   const n=(j*73+y*11+k*7+y*k)%17
   if(n<8)continue
   box(city,n===9?0xffd1a1:n<13?0x799abe:0xdbf4ff,.188,.064,.012,x-.86+k*.34,h-.28-y*.33,z+1.099,true)
  }
 }
 // Distant office strips at different heights behind the large side windows.
 for(let i=0;i<8;i++){
  const side=i%2?1:-1,x=side*(11.85+Math.floor(i/2)*1.96),z=-17.2-(i%3)*1.27
  const top=3.35+Math.cos(4.1*i)*.84
  box(city,0x0c1521,1.78,10,1.4,x,top-5,z,true)
  box(city,0xe75255,.038,.04,.04,x-.72,top+.03,z+.69,true)
  for(let y=0;y<17;y++)for(let k=0;k<8;k++){
   const light=(y*37+i*13+k*17+y*k)%23
   if(light<11)continue
   box(city,light<17?0x607280:0xc7d7d8,.125,.048,.01,x-.73+k*.202,top-.13-y*.2,z+.71,true)
  }
 }
 bake(city,new Set())
 // Aim the service wall across the default three-quarter view.
 const bench=new T.Group();bench.name="Workshop wall";bench.rotation.y=1.025;scene.add(bench)

 const wall=box(bench,0x292b2e,12.2,5,.22,0,2.43,-7.15)
 wall.material.dispose();wall.material=concrete();wall.material.color.multiplyScalar(.32)
 const sign=document.createElement('canvas');sign.width=1024;sign.height=210
 const ctx=sign.getContext('2d')!
 ctx.fillStyle='#0c0f17';ctx.fillRect(0,0,1024,210);ctx.fillStyle='#ecedf4';ctx.font='italic 1000 156px Arial';ctx.shadowColor="#cbedff";ctx.shadowBlur=14;ctx.textAlign='center';ctx.save();ctx.translate(512,0);ctx.scale(1.02,1);ctx.fillText('ACELAP',0,150);ctx.restore()
 ctx.fillStyle='#eb193b';ctx.fillRect(186,174,650,9)
 const decal=new T.CanvasTexture(sign);decal.anisotropy=4;decal.colorSpace=T.SRGBColorSpace
 const board=new T.Mesh(new T.PlaneGeometry(4.18,.86),new T.MeshBasicMaterial({map:decal,toneMapped:false}))
 board.position.set(-1.1,2.55,-6.79);bench.add(board)
 for(const s of [-1,1]){
  const x=s*3.14
  box(bench,0x392e31,2.44,1,.8,x,.52,-6.42)
  box(bench,0x777e8a,2.57,.065,.88,x,1.04,-6.4)
  for(let i=0;i<6;i++)for(const off of [-.59,.59]){
   box(bench,0x301924,1.14,.022,.021,x+off,.17+i*.148,-6)
   box(bench,i===5?0xff4135:0xe69386,.78,.029,.038,x+off,.25+i*.148,-5.986,true)
  }
  for(let i=0;i<10;i++){
   const px=x-.89+.2*i,h=.26+.045*(i%5)
   box(bench,0xabb1b9,.038,h,.04,px,1.89-h/2,-6.73)
   box(bench,0xec2741,.079,.164,.065,px,1.83-h,-6.71)
  }
  box(bench,0xf8fbff,2.33,.041,.19,x,2.06,-6.59,true)
  box(bench,0x252833,2.45,.065,.24,x,2.12,-6.6)
  box(bench,0x540f14,.27,4.95,.35,s*4.86,2.46,-6.52)
  box(bench,0x832325,.05,4.95,.09,s*4.76,2.46,-6.31)
  if(s===1)for(let i=0;i<5;i++)box(bench,0x1a202b,12.8,.04,.09,0,3.61+i*.2,-6.99)
  
 }
 if(rig)bench.add(rig.clone())
 box(bench,0x24262a,23,.22,23,0,4.92,0)
 box(bench,0x11121a,4.22,.88,.14,-1.1,2.55,-6.88)
 for(let i=-65;i<=65;i++)box(bench,i%2?0x464545:0x353335,.0735,3.52,.062,i*.073,1.78,-6.985)
 for(const y of [1.18,2.27,3.53])box(bench,0x191921,9.6,.027,.08,0,y,-6.93)
 for(const side of [-1,1]){
  for(const z of [-5.6,-1.9,2.3]){
   box(bench,0xebf4ff,2.29,.056,.38,side*2.35,3.894,z,true)
   if(z===2.3)box(bench,0x323541,.25,.25,18,side*2,4.75,0)
  }
  for(let j=0;j<10;j++){
   const x=side*3.14-.89+.2*j
   const wrench=mesh(bench,new T.TorusGeometry(.038,.011,6,10),0xadb4bc,x,1.90,-6.73)
   wrench.scale.y=1.25
  }
  // Tall glazed bays turn toward the observer at the edges of the service wall.
  const bay=new T.Group();bay.position.set(side*6,0,-7);bay.rotation.y=-side*.89;bench.add(bay)
  for(let i=0;i<=11;i++)box(bay,0x0e141f,i%3?.044:.12,4.85,.15,side*i*.96,2.38,0)
  for(const h of [.46,1.42,2.36,3.29,4.23])box(bay,0x191e28,10.56,.047,.12,side*5.28,h,0)
  box(bay,0x161f2b,10.56,.46,.36,side*5.28,.22,0)
  box(bay,0x20212c,10.56,.65,.38,side*5.28,4.54,0)
  box(bay,0x15191f,2.72,.87,.72,side*3.7,.45,.53)
  box(bay,0x727887,2.78,.054,.75,side*3.7,.91,.54)
  for(let i=0;i<5;i++)box(bay,0x67707a,2.54,.028,.06,side*3.7,.22+i*.14,.91)
  bake(bay,new Set())
  const pane=mesh(bay,new T.PlaneGeometry(10.53,3.8),0x233b54,side*5.28,2.35,.025)
  Object.assign(pane.material,{transparent:true,opacity:.14,roughness:.11,metalness:.52,depthWrite:false,side:T.DoubleSide})
 }
 const metal=0x171c25
 bake(bench,new Set([wall,board]))
 function halo(x:number,y:number,z:number,w:number,h:number){
  const glow=mesh(bench,new T.PlaneGeometry(w,h),0xdaf2ff,x,y,z,true)
  Object.assign(glow.material,{map:feather(),transparent:true,opacity:.24,depthWrite:false,blending:T.AdditiveBlending})
 }
 for(const side of [-1,1]){
  halo(side*3.26,2.05,-6.47,3.7,.47)
  for(const z of [-5.6,-1.9,2.3])halo(side*2.35,3.89,z+.24,3.82,.6)
 }
 const floor=box(scene,0x222938,50,.1,50,0,-.1,0)
 if(quality>0){
 const mirror=new Reflector(new T.CircleGeometry(13,96),{textureWidth:quality>=2?1024:512,textureHeight:quality>=2?1024:512,color:0x484950,clipBias:.002,multisample:0})
 ;(mirror.material as T.ShaderMaterial).onBeforeCompile=shader=>{
 shader.vertexShader='varying vec2 tile;\n'+shader.vertexShader.replace('vUv = textureMatrix','tile = position.xy; vUv = textureMatrix')
 shader.fragmentShader='varying vec2 tile;\n'+shader.fragmentShader.replace('vec4 base = texture2DProj( tDiffuse, vUv );',`
 vec2 st=vUv.xy/vUv.w;
 float r=length(tile);
 float deck=1.-smoothstep(3.17,3.23,r);
 float noise=fract(sin(dot(floor(tile*185.),vec2(127.1,311.7)))*43758.545);
 vec2 ripple=vec2(.0018,.0054)*(noise-.5)*(1.-deck*.37);
 vec4 base=texture2D(tDiffuse,st+ripple)*.4;
 vec2 spread=vec2(.0014,.0046)*(1.-deck*.43);
 base+=.15*(texture2D(tDiffuse,st+ripple+spread)+texture2D(tDiffuse,st+ripple-spread)+texture2D(tDiffuse,st+ripple+vec2(spread.x,-spread.y))+texture2D(tDiffuse,st+ripple+vec2(-spread.x,spread.y)));
 vec2 edge=abs(fract(tile/1.46+.5)-.5)/max(fwidth(tile/1.46),vec2(.0001));
 float seam=(1.-smoothstep(.08,.8,min(edge.x,edge.y)))*(1.-deck);
 `).replace('gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );',`
 vec3 reflected=min(base.rgb,vec3(2.4))*(.126+.005*deck+.039*noise);
 gl_FragColor=vec4(reflected+vec3(.009,.012,.017)+seam*.028,1.);
 `)
 }
 mirror.rotation.x=-Math.PI/2;mirror.position.y=-.022;scene.add(mirror)
 mirror.userData.release=()=>mirror.getRenderTarget().dispose()
 }
 floor.receiveShadow=true

 const shell=new T.Group(),deck=new T.Group();scene.add(shell,deck);deck.name='Turntable'
 for(let i=0;i<48;i++){
  const a=i*Math.PI/24
  function post(group:T.Group,r:number,y:number,w:number,h:number,d:number,c:number){
   box(group,c,w,h,d,Math.sin(a)*r,y,Math.cos(a)*r).rotation.y=a
  }
  if(Math.cos(a-1.025)>-.24){
   post(shell,10,2.4,.092,4.85,.18,metal)
   for(const h of [.23,1.4,2.5,3.6,4.5])post(shell,10,h,1.36,h===.23?.5:h===4.5?.82:.055,.18,metal)
  }
  if(i%4===0)post(deck,3.37,.044,.035,.10,.065,0x606775)
  const ring=mesh(deck,new T.RingGeometry(3.04,3.077,12,1,a,.129),i%6<2?0xff2434:0xe1f5ff,0,.001,0,true)
  ring.rotation.x=-Math.PI/2
 }
 for(const r of [2.93,3.16,3.22])mesh(deck,new T.RingGeometry(r,r+.019,160),0x929aa4,0,.001,0,true).rotation.x=-Math.PI/2
 bake(deck,new Set());bake(shell,new Set())
 // Soft light falloff on the turntable, drawn once with the platform geometry.
 const strip=new T.Mesh(new T.RingGeometry(2.78,3.34,192),new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;
  void main(){
   float d=abs(length(p)-3.056);
   float a=atan(p.y,p.x);
   float leftWing=smoothstep(.2,.65,-sin(a+.54));
   vec3 hue=mix(vec3(.56,.82,1.),vec3(1.,.11,.065),leftWing);
   float band=1.-smoothstep(.028,.04,d);
   gl_FragColor=vec4(hue,.85*band+.68*exp(-d*13.));
  }`
 }))
 strip.name='Workshop LEDs';strip.rotation.x=-Math.PI/2;strip.position.y=.005;strip.visible=false
 deck.add(strip)
 scene.add(new T.HemisphereLight(0xdbe8ff,0x60677a,.68))
 const spot=(color:number,power:number,x:number,y:number,z:number)=>{
 const light=new T.PointLight(color,power,14);light.position.set(x,y,z);scene.add(light);return light}
 for(const side of [-1,1]){
  const p=new T.Vector3(side*3.26,2.07,-5.53).applyQuaternion(bench.quaternion)
  spot(0xe5efff,1.65,p.x,p.y,p.z)
 }
 spot(0xff704e,11,-2.6,2.6,-2.38);spot(0xf3faff,37,1,3.56,2)
 return spot(0xb8deff,30,-2.21,1.67,.45)
}
