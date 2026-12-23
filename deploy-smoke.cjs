const pup=require('puppeteer-core'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await pup.launch({executablePath:process.env.ACE_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,pipe:false,args:['--no-first-run','--disable-breakpad','--disable-crash-reporter','--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage(),fail=[],cars=new Set()
 await p.setViewport({width:1344,height:756});p.setDefaultTimeout(90000)
 p.on('pageerror',e=>fail.push(e.message))
 p.on('response',r=>{if(r.status()>=400)fail.push(r.status()+' '+r.url())})
 p.on('console',m=>{const s=m.text();if(m.type()==='error')fail.push(s.slice(0,200));if(s.includes('GLB verified'))cars.add(s)})
 const click=async t=>{await p.waitForFunction(t=>[...document.querySelectorAll('main button')].some(b=>b.innerText.toLowerCase().includes(t)),{},t)
 await p.evaluate(t=>[...document.querySelectorAll('main button')].find(b=>b.innerText.toLowerCase().includes(t)).click(),t);console.log(t)}
 const menu=async()=>{await p.waitForSelector('nav button');await p.evaluate(()=>{if(document.body.innerText.includes('SKIP INTRO'))document.querySelector('nav button').click()});await click('settings')}
 await p.goto(process.argv[2]||'http://localhost:5175/')
 await menu()
 const raw=await p.evaluate(async()=>{
  let blob
  const url=URL.createObjectURL
  URL.createObjectURL=b=>{blob=b;return url.call(URL,b)}
  document.addEventListener('click',e=>{if(e.target.tagName==='A')e.preventDefault()},true)
  const save=[...document.querySelectorAll('button')].find(b=>b.innerText.toLowerCase().includes('export save'))
  const prior=HTMLAnchorElement.prototype.click
  HTMLAnchorElement.prototype.click=()=>{}
  save.click();HTMLAnchorElement.prototype.click=prior;URL.createObjectURL=url
  return blob.text()
 })
 const progress=JSON.parse(raw);assert.equal(progress.format,'AceLap')
 const load=async obj=>{
 const dialog=p.waitForFileChooser();await click('import save');const chooser=await dialog
 const result=new Promise(resolve=>p.once('dialog',async d=>{const type=d.type();await d.accept();resolve(type)}))
 const f='acelap-save-fixture-'+process.pid+'.json';const fs=require('node:fs');fs.writeFileSync(f,JSON.stringify(obj),{flag:'wx'});try{await chooser.accept([require('node:path').resolve(f)]);return await result}finally{fs.unlinkSync(f)}
 }
 const initial=await p.evaluate(()=>localStorage['ace.v1'])
 assert.equal(await load({...progress,version:999}),'alert')
 assert.equal(await p.evaluate(()=>localStorage['ace.v1']),initial)
 progress.progress.credits=5432
 const nav=p.waitForNavigation()
 assert.equal(await load(progress),'confirm');await nav
 await menu()
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage['ace.v1']).credits),5432)
 p.once('dialog',d=>d.accept());await Promise.all([p.waitForNavigation(),click('undo import')])
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage['ace.v1']).credits),0)
 console.log('save round trip passed')
 await p.waitForSelector('nav button');await p.evaluate(()=>{if(document.body.innerText.includes('SKIP INTRO'))document.querySelector('nav button').click()})
 await click('play');await click('quick');await click('continue');await click('neon district')
 await p.waitForSelector('aside:not([hidden])');await p.keyboard.press('Enter')
 await p.waitForFunction(()=>document.querySelector('#grid').hidden && document.querySelector('#speed b'))
 await p.keyboard.down('w');await p.waitForFunction(()=>Number(document.querySelector('#speed b').textContent)>10)
 await p.keyboard.press('v');await p.keyboard.up('w')
 console.log('Loaded cars',cars.size,'errors',fail.slice(0,4));assert.equal(cars.size,12);assert.equal(fail.length,0)
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,450));process.exitCode=1})
