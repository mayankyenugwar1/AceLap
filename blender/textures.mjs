import {existsSync,writeFileSync,readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const bin=process.env.GIMP_BIN||resolve(process.env.USERPROFILE,'AppData/Local/Programs/GIMP 3/bin')
const gegl=resolve(bin,'gegl.exe')
const location='assets/textures/'
function run(args){
 const r=spawnSync(gegl,args,{stdio:'inherit',windowsHide:true,timeout:120000})
 if(r.status!==0)throw r.error||Error('GEGL failed')
}
let seed=159716
const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
for(const name of ['hide','aggregate']){
 const size=name==='hide'?256:512
 const file=location+name
 const b=Buffer.alloc(size*size)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
 const u=x*2*Math.PI/size,v=y*2*Math.PI/size
 const pebble=Math.cos(47*u+Math.sin(6*v)*3)*Math.sin(51*v+Math.sin(9*u)*2)
 b[y*size+x]=name==='hide'?137+22*pebble+26*rnd()-18*Math.abs(Math.sin(22*v+Math.cos(8*u))):95+67*rnd()+19*Math.sin(u*8+v*7)*Math.cos(v*5)+18*pebble
 }
 writeFileSync(file+'.pgm',Buffer.concat([Buffer.from('P5\n'+size+' '+size+'\n255\n'),b]))
 run([file+'.pgm','-o',file+'-normal.png','--','gegl:normal-map','scale=3','tileable=true'])
 console.log('GEGL',file,readFileSync(file+'-normal.png').length)
}
run(['-o',location+'crew.png','--','gegl:svg-load','path='+location+'crew.svg','width=512','height=128'])
