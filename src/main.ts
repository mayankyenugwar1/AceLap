import {parts,labels,type Kit} from './workshop'
import {redlines,tuneCar,rivals,rivalCar,stages} from './race'
import {evening} from './lighting'
import {showroomScene} from './showroom'
import './club.css'
import {loadMeridian} from './meridian'
import './style.css'
import {follow} from './camera'
import * as T from 'three'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {sparks,tireCloud,optics} from './effects'
import {vehicle,V} from './models'
import {circuit,studio,landscape} from './world'
import {Race,names,tracks,modes,specs,paints,clamp} from './race'
import {crash,rev,audio,tone,startAudio} from './sound'
const el=<E extends HTMLElement=HTMLElement>(s:string)=>document.querySelector(s) as E
const main=el('main'),hud=el('aside'),canvas=el<HTMLCanvasElement>('#view')
const renderer=new T.WebGLRenderer({canvas,antialias:true})
renderer.info.autoReset=false
const composite=optics(renderer)
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02
const camera=new T.PerspectiveCamera(52,1,.045,1100)
const env=new RoomEnvironment(),pm=new T.PMREMGenerator(renderer),texture=pm.fromScene(env).texture
const hdr=evening(),night=pm.fromEquirectangular(hdr).texture
hdr.dispose();env.dispose();pm.dispose()
let scene=new T.Scene(),cars:ReturnType<typeof vehicle>[]=[],path=circuit(0),race=new Race(path,0,0)
const defaults={stage:0,kits:names.map(()=>({} as Kit)),plates:names.map(()=>'ACELAP'),levels:names.map(()=>[0,0,0,0,0,0]),finishes:names.map(()=>0),rims:names.map(()=>0),credits:0,xp:0,wins:0,total:0,owned:[0],car:0,track:0,paint:paints.slice(),records:[] as {time:number,track:number,car:number,event?:number}[],points:[0,0,0,0,0,0],round:0,
 options:{Damage:1,Vibration:1,Master:65,Music:0,Engine:86,Tires:84,Nitrous:82,Environment:70,Effects:55,Graphics:2,Shadows:1,Particles:1,Shake:1,Difficulty:1,Handling:0,Assist:1,Distance:100,FOV:51,Sensitivity:100,Sound:1} as Record<string,number>}
