import {coachwork,wheelTrim} from './coachwork.ts'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
let hardware:T.Group
export async function loadHardware(){
 hardware=(await new GLTFLoader().loadAsync(new URL('../assets/models/GarageHardware.glb',import.meta.url).href)).scene
}
export const spokeCount=[5,7,6,5,7,6,5,7,5,7,6,5]
export function brakes(root:T.Group,wheels:T.Group[],k:Kit,rim:number,id:number){
 if(!hardware)return []
 const add=(parent:T.Group,name:string,color:number,side:number)=>{
  const geo=(hardware.getObjectByName(name) as T.Mesh).geometry
  const obj=new T.Mesh(geo,new T.MeshStandardMaterial({color,metalness:name==='Caliper'?.32:.78,roughness:.29,side:T.DoubleSide}))
  obj.name=name;obj.scale.x=side;obj.userData.shared=true;parent.add(obj);return obj
 }
 return wheels.map(w=>{
  const side=Math.sign(w.position.x)
  wheelTrim(w,id,k,k.RimColor??[0xb5bac5,0xe5eff6,0xd09554,0x323541][rim])
  if(k.WheelKit===2)add(w,'Forge'+spokeCount[id],k.RimColor??[0xb5bac5,0xe5eff6,0xd09554,0x323541][rim],side)
  const cal=add(root,'Caliper',k.Caliper??[0xc72b24,0xd5a733,0xa3afbe,0x2263d7][id%4],side)
  cal.position.copy(w.position);return cal
 })
}
export const parts:Record<string,string[]>={
 LipKit:['Factory','Blade','Canards'],DiffuserKit:['Factory','Venturi','Tunnel'],ArchKit:['Stock','Wide'],SillKit:['Stock','Flared','Track'],HoodKit:['Stock','Extractors'],WingKit:['Factory','GT foil','Delete','Apex GT'],WheelKit:['Factory','Turbine','Forged','Split Y','Cyclone'],SideRing:['Black','White','Gold','Sprint','Endurance'],PipeKit:['Steel','Titanium','Copper'],Tint:['Smoke','Clear','Privacy'],Lights:['Ice','Amber','Blue'],Glow:['Off','Cyan','Red','Violet'],Stripes:['Off','Ivory','Ink','Gold'],Vinyl:['Off','Rally','Shard','Heritage','Velocity'],Ride:['Standard','Low','Raised'],Cabin:['Graphite','Tan','Scarlet','Ivory'],Fabric:['Leather','Carbon','Suede'],Decal:['Standard','Clean','Numbers','Checker'],Tread:['Sport','Semi slick','Rain V']}
