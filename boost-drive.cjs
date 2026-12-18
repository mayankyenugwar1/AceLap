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

await p.keyboard.press('F3')
const sample=async label=>{
 console.log(label,await p.evaluate(()=>document.querySelector('pre').innerText))
}
await wait(2850);await sample('cruise')
await p.keyboard.down('Shift');await wait(850);await sample('nitrous');if(process.env.ACE_CAPTURE)await p.screenshot({path:'boost-check.jpg'})
await p.keyboard.up('Shift');await wait(850)
await p.keyboard.down('a');await p.keyboard.down('Space');await wait(460);await sample('drift')
await p.keyboard.down('Shift');await wait(260);await sample('combined')
await p.keyboard.up('a');await p.keyboard.down('d');await wait(220);await sample('countersteer')
if(process.env.ACE_CAPTURE)await p.screenshot({path:'slide-check.jpg'})
for(const k of ['d','Shift','Space'])await p.keyboard.up(k)
await wait(1200);await sample('release')
console.log('FAILURES',fail.length)
}finally{await browser.close()}
})()