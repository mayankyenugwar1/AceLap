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
 g.fillText(['NIGHT  /  MARKET','VECTOR    LAB','PIER   07    CAFE','AURORA    STUDIO'][k],256,39)
 for(let i=0;i<8;i++){
 const x=64*i
 rect('#121829',x,54,5,202);rect('#ffe5b8',x+7,64,54,5)
 for(let j=0;j<3;j++){
 rect('#0c1325',x+7,109+j*33,58,6)
 for(let b=0;b<7;b++)rect(rnd()<.5?accent+'88':'#fff5cc66',x+9+b*7,94+33*j+rnd()*6,4,14)
 }
 rect('#070b19',x,200,64,56);rect(accent+'66',x+5,203,58,4)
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
 if(shop)return new T.MeshBasicMaterial({map})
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
 return new T.MeshStandardMaterial({map,roughness:.83,emissiveMap:map,emissive:0xffdfc0,emissiveIntensity:.26})
}