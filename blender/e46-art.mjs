import {png} from './png.mjs'
// Two orthographic projections. Red is paint, green the cobalt film, blue the keyline.
png('assets/textures/e46-master.png',4096,2048,(i,j)=>{
 const z=i/4096*4.8-2.4, t=(j%1024)/1024
 let d
 if(j<1024){
  const y=1.55-1.6*t
  const f=Math.min(Math.hypot(z-1.372,Math.max(y-.365,0)),Math.hypot(z+1.394,Math.max(y-.365,0)))-.506
  const q=Math.max(y,.255)
  const a=-.56+1.83*(.927-q)-.16*Math.exp(-Math.pow((q-.23)*13,2))
  const b=-1.15+1.52*(.927-y)
  const c=-.49+3.12*(.94-Math.max(y,.41))-.09*Math.exp(-Math.pow((y-.41)*17,2))
  d=Math.min(f,z+1.1-1.65*(y-.89),Math.max((z-a)*.5,(b-z)*.56),Math.max((c-z)*.31,z-1.53, y-.931+.025*z))
  if(y>.98)d=1
 }else{
  const x=t*1.2
  d=z<-.95?.49-x:z>.76?x-.448+.09*(z-1):x-.30
 }
 return Math.abs(d)<.007?[0,0,255]:d<0?[0,255,0]:[255,0,0]
})
