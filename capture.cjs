const puppeteer=require('../TO DO DOO/node_modules/puppeteer-core');
(async()=>{const browser=await puppeteer.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--disable-crash-reporter','--disable-breakpad','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{for(const version of [2,3]){
const p=await browser.newPage();p.on('pageerror',e=>console.error(e));p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
await p.setViewport({width:960,height:540})
await p.goto(require('url').pathToFileURL(require('path').resolve('AceLap-'+version+'.0.html')).href,{timeout:60000})
const click=async t=>{console.log(t);await p.waitForFunction(t=>[...document.querySelectorAll('nav button')].some(b=>b.innerText.toLowerCase().includes(t)),{timeout:30000},t);await p.evaluate(t=>[...document.querySelectorAll('nav button')].find(b=>b.innerText.toLowerCase().includes(t)).click(),t)}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
await p.evaluate(()=>{if(document.body.innerText.toLowerCase().includes('skip'))document.querySelector('nav button').click()})
await click('play');await click('time trial');await click('continue');await click('neon');await p.waitForSelector('aside:not([hidden])')
await p.keyboard.down('w');await p.waitForFunction(()=>document.querySelector('strong').innerText==='GO!',{polling:50,timeout:60000})
const data=await p.evaluate(async()=>{
const canvas=document.getElementById('view'),stream=canvas.captureStream(30),chunks=[]
const r=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:3000000})
const finished=new Promise(resolve=>{r.onstop=()=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(new Blob(chunks))}})
r.ondataavailable=e=>chunks.push(e.data);r.start()
const key=(code,type)=>window.dispatchEvent(new KeyboardEvent(type,{code}))
for(const [ms,k] of [[850,'KeyA'],[1030,'KeyA'],[1600,'KeyD'],[1830,'KeyD'],[2400,'KeyA'],[2750,'KeyA'],[3210,'KeyD'],[3450,'KeyD'],[4320,'KeyS'],[5110,'KeyS']].map((a,i)=>[...a,i]).map(([t,k,i])=>[t,k+(i%2?'up':'dn')]))setTimeout(()=>key(k.slice(0,-2),k.endsWith('up')?'keyup':'keydown'),ms)
setTimeout(()=>key('KeyW','keyup'),4300)
await new Promise(res=>setTimeout(res,6300));r.stop();return finished
})
require('fs').writeFileSync('AceLap-'+version+'-drive.webm',Buffer.from(data,'base64'));console.log('video',version,data.length);await p.close()
}}finally{await browser.close()}})()
