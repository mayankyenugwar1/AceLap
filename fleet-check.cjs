const pup=require(process.env.ACE_PUPPETEER||'puppeteer-core');
(async()=>{
process.argv[3]??=require('fs').readFileSync('play.url','utf8').trim()
process.argv[5]??='drag'
const chrome=process.argv[2]==='chrome'
const browser=await pup.launch({executablePath:chrome?'C:/Program Files/Google/Chrome/Application/chrome.exe':'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,pipe:chrome,userDataDir:require("path").resolve(process.env.TEMP,"AceLapTest"+process.pid),args:['--disable-breakpad','--disable-crash-reporter','--disable-background-networking','--no-first-run','--disable-dev-shm-usage','--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage(),fail=[]
p.on('pageerror',e=>{console.log('ERROR',e);fail.push(e)})
p.on('console',m=>{if(m.type()==='error'||/verified|procedural/.test(m.text()))console.log(m.text().slice(0,340));if(m.type()==='error'||m.text().includes('Using procedural'))fail.push(m.text())})
p.on('response',r=>{if(r.status()>=400){console.log(r.url().slice(0,130));fail.push(r.status())}})
await p.setViewport({width:720,height:420})
const wait=t=>new Promise(r=>setTimeout(r,t)),shot=async n=>{await wait(600);await p.screenshot({path:'legacy'+(process.argv[5]||'')+n+'.jpg',quality:90})}
const click=async t=>{console.log(t);await p.waitForFunction(t=>[...document.querySelectorAll('main button')].some(b=>b.innerText.toLowerCase().includes(t)),{timeout:60000},t);await p.evaluate(t=>[...document.querySelectorAll('main button')].find(b=>b.innerText.toLowerCase().includes(t)).click(),t)}

await p.evaluateOnNewDocument(()=>{
 window.peak=0
 // Fixed 100 ms animation intervals for regression playback only.
 const frame=requestAnimationFrame.bind(window)
 let virtual=performance.now()
 window.requestAnimationFrame=fn=>frame(()=>fn(virtual+=120))
 const compressor=AudioContext.prototype.createDynamicsCompressor
 AudioContext.prototype.createDynamicsCompressor=function(){
 const node=compressor.call(this),meter=this.createAnalyser(),samples=new Float32Array(1024)
 node.connect(meter)
 setInterval(()=>{meter.getFloatTimeDomainData(samples);for(const v of samples)window.peak=Math.max(window.peak,Math.abs(v))},80)
 return node
 }
})
const start=Date.now()
await p.goto(process.argv[3],{timeout:120000});await p.waitForSelector('nav button',{timeout:90000});console.log('LOAD',Date.now()-start)
await p.evaluate(()=>{if(document.body.innerText.includes('SKIP'))document.querySelector('nav button').click()})

const read=()=>p.evaluate(()=>JSON.parse(localStorage['ace.v1']))
await click('settings')
await p.evaluate(()=>{
 for(const name of ['Graphics','Shadows','Engine']){
 const e=[...document.querySelectorAll('label')].find(l=>l.innerText.startsWith(name)).querySelector('input,select')
 e.value=name==='Engine'?80:0;e.dispatchEvent(new Event('input'))
 }
 const data=JSON.parse(localStorage['ace.v1']);data.stage=3;data.credits=80000
 localStorage['ace.v1']=JSON.stringify(data)
})
await p.reload({timeout:90000});await p.waitForSelector('nav button',{timeout:90000})
await p.evaluate(()=>{if(document.body.innerText.includes('SKIP'))document.querySelector('nav button').click()})
const check=require('assert/strict')
for(const id of [8,9,10,0,1,2,3,4,5,6,7]){
 await click('play');await click('drag')
 await p.evaluate(id=>document.querySelector('[data-car="'+id+'"]').click(),id)
 if(!(await read()).owned.includes(id))await click('unlock')
 await click('body shop');await click('front lip');await click('back to garage')
 await click('performance');await click('acceleration');await click('back to garage')
 await click('rev engine');await wait(430)
 await click('continue')
 await p.waitForSelector('aside:not([hidden])',{timeout:60000})
 const data=await read()
 check.equal(data.car,id);check.equal(data.kits[id].LipKit,1);check.equal(data.levels[id][1],1)
 if(id===8){await p.keyboard.press('p');await p.keyboard.press('Escape');await click('resume')}
 await p.keyboard.down('w');await p.keyboard.down('Shift')
 await p.waitForFunction(()=>parseInt(document.querySelector('#speed b')?.textContent)>30,{timeout:60000})
 console.log('MOVING',id)
 await p.keyboard.down('v');await p.keyboard.down('v');await p.keyboard.up('v')
 check.equal((await read()).camera,3)
 if(id===8||id===9||id===10)await shot('cabin'+id)
 for(const mode of [2,5,1,4]){
  await p.keyboard.press('v');check.equal((await read()).camera,mode)
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
 }
 await p.waitForFunction(n=>JSON.parse(localStorage['ace.v1']).total>n,{timeout:60000},data.total)
 await p.keyboard.up('w');await p.keyboard.up('Shift')
 const result=await read()
 check.equal(result.total,data.total+1);check(result.credits>data.credits)
 console.log('FINISHED',id,result.records.at(-1),await p.evaluate(()=>window.peak))
 await click('main menu')
 if([10,3].includes(id)){await p.reload({timeout:90000});await p.waitForSelector('nav button',{timeout:90000});await p.evaluate(()=>{if(document.body.innerText.includes('SKIP'))document.querySelector('nav button').click()})}
}
await p.reload();await p.waitForSelector('nav button',{timeout:60000})
const data=await read()
check(data.kits.every(k=>k.LipKit));check.equal(data.options.Engine,80);check.equal(data.total,11);check.equal(fail.length,0)
console.log('FLEET PASS')
}finally{await browser.close()}
})()
