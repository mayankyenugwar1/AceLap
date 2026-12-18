const pup=require(process.env.ACE_PUPPETEER||'puppeteer-core');
(async()=>{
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
if(process.argv[4]==='shop'){
await shot('Menu');await click('garage');await shot('Fleet');await click('body shop')
for(let j=1;j<=9;j++)await p.evaluate(j=>document.querySelectorAll('.finish')[j].click(),j)
await shot('Kit');await click('back to garage');await click('paint & wheels')
for(let j=1;j<=9;j++)await p.evaluate(j=>document.querySelectorAll('.finish')[j].click(),j)
await p.evaluate(()=>document.querySelector('.ratings input').value='MAYANK')
await click('apply plate');await shot('Plate');await click('back to garage');await click('performance');await shot('Tune');await click('main menu');await click('the apex');await shot('List');await click('back')
}
await click('play');await click(process.argv[5]||'quick');await click('continue');if(process.argv[5]!=='drag')await click(process.argv[6]||'foundry')
await p.waitForSelector('aside:not([hidden])',{timeout:90000})
await p.keyboard.down('w')
await p.waitForFunction(()=>document.querySelector('strong').innerText==='GO!',{timeout:90000})
await shot('Race')
console.log(await p.evaluate(async()=>{const a=performance.now();for(let j=0;j<36;j++)await new Promise(requestAnimationFrame);return [document.body.innerText,36000/(performance.now()-a)]}))
await p.keyboard.down('a');await wait(280);await p.keyboard.up('a');await p.keyboard.down('d');await wait(350);await p.keyboard.up('d');await shot('Road')
if(process.argv[5]==='drag'){await p.waitForSelector('main:not([hidden]) article',{timeout:60000});console.log(await p.evaluate(()=>document.body.innerText))}
console.log('FAILURES',fail.length)
}finally{await browser.close()}
})()