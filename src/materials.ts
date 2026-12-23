import * as T from 'three'
const sources={
 twill:[new URL('../assets/textures/twill-n.png',import.meta.url).href,new URL('../assets/textures/twill-orm.png',import.meta.url).href],
 hide:[new URL('../assets/textures/hide-n.png',import.meta.url).href,new URL('../assets/textures/hide-orm.png',import.meta.url).href],
 rubber:[new URL('../assets/textures/rubber-n.png',import.meta.url).href,new URL('../assets/textures/rubber-orm.png',import.meta.url).href],
 alloy:[new URL('../assets/textures/alloy-n.png',import.meta.url).href,new URL('../assets/textures/alloy-orm.png',import.meta.url).href],
 road:[new URL('../assets/textures/road-n.png',import.meta.url).href,new URL('../assets/textures/road-orm.png',import.meta.url).href],
 cement:[new URL('../assets/textures/cement-n.png',import.meta.url).href,new URL('../assets/textures/cement-orm.png',import.meta.url).href],
 brick:[new URL('../assets/textures/brick-n.png',import.meta.url).href,new URL('../assets/textures/brick-orm.png',import.meta.url).href],
 stone:[new URL('../assets/textures/stone-n.png',import.meta.url).href,new URL('../assets/textures/stone-orm.png',import.meta.url).href],
}
type Surface=keyof typeof sources
const pool=new Map<string,T.Texture>()
function shared(url:string,x=1,y=1,color=false){
 const key=url+'@'+x+','+y
 let tex=pool.get(key)
 if(!tex){
  tex=new T.TextureLoader().load(url)
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(x,y)
  tex.userData.shared=true;tex.anisotropy=4
  if(color)tex.colorSpace=T.SRGBColorSpace
  pool.set(key,tex)
 }
 return tex
}
export function art(){return shared(new URL('../assets/textures/motorsport.png',import.meta.url).href,1,1,true)}
export function prism(){return shared(new URL('../assets/textures/prism.png',import.meta.url).href,1,1)}
export function optics(front:boolean){
 const t=shared(new URL('../assets/textures/motorsport.png',import.meta.url).href,1,front?.116:.115,true)
 t.wrapT=T.ClampToEdgeWrapping;t.offset.y=front?.129:.005
 return t
}
export function roadProperties(){return shared(sources.road[1],4,4)}
export function normal(name:Surface,x:number,y:number){
 return shared(sources[name][0],x,y)
}
export function detail(m:T.MeshStandardMaterial,name:Surface,x:number,y:number,strength:number){
 m.normalMap=normal(name,x,y);m.normalScale.set(strength,strength)
 m.roughnessMap=m.aoMap=shared(sources[name][1],x,y)
 m.aoMapIntensity=.64;m.roughness=1
 if(name==='hide'||name==='rubber'||name==='twill')m.metalness=0
 if(name==='alloy'){m.metalnessMap=m.aoMap;m.metalness=.93}
 return m
}
// GIMP-filtered height tones, cropped once per surface for seamless tiling.
export function pigment(name:Surface,x=1,y=1){
 const key='tone/'+name+x+','+y
 let tex=pool.get(key)
 if(tex)return tex
 const c=document.createElement('canvas');c.width=c.height=256
 const ctx=c.getContext('2d')!
 ctx.fillStyle='#ddd';ctx.fillRect(0,0,256,256)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.userData.shared=true
 t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(x,y);t.anisotropy=4
 const tile=Object.keys(sources).indexOf(name)
 const paint=()=>{
  ctx.drawImage(source!,tile%4*256,(tile>>2)*256,256,256,0,0,256,256)
  ctx.fillStyle=name==='twill'?'#ffffff55':name==='brick'?'#ebbea552':'#ffffff8f'
  ctx.fillRect(0,0,256,256);t.needsUpdate=true
 }
 if(!source){source=new Image();source.src=new URL('../assets/textures/surface-tone.png',import.meta.url).href}
 if(source.complete&&source.naturalWidth)paint();else source.addEventListener('load',paint,{once:true})
 pool.set(key,t);return t
}
let source:HTMLImageElement

export function asphaltScan(){return {
 map:shared(new URL('../assets/textures/asphalt_02_diff_1k.jpg',import.meta.url).href,4,4,true),
 normalMap:shared(new URL('../assets/textures/asphalt_02_nor_gl_1k.jpg',import.meta.url).href,4,4),
 roughnessMap:shared(new URL('../assets/textures/asphalt_02_rough_1k.jpg',import.meta.url).href,4,4)
}}

export function rockScan(){return {
 map:shared(new URL('../assets/textures/rock_face_03_diff_1k.jpg',import.meta.url).href,3,4,true),
 normalMap:shared(new URL('../assets/textures/rock_face_03_nor_gl_1k.jpg',import.meta.url).href,3,4),
 roughnessMap:shared(new URL('../assets/textures/rock_face_03_rough_1k.jpg',import.meta.url).href,3,4)
}}
