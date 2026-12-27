import * as T from 'three'

export function finishLabel(rank:number){
 const suffix=rank>=11&&rank<=13?'TH':(['TH','ST','ND','RD'][rank%10]??'TH')
 return {
  place:rank+suffix+' PLACE',
  headline:rank+suffix+' PLACE'+(rank===1?' — VICTORY':''),
  color:['','#ffcf64','#d5dfed','#e29967'][rank]??'#ffffff'
 }
}

// One independent photograph. Never resize the HUD, change the selected
// gameplay camera, or render again to produce a download.
export function photograph(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera){
 const size=renderer.getSize(new T.Vector2()),ratio=renderer.getPixelRatio()
 const frame=document.createElement('canvas')
 frame.id='finishPhoto'
 const ctx=frame.getContext('2d',{alpha:false})!
 const max=renderer.capabilities.maxTextureSize
 const width=Math.min(max,Math.max(1920,Math.min(3200,Math.round(size.x*ratio))))
 const height=Math.round(width/camera.aspect)
 try{
  renderer.setDrawingBufferSize(width,height,1)
  renderer.setViewport(0,0,width,height)
  renderer.shadowMap.needsUpdate=true
  camera.updateProjectionMatrix()
  renderer.render(scene,camera)
  frame.width=width;frame.height=height
  ctx.drawImage(renderer.domElement,0,0)
 }finally{
  renderer.setDrawingBufferSize(size.x,size.y,ratio)
  renderer.setViewport(0,0,size.x,size.y)
 }
 return frame
}

export function savePhoto(frame:HTMLCanvasElement,car:string,rank:number){
 frame.toBlob(blob=>{
  if(!blob)return
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download='AceLap-'+car.replace(/[^a-z0-9]+/gi,'-')+'-P'+rank+'.png'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 },'image/png')
}
