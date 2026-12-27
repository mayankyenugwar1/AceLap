import fs from 'node:fs'
import assert from 'node:assert/strict'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
const root='dist/assets',files=fs.readdirSync(root)
const read=p=>fs.readFileSync(p,'utf8')
const js=files.filter(f=>f.endsWith('.js')).map(f=>read(root+'/'+f)).join('\n')
const html=read('dist/index.html')
await import('./src/speedometer.test.mjs')
for(const key of ['sp-nitro','sp-weave','sp-pointer','sp-digit','sp-speed'])assert(js.includes(key),'Missing speedometer artwork in production: '+key)
assert(!js.includes('#speed progress'),'Legacy gauge bundled')
assert(html.includes('id="view"') && html.includes('type="module"'),'Missing game entry point in dist/index.html')
assert(/src="\.\/assets\/[^"]+\.js"/.test(html),'Missing Vite JavaScript bundle')
assert(!/file:\/\/|[a-z]:[\\/]Users[\\/]|node_modules\/puppeteer/i.test(js+html))
for(const [,url] of html.matchAll(/(?:href|src)="\.\/(assets\/[^"]+)"/g))assert(files.includes(path.basename(url)),url)
const src=fs.readdirSync('src'),refs=new Set()
for(const f of src){
 const s=read('src/'+f)
 for(const [,rel] of s.matchAll(/(?:from\s*|import\s*|new URL\(\s*)['"](\.\.?\/[^'"]+)['"]/g)){
  const name=path.posix.normalize('src/'+rel)
  const folder=path.posix.dirname(name),base=path.posix.basename(name)
  const entries=fs.readdirSync(folder)
  assert(entries.includes(base)||entries.includes(base+'.ts'),name)
  if(folder.startsWith('assets/'))refs.add(name)
 }
}
for(let i=0;i<9;i++)refs.add('assets/textures/venue'+i+'.jpg')
for(const name of refs){
 const {name:stem,ext}=path.parse(name)
 const out=files.find(f=>f.startsWith(stem+'-')&&f.endsWith(ext)&&fs.readFileSync(root+'/'+f).equals(fs.readFileSync(name)))
 assert(out&&js.includes(out),name)
 if(ext==='.glb'){
  const b=fs.readFileSync(name)
  assert.equal(b.toString('ascii',0,4),'glTF')
  assert.equal(b.readUInt32LE(8),b.length)
  const g=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)))
  for(const e of [...g.buffers,...g.images??[]])assert(!e.uri||e.uri.startsWith('data:'),name)
 }
 if(ext==='.wav')assert.equal(fs.readFileSync(name).toString('ascii',8,12),'WAVE')
}
assert.equal(files.filter(f=>f.endsWith('.glb')).length,15)
assert(read('dist/THIRD-PARTY.txt').includes('The MIT License'))
const ignored=execFileSync('git',['ls-files','--others','--ignored','--exclude-standard','--','src','assets'],{encoding:'utf8'}).split('\n')
for(const f of refs)assert(!ignored.includes(f),'Git ignores '+f)
console.log(refs.size,'portable asset references verified, including 15 standalone GLBs, 9 previews and both WAV banks')
if(process.argv[2]){
 const origin=new URL(process.argv[2])
 for(const file of ['index.html',...files.map(f=>'assets/'+f)]){
  const res=await fetch(new URL(file==='index.html'?'/':file,origin))
  assert.equal(res.status,200,file)
  assert(Buffer.from(await res.arrayBuffer()).equals(fs.readFileSync('dist/'+file)),file)
 }
 console.log('Served bytes match dist',origin.origin)
}
