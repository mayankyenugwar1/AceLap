const puppeteer=require(process.env.ACE_PUPPETEER||'puppeteer-core');
(async()=>{const browser=await puppeteer.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--disable-crash-reporter','--disable-breakpad','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
const p=await browser.newPage();p.on('pageerror',e=>console.error(e));p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
await p.setViewport({width:640,height:360})
await p.goto(require('url').pathToFileURL(require('path').resolve('AceLap-6.0.html')).href,{timeout:60000})
const click=async t=>{console.log(t);await p.waitForFunction(t=>[...document.querySelectorAll('nav button')].some(b=>b.innerText.toLowerCase().includes(t)),{timeout:90000},t);await p.evaluate(t=>[...document.querySelectorAll('nav button')].find(b=>b.innerText.toLowerCase().includes(t)).click(),t)}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
await p.waitForSelector('nav button',{timeout:90000});await p.evaluate(()=>{if(document.body.innerText.toLowerCase().includes('skip'))document.querySelector('nav button').click()})
await click('settings');await p.evaluate(()=>{const s=document.querySelector('select');s.value=0;s.dispatchEvent(new Event('input'))});await click('back');await click('play');await click('quick');await click('continue');await click('desert');await p.waitForSelector('aside:not([hidden])')
await p.keyboard.down('w');await p.waitForFunction(()=>document.querySelector('strong').innerText==='GO!',{polling:50,timeout:60000})
console.log(await p.evaluate(async()=>{const times=[];for(let i=0;i<720;i++){await new Promise(r=>requestAnimationFrame(r));times.push(performance.now())}
const gl=document.getElementById('view').getContext('webgl2')
return [gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),document.body.innerText,719000/(times[719]-times[0]),(times[719]-times[0])/719,1000/(times.slice(1).map((x,i)=>x-times[i]).sort((a,b)=>b-a).slice(0,8).reduce((a,b)=>a+b)/8)] }))
await p.keyboard.press('F3')
const sample=async()=>{await wait(220);console.log(await p.evaluate(()=>document.querySelector('pre').innerText.split('\n').slice(1,4)))}
await p.keyboard.down('a');await sample();await p.keyboard.up('a');await p.keyboard.down('d');await sample();await p.keyboard.up('d');await sample()
await p.keyboard.up('w');await p.keyboard.down('s');await p.keyboard.down('ArrowLeft');await sample();await p.keyboard.up('ArrowLeft');await p.keyboard.press('r');await wait(1100);await sample();await p.keyboard.up('s');await p.keyboard.press('Escape');await click('resume');await wait(300);await p.screenshot({path:'v6debug.jpg'});await p.keyboard.press('F3');await p.keyboard.press('Escape');await click('restart');await p.waitForSelector('aside:not([hidden])');await p.keyboard.press('Escape');await click('main menu')
await p.setViewport({width:960,height:540});await click('settings')
for(const value of [1,3,2]){console.log(await p.evaluate(v=>{const s=document.querySelector('select');s.value=v;s.dispatchEvent(new Event('input'));return document.querySelector('canvas').width},value))}
await click('back');const shot=async name=>{await wait(850);await p.screenshot({path:'v6'+name+'.jpg',quality:92})}
await shot('after-menu');await click('garage');await shot('fleet');await click('equip')
for(const track of ['desert','neon','alpine']){
await click('play');await click('quick');await click('continue');await click(track);await p.waitForSelector('aside:not([hidden])')
await p.keyboard.up('w');await p.keyboard.down('w');await p.waitForFunction(()=>document.querySelector('strong').innerText==='GO!',{polling:50,timeout:60000});await wait(1100);await shot(track==='desert'?'after':track)
if(track==='desert'){for(let i=1;i<5;i++){await p.keyboard.press('c');await shot('cam'+i)}await p.keyboard.press('c')}
await p.keyboard.up('w');await p.keyboard.press('Escape');await click('main menu');await p.waitForFunction(()=>document.querySelector('nav button')?.innerText.startsWith('PLAY'),{timeout:90000})}
await click('garage');await p.evaluate(()=>document.querySelectorAll('.swatch')[1].click());await click('equip');await p.reload();console.log('saved',await p.evaluate(()=>JSON.parse(localStorage.getItem('ace.v1')).paint[0]))
}finally{await browser.close()}})()




