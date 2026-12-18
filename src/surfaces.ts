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
 const v=99+random()*43-14*rubber+6*Math.sin(x*.18)
 data.data.set([v,v+2,v+6,255],n)
 }
 ctx.putImageData(data,0,0)
 for(let i=0;i<17;i++){
 ctx.beginPath();let x=random()*512,y=random()*512;ctx.moveTo(x,y)
 for(let j=0;j<15;j++)ctx.lineTo(x+=random()*6-3,y+=random()*8)
 ctx.strokeStyle='#16182133';ctx.stroke()
 }
 const map=new T.CanvasTexture(ctx.canvas);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return new T.MeshStandardMaterial({map,color:index===0?0x8892b2:0xbcc0c6,roughness:index===0?.64:.97,metalness:0,side:T.DoubleSide})
}
export function sky(scene:T.Scene,index:number){
 const ctx=canvas(1024,512),gradient=ctx.createLinearGradient(0,0,0,512)
 const colors=[['#02051b','#32185d','#df4986'],['#175585','#7caecc','#ffcc93'],['#174878','#75aed1','#e8f7ff']][index]
 gradient.addColorStop(0,colors[0]);gradient.addColorStop(.39,colors[1]);gradient.addColorStop(.51,colors[2])
 ctx.fillStyle=gradient;ctx.fillRect(0,0,1024,512)
 for(let i=0;i<180;i++){
 const x=(i*317)%1024,y=100+(i*27)%142
 ctx.fillStyle=index?'#fff6de12':'#ceeaffc0'
 ctx.beginPath();ctx.ellipse(x,y,index?6+22*Math.sin(i)**2:.7,index?1.6:.7,0,0,Math.PI*2);ctx.fill()
 }
 const sun=ctx.createRadialGradient(286,226,3,286,226,58)
 sun.addColorStop(0,'#fffde6');sun.addColorStop(.08,'#fff6df');sun.addColorStop(.1,'#ffdfa3a3');sun.addColorStop(1,'#ffffff00')
 ctx.fillStyle=sun;ctx.fillRect(0,0,1024,512)
 const map=new T.CanvasTexture(ctx.canvas);map.colorSpace=T.SRGBColorSpace
 const dome=new T.Mesh(new T.SphereGeometry(740,48,32),new T.MeshBasicMaterial({map,side:T.BackSide,fog:false,toneMapped:false,depthWrite:false}))
 dome.renderOrder=-5;dome.onBeforeRender=(_,__,camera)=>{dome.position.copy(camera.position)}
 scene.add(dome)
}
export function banner(scene:T.Scene,p:T.Vector3,a:number,label:string,width:number,highlight:string){
 const ctx=canvas(512,80)
 ctx.fillStyle='#091320';ctx.fillRect(0,0,512,80)
 ctx.fillStyle=highlight;ctx.fillRect(0,72,512,8);ctx.font='italic 900 54px Arial';ctx.textAlign='center';ctx.fillText(label,256,58)
 const map=new T.CanvasTexture(ctx.canvas);map.colorSpace=T.SRGBColorSpace
 const m=new T.Mesh(new T.PlaneGeometry(width,width/6.4),new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false}))
 m.position.copy(p);m.rotation.y=a+Math.PI;scene.add(m)
}
