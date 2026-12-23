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
 // Eroded shoulders, offset crown and shallow seams. All cuts share a single mesh.
 const g=new T.CylinderGeometry(.54,1,1,19,13),p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),y=p.getY(i),t=y+.5
  const theta=Math.atan2(z,x)
  const shelf=.043*Math.sin(37*y+z*1.5)+.025*Math.cos(63*y+x*2)
  const r=.92+.08*Math.sin(theta*5)+.095*Math.cos(theta*3+t*2)+shelf-.15*t**9
  p.setXYZ(i,x*r+.14*t,y+t*(.088*Math.sin(x*5+z*2)+.04*Math.sin(z*11)),z*r-.075*t)
 }
 g.computeVertexNormals();return g
 }
 // Ragged downward-facing boughs, welded angular seam.
 const g=new T.ConeGeometry(1,1,13,16),p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const y=p.getY(i),j=i%14%13,k=Math.round((.5-y)*16)
  const spread=(k%2?.99:.62)*(.91+.19*Math.sin(j*9.71+k*1.77))
  p.setXYZ(i,spread*p.getX(i),y-(k%2?.059+.029*Math.cos(j*4+k):0),spread*p.getZ(i))
 }
 g.computeVertexNormals();return g
}