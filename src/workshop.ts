import * as T from 'three'
export const parts:Record<string,string[]>={
 LipKit:['Factory','Blade'],DiffuserKit:['Factory','Venturi'],ArchKit:['Stock','Wide'],SillKit:['Stock','Flared'],HoodKit:['Stock','Extractors'],WingKit:['Factory','GT foil','Delete'],WheelKit:['Split','Turbine'],SideRing:['Black','White','Gold'],PipeKit:['Steel','Titanium','Copper'],Tint:['Smoke','Clear','Privacy'],Lights:['Ice','Amber','Blue'],Glow:['Off','Cyan','Red','Violet'],Stripes:['Off','Ivory','Ink','Gold'],Vinyl:['Off','Rally','Shard','Heritage'],Ride:['Standard','Low','Raised'],Cabin:['Graphite','Tan','Scarlet','Ivory']}
export const labels=['Front lip','Rear diffuser','Widebody','Side skirts','Hood','Spoiler','Spokes','Sidewalls','Exhaust','Window tint','Headlamps','Underglow','Stripes','Livery','Ride height','Interior']
export type Kit=Record<string,number>
export function dress(root:T.Group,k:Kit,plate:string,finish:number,rim:number){
 const body=root.getObjectByName('Body')!
 const alloy=[0x7b8591,0xe5eff6,0xd09554,0x323541][rim]
 root.traverse(o=>{
 if(!(o instanceof T.Mesh))return
 const m=o.material,n=o.name
 if(n.endsWith('Kit')||n==='SideRing'){
 o.visible=!!k[n]&&(n!=='WingKit'||k[n]===1)
 m.color.set(n==='SideRing'?(k[n]===1?0xeee6d2:0xe2ad44):n==='PipeKit'?(k[n]===1?0x638cfd:0xff8245):n==='WheelKit'?alloy:0x232934)
 if(n==='SideRing')m.metalness=.05
 }
 if(n==='StockWing')o.visible=!k.WingKit
 if(n==='StockSpoke'){o.visible=!k.WheelKit;m.color.set(alloy)}
 if(n==='Cabin'){m.color.set([0x242833,0xc2844d,0xdf2438,0xf4e9db][k.Cabin||0]);m.metalness=.05}
 if(n==='SmokeGlass')m.opacity=[.56,.23,.88][k.Tint||0]
 if(n==='Headlamp'){m.emissive.set([0xb7f2ff,0xff8c0a,0x337aff][k.Lights||0]);m.color.copy(m.emissive)}
 if(n==='Paint'){
 if(finish===3){m.iridescence=1;m.iridescenceIOR=1.7;m.iridescenceThicknessRange=[180,510]}
 {
 const scar=m.userData.scar={value:new T.Vector4(k.dx||0,.51,k.dz||0,k.Damage||0)}
 const stripe=[0,0xfff5dc,0x080c14,0xffb418][k.Stripes||0]
 const design=k.Vinyl||0
 m.customProgramCacheKey=()=>String(stripe)+'/'+design
 m.onBeforeCompile=(s:T.WebGLProgramParametersWithUniforms)=>{
 s.uniforms.scar=scar
 s.vertexShader='uniform vec4 scar; varying vec3 shell;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n shell=position; transformed-=normal*scar.w*.056*(1.-smoothstep(.0,.62,length(shell-scar.xyz)));')
 s.fragmentShader='uniform vec4 scar; varying vec3 shell;\n'+s.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 float ax=abs(shell.x), z=shell.z, y=shell.y;
 if(${stripe?'true':'false'} && ax>.032 && ax<.158 && y>.53)diffuseColor.rgb=vec3(${new T.Color(stripe).toArray().map(v=>v.toFixed(5)).join(',')});
 float q=y+.19*z;
 if(ax>.77&&abs(z)<1.93&&y>.21){
 if(${design}==1 && abs(q-.52)<.095) diffuseColor.rgb=vec3(.93,.89,.74);
 if(${design}==2 && mod(z+y*1.45, .62)<.22 && y<.77) diffuseColor.rgb=vec3(.015,.022,.04);
 if(${design}==3 && abs(y-.42)<.098) diffuseColor.rgb=abs(y-.42)<.055?vec3(.04,.11,.32):vec3(.96,.58,.15);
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
 const c=document.createElement('canvas');c.width=384;c.height=112
 const g=c.getContext('2d')!;g.fillStyle='#f2eddb';g.fillRect(0,0,384,112);g.fillStyle='#111b2d';g.fillRect(0,0,28,112);g.font='900 79px Arial';g.textAlign='center';g.fillText(plate||'ACELAP',204,84,328)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const tag=new T.Mesh(new T.PlaneGeometry(.46,.135),new T.MeshBasicMaterial({map}))
 tag.rotation.y=Math.PI;tag.position.set(0,.451,-2.313);body.add(tag)
 if(k.Glow){
 const a=document.createElement('canvas');a.width=a.height=128;const ctx=a.getContext('2d')!,grad=ctx.createRadialGradient(64,64,12,64,64,64);grad.addColorStop(0,'white');grad.addColorStop(1,'transparent');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
 const light=new T.Mesh(new T.PlaneGeometry(4.6,6.3),new T.MeshBasicMaterial({map:new T.CanvasTexture(a),transparent:true,depthWrite:false,opacity:.68,blending:T.AdditiveBlending,color:[0,0x17edfa,0xff2244,0x8638ff][k.Glow]}));light.rotation.x=-Math.PI/2;light.position.y=.038;light.renderOrder=3;root.add(light)
 }
}
