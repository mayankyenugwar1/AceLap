const puppeteer=require(process.env.ACE_PUPPETEER||'puppeteer-core');
(async()=>{const browser=await puppeteer.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--disable-crash-reporter','--disable-breakpad','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
const p=await browser.newPage();p.on('pageerror',e=>console.error(e));p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
await p.setViewport({width:640,height:360})
await p.goto(require('url').pathToFileURL(require('path').resolve('AceLap-6.0.html')).href,{timeout:60000})
const click=async t=>{console.log(t);await p.waitForFunction(t=>[...document.querySelectorAll('nav button')].some(b=>b.innerText.toLowerCase().includes(t)),{timeout:30000},t);await p.evaluate(t=>[...document.querySelectorAll('nav button')].find(b=>b.innerText.toLowerCase().includes(t)).click(),t)}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
await p.evaluate(()=>{if(document.body.innerText.toLowerCase().includes('skip'))document.querySelector('nav button').click()})
await p.waitForSelector('nav button',{timeout:90000});await p.evaluate(()=>{if(document.body.innerText.toLowerCase().includes('skip'))document.querySelector('nav button').click()})
await click('garage');await p.evaluate(()=>document.querySelectorAll('.swatch')[1].click());await click('equip');await p.reload();console.log('saved',await p.evaluate(()=>JSON.parse(localStorage.getItem('ace.v1')).paint[0]))
await p.waitForSelector('nav button',{timeout:90000});await p.evaluate(()=>{if(document.body.innerText.toLowerCase().includes('skip'))document.querySelector('nav button').click()})
await p.setViewport({width:960,height:540})
await click('play');await click('quick');await click('continue');await click('alpine');await p.waitForSelector('aside:not([hidden])')
await p.keyboard.down('w');await p.waitForFunction(()=>document.querySelector('strong').innerText==='GO!',{timeout:90000});await wait(1500)
console.log(await p.evaluate(()=>document.body.innerText));await p.screenshot({path:'v6alpine.jpg'})
}finally{await browser.close()}})()