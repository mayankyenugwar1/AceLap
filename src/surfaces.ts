import {asphaltScan} from './materials.ts'
import * as T from 'three'
function canvas(w:number,h:number){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')!
}
export function pavement(index:number){
 return new T.MeshStandardMaterial({...asphaltScan(),normalScale:new T.Vector2(.37,.37),color:index===0?0xbac0ca:0xe6e3df,roughness:1,metalness:0,side:T.DoubleSide})
}
export function sky(scene:T.Scene,index:number){
 const ctx=canvas(1024,512),gradient=ctx.createLinearGradient(0,0,0,512)
 const colors=[['#02051b','#162e4b','#8394ac'],['#175585','#7caecc','#ffcc93'],['#174878','#75aed1','#e8f7ff'],['#644f52','#f1a657','#ffefb4']][index]
 gradient.addColorStop(0,colors[0]);gradient.addColorStop(.39,colors[1]);gradient.addColorStop(.51,colors[2])
 ctx.fillStyle=gradient;ctx.fillRect(0,0,1024,512)
 for(let i=0;i<180;i++){
 const x=(i*317)%1024,y=100+(i*27)%142
 ctx.fillStyle=index?'#fff6de12':'#ceeaffc0'
 ctx.beginPath();ctx.ellipse(x,y,index?6+22*Math.sin(i)**2:.7,index?1.6:.7,0,0,Math.PI*2);ctx.fill()
 }
 if(index!==0){
  for(let i=0;i<72;i++){
   const x=(i*239)%1024,y=153+i%8*11+13*Math.sin(i)
   const w=25+50*Math.cos(i*14)**2,h=3+8*Math.sin(i*8)**2
   ctx.save();ctx.translate(x,y);ctx.scale(w,h)
   const cloud=ctx.createRadialGradient(0,0,0,0,0,1)
   cloud.addColorStop(0,'#fff9ec4a');cloud.addColorStop(.63,'#fff9ec20');cloud.addColorStop(1,'#fff9ec00')
   ctx.fillStyle=cloud;ctx.fillRect(-1,-1,2,2);ctx.restore()
  }
 }
 if(index===3){
 const halo=ctx.createRadialGradient(286,226,0,286,226,175)
 halo.addColorStop(0,'#ffffed');halo.addColorStop(.24,'#fff086db');halo.addColorStop(1,'#ffc25100')
 ctx.fillStyle=halo;ctx.fillRect(0,0,1024,512)
 }
 const sun=ctx.createRadialGradient(286,226,3,286,226,58)
 sun.addColorStop(0,'#fffde6');sun.addColorStop(.08,'#fff6df');sun.addColorStop(.1,'#ffdfa3a3');sun.addColorStop(1,'#ffffff00')
 ctx.fillStyle=index?sun:"transparent";ctx.fillRect(0,0,1024,512)
 const map=new T.CanvasTexture(ctx.canvas);map.colorSpace=T.SRGBColorSpace
 const dome=new T.Mesh(new T.SphereGeometry(740,48,32),new T.MeshBasicMaterial({map,side:T.BackSide,fog:false,toneMapped:false,depthWrite:false}))
 dome.renderOrder=-5;dome.onBeforeRender=(_,__,camera)=>{dome.position.copy(camera.position)}
 dome.layers.enable(1);scene.add(dome)
}
export function banner(scene:T.Scene,p:T.Vector3,a:number,label:string,width:number,highlight:string){
 const ctx=canvas(512,80)
 ctx.fillStyle='#091320';ctx.fillRect(0,0,512,80)
 ctx.fillStyle=highlight;ctx.fillRect(0,72,512,8);ctx.font='italic 900 54px Arial';ctx.textAlign='center';ctx.fillText(label,256,58,478)
 const map=new T.CanvasTexture(ctx.canvas);map.colorSpace=T.SRGBColorSpace
 const m=new T.Mesh(new T.PlaneGeometry(width,width/6.4),new T.MeshBasicMaterial({map,side:T.FrontSide,toneMapped:false}))
 map.anisotropy=4
 m.material.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',T.ShaderChunk.map_fragment.replace('vMapUv','(gl_FrontFacing?vMapUv:vec2(1.-vMapUv.x,vMapUv.y))'))
 }
 m.position.copy(p);m.rotation.y=a+Math.PI;m.layers.enable(1);scene.add(m)
}
