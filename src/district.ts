import {detail,normal} from './materials.ts'
import * as T from 'three'

// Each district uses a consistent palette, bay rhythm and mix of tenants.
export function frontage(kind:number){
 const c=document.createElement('canvas'),shop=kind>=12
 c.width=512;c.height=shop?256:1024
 const g=c.getContext('2d')!
 let seed=15111*kind
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 const rect=(col:string,x:number,y:number,w:number,h:number)=>{g.fillStyle=col;g.fillRect(x,y,w,h)}
 const k=kind%4,accent=['#ff9165','#6bdfff','#ffd291','#b7d8ed'][k]
 const grad=g.createLinearGradient(0,0,512,c.height)
 grad.addColorStop(0,'#070c1d');grad.addColorStop(.48,['#303649','#183f58','#62454d','#292e65'][k]);grad.addColorStop(1,'#070d20')
 g.fillStyle=grad;g.fillRect(0,0,512,c.height)
 if(shop){
 rect('#101526',0,0,512,54);rect(accent,0,52,512,4)
 g.font='italic 900 32px Arial';g.textAlign='center';g.fillStyle=accent
 for(let i=0;i<8;i++){
 const x=64*i
 rect('#121829',x,54,5,202);rect('#ffe5b8',x+7,64,54,5)
 for(let j=0;j<3;j++){
 rect('#0c1325',x+7,109+j*33,58,6)
 for(let b=0;b<7;b++)rect(rnd()<.5?accent+'88':'#fff5cc66',x+9+b*7,94+33*j+rnd()*6,4,14)
 }
 rect('#070b19',x,200,64,56);rect(accent+'66',x+5,203,58,4)
 }
 // Recessed shop doors, transom glass and independent poster layouts.
 const door=[66,321,193,386][k]
 rect('#11151d',door,70,61,186);rect('#54636b',door+4,75,53,170)
 rect('#182635',door+7,78,47,135);rect('#ced4c9',door+44,147,3,32)
 for(let i=0;i<5;i++){
  const x=(k*71+i*95)%476
  if(x>door-32&&x<door+58)continue
  rect('#111a24',x,112,34,55);rect(i%2?accent:'#e5cfa5',x+2,114,30,50)
  rect('#263440',x+5,119,24,15)
  for(let j=0;j<4;j++)rect('#263440',x+6,138+5*j,12+rnd()*10,2)
 }
 for(let i=0;i<16;i++)rect('#e3efff12',rnd()*512,56,6+rnd()*29,144)
 }else{
 const dx=[32,16,64,32][k],dy=[40,32,56,24][k]
 for(let y=0;y<1024;y+=dy){
 const lit=rnd()>.46,light=rnd()>.52?'#ffdab1':'#b7e7ff'
 rect('#070e1d',0,y,512,k===2?10:3)
 for(let x=0;x<512;x+=dx){
 rect('#091629',x,y,2,dy)
 if(rnd()<(lit?.66:.09)){
 g.globalAlpha=.16+.73*rnd();rect(light,x+3,y+5,dx-5,dy*.47)
 rect('#161632',x+4,y+dy*.38,dx*rnd(),dy*.17)
 g.globalAlpha=1
 }}
 if(k===3&&y%(dy*8)===0)rect(accent,0,y,512,3)
 }
 if(k===1||k===0)for(let x=0;x<512;x+=128)rect(accent+'99',x,0,3,1024)
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 if(shop){
  const m=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.52,roughness:.49})
  m.normalMap=normal('brick',2,1);m.normalScale.set(.085,.085)
  return m
 }
 return new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.74,metalness:.53,roughness:.27})
}

export function infrastructure(type:number){
 if(type===9)return new T.CylinderGeometry(.48,.5,1,24)
 if(type===11)return new T.CylinderGeometry(.35,.56,1,6)
 if(type===16)return new T.PlaneGeometry(1,1)
 if(type===17)return new T.CylinderGeometry(.45,.5,1,7)
 if(type===18)return new T.TorusGeometry(.43,.072,8,24)
 if(type===19){
 const g=new T.PlaneGeometry(1,1,14,3)
 const p=g.attributes.position
 for(let i=0;i<p.count;i++){
 const x=p.getX(i),y=p.getY(i)
 p.setXYZ(i,x,.25-x*x*1.6-.3*Math.abs(y),y*(1-3*x*x))
 }
 g.computeVertexNormals();return g
 }
 return new T.BoxGeometry()
}

