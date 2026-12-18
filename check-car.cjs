const puppeteer=require('../TO DO DOO/node_modules/puppeteer-core');
(async()=>{const browser=await puppeteer.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--disable-crash-reporter','--disable-breakpad','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
const p=await browser.newPage();p.on('pageerror',e=>console.error(e));p.on('console',m=>{console.log(m.type(),m.text().slice(0,170))})
p.on('response',r=>{if(r.status()>=400)console.error('HTTP',r.status(),r.url())});await p.setViewport({width:1152,height:648})
await p.goto(process.argv[2]||require('url').pathToFileURL(require('path').resolve('AceLap-Blender.html')).href,{timeout:18000})
const click=async t=>{console.log(t);await p.waitForFunction(t=>[...document.querySelectorAll('nav button')].some(b=>b.innerText.toLowerCase().includes(t)),{timeout:30000},t);await p.evaluate(t=>[...document.querySelectorAll('nav button')].find(b=>b.innerText.toLowerCase().includes(t)).click(),t)}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
await p.waitForSelector('nav button')
await p.evaluate(()=>{if(document.body.innerText.toLowerCase().includes('skip'))document.querySelector('nav button').click()})
const shot=async n=>{await wait(350);await p.screenshot({path:'blender/'+n+'.jpg',quality:94})}
await wait(450);await shot('garage')
await click('garage')
await p.mouse.move(600,340);await p.mouse.down();await p.mouse.move(425,340,{steps:4});await p.mouse.up()
await shot('front')
await p.evaluate(()=>document.querySelectorAll('.swatch')[1].click())
await click('equip');await click('play');await click('quick');await click('continue');await click('neon')
await p.waitForSelector('aside:not([hidden])')
await p.keyboard.down('w');await p.waitForFunction(()=>document.querySelector('strong').innerText==='GO!',{polling:50,timeout:60000})
await wait(1700);await shot('race')
await p.keyboard.down('a');await wait(180);await p.keyboard.up('a');await p.keyboard.up('w');await p.keyboard.down('s');await shot('brake');console.log(await p.evaluate(()=>document.body.innerText));await p.keyboard.press('Escape');await click('main menu')
}finally{await browser.close()}})()
