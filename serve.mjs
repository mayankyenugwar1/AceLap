import {createServer} from 'node:http'
import {readFileSync,existsSync,writeFileSync} from 'node:fs'
import {execFile} from 'node:child_process'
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
 res.writeHead(200,{'Content-Type':a.type+'; charset=utf-8','Cache-Control':'no-cache',...(gzip?{'Content-Encoding':'gzip'}:{})})
 res.end(gzip?a.zip:a.body)
})
const saved=existsSync('play.url')?readFileSync('play.url','utf8').trim():''
const last=Number(/^http:\/\/localhost:(\d+)\/$/.exec(saved)?.[1])
let reused=false
let port=dev?5173:5175
if(!dev){
 const html=readFileSync('dist/index.html','utf8')
 for(const candidate of new Set([5175,last])){
  if(candidate<5173||candidate>5300)continue
  try{
   const response=await fetch('http://127.0.0.1:'+candidate+'/',{signal:AbortSignal.timeout(2000),redirect:'error'})
   if(response.ok&&await response.text()===html){port=candidate;announce();reused=true;break}
  }catch{}
 }
 if(!reused)refresh()
}

function start(){server.listen(port,'127.0.0.1')}
server.on('error',e=>{if(e.code==='EADDRINUSE'&&port<5300){port++;start()}else throw e})
function announce(){
 const url='http://localhost:'+port+'/'
 console.log('AceLap',url)
 writeFileSync(dev?'dev.url':'play.url',url)
 if(process.argv.includes('--open'))execFile('rundll32.exe',['url.dll,FileProtocolHandler',url])
}
server.on('listening',announce)
if(!reused)start()
