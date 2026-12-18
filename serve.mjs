import {createServer} from 'node:http'
import {readFileSync,existsSync,writeFileSync} from 'node:fs'
import {execFile} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {gzipSync} from 'node:zlib'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const resources=new Map()
const dev=process.argv.includes('--dev')
const page=dev?null:readFileSync('dist/index.html','utf8')
function serve(url,file,type){
 const body=readFileSync(file)
 resources.set(url,{body,zip:gzipSync(body),type})
}
if(!dev){
 serve('/','dist/index.html','text/html')
 for(const [,name] of page.matchAll(/(?:src|href)="[.]?[/](assets[/][^"]+)"/g))serve('/'+name,'dist/'+name,name.endsWith('.css')?'text/css':'text/javascript')
}
const vite=dev?await (await import('vite')).createServer({server:{middlewareMode:true,hmr:false}}):null
const server=createServer((req,res)=>{
 if(vite)return vite.middlewares(req,res)
 const a=resources.get(req.url.split('?')[0])
 if(!a){res.writeHead(404);return res.end()}
 const gzip=req.headers['accept-encoding']?.includes('gzip')
 res.writeHead(200,{'Content-Type':a.type+'; charset=utf-8','Cache-Control':'no-cache',...(gzip?{'Content-Encoding':'gzip'}:{})})
 res.end(gzip?a.zip:a.body)
})
let port=5173
function start(){server.listen(port,'127.0.0.1')}
server.on('error',e=>{if(e.code==='EADDRINUSE'&&port<5300){port++;start()}else throw e})
server.on('listening',()=>{
 const url='http://localhost:'+port+'/'
 console.log('AceLap',url)
 writeFileSync(dev?'dev.url':'play.url',url)
 if(process.argv.includes('--open'))execFile('rundll32.exe',['url.dll,FileProtocolHandler',url])
})
start()
