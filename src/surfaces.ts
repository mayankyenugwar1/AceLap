import * as T from 'three'
function canvas(w:number,h:number){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')!
}
export function pavement(index:number){
 const ctx=canvas(512,512),data=ctx.createImageData(512,512)
 let state=834
 const random=()=>((state=state*16807%2147483647)/2147483647)
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
 const n=4*(y*512+x),rubber=Math.pow(Math.cos(x*Math.PI/128),8)
 const track=Math.pow(Math.abs(Math.sin((x+3*Math.sin(y*.01227))*Math.PI/64)),14)
 const v=66+random()*64-20*track-8*rubber+5*Math.sin(x*.18)-15*Math.pow(Math.abs(x-256)/256,6)
 data.data.set([v,v+2,v+6,255],n)
 }
 ctx.putImageData(data,0,0)
 for(let i=0;i<17;i++){
 ctx.beginPath();let x=random()*512,y=random()*512;ctx.moveTo(x,y)
 for(let j=0;j<15;j++)ctx.lineTo(x+=random()*6-3,y+=random()*8)
 ctx.strokeStyle='#16182133';ctx.stroke()
 }
 const normal=canvas(512,512),rough=canvas(512,512),a=normal.createImageData(512,512),b=rough.createImageData(512,512)
 for(let i=0;i<512*512;i++){
 const x=(i%512)*Math.PI/256,y=(i>>9)*Math.PI/256
 const pool=Math.sin(3*x+Math.cos(9*y)+Math.sin(7*x))+Math.sin(4*y+2*x+Math.sin(6*y))+.46*Math.sin(x*18+y*27)
 const r=index?193+random()*59:Math.min(240,Math.max(50,149+pool*46+random()*45))
 const dx=data.data[4*i]-data.data[((i+1)%262144)*4],dy=data.data[4*i]-data.data[((i+512)%262144)*4]
 a.data.set([128+dx,128+dy,239,255],4*i);b.data.set([255,r,0,255],4*i)
 }
 normal.putImageData(a,0,0);rough.putImageData(b,0,0)
 const normalMap=new T.CanvasTexture(normal.canvas),roughnessMap=new T.CanvasTexture(rough.canvas)
 for(const t of [normalMap,roughnessMap]){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4}
 const map=new T.CanvasTexture(ctx.canvas);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return new T.MeshStandardMaterial({map,normalMap,normalScale:new T.Vector2(.39,.39),roughnessMap,color:index===0?0x858c99:0xcbd1d6,roughness:1,metalness:0,side:T.DoubleSide})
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
 const m=new T.Mesh(new T.PlaneGeometry(width,width/6.4),new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false}))
 map.anisotropy=4
 m.material.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',T.ShaderChunk.map_fragment.replace('vMapUv','(gl_FrontFacing?vMapUv:vec2(1.-vMapUv.x,vMapUv.y))'))
 }
 m.position.copy(p);m.rotation.y=a+Math.PI;m.layers.enable(1);scene.add(m)
}
