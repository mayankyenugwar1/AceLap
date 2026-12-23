import {spawnSync} from 'node:child_process'
import {existsSync,readdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url))
const folder=resolve(process.env.ProgramFiles||'C:/Program Files','Blender Foundation')
const installed=existsSync(folder)?readdirSync(folder).sort((a,b)=>b.localeCompare(a,undefined,{numeric:true})).map(v=>resolve(folder,v,'blender.exe')):[]
const exe=process.env.BLENDER_EXE||installed.find(existsSync)||'blender'
const args=['--background','--factory-startup','--disable-autoexec','--python-exit-code','1','--python',resolve(root,'blender/scripts/ace.py'),'--']
if(!process.argv.includes('--generate'))args.push('--export-only')
const result=spawnSync(exe,args,{cwd:root,stdio:'inherit'})
if(result.error)throw result.error
process.exitCode=result.status??1
if(!process.exitCode){
 const e46=spawnSync(exe,[...args.slice(0,6),resolve(root,'blender/scripts/e46.py')],{cwd:root,stdio:'inherit'})
 if(e46.error)throw e46.error
 process.exitCode=e46.status??1
}