export function concrete(){
 const c=document.createElement('canvas');c.width=c.height=256
 const g=c.getContext('2d')!
 for(let i=0;i<256;i++){
 const v=102+Math.floor(16*Math.sin(i*17)**2);g.fillStyle='rgb('+v+','+(v+3)+','+(v+13)+')';g.fillRect(i,0,1,256)
 }
 for(let y=0;y<256;y+=64){
 g.fillStyle='#131a24';g.fillRect(0,y,256,2)
 for(const x of [15,238])g.fillRect(x,y+10,4,4)
 }
 const wash=g.createLinearGradient(0,0,0,256)
 wash.addColorStop(0,'#080f1e88');wash.addColorStop(.33,'#ffdfb641');wash.addColorStop(.82,'#efbc8222');wash.addColorStop(1,'#080e14ae')
 g.fillStyle=wash;g.fillRect(0,0,256,256)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return detail(new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffdfc0,emissiveIntensity:.13}),'cement',2,3,.37)
}
// Each venue owns a disjoint set of trading names. A fresh cursor makes repeat visits deterministic.
const districts=[
 ['Ember|Midnight|Oakline|Flux|Rook|Westway|Kite|Velvet|Coral|Juniper|Blink|Fable|Sable|Iris|Karma|Arcade','Coffee|Diner|Pharmacy|Electronics|Records|Cycles|Kitchen|Cinema|Bakery|Books'],
 ['Coyote|Dustwind|Mesa|Red Rock|Canyon|Sundial|Copper Trail|Arroyo','Motors|Fuel|Lodge|Repairs|Grill|Outfitters'],
 ['Fircrest|Snowcap|Alder|Highbank|Pinefall|Glacier|Larch|Timberline','Lodge|Ski Hire|Trails|Roasters|Guides|Chalet'],
 ['Anvil|Forge|Rivet|Kiln|Mercer|Oxide|Brass|Furnace|Atlas|Railhead|Slate|Hearth|Truss|Ashworth|Crucible|Dray','Steel|Freight|Machine Co|Foundry|Logistics|Tooling|Castings|Supply|Hydraulics|Welding|Machinery|Alloys'],
 ['Tidepool|Laguna|Saltwater|Mistral|Azure|Pelican|Palm Bay|Dune|Sea Glass|Sunray|Cove|Isla','Hotel|Surf Club|Gelato|Terrace|Marine|Seafood|Sails|Villas'],
 ['Pole Star|Crown|Parallax|Vertex|Camber|Octave|Ion|Radial|Dovetail|Hawkeye|Ardent|Bluefin','Racing|Engineering|Dynamics|Suspension|Tyres|Carbon'],
 ['Prism|Opal|Daybreak|Meridian|Quill|Lumen|Oriel|Marble|Halo|Wren|Vista|Aster|Muse|Forma|Elan|Luxe','Gallery|Atelier|Design|Optics|Hotel|Studio|Interiors|Plaza|Watch Co|Boutique|House|Lighting|Fabrics'],
 ['Ignition|Flashpoint|Rocket|Overdrive|Nitrix|Offset|Clutch|Top End','Exhausts|Performance|Drag Team|Speed Shop|Fabrication|Auto Parts'],
 ['True Line|Pilot|Vectorial|Balance|Axiom|Aeroform|Metric|Roadlab','Testing|Prototypes|Research|Telemetry|Aero|Instruments']
]
const registered=new Set<string>()
const tenants=districts.map(([a,b])=>{
 const first=a.split('|'),last=b.split('|')
 return Array.from({length:first.length*last.length},(_,i)=>{
  const name=first[i%first.length]+' '+last[(i%first.length+Math.floor(i/first.length))%last.length]
  if(registered.has(name))throw Error('Duplicate business '+name)
  registered.add(name);return name
 })
})
export function retail(scene:T.Scene,site:number){
 const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=site===0||site===3||site===6?4096:2048
 const ctx=canvas.getContext('2d')!,xyz:number[]=[],uv:number[]=[],indices:number[]=[]
 let count=0
 function sign(p:T.Vector3,a:number,w:number,h:number){

  const row=site===3||site===6?80:96
  const capacity=Math.min(tenants[site].length,4*Math.floor(canvas.height/row))
  const i=count++%capacity,title=tenants[site][i]
  const x=i%4*512,y=Math.floor(i/4)*row,k=(i*7+site)%5
  const hue=([344,23,153,32,184,217,256,5,200][site]+(i*47)%99)%360
  const ink=k===1||k===4?'#121d2b':'#fff8e7',accent='hsl('+hue+' 84% 68%)'
  if(count<=capacity){
  ctx.save();ctx.translate(x,y);ctx.scale(1,row/96)
  ctx.fillStyle=k===1?'#fff2d5':k===4?accent:'hsl('+hue+' 55% '+(k===0?17:29)+'%)'
  ctx.fillRect(0,0,512,96)
  const sheen=ctx.createLinearGradient(0,0,0,96)
  sheen.addColorStop(0,'#0007');sheen.addColorStop(.2,'#ffffff14');sheen.addColorStop(1,'#0004')
  ctx.fillStyle=sheen;ctx.fillRect(0,0,512,96)
  ctx.fillStyle='#ffffff52'
  for(const px of [7,505])for(const py of [6,89])ctx.fillRect(px,py,3,3)
  ctx.fillStyle=k===4?ink:accent
  ctx.fillRect(8,k===2?8:85,496,4)
  ctx.beginPath()
  const sides=3+i%6
  for(let j=0;j<sides;j++){const t=j*Math.PI*2/sides+i*.37;ctx.lineTo(45+30*Math.cos(t),47+30*Math.sin(t))}
  ctx.closePath();ctx.fill()
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillStyle=k===4?'white':'#142130';ctx.font='900 27px Arial';ctx.fillText(title[0],45,49)
  ctx.fillStyle=ink;ctx.font=['900 49px Arial','bold 54px Georgia','italic 900 50px Arial','48px Impact','bold 47px Verdana'][k]
  ctx.fillText(k===1||k===4?title:title.toUpperCase(),289,49,407);ctx.restore()
  }
  const n=xyz.length/3
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
   const dx=(.5-u)*w
   xyz.push(p.x+Math.cos(a)*dx,p.y+(v-.5)*h,p.z-Math.sin(a)*dx)
   uv.push((x+2+508*u)/canvas.width,1-(y+2+(row-4)*(1-v))/canvas.height)
  }
  indices.push(n,n+1,n+2,n,n+2,n+3)
 }
 function finish(){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const m=new T.Mesh(g,new T.MeshBasicMaterial({map,toneMapped:false}));m.name='Businesses '+count;m.layers.enable(1);scene.add(m)
 }
 return {sign,finish}
}
