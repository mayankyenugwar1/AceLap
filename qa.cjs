const puppeteer=require('../TO DO DOO/node_modules/puppeteer-core');
(async()=>{const browser=await puppeteer.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--disable-crash-reporter','--disable-breakpad','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
const p=await browser.newPage();p.on('pageerror',e=>console.error(e));p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
await p.setViewport({width:640,height:360})
await p.goto(require('url').pathToFileURL(require('path').resolve('AceLap.html')).href,{timeout:60000})
const click=async t=>{console.log(t);await p.waitForFunction(t=>[...document.querySelectorAll('nav button')].some(b=>b.innerText.toLowerCase().includes(t)),{timeout:30000},t);await p.evaluate(t=>[...document.querySelectorAll('nav button')].find(b=>b.innerText.toLowerCase().includes(t)).click(),t)}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
await p.evaluate(()=>{if(document.body.innerText.toLowerCase().includes('skip'))document.querySelector('nav button').click()})
await click('settings');await p.evaluate(()=>{const s=document.querySelector('select');s.value=0;s.dispatchEvent(new Event('input'))});await click('back');await click('play');await click('quick');await click('continue');await click('desert');await p.waitForSelector('aside:not([hidden])')
await p.keyboard.down('w')
console.log(await p.evaluate(async()=>{const times=[];for(let i=0;i<12;i++){await new Promise(r=>requestAnimationFrame(r));times.push(performance.now())}
const gl=document.getElementById('view').getContext('webgl2')
return [gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),times,11000/(times[11]-times[0])] }))
}finally{await browser.close()}})()