export const labels=['Front lip','Rear diffuser','Widebody','Side skirts','Hood','Spoiler','Spokes','Sidewalls','Exhaust','Window tint','Headlamps','Underglow','Stripes','Livery','Ride height','Interior','Material','Decals','Tread']
export type Kit=Record<string,number>
import {art,pigment,detail} from './materials.ts'
// The cockpit uses a separate interior. Keep dielectric highlights on the exterior film.
export function blackGlass(m:T.MeshStandardMaterial,tint=0){
 m.color.setHex(0x060709)
 m.metalness=0
 m.roughness=.135
 m.envMapIntensity=.78
 m.transparent=true
 m.depthWrite=false
 m.opacity=tint===2?.975:.925
 if(m instanceof T.MeshPhysicalMaterial){
  m.ior=1.51
  m.clearcoat=.12
  m.clearcoatRoughness=.12
 }
}
const treads=new Map<number,T.CanvasTexture>()
function tread(style:number){
 const old=treads.get(style)
 if(old)return old
 const c=document.createElement('canvas');c.width=256;c.height=1024
 const ctx=c.getContext('2d')!
 ctx.fillStyle='#ddd';ctx.fillRect(0,0,256,1024)
 ctx.fillStyle='#393939'
 for(const x of style===1?[75,181]:[54,128,202])ctx.fillRect(x-4,0,8,1024)
 ctx.lineWidth=style===1?4:8;ctx.strokeStyle='#494949'
 for(let j=-1;j<=32;j++)for(const side of [-1,1]){
  ctx.beginPath();ctx.moveTo(128+side*114,j*32)
  ctx.lineTo(128+side*(style===1?84:7),j*32+(style===1?6:28));ctx.stroke()
 }
 const t=new T.CanvasTexture(c);t.userData.shared=true;t.wrapT=T.RepeatWrapping;t.anisotropy=4
 treads.set(style,t);return t
}
export function dress(root:T.Group,k:Kit,plate:string,finish:number,rim:number,id=0){
 const body=root.getObjectByName('Body')!
 const alloy=k.RimColor??[0x7b8591,0xe5eff6,0xd09554,0x323541][rim]
 root.traverse(o=>{
 if(!(o instanceof T.Mesh))return
 const m=o.material,n=o.name
 if(n.endsWith('Kit')||n==='SideRing'){
 o.visible=!!k[n]&&(!['WheelKit','WingKit','LipKit','DiffuserKit','SillKit'].includes(n)||k[n]===1)&&(n!=='SideRing'||k[n]<3)
 m.color.set(n==='SideRing'?(k[n]===1?0xeee6d2:0xe2ad44):n==='PipeKit'?(k[n]===1?0x638cfd:0xff8245):n==='WheelKit'?alloy:0x232934)
 if(n==='SideRing')m.metalness=.05
 }
 if(n==='Rubber'&&k.Tread)m.map=m.bumpMap=tread(k.Tread)
 if(n==='StockWing')o.visible=id!==4&&!k.WingKit
 if(n==='StockSpoke'){o.visible=id!==4&&!k.WheelKit;m.color.set((id===11||id===9)&&!rim&&k.RimColor==null?0xb0bac9:alloy)}
 if(n==='Forged'&&k.RimColor!=null&&/^Wheel_/.test(o.parent?.name||''))m.color.set(k.RimColor)
 if((n==='Coachline'||id===9&&n==='Navy')&&k.Accent!=null){m.color.set(k.Accent);m.emissive.setHex(0)}
 if(n==='Cabin'){m.color.set([0x242833,0xc2844d,0xdf2438,0xf4e9db][k.Cabin||0]);m.metalness=.05}
 if(n==='SmokeGlass'){
  if(id===4&&!k.Tint){blackGlass(m);m.opacity=.61;m.envMapIntensity=.39}
  else if(id===9&&!k.Tint){m.opacity=.26;m.color.setHex(0xced8de);m.metalness=0}
  else if(m.userData.mirrorInsert)m.opacity=.63
  else if(k.Tint===1){m.opacity=.18;m.color.setHex(0xc4d6df);m.depthWrite=false}
  else blackGlass(m,k.Tint)
 }
 if(n==='Headlamp'){m.emissive.set([0xb7f2ff,0xff8c0a,0x337aff][k.Lights||0]);m.color.copy(m.emissive)}
 if(n==='Paint'){
 if(id===4&&finish===0){m.metalness=.38;m.roughness=.225;m.clearcoat=1;m.clearcoatRoughness=.11;m.envMapIntensity=1.15}
 if(finish===3){m.iridescence=.47;m.iridescenceIOR=1.45;m.iridescenceThicknessRange=[270,435]}
 {
 const scar=m.userData.scar={value:new T.Vector4(k.dx||0,.51,k.dz||0,k.Damage||0)}
 const stripe=[0,0xfff5dc,0x080c14,0xffb418][k.Stripes||0]
 const design=k.Vinyl||0,mark=k.Decal===2||(!k.Decal&&design)
 const accent=k.Accent!=null?new T.Color(k.Accent):null
 const tint=accent?'vec3('+accent.toArray().map(x=>x.toFixed(5)).join(',')+')':'vec3(.006,.051,.277)'
 m.customProgramCacheKey=()=>[id,tint,k.Decal,stripe].join("/")+'/'+design
 m.onBeforeCompile=(s:T.WebGLProgramParametersWithUniforms)=>{
 s.uniforms.scar=scar
   if(id===9)s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
    vec3 filmMask=texture2D(map,vMapUv).rgb;
    diffuseColor.rgb=diffuseColor.rgb*filmMask.r+${tint}*filmMask.g+vec3(.93,.96,1.)*filmMask.b;
   `)
 if(mark){s.uniforms.sheet={value:art()};s.uniforms.cellOrigin={value:new T.Vector2(id%2*.5,1-(1+Math.floor(id/2))*.125)}}
 s.vertexShader='uniform vec4 scar; varying vec3 shell;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n shell=position; transformed-=normal*scar.w*.056*(1.-smoothstep(.0,.62,length(shell-scar.xyz)));')
 s.fragmentShader=(mark?'uniform sampler2D sheet; uniform vec2 cellOrigin; ':'')+'uniform vec4 scar; varying vec3 shell;\n'+s.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 float ax=abs(shell.x), z=shell.z, y=shell.y;
 vec3 cell=floor(shell*680.);
 float grain=fract(sin(dot(cell,vec3(13.49,46.17,19.03)))*735.17);
 float closeup=1.-smoothstep(.001,.006,length(fwidth(shell)));
 diffuseColor.rgb*=1.+(grain-.5)*closeup*.13;
 float falloff=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),3.);
 diffuseColor.rgb+=falloff*vec3(.008,.011,.016);
 if(${stripe?'true':'false'} && ax>.032 && ax<.158 && y>.53)diffuseColor.rgb=vec3(${new T.Color(stripe).toArray().map(v=>v.toFixed(5)).join(',')});
 float q=y+.19*z;
 if(${accent&&id!==9?'true':'false'} && ax>.79 && y<.36 && abs(z)<.93)diffuseColor.rgb=${tint};
 if(ax>.77&&abs(z)<1.93&&y>.21){
 if(${design}==1 && abs(q-.52)<.095) diffuseColor.rgb=${accent?tint:"vec3(.93,.89,.74)"};
 if(${design}==2 && mod(z+y*1.45, .62)<.22 && y<.77) diffuseColor.rgb=vec3(.015,.022,.04);
 if(${design}==4 && y<.87){
   float slash=z-y*1.9;
   if(abs(slash+1.12)<.37||abs(slash+.56)<.075)diffuseColor.rgb=${accent?tint:"vec3(.015,.022,.036)"};
   if(abs(slash+1.56)<.032)diffuseColor.rgb=vec3(.93,.88,.78);
 }
 if(${k.Decal===3?'true':'false'} && y>.38 && y<.56 && abs(z)<.78 && mod(floor(z/.09)+floor((y-.38)/.09),2.)<1.)diffuseColor.rgb=vec3(.96,.96,.96);
 if(${design}==3 && abs(y-.42)<.098) diffuseColor.rgb=abs(y-.42)<.055?vec3(.04,.11,.32):vec3(.96,.58,.15);
 ${mark?`vec2 panel=vec2(.5-sign(shell.x)*(z-.04)/1.08,(y-.385)/.27);
 if(all(greaterThan(panel,vec2(0.)))&&all(lessThan(panel,vec2(1.)))){
  vec4 decal=texture2D(sheet,cellOrigin+panel*vec2(.5,.125));
  diffuseColor.rgb=mix(diffuseColor.rgb,decal.rgb,decal.a);
 }`:''}
 }
 float dirt=fract(sin(dot(floor(shell*115.),vec3(74.7,12.5,6.4)))*4253.6);
 float hit=scar.w*(1.-smoothstep(.06,.98,length((shell-scar.xyz)*vec3(1.,2.7,1.))));
 float scratch=smoothstep(.76,.94,sin(y*310.+sin(9.*z+shell.x*13.)+dirt*.8));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.14,.093,.065),scar.w*(1.-smoothstep(.1,.55,y))*dirt);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.21,.205,.19),hit*(.26+scratch*.74));`)
 }
 }
 }
 })
 coachwork(body,id,k)
 if(id===4){
  const trim=body.getObjectByName('Coachwork') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
  const p=trim.geometry.getAttribute('position'),uv=[]
  for(let i=0;i<p.count;i++)uv.push(p.getZ(i)*4,(p.getY(i)+p.getX(i))*4)
  trim.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const m=trim.material
  m.map=pigment('twill',.5,.5)
  detail(m,'twill',.5,.5,.23)
  m.roughness=.55;m.metalness=.22;m.emissive.setHex(0x0d1015)
 }
 const c=document.createElement('canvas');c.width=384;c.height=112
 const g=c.getContext('2d')!;g.fillStyle='#f2eddb';g.fillRect(0,0,384,112);g.fillStyle='#111b2d';g.fillRect(0,0,28,112);g.font='900 79px Arial';g.textAlign='center';g.fillText(plate||'ACELAP',204,84,328)
 if(id===11&&(!plate||plate==='ACELAP')){
  g.fillStyle='#08111b';g.fillRect(0,0,384,112);g.fillStyle='#f2f6ff';g.font='italic 82px Georgia';g.fillText('Divo',192,84)
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const tag=new T.Mesh(new T.PlaneGeometry(.46,.135),new T.MeshBasicMaterial({map}))
 tag.rotation.y=Math.PI;tag.position.set(0,id===9?.689:id===11?.656:.451,id===9?-2.29:id===11?-2.302:-2.313);body.add(tag)
 if(k.Glow){
 const a=document.createElement('canvas');a.width=a.height=128;const ctx=a.getContext('2d')!,grad=ctx.createRadialGradient(64,64,12,64,64,64);grad.addColorStop(0,'white');grad.addColorStop(1,'transparent');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
 const light=new T.Mesh(new T.PlaneGeometry(4.6,6.3),new T.MeshBasicMaterial({map:new T.CanvasTexture(a),transparent:true,depthWrite:false,opacity:.68,blending:T.AdditiveBlending,color:[0,0x17edfa,0xff2244,0x8638ff][k.Glow]}));light.rotation.x=-Math.PI/2;light.position.y=.038;light.renderOrder=3;root.add(light)
 }
}
