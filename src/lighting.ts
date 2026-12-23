import * as T from 'three'
import {feather} from './models.ts'

// Linear HDR radiance, including narrow sources above 1. PMREM filters it per roughness.
export function evening(){
 const w=512,h=128,bytes=new Uint16Array(w*h*4)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const u=x/w,v=y/h
 const t=Math.max(0,1-Math.abs(v-.55)*5)
 const city=.12+.18*Math.cos(u*44)**2
 const panes=Math.pow(Math.max(0,Math.sin(163.36*u)*Math.sin(84*v)),5)*t*.63
 const c=[.045+t*city+panes,.058+t*.19+panes*.88,.128+t*.29+panes*.71]
 if(v<.48)c.fill(.045)
 for(const [a,b,r,s,red,green,blue] of [[.16,.64,.11,.015,3,6,12],[.83,.59,.016,.08,5.2,.64,.34],[.37,.79,.12,.019,12,10,8],[.59,.58,.012,.1,1,5,9],[.52,.53,.09,.006,6,1,.27],[.91,.77,.08,.023,4,5,7]]){
 const f=Math.exp(-(((u-a)/r)**4+((v-b)/s)**4))
 c[0]+=f*red;c[1]+=f*green;c[2]+=f*blue
 }
 for(let k=0;k<4;k++)bytes[(y*w+x)*4+k]=T.DataUtils.toHalfFloat(c[k]??1)
 }
 const t=new T.DataTexture(bytes,w,h,T.RGBAFormat,T.HalfFloatType)
 t.mapping=T.EquirectangularReflectionMapping;t.needsUpdate=true;return t
}

export function streetLighting(scene:T.Scene,pos:(d:number,x?:number)=>T.Vector3,dir:(d:number)=>T.Vector3,n:number,step:number,quality:number){
 const geo=new T.PlaneGeometry(1,1)
 const group=new T.InstancedMesh(geo,new T.MeshBasicMaterial({map:feather(),blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:.52,side:T.DoubleSide}),n)
 const dummy=new T.Object3D()
 let count=0
 function glow(d:number,x:number,y:number,w:number,h:number,color:number,ground=false){
 dummy.position.copy(pos(d,x));dummy.position.y=y
 dummy.scale.set(w,h,1);const t=dir(d)
 dummy.rotation.set(ground?-Math.PI/2:0,Math.atan2(t.x,t.z),0,'YXZ');dummy.updateMatrix()
 group.setMatrixAt(count,dummy.matrix);group.setColorAt(count++,new T.Color(color))
 }
 for(let i=0;i<n;i++){
 const underground=i>=90&&i<137
 if(i%(underground?4:10))continue
 for(const s of [-1,1]){
 glow(i*step,s*(underground?5.8:8.52),7.12,4.8,2.55,0xffca84)
 if(quality)glow(i*step,s*(underground?4.4:7.3),.045,8,14,underground?0x845437:0x533937,true)
 if(!underground&&quality)glow(i*step,s*13.9,4.95,6.8,4.4,s>0?0x219ade:0xff3248)
 }
 }
 group.count=count;group.renderOrder=3;scene.add(group)
}
export function blossom(autumn=false){
 const c=document.createElement('canvas');c.width=c.height=256
 const g=c.getContext('2d')!
 let seed=912;const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<470;i++){
 const a=rand()*Math.PI*2,r=105*Math.sqrt(rand()),x=128+Math.sin(a)*r,y=128+Math.cos(a)*r
 for(let k=0;k<25;k++){
 g.fillStyle=(autumn?['#351c09','#793918','#cb7417','#f5bc53','#bc5715']:['#82193b','#b02e5d','#f47598','#ffa8b1','#ffd6cf'])[Math.floor(rand()*5)]
 g.beginPath();g.ellipse(x+rand()*32-16,y+rand()*32-16,1+rand()*2,1.7+rand()*3,rand()*Math.PI,0,Math.PI*2);g.fill()
 }}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 return new T.MeshBasicMaterial({map,color:autumn?0xffe7af:0xa795a9,alphaTest:.42,side:T.DoubleSide})
}
// Local linear HDR panorama. Keep direct sun energy separate from the diffuse sky.
export function daylight(warm:boolean){
 const w=512,h=256,texels=new Uint16Array(w*h*4)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/w,v=y/h,alt=(v-.5)*Math.PI
  const horizon=Math.exp(-Math.abs(alt)*5)
  const roof=.51+.039*Math.cos(47*u)**2+.037*Math.sin(101*u)**2
  const disk=Math.exp(-((u-.28)**2+(v-(warm?.56:.68))**2)*2950)
  const deck=v<.5?.14+.076*Math.sin(u*43)**2:v<roof?.085+.15*Math.cos(89*u)**2:1
  const sky=warm?[1.18,.65,.34]:[.43,.74,1.12]
  for(let i=0;i<3;i++){
   const radiance=sky[i]*deck+horizon*(v>roof?1.22:.16)+disk*[20,16,12][i]
   texels[(y*w+x)*4+i]=T.DataUtils.toHalfFloat(radiance)
  }
  texels[(y*w+x)*4+3]=T.DataUtils.toHalfFloat(1)
 }
 const image=new T.DataTexture(texels,w,h,T.RGBAFormat,T.HalfFloatType)
 image.mapping=T.EquirectangularReflectionMapping;image.needsUpdate=true;return image
}