let data:typeof defaults=JSON.parse(localStorage.getItem('ace.v1')||'null')||structuredClone(defaults)
data.finishes??=names.map(()=>0);data.rims??=names.map(()=>0)
data.stage??=0
for(const id of [8,9,10])if(!data.owned.includes(id))data.owned.push(id)
if(data.paint.length<10)data.paint.splice(8,1,'#ff810c','#194795','#f3f5f8')
for(const key of ['kits','levels','plates','paint','finishes','rims'] as const){
 data[key]??=structuredClone(defaults[key]) as never
 for(let i=data[key].length;i<names.length;i++)data[key][i]=structuredClone(defaults[key][i]) as never
}
let shop=0,ownedOnly=false,stage=0,inspect=0
data.options={...defaults.options,...data.options}
const save=()=>localStorage.setItem('ace.v1',JSON.stringify(data))
let opt=data.options,screen='intro',mode=0,preview=data.car,orbit=.89,cam=0,clock=-4,accum=0,steer=0,frame=0,gear=0,drag=0
const keys=new Set<string>()
const fmt=(n:number)=>{const cs=Math.round(n*100);return isFinite(n)?Math.floor(cs/6000)+':'+((cs%6000)/100).toFixed(2).padStart(5,'0'):'--:--'}
const eventId=()=>mode===6?6:mode===4?4:0
const venue=()=>mode===6?'Drag strip / 402 m':tracks[data.track]
const best=()=>Math.min(Infinity,...data.records.filter(r=>(r.event||0)===eventId()&&(mode===6||r.track===data.track)).map(r=>r.time))
function resize(){
 renderer.setPixelRatio([.65,.85,1,Math.min(2,devicePixelRatio*1.25)][opt.Graphics]);renderer.setSize(innerWidth,innerHeight)
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.shadowMap.enabled=!!opt.Shadows
}
window.onresize=resize;resize()
function clear(){
 scene.traverse(o=>{o.userData.release?.();if(o instanceof T.Mesh||o instanceof T.Points||o instanceof T.LineSegments){if(!o.userData.shared)o.geometry.dispose();o.material.normalMap?.dispose();o.material.map?.dispose();o.material.roughnessMap?.dispose();o.material.dispose();if(o instanceof T.InstancedMesh)o.dispose()}if(o instanceof T.DirectionalLight)o.shadow.dispose()})
 scene=new T.Scene();scene.environment=texture;scene.environmentIntensity=.64
}
let victory=0
let snap=true,photoAngle=0,photoHeight=1.4,photoRadius=6
function photo(){
 screen='photo';main.hidden=hud.hidden=true;keys.clear()
 photoAngle=cars[0].root.rotation.y+2.7
 cars[0].chassis.visible=true;cars[0].cockpit.visible=false
}
let rim:T.PointLight,sun:T.DirectionalLight,head:T.SpotLight
function showroom(){
 clear();rim=showroomScene(scene,opt.Graphics);cars=[vehicle(preview,data.paint[preview],data.finishes[preview],data.rims[preview],opt.Damage?data.kits[preview]:{...data.kits[preview],Damage:0},data.plates[preview])];scene.add(cars[0].root);orbit=1.035
}
const button=(name:string,fn:()=>void,primary=false)=>{
 const b=document.createElement('button');b.innerHTML=name;b.className=primary?'primary':''
 b.onclick=()=>{startAudio();tone(510);fn()};b.onmouseenter=()=>tone(310,.04);el('nav').append(b);return b
}
function panel(title:string,content='',label='Own the Track.   /   Legacy'){
 main.dataset.screen=title;main.hidden=false;hud.hidden=true;screen=title;keys.clear()
 main.innerHTML='<h1>Ace<i>Lap</i></h1><small>'+label+'</small><header>LV '+(1+Math.floor(data.xp/500))+'  /  <i>'+data.credits+' CR</i>  /  '+data.wins+' WINS  '+data.total+' STARTS</header><nav><h2>'+title+'</h2>'+content+'</nav><footer>'+tracks[data.track]+'  //  0'+(data.track+1)+'<br><b>'+names[preview]+'</b></footer>'
}
function menu(){
 shop=inspect=0;ownedOnly=false;
 preview=data.car;showroom();panel('')
 button('Play →',choose,true);button('Garage',()=>garage(menu));button('The Apex List',apex);button('Select track',()=>select(menu));button('Leaderboard',leader);button('Settings',settings)
 button('How to play',()=>{panel('Controls','<article>WASD / Arrows  Drive<br>Space  Drift & recharge<br>Shift  Nitro<br>C  Camera  R  Recover   P  Photo mode   F3  Telemetry<br>Esc  Pause  M  Sound<p>Follow the cyan gates. Ease off before bends and steer into the turn. Cross all eight gates in order to count a lap.</p>Gamepad  Left stick, triggers, A drift, B boost.</article>');button('Back',menu)})
 button('Credits',()=>{panel('Credits','<article>AceLap / Original circuits, vehicles and synthesized audio.<p>Built with Three.js, Vite, TypeScript and Web Audio.</p></article>');button('Back',menu)})
}
function apex(){
 panel('The Apex List','<article><small>'+data.stage+' / 15 DEFEATED &nbsp; '+data.xp+' REP</small>'+rivals.map((name,i)=>'<div class="rival '+(i===data.stage?'current':'')+'">'+(15-i)+' &nbsp; '+name+'<span>'+(i<data.stage?'WON':names[rivalCar(i)])+'</span></div>').join('')+'</article>','Build your legacy')
 const i=Math.min(14,data.stage)
 button((i===14?'Final championship':'Challenge '+rivals[i])+' / '+tracks[stages[i]],()=>{mode=7;stage=i;garage(()=>{data.track=stages[i];launch()})},true)
 button('Back',menu)
 el('.current')?.scrollIntoView({block:'nearest'})
}
function choose(){
 panel('Race mode')
 modes.slice(0,7).forEach((m,i)=>button(m+(i===3&&data.round?' • Round '+(data.round+1):''),()=>{mode=i;garage(()=>{if(mode===6){launch()}else if(mode===3){data.track=data.round;launch()}else select(launch)})}))
 button('Back',menu)
}
const thumbs=new Map<string,string>()
function thumbnail(i:number){
 const key=i+data.paint[i]+data.finishes[i]+data.rims[i]+JSON.stringify(data.kits[i])+data.plates[i]
 if(thumbs.has(key))return thumbs.get(key)!
 const temp=new T.Scene(),cam=new T.PerspectiveCamera(30,2.2,.1,25)
 temp.environment=texture;temp.background=new T.Color(0x0d131d)
 const model=vehicle(i,data.paint[i],data.finishes[i],data.rims[i],data.kits[i],data.plates[i]);temp.add(model.root,new T.HemisphereLight(0xffffff,0x545b67,1.6))
 cam.position.set(4,1.78,3.9);cam.lookAt(0,.66,0)
 const rt=new T.WebGLRenderTarget(220,100,{colorSpace:T.SRGBColorSpace})
 renderer.setRenderTarget(rt);renderer.render(temp,cam)
 const pixels=new Uint8Array(220*100*4);renderer.readRenderTargetPixels(rt,0,0,220,100,pixels)
 renderer.setRenderTarget(null);rt.dispose()
 temp.traverse(o=>{if(o instanceof T.Mesh){if(!o.userData.shared)o.geometry.dispose();o.material.normalMap?.dispose();o.material.map?.dispose();o.material.dispose()}})
 const canvas=document.createElement('canvas');canvas.width=220;canvas.height=100
 canvas.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(pixels),220,100),0,0)
 const url=canvas.toDataURL();if(thumbs.size>32)thumbs.clear();thumbs.set(key,url);return url
}
function garage(next:()=>void){
 const j=preview,[v,a,h,b,n,cost]=tuneCar(j,data.levels[j])
 panel('Garage','<h3>'+names[j]+'</h3><small>'+Math.round(v*3.6)+' KM/H &nbsp; / &nbsp; '+n+' S BOOST</small>',data.owned.includes(j)?'Collection / Owned':'Dealership / Preview')
 const right=document.createElement('div');right.className='ratings'
 right.innerHTML='<small>Vehicle specs</small>'+['Speed','Acceleration','Handling','Braking','Nitro'].map((k,i)=>'<label>'+k+'<progress max="1" value="'+tuneCar(j,data.levels[j])[i]/[84,24,1.32,40,8][i]+'"></progress></label>').join('')+'<small>Drag to orbit</small>'
 main.append(right)
 const rail=document.createElement('div');rail.className='fleet';main.append(rail)
 names.forEach((name,i)=>{
 if(ownedOnly&&!data.owned.includes(i))return
 const card=button('<img alt="" src="'+thumbnail(i)+'"><span>'+name+'</span>',()=>{preview=i;const spin=orbit;showroom();orbit=spin;garage(next);canvas.animate([{opacity:.76},{opacity:1}],{duration:185})})
 if(i===j)card.className='chosen';card.dataset.car=String(i);card.title=name
 rail.append(card)
 })
 const refresh=()=>{const angle=orbit,scroll=right.scrollTop;save();showroom();orbit=angle;garage(next);el('.ratings').scrollTop=scroll}
 const tab=(title:string,fn:()=>void)=>{const b=button(title,fn);b.className='finish';right.append(b);return b}
 if(shop)right.innerHTML='<small>'+ (shop===1?'Body shop':shop===2?'Performance':'Paint studio')+'</small>'
 if(!shop){
 tab('Body shop',()=>{shop=1;garage(next)})
 tab('Paint & wheels',()=>{shop=3;garage(next)})
 tab('Performance',()=>{shop=2;garage(next)})
 tab('Rev engine',()=>rev(j))
 if(data.kits[j].Damage)tab('Repair body / Free',()=>{data.kits[j].Damage=0;refresh()})
 }else{
 tab('Back to garage',()=>{shop=0;garage(next)})
 if(shop===2){
 const tiers=['Top speed','Acceleration','Handling','Brakes','Nitro','Traction']
 tiers.forEach((name,i)=>{
 const level=data.levels[j][i],cost=150*(1+level)
 const gain=[4.3,10.5,5.7,8.5,18,4.7][i]
 const b=tab(name+' '+level+'/3 '+(level===3?'MAX':cost+' CR'),()=>{
 if(!data.owned.includes(j)){b.innerText='Purchase car first';return}
 if(level>=3)return
 if(data.credits<cost){b.innerText='Need '+(cost-data.credits)+' CR';return}
 data.credits-=cost;data.levels[j][i]++;save();garage(next)
 })
 b.title=level===3?'Fully upgraded':'Next tier adds '+gain+'% of factory '+name.toLowerCase()
 })
 }else{
 for(const [name,list,choices] of [['Finish',data.finishes,['Metallic','Matte','Gloss','Pearl']],['Alloy',data.rims,['Factory','Silver','Bronze','Graphite']]] as const){
 if(shop===3)tab(name+' / '+choices[list[j]],()=>{list[j]=(list[j]+1)%choices.length;refresh()})
 }
 Object.keys(parts).forEach((key,i)=>{
 if((shop===1)!==(i<9))return
 const kit=data.kits[j],value=kit[key]||0
 const b=tab(labels[i]+' / '+parts[key][value],()=>{
 const newValue=(value+1)%parts[key].length
 if(key==='Vinyl'&&newValue===3&&!data.stage){b.innerText='Beat Reed for Heritage';kit[key]=0;save();return}
 kit[key]=newValue;orbit=([1,5,8].includes(i)?2.71:[0,4,10].includes(i)?.49:1.33);refresh()
 })
 })
 if(shop===3){
 const plate=document.createElement('input');plate.maxLength=8;plate.value=data.plates[j];plate.setAttribute('aria-label','Number plate');right.append(plate)
 const color=document.createElement('input');color.type='color';color.value=data.paint[j];color.setAttribute('aria-label','Custom paint');color.onchange=()=>{data.paint[j]=color.value;refresh()};right.append(color)
 tab('Apply plate',()=>{data.plates[j]=plate.value.toUpperCase().replace(/[^A-Z0-9 -]/g,'').trim()||'ACELAP';orbit=3.11;refresh()})
 }
 }
 }
 paints.forEach(color=>{const b=button('',()=>{data.paint[j]=color;refresh()});b.className='swatch';b.style.background=color;b.title=color;b.setAttribute('aria-label','Paint '+color);if(data.paint[j]===color)b.style.outline='2px solid white'})
 if(data.owned.includes(j))button(next===menu?'Equip':'Continue →',()=>{data.car=j;save();next()},true)
 else{const b=button('Unlock • '+cost+' CR',()=>{if(j===7&&data.stage<3){b.innerText='Win 3 rival races';return}if(data.credits>=cost){data.owned.push(j);data.credits-=cost;save();garage(next)}else b.innerText='Need '+(cost-data.credits)+' more CR'})}
 button(ownedOnly?'Dealership':'Owned cars',()=>{ownedOnly=!ownedOnly;if(ownedOnly)preview=data.car;shop=0;showroom();garage(next)})
 button('Inspect',()=>{inspect=(inspect+1)%4;orbit=[1.035,2.65,1.57,.42][inspect]})
 button('Main menu',menu)
}
function select(next:()=>void){
 panel('Circuit')
 tracks.forEach((name,i)=>button(name+'  /  '+Math.round(circuit(i).length)+' m',()=>{data.track=i;save();next()},i===data.track))
 button('Back',menu)
}
function leader(){
 panel('Local bests','<article>'+(data.records.length?[...data.records].sort((a,b)=>a.time-b.time).slice(0,20).map(r=>'<p><i>'+fmt(r.time)+'</i> '+(r.event===6?'Drag strip':tracks[r.track]+(r.event===4?' / Sprint':''))+'<br>'+names[r.car]+'</p>').join(''):'Finish a timed event to record a lap.')+'</article>');button('Back',menu)
}
function settings(){
 const lists:Record<string,string[]>={Damage:['Off','On'],Vibration:['Off','On'],Handling:['Arcade','Sport','Simulation-inspired'],Assist:['Off','On'],Graphics:['Low','Medium','High','Ultra'],Difficulty:['Easy','Normal','Hard'],Particles:['Off','Low','High'],Shadows:['Off','Low','High'],Sound:['Off','On'],Shake:['Off','On']}
 panel('Settings','<article>'+Object.keys(opt).map(k=>'<label>'+k+(lists[k]?'<select>'+lists[k].map((v,i)=>'<option '+(opt[k]===i?'selected':'')+' value="'+i+'">'+v+'</option>').join('')+'</select>':'<input type=range min="'+(k==='FOV'?46:k==='Distance'?90:k==='Sensitivity'?50:0)+'" max="'+(k==='FOV'?74:k==='Distance'?135:k==='Sensitivity'?150:100)+'" value="'+opt[k]+'">')+'</label>').join('')+'</article>')
 main.querySelectorAll<HTMLInputElement>('select,input').forEach((e,i)=>e.oninput=()=>{opt[Object.keys(opt)[i]]=+e.value;resize();save()})
 button('Fullscreen',()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())
 button('Reset progress',()=>{if(confirm('Erase all progress and settings?')){data=structuredClone(defaults);opt=data.options;save();resize();menu()}})
 button('Back',menu)
}
let smoke:ReturnType<typeof tireCloud>,marks:T.Mesh,trail=0
const contacts=[new V(),new V()]
let previousTracks:T.Vector3[]=[]
function rubber(root:T.Object3D,active:boolean){
 if(!active){previousTracks=[];return}
 const offset=new V(.098,0,0).applyQuaternion(root.quaternion)
 const edges=contacts.flatMap(v=>[v.clone().sub(offset),v.clone().add(offset)])
 const distance=previousTracks.length?edges[0].distanceTo(previousTracks[0]):Infinity
 if(distance<.12)return
 if(distance<8){
 const attr=marks.geometry.attributes.position
 for(const k of [0,2]){
 const start=(trail++%320)*6
 ;[previousTracks[k],edges[k],previousTracks[k+1],edges[k],edges[k+1],previousTracks[k+1]].forEach((v,i)=>attr.setXYZ(start+i,v.x,v.y,v.z))
 }
 attr.needsUpdate=true;marks.geometry.setDrawRange(0,Math.min(320,trail)*6)
 }
 previousTracks=edges
}
let debris:ReturnType<typeof sparks>
function launch(){
 panel('Loading','<progress></progress>',mode===6?'402 m / Drag strip':tracks[data.track]);save()
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
 const track=mode===6?7:data.track;clear();path=circuit(track);sun=landscape(scene,track,path,opt.Graphics,mode)
 if(data.track===0&&mode!==6)scene.environment=night
 sun.castShadow=!!opt.Shadows;sun.shadow.mapSize.setScalar(opt.Shadows===2?2048:512);Object.assign(sun.shadow.camera,{left:-23,right:23,top:23,bottom:-23});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.0005
 race=new Race(path,mode,data.car,data.levels[data.car],stage);race.handling=opt.Handling;race.assist=!!opt.Assist;race.sensitivity=opt.Sensitivity/100
 debris=sparks(scene)
 cars=race.cars.map(c=>{const boss=c.id===1&&mode===7;const car=vehicle(c.model,boss?paints[stage%paints.length]:c.id?paints.filter(v=>v!==data.paint[data.car])[c.id-1]:data.paint[c.model],c.id?0:data.finishes[c.model],c.id?stage%4:data.rims[c.model],boss?{Vinyl:stage%3+1,WingKit:stage%2,WheelKit:1,Stripes:stage%4}:c.id?{}:opt.Damage?data.kits[c.model]:{...data.kits[c.model],Damage:0},boss?rivals[stage]:c.id?'ACELAP':data.plates[c.model]);if(!c.id&&opt.Graphics>=2){car.chassis.add(car.flare);if(mode!==6&&(data.track===0||data.track===3))car.root.add(car.reflection)};scene.add(car.root);return car})
 head=new T.SpotLight(0xbdffff,105,42,.52,.6);scene.add(head,head.target)
 smoke=tireCloud(scene)
 const tracksGeo=new T.BufferGeometry()
 tracksGeo.setAttribute('position',new T.BufferAttribute(new Float32Array(320*18),3).setUsage(T.DynamicDrawUsage));tracksGeo.setDrawRange(0,0)
 marks=new T.Mesh(tracksGeo,new T.MeshBasicMaterial({color:0x0b1019,side:T.DoubleSide,transparent:true,opacity:.48,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
 marks.frustumCulled=false;marks.renderOrder=2;scene.add(marks);trail=0;previousTracks=[]
 delete el("#grid").dataset.step;victory=0;snap=true;clock=-4;accum=steer=gear=0;resume()
 }))
}
function resume(){screen='run';main.hidden=true;hud.hidden=false;keys.clear()}
function pause(){panel('Paused');button('Resume',resume,true);button('Photo mode / Arrows + W S / Esc',photo);button('Restart',launch);button('Main menu',menu)}
const driver=(i:number)=>mode===7&&i===1?rivals[stage]:['You','Nova','Kai','Ash','Lux','Rio'][i]
function results(){
 const p=race.cars[0],order=race.order(),rank=order.indexOf(p)+1,record=p.best<best()
 const won=mode===7&&rank===1&&stage===data.stage
 if(won)data.stage++
 const cr=(won?650+stage*80:mode===5?p.drift>=300?480:65:mode===6?rank===1?180:65:mode===1?100:420-45*rank)+Math.floor(p.drift/100),xp=Math.round(cr/2)
 data.records.push({event:eventId(),time:p.best,track:data.track,car:data.car});data.total++;data.credits+=cr;data.xp+=xp;if(rank===1&&mode!==1&&(mode!==5||p.drift>=300))data.wins++
 const cup=mode===3,final=cup&&data.round===2
 if(cup){if(!data.round)data.points.fill(0);order.forEach((c,i)=>data.points[c.id]+=[10,7,5,3,2,1][i]);data.round=(data.round+1)%3}
 victory=2.8;save();tone(880,.8)
 panel(won?stage===14?'Apex champion':'Rival beaten':mode===5?p.drift>=300?'Drift gold':'Target 300':final?'Cup final':mode===1?'Time trial':'P'+rank+' / '+order.length,'<article><i>'+(record?'PERSONAL BEST ':'')+fmt(p.best)+'</i><p>Total '+fmt(p.finish)+'  '+Math.round(p.distance*3.6/p.finish)+' km/h<br>Drift '+Math.floor(p.drift)+'  +'+cr+' CR  +'+xp+' XP</p>'+ (final?[...order].sort((a,b)=>data.points[b.id]-data.points[a.id]):order).map((c,i)=>(i+1)+' '+driver(c.id)+' '+(c.finish?fmt(c.finish):'Racing  '+clamp(Math.floor(c.d/path.length*800/race.goal),0,99)+'%')+(cup?'  '+data.points[c.id]+' pts':'')).join('<br>')+'</article>',venue())
 if(won)el('article').insertAdjacentHTML('afterbegin','<p>'+ (stage===0?'Heritage livery unlocked':stage===2?'Solace GT available':stage===14?'Apex List complete':'Next rival / '+rivals[stage+1])+'</p>')
 el('footer').textContent=venue()+' / '+names[data.car]
 el('article').animate([{opacity:0,transform:'translateX(-16px)'},{opacity:1,transform:'none'}],{duration:320})
 if(!cup&&!won)button('Retry',launch);if(mode===7)button('The Apex List',apex)
 button(cup&&!final?'Next race':'Next event',()=>{if(cup&&!final){data.track=data.round;launch()}else choose()},true);button('Main menu',menu)
}
function press(k:string){
 startAudio()
 if(screen==='intro'){menu();return}
 if(screen==='photo'){if(k==='Escape'||k==='KeyP'){snap=true;pause()}else keys.add(k);return}
 if(screen==='run'&&k==='KeyP'){photo();return}
 if(k==='KeyM'){opt.Sound=1-opt.Sound;save();return}
 if(k==='Escape'){if(screen==='run')pause();else if(screen==='Paused')resume();return}
 if(screen!=='run')return
 if(k==='Enter'&&clock<0){clock=0;snap=true}
 if(k==='KeyC'){cam=(cam+1)%5;snap=true}
 if(k==='KeyR'){const p=race.cars[0];race.recover(p);steer=0;snap=true}
 keys.add(k)
}
onkeydown=e=>{
 if(e.target instanceof HTMLInputElement)return
 if(e.code==='F3'){e.preventDefault();if(!e.repeat){showDebug=!showDebug;debug.hidden=!showDebug}return}
 if(screen==='run')e.preventDefault()
 if(e.repeat)return
 if(screen==='Garage'&&['ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();const cards=Array.from(main.querySelectorAll<HTMLButtonElement>('.fleet button'));cards[(cards.findIndex(b=>b.classList.contains('chosen'))+(e.code==='ArrowLeft'?cards.length-1:1))%cards.length].click();return}
 if(!main.hidden&&['ArrowDown','ArrowUp'].includes(e.code)&&!(e.target instanceof HTMLSelectElement)){
 e.preventDefault();const bs=Array.from(main.querySelectorAll('button'));bs[(bs.indexOf(document.activeElement as HTMLButtonElement)+(e.code==='ArrowUp'?-1:1)+bs.length)%bs.length]?.focus();return
 }
 press(e.code)
}
onkeyup=e=>keys.delete(e.code)
onblur=()=>{keys.clear();if(screen==='run')pause()}
main.onpointerdown=e=>{if(screen==='Garage'&&!(e.target as HTMLElement).closest('button,input,.ratings'))drag=e.clientX}
onpointermove=e=>{if(drag){orbit+=(e.clientX-drag)*.01;drag=e.clientX}}
onpointerup=()=>drag=0
hud.querySelectorAll('button').forEach(b=>{b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);press(b.dataset.k!)};b.onlostpointercapture=()=>keys.delete(b.dataset.k!)})
const map=el<HTMLCanvasElement>('#map').getContext('2d')!
function drawMap(){
 map.clearRect(0,0,220,180);map.beginPath()
 const player=race.cars[0],a=player.heading
 const project=(p:{x:number,z:number})=>{const x=p.x-player.X,z=p.z-player.Z;return [110-(x*Math.cos(a)+z*Math.sin(a))*.41,126+(x*Math.sin(a)-z*Math.cos(a))*.41] as const}
 if(mode===6){map.moveTo(...project(path.pos(0)));map.lineTo(...project(path.pos(path.length/8)))}else for(let i=0;i<=120;i++)map.lineTo(...project(race.road.point(Math.floor(i*race.road.points.length/120))))
 map.strokeStyle='#071121';map.lineWidth=9;map.stroke();map.strokeStyle='#dce5ef';map.lineWidth=3;map.stroke()
 map.fillStyle='#ffe355';map.beginPath();map.arc(...project(path.pos((player.gates+1)*path.length/8)),5,0,7);map.fill()
 for(const c of [...race.cars].reverse()){map.beginPath();map.arc(...project(path.pos(c.d,c.x)),c.id?4:6,0,7);map.fillStyle=c.id?'#ff3252':'cyan';map.fill()}
}
const down=(...codes:string[])=>Number(codes.some(k=>keys.has(k)))
let nowHud=1,showDebug=false,average=.016
const debug=document.createElement('pre');hud.append(debug)
debug.style.cssText='position:absolute;left:2%;top:24%;background:#041024e8;color:#9ff;padding:12px;font:12px monospace;pointer-events:none'
debug.hidden=true
function drive(dt:number){
 nowHud+=dt;average+=(dt-average)*.08
 const pad=navigator.getGamepads?.()[0]
 const p=race.cars[0],old=Math.ceil(clock)
 clock+=dt
 if(old!==Math.ceil(clock)&&clock<=1)tone(clock>0?950:440,.24)
 const target=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')||(Math.abs(pad?.axes[0]||0)>.12?pad!.axes[0]:0)
 steer=target
 const input={turn:steer,gas:down('KeyW','ArrowUp')-down('KeyS','ArrowDown')||((pad?.buttons[7]?.value||0)-(pad?.buttons[6]?.value||0)),brake:!!(down('Space')||pad?.buttons[0]?.pressed),nitro:!!(down('ShiftLeft','ShiftRight')||pad?.buttons[1]?.pressed)}
 if(clock>=0)accum+=Math.min(dt,clock)
 if(clock<0)p.rpm=960+(input.gas>0?3520+1300*Math.sin(clock*10):Math.max(0,1-Math.abs(clock+3.5)*2)*2080)
 const gate=p.gates,hit=p.event
 while(accum>=1/120&&!p.finish){race.step(1/120,input,opt.Difficulty);accum-=1/120}
 if(gate!==p.gates&&!p.finish){
 const tag=el('#notice')
 tag.textContent=p.gates%8?'CHECKPOINT  '+(p.gates%8)+' / 8':'LAP  '+p.laps
 if(!(p.gates%8))tag.textContent='LAP '+p.laps+' COMPLETE'
 tag.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,offset:.15},{opacity:1,offset:.7},{opacity:0}],{duration:1100})
 }
 if(hit!==p.event){
 crash(p)
 const strength=Math.min(1,p.force/18)
 if(opt.Vibration)void pad?.vibrationActuator?.playEffect?.('dual-rumble',{duration:70+strength*180,strongMagnitude:strength,weakMagnitude:strength*.69}).catch(()=>{})
 if(opt.Damage&&p.force>3){
 const k=data.kits[p.model],dx=p.hx-p.X,dz=p.hz-p.Z
 k.dx=clamp(dx*Math.cos(p.heading)+dz*Math.sin(p.heading),-1,1)
 k.dz=clamp(dz*Math.cos(p.heading)-dx*Math.sin(p.heading),-2.24,2.24)
 k.Damage=Math.min(1,(k.Damage||0)+strength*.75)
 cars[0].scar?.set(k.dx,.51,k.dz,k.Damage);save()
 }
 }
 const next=p.gear;if(gear!==next)gear=next
 for(const c of race.cars){
 const car=cars[c.id],root=car.root
 const grade=path.dir(c.d).y
 const mix=snap||c.finish?1:clamp(accum*120,0,1)
 const visualD=c.prevD+(c.d-c.prevD)*mix
 const heading=c.prevHeading+Math.atan2(Math.sin(c.heading-c.prevHeading),Math.cos(c.heading-c.prevHeading))*mix
 root.position.set(c.prevX+(c.X-c.prevX)*mix,path.pos(visualD,c.x).y+.014,c.prevZ+(c.Z-c.prevZ)*mix)
 root.rotation.set(-Math.asin(grade)*Math.cos(c.yaw),-heading,0,'YXZ')
 root.visible=!c.finish||!c.id
 car.detail(Math.hypot(c.X-p.X,c.Z-p.Z),opt.Graphics);car.animate(c.finish?0:c.v*dt,-c.delta,c.braking,opt.Particles?c.boostFX:0,c.roll,c.pitch,!c.id&&clock>=-2.5&&(cam===2||cam===3),opt.Particles?c.pop/.112:0,c.curb*Math.sign(c.x))
 }
 const origin=cars[0].root.position,t=new V(-Math.sin(p.heading),path.dir(p.d).y*Math.cos(p.yaw),Math.cos(p.heading))
 sun.target.position.copy(origin);sun.position.copy(origin).add(mode!==6&&data.track===3?new V(11,12,58):new V(30,55,20))
 const distance=((p.d%path.length)+path.length)%path.length
 const underground=mode!==6&&data.track===0&&distance>180&&distance<274
 if(mode!==6&&data.track===0){sun.intensity+=((underground?.14:.84)-sun.intensity)*(1-Math.exp(-dt*8));scene.environmentIntensity+=((underground?.23:.58)-scene.environmentIntensity)*(1-Math.exp(-dt*7))}
 head.intensity+=((underground?238:88)-head.intensity)*(1-Math.exp(-dt*9))
 head.visible=mode!==6&&data.track===0;head.position.copy(origin).addScaledVector(t,2.2).y+=.85;head.target.position.copy(origin).addScaledVector(t,17)
 const player=cars[0]
 player.root.updateMatrixWorld()
 player.rear.forEach((wheel,i)=>{
  const at=contacts[i].copy(wheel.position)
  at.y+=.006-.38
  at.applyMatrix4(player.root.matrixWorld)
 })
 debris(dt,p,origin.y,!!opt.Particles&&((hit!==p.event&&p.force>6)||(p.contact>0&&p.speed>14&&frame%3===0)),hit!==p.event)
 smoke(dt,p,contacts,opt.Particles)
 rubber(player.root,!!opt.Particles&&(p.squeal>.09||p.scrub>.55)&&!snap)
 follow(camera,p,path,origin,cam,dt,clock,opt.Shake,snap,opt.Distance,opt.FOV);snap=false
 hud.classList.toggle('boost',p.boostFX>.12)
 const meter=el<HTMLProgressElement>('#speed progress')
 if(meter){meter.max=p.stats[4];meter.value=p.tank}
 const countdown=el('strong')
 const grid=el('#grid')
 grid.hidden=clock>=.7
 if(!grid.hidden){
 const step=clock<0?Math.ceil(-clock):0
 if(grid.dataset.step!==String(step)){
 grid.dataset.step=String(step)
 grid.innerHTML='<div>'+[1,2,3].map(i=>'<i style="background:'+(step===0?'#61fcb5':i<=4-step?'#ff3049':'#343846')+'"></i>').join('')+'</div>'+(step===4?(race.cars.length>1?driver(1)+' / '+names[race.cars[1].model]:names[p.model]):step?'ENTER TO SKIP':'')
 }
 }
 if(old!==Math.ceil(clock)&&clock<=1)countdown.animate([{opacity:0,scale:'1.42'},{opacity:1,scale:'1'}],{duration:195})
 countdown.innerText=clock< -3?'':clock<0?String(Math.ceil(-clock)):clock<.75?'GO!':(p.vx*path.dir(p.d).x+p.vz*path.dir(p.d).z)< -2?'WRONG WAY':p.sliding?'×'+p.combo.toFixed(1)+'　+'+Math.floor(p.drift):''
 if(nowHud>=.05||snap){nowHud=0;
 drawMap()
 if(showDebug){
 const n=(x:number)=>x.toFixed(2)
 debug.textContent=[
 'FPS '+Math.round(1/average)+'   '+n(average*1000)+' ms   Physics 120 Hz',
 'Speed '+n(p.speed*3.6)+' km/h   Local m/s '+n(p.v)+' / '+n(p.side),
 'Input '+n(p.input)+'   Steer '+n(p.delta*57.3)+' deg',
 'Yaw '+n(p.omega*57.3)+' deg/s   Slip '+n(p.slip*57.3)+' deg',
 'Surface grip '+n(p.grip)+'   Roll '+n(p.roll*57.3)+' deg',
 'Drive '+n(p.accel)+' m/s2   Brake '+(p.braking?Math.round(Math.abs(p.accel)*1380):0)+' N est.',
 'Gear '+p.gear+'   RPM '+Math.round(p.rpm)+'   Contact '+(p.impact||p.contact?'yes':'no'),
 'Tire '+n(p.squeal)+'  Boost '+n(p.boostFX)+'  Tank '+n(p.tank)+'  FOV '+n(camera.fov),
 'Camera '+n(camera.position.distanceTo(origin))+' m   Calls '+renderer.info.render.calls+'   Triangles '+renderer.info.render.triangles
 ].join('\n')
 }
 const ranking=race.order(),rank=ranking.indexOf(p)
 const lead=ranking[rank-1]||ranking[rank+1]
 const gap=(o:typeof p)=>{
 const i=Math.floor(Math.min(o.d,p.d)/10)
 return i>=0&&o.splits[i]!=null&&p.splits[i]!=null?((o.splits[i]-p.splits[i])>=0?'+':'')+(o.splits[i]-p.splits[i]).toFixed(2)+' s':Math.round(Math.abs(o.d-p.d))+' m'
 }
 const field=ranking.length===1?'':ranking.slice(Math.max(0,Math.min(rank-1,ranking.length-3)),Math.max(3,Math.min(rank+2,ranking.length))).map(o=>'<div class="row '+(o===p?'self':'')+'"><span>'+(ranking.indexOf(o)+1)+' &nbsp; '+driver(o.id)+'</span><span>'+(o===p?'':o.finish?'FIN':gap(o))+'</span></div>').join('')
 el('#stats').innerHTML=(lead?'<small>Position</small><br><b>0'+(rank+1)+'</b> / 0'+ranking.length+'<div class="order">'+field+'</div>':'<i>'+modes[mode]+'</i>')+'<div class="timing"><small>LAP　'+(p.laps+1)+(mode===2?'':race.goal<=8?'/1':'/3')+'</small><br>'+fmt(race.time)+'<br><small>BEST　'+fmt(Math.min(best(),p.best))+'</small></div><div class="gates">GATE　'+(1+p.gates%8)+' / 8　 ·　 DRIFT '+Math.floor(p.drift)+'</div>'
 if(mode===4||mode===6)el('.timing').innerHTML='<small>'+Math.max(0,Math.ceil(path.length*race.goal/8-p.d))+' M LEFT</small><br>'+fmt(race.time)
 if([4,5,6].includes(mode))el('.gates').innerText=mode===5?'DRIFT '+Math.floor(p.drift)+' / 300':'GATE '+Math.min(p.gates+1,race.goal)+' / '+race.goal
 const speed=el('#speed')
 speed.style.setProperty('--rpm',p.rpm/redlines[p.model]*264+'deg')
 if(!speed.querySelector('progress'))speed.innerHTML='<i>'+(p.v<-.2?'R':'G'+gear)+'</i><br><b>'+Math.round(p.speed*3.6)+'</b><br><small>KM/H　•　'+Math.round(p.rpm)+' RPM</small><br><progress max="'+p.stats[4]+'" value="'+p.tank+'"></progress><br><small>NITRO</small>'
 speed.querySelector('i')!.textContent=p.v<-.2?'R':'G'+gear
 speed.querySelector('b')!.textContent=String(Math.round(p.speed*3.6))
 speed.querySelector('small')!.textContent='KM/H  /  '+Math.round(p.rpm)+' RPM'
 }
 if(p.finish)results()
}
try{await Promise.all([new URL('../assets/models/AceR1.glb',import.meta.url).href,new URL('../assets/models/PhantomGT.glb',import.meta.url).href,new URL('../assets/models/VortexX.glb',import.meta.url).href,new URL('../assets/models/Nightblade.glb',import.meta.url).href,new URL('../assets/models/ApexRS.glb',import.meta.url).href,new URL('../assets/models/Vector36.glb',import.meta.url).href,new URL('../assets/models/Ironvale.glb',import.meta.url).href,new URL('../assets/models/Solace.glb',import.meta.url).href,new URL('../assets/models/VortexSVX.glb',import.meta.url).href,new URL('../assets/models/BavarianM46.glb',import.meta.url).href,new URL('../assets/models/Falcon992.glb',import.meta.url).href].map((url,i)=>loadMeridian(url,i)))}
catch(error){console.warn('Using procedural Ace R1',error)}
showroom();panel('','<progress max="2.5" value="0"></progress>');button('Skip intro →',menu)
let last=performance.now(),elapsed=0
function tick(now:number){
 const dt=clamp((now-last)/1000,0,.1);last=now;frame++;elapsed+=dt
 if(screen==='intro'){el<HTMLProgressElement>('progress').value=elapsed;if(elapsed>=2.5)menu()}
 if(screen==='run'){
 drive(dt)
 if(frame%(race.cars[0].driftFX>.05?12:80)===0&&opt.Graphics>0){
 const ratio=renderer.getPixelRatio(),limit=[.65,.85,1,Math.min(2,devicePixelRatio*1.25)][opt.Graphics]
 if(average>.019&&ratio>.65)renderer.setPixelRatio(Math.max(.65,ratio-.1))
 else if(frame%80===0&&average<.017&&ratio<limit)renderer.setPixelRatio(Math.min(limit,ratio+.05))
 }
 }
 else if(victory>0&&rim.parent!==scene&&screen!=='Paused'&&screen!=='photo'){
 victory=Math.max(0,victory-dt)
 const car=cars[0],o=car.root.position
 car.chassis.visible=true;car.cockpit.visible=false;car.animate()
 const a=car.root.rotation.y+2.53+victory*.23
 const dest=new V(Math.sin(a)*5.7,1.16+victory*.28,Math.cos(a)*5.7).add(o)
 camera.position.lerp(dest,1-Math.exp(-dt*4));camera.lookAt(o.x,o.y+.58,o.z)
 camera.fov+=(46-camera.fov)*(1-Math.exp(-dt*4))
 }
 else if(screen==='photo'){
 const origin=cars[0].root.position
 photoAngle+=dt*1.6*(down('ArrowRight')-down('ArrowLeft'))
 photoHeight=clamp(photoHeight+dt*3*(down('ArrowUp')-down('ArrowDown')),.24,6)
 photoRadius=clamp(photoRadius+dt*4*(down('KeyS')-down('KeyW')),3,11)
 camera.position.set(Math.sin(photoAngle)*photoRadius,photoHeight,Math.cos(photoAngle)*photoRadius).add(origin)
 camera.lookAt(origin.x,origin.y+.66,origin.z);camera.fov=40
 }
 else if(rim.parent===scene){
 orbit+=drag||screen==='Garage'&&(inspect||shop)?0:dt*(screen==='intro'?.28:.052);rim.intensity=39+12*Math.sin(elapsed*2)
 const distance=Math.max(6.35,9/camera.aspect)+(screen==='Garage'?inspect?.34:1.18:0)
 camera.position.set(Math.sin(orbit)*distance,1.28+Math.sin(elapsed*.45)*.18,Math.cos(orbit)*distance)
 camera.lookAt(0,screen==='Garage'?.53:.69,0);camera.translateX(-distance*(screen==='Garage'?.001:.125)*camera.aspect);camera.fov=41
 }
 const p=race.cars[0];audio(screen==='run'?Math.abs(p.v):-1,opt,p,race.cars,mode!==6&&data.track===0&&p.d%path.length>180&&p.d%path.length<274,screen==='Garage',screen==='Paused'||screen==='photo')
 camera.updateProjectionMatrix();renderer.info.reset();renderer.render(scene,camera)
 if(screen==='run'&&opt.Particles&&opt.Graphics>0)composite(p.boostFX,camera,cars[0].chassis,cars[0].chassis.visible)
 requestAnimationFrame(tick)
}
requestAnimationFrame(tick)