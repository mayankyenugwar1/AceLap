import * as T from 'three'

export function photoTools(canvas:HTMLCanvasElement,renderer:T.WebGLRenderer){
 const bar=document.createElement('div')
 bar.style.cssText='position:fixed;bottom:3%;left:5%;width:90%;padding:12px;color:white;background:#09111ee6;border-top:2px solid #19deed;z-index:15;font:600 clamp(10px,1vw,17px)/1.7 Arial;text-align:center;pointer-events:none'
 bar.hidden=true;document.body.append(bar)
 const filters=['none','saturate(.72) contrast(1.13)','sepia(.32) saturate(1.3)','grayscale(1) contrast(1.2)']
 const pan=new T.Vector3()
 let fov=40,ev=0,filter=0,blur=0,capture=false,base=1
 const shade=document.createElement('div')
 shade.style.cssText='position:fixed;inset:0;pointer-events:none;mask-image:radial-gradient(ellipse,transparent 30%,black 80%)'
 canvas.after(shade)
 function refresh(){
  bar.innerHTML='PHOTO &nbsp; / &nbsp; Arrows orbit · W/S zoom · A/D pan · R/F rise · I/K travel · [ ] FOV '+fov+'° · +/− EV '+ev.toFixed(1)+'<br>C Filter '+['Natural','Steel','Amber','Mono'][filter]+' · B Focus '+blur+' · H Hide controls · Enter Save image · Esc Exit'
  renderer.toneMappingExposure=base*2**ev
  canvas.style.filter=filters[filter]
  shade.style.backdropFilter=blur?'blur('+blur+'px)':'none'
 }
 return {
  open(){base=renderer.toneMappingExposure;bar.hidden=false;pan.setScalar(0);ev=filter=blur=0;fov=40;refresh()},
  close(){bar.hidden=true;renderer.toneMappingExposure=base;canvas.style.filter=shade.style.backdropFilter='';capture=false},
  key(k:string){
   if(k==='KeyH')bar.hidden=!bar.hidden
   if(k==='KeyC')filter=(filter+1)%filters.length
   if(k==='KeyB')blur=(blur+1)%5
   if(k==='Enter')capture=true
   fov=T.MathUtils.clamp(fov+5*(+(k==='BracketRight')-+(k==='BracketLeft')),15,95)
   ev=T.MathUtils.clamp(ev+.25*(+(k==='Equal')-+(k==='Minus')),-2,2)
   refresh()
  },
  move(camera:T.PerspectiveCamera,target:T.Vector3,angle:number,dt:number,down:(k:string)=>number){
   const dx=down('KeyD')-down('KeyA'),dz=down('KeyI')-down('KeyK')
   pan.x+=dt*6*(Math.cos(angle)*dx-Math.sin(angle)*dz)
   pan.z-=dt*6*(Math.sin(angle)*dx+Math.cos(angle)*dz)
   pan.y+=dt*5*(down('KeyR')-down('KeyF'))
   pan.y=Math.max(.12+target.y-camera.position.y,pan.y)
   camera.position.add(pan);camera.lookAt(target.x+pan.x,target.y+.66+pan.y,target.z+pan.z);camera.fov=fov
  },
  afterRender(){
   if(!capture)return
   capture=false
   const out=document.createElement('canvas'),w=out.width=canvas.width,h=out.height=canvas.height
   const ctx=out.getContext('2d')!
   ctx.filter=filters[filter];ctx.drawImage(canvas,0,0)
   if(blur){
    const layer=document.createElement('canvas');layer.width=w;layer.height=h
    const m=layer.getContext('2d')!
    m.filter='blur('+blur*w/canvas.clientWidth+'px)';m.drawImage(out,0,0);m.filter='none'
    m.scale(w,h);m.globalCompositeOperation='destination-in'
    const mask=m.createRadialGradient(.5,.5,.21,.5,.5,.57)
    mask.addColorStop(0,'transparent');mask.addColorStop(1,'black');m.fillStyle=mask;m.fillRect(0,0,1,1)
    ctx.filter='none';ctx.drawImage(layer,0,0)
   }
   const a=document.createElement('a');a.download='AceLap-'+Date.now()+'.png';a.href=out.toDataURL();a.click()
  }
 }
}
