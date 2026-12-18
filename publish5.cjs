const fs=require('node:fs'),z=require('node:zlib'),{createHash}=require('node:crypto'),assert=require('node:assert')
const hash=b=>createHash('sha1').update(b).digest()
const buf=Buffer.from,cat=Buffer.concat
const objs=[]
function obj(type,b){
 let n=b.length,bytes=[({blob:3,tree:2,commit:1}[type]<<4)|(n&15)];n>>=4
 while(n){bytes[bytes.length-1]|=128;bytes.push(n&127);n>>=7}
 objs.push(buf(bytes),z.deflateSync(b))
 return hash(cat([buf(type+' '+b.length+'\0'),b]))
}
function file(name,bytes){return obj('tree',cat([buf('100644 '+name+'\0'),obj('blob',bytes)]))}
async function push(c){
 const base=c.remote_url.replace(/\/$/,'')
 assert.equal(new URL(base).origin,'https://git.chatgpt-team.site')
 const ref='refs/heads/'+c.branch
 async function query(url,body){
 let response=await fetch(base+url,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+c.token,...(body?{'Content-Type':'application/x-git-receive-pack-request','Accept':'application/x-git-receive-pack-result'}:{})},redirect:'error',body,signal:AbortSignal.timeout(45000)})
 if(!response.ok)throw Error('HTTP '+response.status)
 return response.text()
 }
 const listing=()=>query('/info/refs?service=git-receive-pack')
 const state=await listing()
 assert(state.includes('git-receive-pack')&&state.includes('report-status'))
 assert(!state.includes(' '+ref),'Branch already exists')
 const manifest=fs.readFileSync('.openai/hosting.json')
 assert.equal(JSON.parse(manifest).project_id,process.argv[2])
 const tree=obj('tree',cat([buf('40000 .openai\0'),file('hosting.json',manifest),buf('40000 dist\0'),file('index.html',fs.readFileSync('dist/index.html'))]))
 const who='AceLap <build@acelap.invalid> '+Math.floor(Date.now()/1000)+' +0000'
 const commit=obj('commit',buf('tree '+tree.toString('hex')+'\nauthor '+who+'\ncommitter '+who+'\n\nPublish AceLap 5.0\n')).toString('hex')
 const pack=cat([buf('PACK00000000'),...objs]);pack.writeUInt32BE(2,4);pack.writeUInt32BE(objs.length/2,8)
 const line='0'.repeat(40)+' '+commit+' '+ref+'\0report-status\n'
 const body=cat([buf((line.length+4).toString(16).padStart(4,'0')+line+'0000'),pack,hash(pack)])
 const report=await query('/git-receive-pack',body)
 assert(report.includes('ok '+ref),'Git push did not succeed')
 assert((await listing()).includes(commit+' '+ref))
 console.log('Verified HEAD '+commit)
}
process.stdin.setRawMode(true);process.stdin.setEncoding('utf8')
let input=''
process.stdin.on('data',d=>{
 input+=d
 if(!/[\r\n]/.test(input))return
 process.stdin.pause();process.stdin.setRawMode(false)
 push(JSON.parse(input.trim())).then(()=>process.exit(0)).catch(e=>{console.error(e.message,e.cause?.code);process.exit(1)})
})
console.log('Ready, hidden input')
