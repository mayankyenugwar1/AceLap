import * as T from 'three'

export function towerSkin(){
 const c=document.createElement('canvas');c.width=384;c.height=1536
 const g=c.getContext('2d')!
 g.fillStyle='#080e1d';g.fillRect(0,0,384,1536)
 let seed=17
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let y=0;y<1536;y+=36){
 g.fillStyle='#243044';g.fillRect(0,y,384,2)
 const light=rand()>.66?'#ffce99':'#b4e5ff'
 for(let x=0;x<384;x+=24){
 g.fillStyle=rand()<.58?'#192339':light
 g.globalAlpha=.16+.78*rand()
 g.fillRect(x+2,y+6,20,21);g.fillStyle='#131928';g.fillRect(x+3,y+11,18,2)
 g.fillRect(x+7,y+18,7,10)
 g.globalAlpha=1
 }}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return new T.MeshBasicMaterial({map})
}
export function terrainShape(type:number){
 if(type===6){
 const g=new T.CylinderGeometry(.84,1,1,13,8)
 const p=g.attributes.position
 for(let i=0;i<p.count;i++){
 const x=p.getX(i),z=p.getZ(i),y=p.getY(i)
 const variation=.87+.096*Math.sin(6*x+z)+.066*Math.sin(13*y+8*z)
 p.setXYZ(i,x*variation,y+.065*Math.sin(4*x+z*4),z*variation)
 }
 g.computeVertexNormals();return g
 }
 const g=new T.ConeGeometry(1,1,11,12)
 const p=g.attributes.position
 for(let i=0;i<p.count;i++){
 const y=p.getY(i),r=(i%24<12?.74:1.07)*(.93+.15*Math.cos(i%12*9.7))
 p.setXYZ(i,r*p.getX(i),y-.035*Math.cos(i%12*7),r*p.getZ(i))
 }
 g.computeVertexNormals();return g
}
