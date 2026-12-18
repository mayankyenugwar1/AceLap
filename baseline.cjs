const puppeteer=require('../TO DO DOO/node_modules/puppeteer-core');
(async()=>{const browser=await puppeteer.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--disable-crash-reporter','--disable-breakpad','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
const p=await browser.newPage();p.on('pageerror',e=>console.error(e));p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
await p.setViewport({width:640,height:360})
await p.goto(require('url').pathToFileURL(require('path').resolve('AceLap-2.0.html')).href,{timeout:60000})
const click=async t=>{console.log(t);await p.waitForFunction(t=>[...document.querySelectorAll('nav button')].some(b=>b.innerText.toLowerCase().includes(t)),{timeout:30000},t);await p.evaluate(t=>[...document.querySelectorAll('nav button')].find(b=>b.innerText.toLowerCase().includes(t)).click(),t)}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
await p.evaluate(()=>{if(document.body.innerText.toLowerCase().includes('skip'))document.querySelector('nav button').click()})
await click('settings');await p.evaluate(()=>{const s=document.querySelector('select');s.value=0;s.dispatchEvent(new Event('input'))});await click('back');await click('play');await click('quick');await click('continue');await click('desert');await p.waitForSelector('aside:not([hidden])')
await p.keyboard.down('w');await p.waitForFunction(()=>document.querySelector('strong').innerText==='GO!',{polling:50,timeout:60000})
console.log(await p.evaluate(async()=>{const times=[];for(let i=0;i<90;i++){await new Promise(r=>requestAnimationFrame(r));times.push(performance.now())}
const gl=document.getElementById('view').getContext('webgl2')
return [gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),document.body.innerText,89000/(times[89]-times[0]),(times[89]-times[0])/89] }))
await p.keyboard.press('Escape');await click('restart');await p.waitForSelector('aside:not([hidden])');await p.keyboard.press('Escape');await click('main menu')
await p.setViewport({width:960,height:540});await click('settings')
for(const value of [1,3,2]){console.log(await p.evaluate(v=>{const s=document.querySelector('select');s.value=v;s.dispatchEvent(new Event('input'));return document.querySelector('canvas').width},value))}
await click('back');const shot=async name=>{await wait(250);await p.screenshot({path:name+'.jpg',quality:92})}
await shot('after-menu')
for(const track of ['desert','neon','alpine']){
await click('play');await click('quick');await click('continue');await click(track);await p.waitForSelector('aside:not([hidden])')
await p.keyboard.up('w');await p.keyboard.down('w');await p.waitForFunction(()=>document.querySelector('strong').innerText==='GO!',{polling:50,timeout:60000});await wait(1100);await shot(track==='desert'?'after':track)
if(track==='desert'){for(let i=1;i<5;i++){await p.keyboard.press('c');await shot('cam'+i)}await p.keyboard.press('c')}
await p.keyboard.press('Escape');await click('main menu')}
await click('garage');await p.evaluate(()=>document.querySelectorAll('.swatch')[1].click());await click('equip');await p.reload();console.log('saved',await p.evaluate(()=>JSON.parse(localStorage.getItem('ace.v1')).paint[0]))
}finally{await browser.close()}})()


