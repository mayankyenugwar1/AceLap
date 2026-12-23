import {png} from './png.mjs'
import {readFileSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../assets/textures/',import.meta.url)))
const gegl=resolve(process.env.USERPROFILE,'AppData/Local/Programs/GIMP 3/bin/gegl.exe')
const heights=readFileSync('relief.pgm').subarray(-2048*1024)
const names=['twill','hide','rubber','alloy','road','cement','brick','stone']
if(process.argv.includes('--materialize'))for(const name of names){
 const src=name+'-gl.png'
 if(!existsSync(src))throw Error('Missing Materialize normal '+src)
 const b=readFileSync(src)
 if(b.readUInt32BE(0)!==0x89504e47||b.readUInt32BE(16)!==b.readUInt32BE(20)||![256,512,1024].includes(b.readUInt32BE(16))||![2,6].includes(b[25]))throw Error('Expected square RGB PNG '+src)
}
for(const [i,name] of names.entries()){
 const n=[256,256,256,256,512,256,512,512][i],step=512/n
 const sample=(x,y)=>heights[((i>>2)*512+(y*step&511))*2048+(i%4)*512+(x*step&511)]
 const tile=name+'-tile.png',normal=name+'-n.png'
 png(tile,n,n,(x,y)=>Array(3).fill(sample(x,y)))
 if(process.argv.includes('--materialize')){
  const src=name+'-gl.png'
  if(!existsSync(src))throw Error('Missing Materialize OpenGL normal '+src)
  execFileSync(gegl,[src,'-o',normal],{windowsHide:true})
 }else execFileSync(gegl,[tile,'-o',normal,'--','gegl:normal-map','scale=2.3','tileable=true'],{windowsHide:true})
 png(name+'-orm.png',n,n,(x,y)=>{
  const h=sample(x,y),avg=(sample(x-3,y)+sample(x+3,y)+sample(x,y+3)+sample(x,y-3))/4
  const smooth=[150,95,54,162,43,36,28,42][i]+(h-128)*.42
  return [255-Math.max(0,avg-h)*.93,255-smooth,i===3?233:0]
 })
 console.log(name,n)
}
await import('./compact.mjs')
