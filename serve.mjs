import {shortcut,install,scheduled} from './windows-launch.mjs'
import {createServer} from 'node:http'
import {createHash} from 'node:crypto'
import {readdirSync,readFileSync,existsSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {gzipSync} from 'node:zlib'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const dev=process.argv.includes('--dev')
let resources=new Map(),page=''
function refresh(){
 const html=readFileSync('dist/index.html','utf8')
 if(html===page)return
 const next=new Map()
function serve(url,file,type){
 const body=readFileSync(file)
 next.set(url,{body,zip:gzipSync(body),type})
}
 serve('/','dist/index.html','text/html')
 for(const [,name] of html.matchAll(/(?:src|href)="[.]?[/](assets[/][^"]+)"/g))serve('/'+name,'dist/'+name,name.endsWith('.css')?'text/css':'text/javascript')
 const formats={png:'image/png',jpg:'image/jpeg',webp:'image/webp',wav:'audio/wav',glb:'model/gltf-binary',js:'text/javascript',css:'text/css',ogg:'audio/ogg'}
 for(const name of readdirSync('dist/assets')){
  const type=formats[name.split('.').pop()]
  if(type&&!next.has('/assets/'+name))serve('/assets/'+name,'dist/assets/'+name,type)
 }
 const files=JSON.stringify([...next.keys()])
 const version=createHash('sha256').update(html+files).digest('hex')
 const body=Buffer.from("const version='"+version+"',files="+files+";\n"+readFileSync('offline.js','utf8'))
 next.set('/sw.js',{body,zip:gzipSync(body),type:'text/javascript'})
 resources=next
 page=html
}
const vite=dev?await (await import('vite')).createServer({server:{middlewareMode:true,hmr:false}}):null
const server=createServer((req,res)=>{
 if(vite)return vite.middlewares(req,res)
 if(req.url.split('?')[0]==='/'){
  try{refresh()}catch(e){console.error('Waiting for the production build',e.message)}
 }
 const a=resources.get(req.url.split('?')[0])
 if(!a){res.writeHead(404);return res.end()}
 const gzip=req.headers['accept-encoding']?.includes('gzip')
 res.writeHead(200,{'Content-Type':a.type,'Cache-Control':'no-cache',...(gzip?{'Content-Encoding':'gzip'}:{})})
 res.end(gzip?a.zip:a.body)
})
const probe=process.env.ACE_LAUNCH_CHECK==='1'
const port=dev?5173:probe?5176:5175,url='http://localhost:'+port+'/'
async function ready(){
 try{
  const response=await fetch('http://127.0.0.1:'+port+'/',{signal:AbortSignal.timeout(4500),redirect:'error'})
  if(response.ok&&await response.text()===readFileSync('dist/index.html','utf8'))return true
  throw Error('Port '+port+' is serving another page. Close that server and try again.')
 }catch(e){if(e.cause?.code==='ECONNREFUSED'||e.cause?.code==='ECONNRESET'||e.name==='TimeoutError')return false;throw e}
}
function announce(){
 if(!probe)writeFileSync(dev?'dev.url':'play.url',url)
 console.log('AceLap',url)
 if(process.argv.includes('--open')&&!process.argv.includes('--no-open'))
 {
  const chrome=[process.env.ProgramFiles,process.env['ProgramFiles(x86)'],process.env.LOCALAPPDATA]
    .filter(Boolean).map(base=>join(base,'Google','Chrome','Application','chrome.exe')).find(file=>existsSync(file))
  if(!chrome)throw Error('Google Chrome was not found. AceLap is running at '+url)
  const browser=spawn(chrome,['--new-tab',url],{detached:true,stdio:'ignore'})
  browser.once('error',err=>{console.error('Chrome could not start:',err.message);process.exitCode=1})
  browser.unref()
 }
}
const launch=process.argv.includes('--launch')
if(launch&&!probe){
 if(process.argv.includes('--shortcut')||process.argv.includes('--install')){
  try{shortcut()}catch(e){console.error('Unable to create the desktop shortcut:',e.message)}
 }
 if(process.argv.includes('--install')){
  install()
  writeFileSync('login-task.log','AceLap-Local-5175')
 }
}
// Only one monitor per Windows session. Never terminate another port owner.
const monitor=process.argv.includes('--monitor')
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
if(monitor){
 const {createServer:lockServer}=await import('node:net')
 const lock=lockServer(socket=>socket.end())
 lock.on('error',err=>{if(err.code==='EADDRINUSE')process.exit(0);throw err})
 lock.listen('\\\\.\\pipe\\AceLap-local-5175',async()=>{
  let failures=0
  while(true){
   try{
    if(await ready()){failures=0;await sleep(3000);continue}
    const child=spawn(process.execPath,[fileURLToPath(import.meta.url),'--host'],{windowsHide:true,stdio:'ignore'})
    const started=Date.now()
    await new Promise(done=>{child.once('exit',done);child.once('error',done)})
    if(Date.now()-started>10000)failures=0
   }catch(error){
    if(error.message.includes('serving another page'))return lock.close()
   }
   await sleep(Math.min(15000,350*2**Math.min(6,failures++)))
  }
 })
}else if(!dev&&!launch&&await ready())announce()
else if(process.argv.includes('--launch')){
 if(!existsSync('dist/index.html'))throw Error('Missing dist/index.html. Restore the production build.')
 if(!probe&&existsSync('login-task.log')&&!await ready()&&scheduled()){
  for(let i=0;i<50;i++){
   if(await ready())break
   await new Promise(resolve=>setTimeout(resolve,250))
  }
 }
 const keep=process.argv.includes('--keep-running')&&!probe
 const alive=await ready()
 if(!alive||keep){
 const child=spawn(process.execPath,[fileURLToPath(import.meta.url),keep?'--monitor':'--host'],{windowsHide:true,detached:true,stdio:'ignore'})
 child.unref()
 }
 for(let attempt=0;!await ready();attempt++){
  if(attempt>=70)throw Error('AceLap did not respond on '+url+' Check port availability and dist/assets.')
  await new Promise(resolve=>setTimeout(resolve,250))
 }
 announce()
}else{
 if(!dev)refresh()
 server.on('error',async e=>{if(e.code==='EADDRINUSE'&&await ready())announce();else throw e})
 server.listen(port,'127.0.0.1',()=>{
  if(probe){writeFileSync('launch-test.log',String(process.pid));setTimeout(()=>server.close(),45000).unref()}
  announce()
 })
}