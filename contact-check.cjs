const pup=require(process.env.ACE_PUPPETEER||'puppeteer-core');
(async()=>{
process.argv[3]??=require('fs').readFileSync('play.url','utf8').trim()
process.argv[5]??='drag'
const chrome=process.argv[2]==='chrome'
const browser=await pup.launch({executablePath:chrome?'C:/Program Files/Google/Chrome/Application/chrome.exe':'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,pipe:chrome,userDataDir:require("path").resolve(process.env.TEMP,"AceLapTest"+process.pid),args:['--disable-breakpad','--disable-crash-reporter','--disable-background-networking','--no-first-run','--disable-dev-shm-usage','--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage(),fail=[]
p.on('pageerror',e=>{console.log('ERROR',e);fail.push(e)})
p.on('console',m=>{if(m.type()==='error'||/verified|procedural/.test(m.text()))console.log(m.text().slice(0,340));if(m.type()==='error')fail.push(m.text())})
p.on('response',r=>{if(r.status()>=400){console.log(r.url().slice(0,130));fail.push(r.status())}})
await p.setViewport({width:940,height:560})
const wait=t=>new Promise(r=>setTimeout(r,t)),shot=async n=>{await wait(600);await p.screenshot({path:'legacy'+(process.argv[5]||'')+n+'.jpg',quality:90})}
const click=async t=>{console.log(t);await p.waitForFunction(t=>[...document.querySelectorAll('main button')].some(b=>b.innerText.toLowerCase().includes(t)),{timeout:60000},t);await p.evaluate(t=>[...document.querySelectorAll('main button')].find(b=>b.innerText.toLowerCase().includes(t)).click(),t)}
const start=Date.now()
await p.goto(process.argv[3],{timeout:120000});await p.waitForSelector('nav button',{timeout:90000});console.log('LOAD',Date.now()-start)
await p.evaluate(()=>{if(document.body.innerText.includes('SKIP'))document.querySelector('nav button').click()})

const check=require('assert/strict')
for(const track of ['foundry','neon']){
 await click('play');await click('free drive')
 await p.evaluate(()=>document.querySelector('[data-car="10"]').click())
 await click('continue');await click(track)
 await p.waitForSelector('aside:not([hidden])',{timeout:60000})
 if(track==='foundry'){await p.keyboard.press('Escape');await click('restart');await p.waitForSelector('aside:not([hidden])',{timeout:60000})}
 await p.keyboard.press('Enter');await p.keyboard.down('w')
 await p.waitForFunction(()=>parseInt(document.querySelector('#speed b')?.textContent)>65,{timeout:60000})
 await shot(track)
 await p.keyboard.down('a')
 await p.waitForFunction(()=>JSON.parse(localStorage['ace.v1']).kits[10].Damage>0,{timeout:30000})
 await p.keyboard.up('a');await p.keyboard.up('w')
 console.log('impact',await p.evaluate(()=>JSON.parse(localStorage['ace.v1']).kits[10]))
 await p.keyboard.press('r');await wait(500)
 await p.keyboard.press('F3');await wait(450)
 console.log('recovery',await p.evaluate(()=>document.querySelector('pre').innerText))
 await p.keyboard.press('F3')
 await p.keyboard.press('Escape');await click('main menu');await click('garage');await click('repair body')
 check.equal(await p.evaluate(()=>JSON.parse(localStorage['ace.v1']).kits[10].Damage),0)
 await click('main menu')
}
check.equal(fail.length,0)
console.log('CONTACT PASS')
}finally{await browser.close()}
})()
