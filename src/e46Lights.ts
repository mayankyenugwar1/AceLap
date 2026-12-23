import * as T from 'three'

// Local E46 rear coordinates, with a separate clear cap and deck-lid insert.
export function e46Lenses(body:T.Object3D){
 const outer=[[.599,.619],[.665,.754],[.878,.769],[.902,.699],[.906,.641],[.892,.626]]
 const upper=[[.672,.766],[.716,.859],[.817,.853],[.844,.843],[.874,.781]]
 const inner=[[.443,.626],[.474,.707],[.629,.706],[.59,.619],[.461,.619]]
 const reverse=[[.48,.717],[.502,.761],[.649,.756],[.632,.716]]
 function lens(name:string,parts:number[][][],depth:number){
  const mesh=body.getObjectByName(name) as T.Mesh
  const g=new T.BufferGeometry(),positions:number[]=[],uv:number[]=[],index:number[]=[]
  for(const side of [-1,1])for(const points of parts){
   const first=positions.length/3
   for(const [x,y] of points){
    positions.push(side*x,y,-2.29+.044*x*x-depth)
    uv.push((x-.59)/.32,(y-.615)/.16)
   }
   for(let i=2;i<points.length;i++)index.push(first,first+i-1,first+i)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index);g.computeVertexNormals()
  mesh.geometry.dispose();mesh.geometry=g
 }
 lens('StopLamp',[outer],.009)
 lens('Ruby',[inner],.009)
 lens('ReverseLamp',[reverse,upper],.01)
}
let cells:T.CanvasTexture
export function e46Finish(name:string,m:T.MeshStandardMaterial){
 if(name==='StopLamp'){
  if(!cells){
   const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256
   const c=canvas.getContext('2d')!
   c.fillStyle='#390006';c.fillRect(0,0,512,256)
   for(let i=0;i<9;i++)for(let j=0;j<5;j++){
    const x=30+i*56,y=29+j*49
    const lens=c.createRadialGradient(x,y,3,x,y,31)
    lens.addColorStop(0,'#fff0cb');lens.addColorStop(.37,'#ff8751')
    lens.addColorStop(.72,'#d62919');lens.addColorStop(1,'#6d050b')
    c.fillStyle=lens;c.fillRect(x-26,y-22,52,44)
   }
   cells=new T.CanvasTexture(canvas);cells.colorSpace=T.SRGBColorSpace;cells.userData.shared=true
  }
  m.color.setHex(0x93000b);m.emissive.setHex(0xff431a)
  m.map=m.emissiveMap=cells;m.roughness=.19;m.metalness=.12
 }else if(name==='Ruby'){
  m.color.setHex(0x65060b);m.roughness=.18;m.metalness=.23;m.emissive.setHex(0x240000)
 }else if(name==='ReverseLamp'){
  m.color.setHex(0xb8b9b7);m.metalness=.44;m.roughness=.27
  m.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',
    '#include <color_fragment>\n diffuseColor.rgb*=.74+.13*cos(vViewPosition.y*560.)+.12*cos(vViewPosition.x*380.);')
  }
 }
}
