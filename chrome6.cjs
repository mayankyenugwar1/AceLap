const puppeteer=require(process.env.ACE_PUPPETEER||'puppeteer-core');
(async()=>{const browser=await puppeteer.launch({executablePath:process.env.ACE_BROWSER||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-crash-reporter','--disable-breakpad','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
const p=await browser.newPage();p.on('pageerror',e=>console.error(e));p.on('console',m=>{if(m.type()==='error'||/verified|procedural/.test(m.text()))console.log(m.text())})
await p.setViewport({width:960,height:540})

const {preview}=await import('vite')
const server=await preview({preview:{host:'127.0.0.1',port:4192}})
try{
const failures=[]
p.on('pageerror',e=>failures.push(String(e)));p.on('response',r=>{if(r.status()>=400)failures.push(r.url())})
await p.evaluateOnNewDocument(()=>{
 const original=AudioNode.prototype.connect
 AudioNode.prototype.connect=function(...args){
 if(args[0] instanceof AudioDestinationNode){
 const meter=this.context.createAnalyser();original.call(this,meter)
 const data=new Float32Array(meter.fftSize)
 setInterval(()=>{meter.getFloatTimeDomainData(data);window.peak=Math.max(window.peak||0,...data)},70)
 }
 return original.apply(this,args)
 }
})
await p.goto(server.resolvedUrls.local[0],{timeout:90000})
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const click=async t=>{console.log(t);await p.waitForFunction(t=>[...document.querySelectorAll('nav button')].some(b=>b.innerText.toLowerCase().includes(t)),{},t);await p.evaluate(t=>[...document.querySelectorAll('nav button')].find(b=>b.innerText.toLowerCase().includes(t)).click(),t)}
await p.waitForFunction(()=>document.querySelector('nav button'))
await p.evaluate(()=>{if(document.body.innerText.toLowerCase().includes('skip'))document.querySelector('nav button').click()})
if(await p.evaluate(()=>document.body.innerText.includes('RACE MODE')))await click('back')
for(const t of ['credits','how to','leaderboard','select track']){await click(t);await click('back')}
await click('settings')
p.on('dialog',d=>d.accept())
await click('reset progress')
await click('garage')
for(let i=1;i<=5;i++){
 await p.keyboard.press('ArrowRight')
 await wait(200)
 console.log(await p.evaluate(()=>document.querySelector('h3').innerText))
 if(i===1)await click('unlock')
}
await p.click('.finish');await p.click('.finish:nth-last-child(1)');await p.click('.swatch')
await click('equip')
console.log('style',await p.evaluate(()=>{const d=JSON.parse(localStorage.getItem('ace.v1'));return [d.finishes,d.rims]}))
for(const t of ['time trial','free drive','championship']){
 await click('play');await click(t);await click('continue')
 if(t!=='championship')await click('neon')
 await p.waitForSelector('aside:not([hidden])')
 await p.keyboard.down('w');await p.waitForFunction(()=>document.querySelector('strong').innerText==='GO!',{timeout:65000});await wait(1200)
 console.log('speed',await p.evaluate(()=>document.querySelector('#speed b').innerText))
 await p.keyboard.up('w');await p.keyboard.press('Escape');await click('main menu')
}
console.log('audio peak',await p.evaluate(()=>window.peak),'failures',failures)
if(failures.length)throw Error('browser errors')
}finally{server.httpServer.close()}
}finally{await browser.close()}})()
