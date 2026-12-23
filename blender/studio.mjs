// Run from the project root. Import reviewed exports only, never launch an editor during play.
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const bins={
 blender:process.env.BLENDER_EXE||resolve(process.env.ProgramFiles,'Blender Foundation/Blender 5.3/blender.exe'),
 gimp:resolve(process.env.GIMP_BIN||resolve(process.env.USERPROFILE,'AppData/Local/Programs/GIMP 3/bin'),'gimp-console-3.exe'),
 audacity:process.env.AUDACITY_EXE||resolve(process.env.ProgramFiles,'Audacity 4/bin/Audacity4.exe'),
 materialize:process.env.MATERIALIZE_EXE||resolve('blender/Materialize/Materialize.exe')
}
function run(bin,args){
 const result=spawnSync(bin,args,{stdio:'inherit',windowsHide:true,timeout:bin===bins.gimp?260000:undefined})
 if(result.error)throw result.error
 assert.equal(result.status,0)
}
const [task,file]=process.argv.slice(2)
if(!task)for(const [name,bin] of Object.entries(bins))console.log(name,existsSync(bin),bin)
else if(task==='models')run(process.execPath,['blender/run.mjs'])
else if(task==='art'){
 run(process.execPath,['blender/motorsport.mjs'])
 run(bins.gimp,['-i','-n','--batch-interpreter=python-fu-eval','-b',"exec(open('blender/finish.py').read())",'--quit'])
}
else if(task==='e46'){
 run(process.execPath,['blender/e46-art.mjs'])
 run(bins.gimp,['-i','-n','--batch-interpreter=python-fu-eval','-b',"exec(open('blender/e46-finish.py').read())",'--quit'])
}
else if(task==='badge')run(bins.gimp,['-i','-n','--batch-interpreter=python-fu-eval','-b',"exec(open('blender/badge.py').read())",'--quit'])
else if(task==='master-audio')run(process.execPath,['blender/master-audio.mjs'])
else if(task==='audacity'){
 const runtime=resolve('assets/audio/powertrain.wav')
 const wav=readFileSync(runtime).length>46*24000*2?resolve('assets/audio/audacity-master.wav'):runtime
 console.log('Audacity 4: open',wav,'and export mono PCM16 at 48000 Hz as assets/audio/audacity-master.wav. Run node blender/studio.mjs master-audio.')
 const app=spawnSync(bins.audacity,[wav],{stdio:'inherit'})
 if(app.error)throw app.error
 assert.equal(app.status,0)
}
else if(task==='materialize'){
 if(!existsSync('assets/textures/height8.png'))run(process.execPath,['blender/relief.mjs'])
 console.log('Load assets/textures/acepbr.mtz. Set normal and AO maps, save project as PNG to the same path, then run node blender/studio.mjs pack materialize.')
 run(bins.materialize,[])
}else if(task==='pack'){
 if(file!=='materialize')run(process.execPath,['blender/pack.mjs',...(file==='legacy-gl'?['--materialize']:[])])
 if(file!=='legacy-gl')run(process.execPath,['blender/materialize.mjs'])
}else if(task==='import-audio'){
 const b=readFileSync(file)
 assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WAVE')
 let size=0,valid=false
 for(let i=12;i+8<=b.length;){
  const n=b.readUInt32LE(i+4),tag=b.toString('ascii',i,i+4)
  assert(i+8+n<=b.length)
  if(tag==='fmt ')valid=b.readUInt32LE(i+8)===65537&&b.readUInt32LE(i+12)===24000&&b.readUInt16LE(i+22)===16
  if(tag==='data'){
   size=n
   for(let j=0;j<n;j+=2)assert(Math.abs(b.readInt16LE(i+8+j))<32767,'Clipped PCM')
  }
  i+=8+n+(n%2)
 }
 assert(valid&&size===48*48000,'Keep all 48 single-second registers, 24 kHz PCM16 mono')
 if(resolve(file)!==resolve('assets/audio/powertrain.wav'))writeFileSync('assets/audio/powertrain.wav',b)
 console.log('PCM verified')
}else if(task==='import-normal'){
 const b=readFileSync(file),name=process.argv[4]
 assert(['aggregate','hide'].includes(name))
 assert(b.readUInt32BE(0)===0x89504e47&&b.readUInt32BE(16)===b.readUInt32BE(20)&&[2,6].includes(b[25]))
 assert([512,1024,2048].includes(b.readUInt32BE(16)))
 const dest='assets/textures/'+name+'-normal.png'
 if(resolve(file)!==resolve(dest))writeFileSync(dest,b)
 console.log('RGB normal header verified')
}else throw Error('Unknown asset operation')
