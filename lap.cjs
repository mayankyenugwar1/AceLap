const puppeteer=require(process.env.ACE_PUPPETEER||'puppeteer-core');
(async()=>{const {build}=await import('vite');
await build({build:{outDir:'test-dist'},plugins:[{
 name:'race-instrumentation',enforce:'pre',transform(code,id){
 if(!id.endsWith('/src/main.ts'))return
 return code.replace('const dt=clamp((now-last)/1000,0,.1)','const dt=screen===\'run\'?.1:clamp((now-last)/1000,0,.1)').replace('race.step(1/120,input,opt.Difficulty)','race.step(1/120,race.pilot(p,1),opt.Difficulty)')
 .replace('hud.classList.toggle',`const test=(window as any).inspection??={maxAngle:0,gates:[],time:0,d:0}
 if(test.q&&clock>0)test.maxAngle=Math.max(test.maxAngle,test.q.angleTo(camera.quaternion))
 test.q=camera.quaternion.clone()
 test.d=p.d;test.time=race.time;test.finish=p.finish;test.order=race.order().map(o=>[o.id,o.finish,o.gates])
 if(test.gates.at(-1)!==p.gates)test.gates.push(p.gates)
 hud.classList.toggle`)
 }
}]})
require('node:child_process').execFileSync(process.execPath,['portable.mjs','--test']);const browser=await puppeteer.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--disable-crash-reporter','--disable-breakpad','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
const p=await browser.newPage();p.on('pageerror',e=>console.error(e));p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
await p.setViewport({width:960,height:540})
await p.goto(require('url').pathToFileURL(require('path').resolve('test-dist/lap.html')).href,{timeout:60000})
const click=async t=>{console.log(t);await p.waitForFunction(t=>[...document.querySelectorAll('nav button')].some(b=>b.innerText.toLowerCase().includes(t)),{timeout:90000},t);await p.evaluate(t=>[...document.querySelectorAll('nav button')].find(b=>b.innerText.toLowerCase().includes(t)).click(),t)}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
await p.waitForSelector('nav button',{timeout:90000});console.log(await p.evaluate(()=>document.body.innerText.slice(0,180)));await p.evaluate(()=>{if(document.body.innerText.toLowerCase().includes('skip'))document.querySelector('nav button').click()})
await click('settings');await p.evaluate(()=>{const s=document.querySelector('select');s.value=2;s.dispatchEvent(new Event('input'))});await click('back');await click('garage');await wait(250);const shot=async n=>p.screenshot({path:'test'+n+'.jpg',quality:94});await shot('Garage');await click('main menu');await click('play');await click('quick');await click('continue');await click('neon');await p.waitForSelector('aside:not([hidden])')

await p.waitForFunction(()=>window.inspection?.d>194,{timeout:90000})
await shot('Tunnel')
await p.waitForFunction(()=>window.inspection?.finish>0,{timeout:360000,polling:250})
await wait(700);await shot('Results')
const info=await p.evaluate(()=>[window.inspection,document.body.innerText])
console.log(JSON.stringify(info))
if(info[0].gates.length!==25||!Number.isFinite(info[0].maxAngle))throw Error('Invalid checkpoint or camera data')
await click('retry');await p.waitForSelector('aside:not([hidden])');await p.keyboard.press('Escape');await click('main menu')
}finally{await browser.close()}})()