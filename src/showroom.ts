import * as T from 'three'
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
import {concrete} from './district.ts'
import {box,mesh} from './models.ts'

// Bake a skyline into the panoramic glass, with a separate foreground steel frame.
function skyline(){
 const c=document.createElement('canvas');c.width=4096;c.height=768
 const g=c.getContext('2d')!
 let seed=181
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 const sky=g.createLinearGradient(0,0,0,740)
 sky.addColorStop(0,'#050917');sky.addColorStop(.5,'#274163');sky.addColorStop(1,'#86627b')
 g.fillStyle=sky;g.fillRect(0,0,4096,768)
 for(let layer=0;layer<3;layer++){
 for(let x=0;x<4096;){
 const w=25+Math.floor(random()*90),y=120+random()*420+layer*38
 g.fillStyle=['#1c2d47','#101d31','#080f1f'][layer]
 g.fillRect(x,y,w,768-y)
 g.fillRect(x+w*.21,y-14,w*.56,14)
 g.fillStyle=random()<.5?'#e9486d':'#91ebff';g.fillRect(x,y,w,2)
 for(let row=y+8;row<768;row+=9){
 for(let col=x+3;col<x+w-5;col+=7){
 if(random()<.51)continue
 g.globalAlpha=.25+random()*.72
 g.fillStyle=random()<.24?'#ffce98':'#b4ddff'
 g.fillRect(col,row,4,3)
 }}
 g.globalAlpha=1;x+=w+5
 }}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
export function showroomScene(scene:T.Scene,quality:number){
 scene.background=new T.Color(0x080b14)
 scene.fog=new T.FogExp2(0x121827,.016)
 scene.environmentIntensity=.39
 const panorama=new T.Mesh(new T.CylinderGeometry(30,30,24,96,1,true),new T.MeshBasicMaterial({map:skyline(),side:T.BackSide,toneMapped:false}))
 scene.add(panorama)
 const metal=0x171c25
 const floor=box(scene,0x222938,50,.1,50,0,-.1,0)
 if(quality>0){
 const mirror=new Reflector(new T.CircleGeometry(13,96),{textureWidth:quality===3?1024:512,textureHeight:quality===3?1024:512,color:0x484950,clipBias:.002,multisample:0})
 ;(mirror.material as T.ShaderMaterial).onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = gl_FragColor.rgb * .18 + vec3(.009,.012,.019);\n#include <tonemapping_fragment>')
 }
 mirror.rotation.x=-Math.PI/2;mirror.position.y=-.022;scene.add(mirror)
 mirror.userData.release=()=>mirror.getRenderTarget().dispose()
 }
 floor.receiveShadow=true
 for(let i=0;i<24;i++){
 const a=i*Math.PI/12,x=Math.sin(a),z=Math.cos(a)
 const beam=(w:number,h:number,d:number,y:number,r:number,c=metal,lit=false)=>{
 const o=box(scene,c,w,h,d,x*r,y,z*r,lit);o.rotation.y=a;return o}
 beam(.18,7,.31,3.4,10)
 beam(2.7,.48,.42,.22,10)
 beam(2.7,.15,.3,3.9,10)
 beam(2.7,.85,1,4.55,9.8)
 beam(.12,.24,6,4.97,7)
 if(i%3===0){
 beam(.065,3.2,.05,1.85,9.79,i%2?0xff1640:0x55deff,true)
 beam(2.12,.065,.5,4.34,6.8,0xe2f6ff,true)
 beam(2.46,.74,.92,.37,8.8)
 for(let k=0;k<4;k++)beam(2.33,.035,.06,.15+k*.16,8.32,0x43515f)
 }
 if(i%3===1){
 const wall=beam(2.7,4,.28,2,10.03,0x101521)
 wall.material.dispose();wall.material=concrete()
 for(const h of [.48,3.42,3.6])beam(2.69,.055,.11,h,9.81,0x626778)
 beam(.068,2.45,.09,1.97,9.77,0xf82843,true)
 }
 if(i%2===0){
 beam(.095,.25,2.1,4.22,4.2,0x252934)
 beam(.074,.032,2.06,4.08,4.2,0xffead0,true)
 beam(.035,.15,.09,.12,3.42,0xabb5ba)
 }
 const ring=mesh(scene,new T.RingGeometry(3.04,3.105,20,1,a,.213),i%4<2?0xfc183d:0x24ebff,0,.002,0,true)
 ring.rotation.x=-Math.PI/2
 }
 for(const r of [2.93,3.18,3.25,5.9,8]){
 mesh(scene,new T.RingGeometry(r,r+.023,128),0x778596,0,.002,0,true).rotation.x=-Math.PI/2}
 for(let i=0;i<32;i++){
 const a=i*Math.PI/16
 const line=box(scene,0x252936,.013,.003,7.1,Math.sin(a)*6.94,-.014,Math.cos(a)*6.94)
 line.rotation.y=a
 }
 for(const side of [-1,1]){
 for(let k=0;k<4;k++){
 const tire=mesh(scene,new T.TorusGeometry(.302,.099,12,44),0x15171c,side*5.25,.105+k*.205,-3.66)
 tire.rotation.x=Math.PI/2
 }
 box(scene,0x262d39,2.3,.91,.84,side*4.6,.455,-5)
 box(scene,0xa8b3bc,2.4,.07,.91,side*4.6,.94,-5)
 for(let k=0;k<4;k++)box(scene,0x788493,1.88,.04,.05,side*4.6,.18+k*.19,-4.55)
 }
 scene.add(new T.HemisphereLight(0xdbe8ff,0x60677a,.84))
 const spot=(color:number,power:number,x:number,y:number,z:number)=>{
 const light=new T.PointLight(color,power,14);light.position.set(x,y,z);scene.add(light);return light}
 spot(0xff5134,23,3,1.3,-2);spot(0xf3faff,60,1,5,2)
 return spot(0xa5dfff,50,-3,2,-1)
}
