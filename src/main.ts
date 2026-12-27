import {saveControls} from './transfer'
import {loadRoadside} from './roadside'
import {conditions} from './forecast'
import './world-ui.css'
import {living,climateLists} from './living'
let climate:ReturnType<typeof living>|undefined
import {mirrors} from './cabin'
import {parts,labels,type Kit} from './workshop'
import {redlines,tuneCar,rivals,rivalCar,stages} from './race'
import {evening,daylight,raceProbe} from './lighting'
import {showroomScene,loadRig} from './showroom'
import './club.css'
import {loadMeridian} from './meridian'
import './style.css'
import './garage.css'
import './presentation.css'
import {spokeCount,loadHardware} from './workshop'
import {follow} from './camera'
import * as T from 'three'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {sparks,tireCloud,optics,streamers} from './effects'
import {vehicle,V,feather} from './models'
import {circuit,studio,landscape} from './world'
import {Race,names,tracks,modes,specs,paints,clamp} from './race'
if(location.hostname==='localhost'&&location.port==='5175'&&'serviceWorker' in navigator)
 void navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).catch(e=>console.warn('Offline cache unavailable',e))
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
const outdoor=[false,true].map(warm=>{const sky=daylight(warm);const result=pm.fromEquirectangular(sky).texture;sky.dispose();return result})
const probes=outdoor.map(map=>raceProbe(renderer,map,night))
hdr.dispose();env.dispose();pm.dispose()
let scene=new T.Scene(),cars:ReturnType<typeof vehicle>[]=[],path=circuit(0),race=new Race(path,0,0)
import {extendedCircuit} from './world.ts'
const defaults={camera:0,stage:0,kits:names.map(()=>({} as Kit)),plates:names.map(()=>'ACELAP'),levels:names.map(()=>[0,0,0,0,0,0]),finishes:names.map(()=>0),rims:names.map(()=>0),credits:0,xp:0,wins:0,total:0,owned:[0],car:0,track:0,paint:paints.slice(),records:[] as {time:number,track:number,car:number,expanded?:boolean,event?:number}[],points:[0,0,0,0,0,0],round:0,
 options:{Camera:0,Drive:0,Boost:0,Drift:0,Minimal:0,Damage:1,Vibration:1,Master:65,Music:0,Engine:86,Tires:84,Nitrous:82,Environment:70,Effects:55,Graphics:2,Time:0,WeatherMode:0,FixedWeather:0,WeatherQuality:2,Reflections:2,Vegetation:2,Lighting:2,Resolution:2,PostFX:2,Textures:2,Occlusion:2,AntiAliasing:1,MotionBlur:2,Bloom:2,DrawDistance:2,FPSLimit:0,Shadows:1,Particles:1,Shake:1,Difficulty:1,Handling:0,Assist:1,DriftAssist:70,ShakeStrength:65,Distance:100,FOV:51,Sensitivity:100,Sound:1} as Record<string,number>}
let data:typeof defaults=JSON.parse(localStorage.getItem('ace.v1')||'null')||structuredClone(defaults)
data.finishes??=names.map(()=>0);data.rims??=names.map(()=>0)
data.stage??=0
for(const id of [8,9,10,11])if(!data.owned.includes(id))data.owned.push(id)
data.paint??=paints.slice()
if(data.paint.length<10)data.paint.splice(8,1,'#ff810c','#194795','#f3f5f8')
for(const key of ['kits','levels','plates','paint','finishes','rims'] as const){
 data[key]??=structuredClone(defaults[key]) as never
 for(let i=data[key].length;i<names.length;i++)data[key][i]=structuredClone(defaults[key][i]) as never
}
let expanded=true,linkRegion=false
let trial=false,zoom=0
let shop=0,ownedOnly=false,stage=0,inspect=0
// Migrate the original manual choices without changing a saved forecast.
if(data.options.WeatherMode===undefined&&data.options.Weather>0){
 data.options.WeatherMode=1
 data.options.FixedWeather=[0,0,2,3,5,6,7,8,9][data.options.Weather]??0
}
delete data.options.Weather
data.options={...defaults.options,...data.options}
const save=()=>localStorage.setItem('ace.v1',JSON.stringify(data))
let opt=data.options,screen='intro',mode=0,preview=data.car,orbit=.89,cam=data.camera??0,clock=-4,accum=0,steer=0,frame=0,gear=0,drag=0
const keys=new Set<string>()
const fmt=(n:number)=>{const cs=Math.round(n*100);return isFinite(n)?Math.floor(cs/6000)+':'+((cs%6000)/100).toFixed(2).padStart(5,'0'):'--:--'}
const eventId=()=>mode===6?6:mode===4?4:0
const venue=()=>trial?'Proving Ground':mode===6?'Drag strip / 402 m':tracks[data.track]
const best=()=>Math.min(Infinity,...data.records.filter(r=>(mode===6||!!r.expanded===expanded)&&(r.event||0)===eventId()&&(mode===6||r.track===data.track)).map(r=>r.time))
function targetRatio(){return Math.min(2,[.65,.85,1,Math.max(1.25,devicePixelRatio)][opt.Resolution]*[.95,1,1.1,1.25][opt.AntiAliasing])}
function resize(){
 renderer.setPixelRatio(targetRatio());renderer.setSize(innerWidth,innerHeight)
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.shadowMap.enabled=!!opt.Shadows
}
window.onresize=resize;resize()
function clear(){
 camera.near=.045
 renderer.toneMappingExposure=1.02;renderer.shadowMap.autoUpdate=true;climate?.dispose();climate=undefined
 scene.traverse(o=>{o.userData.release?.();if(o instanceof T.Mesh||o instanceof T.Points||o instanceof T.LineSegments){if(!o.userData.shared)o.geometry.dispose();if(!o.material.normalMap?.userData.shared)o.material.normalMap?.dispose();if(!o.material.map?.isRenderTargetTexture&&!o.material.map?.userData.shared)o.material.map?.dispose();if(!o.material.roughnessMap?.userData.shared)o.material.roughnessMap?.dispose();o.material.dispose();if(o instanceof T.InstancedMesh)o.dispose()}if(o instanceof T.DirectionalLight)o.shadow.dispose()})
 scene=new T.Scene();scene.environment=texture;scene.environmentIntensity=.64
}

let snap=true,photoAngle=0,photoHeight=1.4,photoRadius=6
import {photoTools} from './photo'
const photos=photoTools(canvas,renderer)
function photo(){
 climate?.hideGlass();photos.open()
 screen='photo';main.hidden=hud.hidden=true;keys.clear()
 photoAngle=cars[0].root.rotation.y+2.7
 cars[0].chassis.visible=true;cars[0].cockpit.visible=false
}
import {beamLevel,roadBeam,beamFootprint} from './automotive.ts'
let footprint:ReturnType<typeof beamFootprint>|undefined
let beamMode=0,spill:T.PointLight|undefined
let rim:T.PointLight,sun:T.DirectionalLight,head:T.SpotLight
let platform:T.Object3D,spin=0
function showroom(){
 clear();rim=showroomScene(scene,opt.Graphics);platform=scene.getObjectByName("Turntable")!;spin=0;cars=[vehicle(preview,data.paint[preview],data.finishes[preview],data.rims[preview],opt.Damage?data.kits[preview]:{...data.kits[preview],Damage:0},data.plates[preview])];scene.add(cars[0].root);orbit=1.135;spin=.1
}
const button=(name:string,fn:()=>void,primary=false)=>{
 const b=document.createElement('button');b.innerHTML=name;b.className=primary?'primary':''
 b.onclick=()=>{startAudio();tone(510);fn()};b.onmouseenter=()=>tone(310,.04);b.onfocus=()=>{if(b.matches(':focus-visible'))tone(310,.04)};el('nav').append(b);return b
}
function panel(title:string,content='',label='Own the Track / Legacy'){
 main.dataset.screen=title;main.hidden=false;hud.hidden=true;screen=title;keys.clear()
 main.innerHTML='<h1>Ace<i>Lap</i></h1><small>'+label+'</small><header>LV '+(1+Math.floor(data.xp/500))+' &nbsp;|&nbsp; <i>'+data.credits+' CR</i> &nbsp;|&nbsp; '+data.wins+' WINS &nbsp;|&nbsp; '+data.total+' STARTS</header><nav><h2>'+title+'</h2>'+content+'</nav><footer>'+tracks[data.track]+'  //  0'+(data.track+1)+'<br><b>'+names[preview]+'</b></footer>'
}
function menu(){
 cupEncore=false;trial=false;zoom=0;shop=inspect=0;ownedOnly=false;
 const fromIntro=screen==='intro'
 preview=data.car;if(!fromIntro)showroom();panel('')
 button('Play &rarr;',choose,true);button('Garage',()=>garage(menu));button('The Apex List',apex);button('Select track',()=>select(menu));button('Leaderboard',leader);button('Settings',settings)
 button('How to play',()=>{panel('Controls','<article>'+(opt.Drive?'IJKL':'WASD')+' / Arrows  Drive<br>'+(opt.Drift?'Q':'Space')+'  Drift & recharge<br>'+(opt.Boost?'E':'Shift')+'  Nitro<br>'+['V','B','X'][opt.Camera]+'  Camera  H  Auto / Low / High beams<br>R  Recover   P  Photo mode   F3  Telemetry<br>Esc  Pause  M  Map   Shift+M  Sound<p>Follow the cyan gates. Ease off before bends and steer into the turn. Cross all eight gates in order to count a lap.</p>Gamepad  Left stick, triggers, A drift, B boost.</article>');button('Back',menu)})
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
 temp.traverse(o=>{if(o instanceof T.Mesh){if(!o.userData.shared)o.geometry.dispose();if(!o.material.normalMap?.userData.shared)o.material.normalMap?.dispose();if(!o.material.map?.isRenderTargetTexture&&!o.material.map?.userData.shared)o.material.map?.dispose();o.material.dispose()}})
 const canvas=document.createElement('canvas');canvas.width=220;canvas.height=100
 canvas.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(pixels),220,100),0,0)
 const url=canvas.toDataURL();if(thumbs.size>32)thumbs.clear();thumbs.set(key,url);return url
}
const icons=['M4 12l9-9 8 8-9 9H8z M5 3l8 8 M19 16q-4 6 0 6t0-6','M3 18L12 6h4L7 18z M11 18l9-12h2l-8 12z','M3 16v-5l3-5h12l3 5v5z M5 11h14M4 16v3h3v-3M17 16v3h3v-3','M2 5h20v4H2z M7 10v6m10-6v6M3 17h18','M12 2a10 10 0 1 0 .1 0M12 6a6 6 0 1 0 .1 0M12 6v6l5 2M12 12l-4 4','M12 3a9 9 0 1 0 .1 0M12 9a3 3 0 1 0 .1 0M17 5h5v12h-5z','M3 17l3-11h12l3 11zM8 14l5-5m0 5 3-3','M6 3h5v9l9 2v5H5zM3 22h18','M3 19V4m0 15h18M7 15v-4m5 4V7m5 8V3']
let garageZoom=0,pose=1.03,tilt=0,lastY=0
function swapModel(stock=false){
 const old=cars[0]?.root
 if(old){
  scene.remove(old)
  old.traverse(o=>{
   if(!(o instanceof T.Mesh))return
   if(!o.userData.shared)o.geometry.dispose()
   for(const t of [o.material.map,o.material.normalMap,o.material.roughnessMap])if(t&&!t.userData.shared&&!t.isRenderTargetTexture)t.dispose()
   o.material.dispose()
  })
 }
 const j=preview
 cars=[stock?vehicle(j,paints[j]):vehicle(j,data.paint[j],data.finishes[j],data.rims[j],opt.Damage?data.kits[j]:{...data.kits[j],Damage:0},data.plates[j])]
 scene.add(cars[0].root)
}
function garage(next:()=>void){
 panel('Garage');spin=platform.rotation.y=cars[0].root.rotation.y=0
 shop=1;inspect=0;zoom=garageZoom=tilt=0;pose=orbit=1.03
 let page='Paint',channel='Body',tier=1
 const ui=document.createElement('div');ui.id='bay';main.replaceChildren(ui)
 const paintNames=['Metallic','Matte','Gloss','Pearlescent']
 const palettes=['#d6dce5','#505865','#1554bf','#d51f32','#f79725','#fed838','#1a9e69','#733dd5','#171920','#f8f6ed','#12c4de']
 const groups:Record<string,string[]>={Paint:[],Livery:['Vinyl','Decal','Stripes'],'Body kits':['LipKit','ArchKit','SillKit','HoodKit','DiffuserKit','Ride','PipeKit'],Spoilers:['WingKit'],Wheels:['WheelKit','SideRing'],'Brake calipers':[],'Glass & lights':['Tint','Lights','Glow'],Interior:['Cabin','Fabric'],Performance:[]}
 const stats=['Top speed','Acceleration','Handling','Braking','Nitrous','Traction']
 function render(){
 const j=preview,k=data.kits[j],levels=data.levels[j],owned=data.owned.includes(j),collection=page==='Collection'
 const money=(n:number)=>n.toLocaleString('en-US')+' CR'
 const scrollLeft=ui.querySelector('.rail')?.scrollLeft||0
 const menuOpen=ui.querySelector('.rail')?.scrollTop||0
 ui.innerHTML='<div class="bar"><div class="word">ACE<span>LAP</span></div><div class="tabs"></div><div class="funds"></div></div><div class="rail"></div><div class="perf"></div><div class="tools"></div><div class="dock"></div><div class="foot"></div><div class="toast" role="status"></div>'
 const get=(s:string)=>ui.querySelector<HTMLElement>('.'+s)!
 const note=(s:string)=>{const t=get('toast');t.textContent=s;t.animate([{opacity:1},{opacity:1,offset:.78},{opacity:0}],{duration:2450,fill:'forwards'})}
 function add(parent:HTMLElement,txt:string,action:()=>void,active=false,cls=''){
  const b=document.createElement('button');b.type='button';b.textContent=txt;b.className=cls+(active?' sel':'')
  b.onclick=()=>{startAudio();tone(510,.045);action()};parent.append(b);return b
 }
 function ask(title:string,detail:string,fn:()=>void){
  const d=document.createElement('dialog');ui.append(d);d.innerHTML='<h3></h3><p></p><div></div>'
  d.querySelector('h3')!.textContent=title;d.querySelector('p')!.textContent=detail
  const buttons=d.querySelector('div')!
  add(buttons,'Cancel',()=>d.close());add(buttons,'Confirm',()=>{d.close();fn()},true)
  d.onclose=()=>d.remove();d.showModal()
 }
 const poseAt=(a:number,z=0)=>{inspect=0;zoom=z;tilt=0;orbit+=Math.atan2(Math.sin(a-orbit),Math.cos(a-orbit))}
 const update=()=>{save();swapModel();render()}
 const selectPage=(p:string)=>{
  page=p;channel='Body'
  poseAt(p==='Spoilers'?2.71:p==='Wheels'||p==='Brake calipers'?1.26:p==='Livery'?-1.57:1.03,p==='Wheels'||p==='Brake calipers'?-1.35:0)
  if(p==='Interior')inspect=4
  render()
 }
 const switchTo=(i:number)=>{preview=i;swapModel();render()}
 const visible=names.map((_,i)=>i).filter(i=>!ownedOnly||data.owned.includes(i))
 const cycle=(d:number)=>switchTo(visible[(visible.indexOf(j)+d+visible.length)%visible.length])
 const tabs=get('tabs')
 add(tabs,'Workshop',()=>selectPage('Paint'),!collection&&page!=='Performance')
 add(tabs,'Upgrades',()=>selectPage('Performance'),page==='Performance')
 add(tabs,'My cars',()=>{ownedOnly=true;if(!owned){preview=data.car;swapModel()}selectPage('Collection')},collection&&ownedOnly)
 add(tabs,'Dealership',()=>{ownedOnly=false;selectPage('Collection')},collection&&!ownedOnly)
 get('funds').innerHTML='<span>'+money(data.credits)+'</span> &nbsp; LV '+(1+Math.floor(data.xp/500))
 const rail=get('rail'),perf=get('perf'),dock=get('dock'),tools=get('tools'),foot=get('foot')
 const head=document.createElement('div');head.className='identity';rail.append(head)
 add(head,'\u2039',()=>cycle(-1),false,'prev').title='Previous vehicle'
 const title=document.createElement('div');title.innerHTML='<small>'+String(j+1).padStart(2,'0')+' / '+names.length+' &nbsp; '+(owned?'Owned':'Preview')+'</small><div>'+names[j]+'</div>';head.append(title)
 add(head,'\u203a',()=>cycle(1),false,'next').title='Next vehicle'
 Object.keys(groups).forEach((p,i)=>{
  const b=add(rail,p,()=>selectPage(p),page===p,'cat')
  b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[i]+'"/></svg>')
 })
 rail.scrollTop=menuOpen;rail.scrollLeft=scrollLeft
 const current=tuneCar(j,levels);current[5]=1+.047*levels[5]
 const plus=levels.slice();if(plus[tier]<3)plus[tier]++
 const proposed=tuneCar(j,plus);proposed[5]=1+.047*plus[5]
 const fmtStat=(v:number,i:number)=>i===0?Math.round(v*3.6)+' km/h':i===4?v.toFixed(1)+' s':v.toFixed(2)
 perf.innerHTML='<h4>Performance</h4>'+stats.map((name,i)=>{
 const max=[112,33,1.65,51,12,1.18][i],future=page==='Performance'&&i===tier&&levels[i]<3
 return '<div class="stat"><div>'+name+'<span>'+fmtStat(current[i],i)+'</span></div><div class="meter"><div style="width:'+Math.min(100,(future?proposed:current)[i]/max*100)+'%"></div><div style="width:'+Math.min(100,current[i]/max*100)+'%"></div></div></div>'
 }).join('')
 add(perf,'Rev engine',()=>rev(j))
 if(owned)add(perf,'Test drive',()=>{data.car=j;save();mode=2;trial=true;launch()})
 const compare=add(perf,'Hold for stock',()=>{})
 compare.onpointerdown=e=>{compare.setPointerCapture(e.pointerId);swapModel(true)}
 compare.onlostpointercapture=()=>{if(screen==='Garage')swapModel()}
 add(tools,'\u2212',()=>zoom=Math.min(3,zoom+.55)).title='Zoom out'
 add(tools,'Inspect',()=>{inspect=0;orbit+=Math.PI/2;zoom=0})
 add(tools,'+',()=>zoom=Math.max(-3.4,zoom-.55)).title='Zoom in'
 function row(label=''){
  const r=document.createElement('div');r.className='choices'
  if(label){const l=document.createElement('span');l.textContent=label;r.append(l)}
  dock.append(r);return r
 }
 const colorRow=(key:string)=>{
  const line=row(),field=document.createElement('input');field.type='color';field.title='Custom '+key;field.setAttribute('aria-label',field.title)
  const val=key==='Body'?data.paint[j]:k[key]!=null?'#'+k[key].toString(16).padStart(6,'0'):''
  field.value=key==='Body'&&j===9&&val==='#194795'?'#d0d5e0':val||'#eeeeee'
  const set=(v:string)=>{if(key==='RimColor')data.rims[j]=0;if(key==='Body')data.paint[j]=v||paints[j];else if(v)k[key]=parseInt(v.slice(1),16);else delete k[key]}
  for(const v of ['',...palettes]){
   const b=add(line,v?'':'Auto',()=>{set(v);update()},v===val||(!v&&key==='Body'&&val===paints[j]),v?'chip':'')
   if(v)b.style.backgroundColor=v
   b.title=v||'Factory';b.setAttribute('aria-label',key+' '+b.title)
  }
  field.oninput=()=>{set(field.value);swapModel()};field.onchange=update;line.append(field)
 }
 if(collection){
  dock.classList.add('collection')
  for(const i of visible){
   const card=add(dock,'',()=>switchTo(i),i===j)
   card.dataset.car=String(i);card.innerHTML='<img src="'+thumbnail(i)+'" alt=""><span>'+names[i]+'</span><small>'+(data.owned.includes(i)?i===data.car?'Equipped':'Owned':money(specs[i][5]))+'</small>'
   if(i===j)requestAnimationFrame(()=>dock.scrollLeft=card.offsetLeft-dock.clientWidth/2+card.clientWidth/2)
  }
 }else if(page==='Paint'){
  const line=row()
  for(const ch of ['Body','Accent'])add(line,ch,()=>{channel=ch;render()},channel===ch)
  paintNames.forEach((name,i)=>add(line,name,()=>{data.finishes[j]=i;update()},data.finishes[j]===i))
  colorRow(channel)
 }else if(page==='Performance'){
  const line=row()
  stats.forEach((name,i)=>add(line,name,()=>{tier=i;render()},i===tier))
  const level=levels[tier],cost=150*(1+level),r=row('Tier '+level+'/3')
  const desc=fmtStat(current[tier],tier)+'  \u2192  '+fmtStat(proposed[tier],tier)
  r.append(desc)
  add(r,level===3?'Max tier':'Upgrade / '+money(cost),()=>{
   if(!owned)return note('Purchase this car first')
   if(data.credits<cost)return note('Need '+money(cost-data.credits)+' more')
   ask(stats[tier]+' / Tier '+(level+1),desc+'   |   '+money(cost),()=>{data.credits-=cost;levels[tier]++;save();render()})
  },true).disabled=level===3
 }else{
  if(page==='Body kits'){
   const keys=['LipKit','ArchKit','SillKit','HoodKit','DiffuserKit','Ride','PipeKit','WingKit']
   const style=['10101110','11011121','11101111','10111010','10011121','01110111','11110020','10110110','10111120','11111110','11001111','10101010'][j]
   const line=row('Aero package')
   const apply=(code:string)=>{keys.forEach((key,i)=>k[key]=Number(code[i]));poseAt(1.03);update()}
   const equipped=keys.map(key=>k[key]||0).join('')
   add(line,'Stock',()=>apply('00000000'),equipped==='00000000')
   add(line,['Sprint','Track GT','Vortex R','Blade R','RS Cup','Club 36','Iron GT','Touring','SVX Corsa','E46 Endurance','992 Cup','Divo Sport'][j],()=>apply(style),equipped===style)
  }
  for(const key of groups[page]){
   if(key==='Tint'&&j===9){row('Clear glass · E46');continue}
   const r=row(labels[Object.keys(parts).indexOf(key)])
   parts[key].forEach((v,i)=>{
    const b=add(r,key==='Tint'&&j!==9&&i===0?'Black':key==='WheelKit'&&i===2?'Forged '+spokeCount[j]:v,()=>{
     if(key==='Vinyl'&&i===3&&!data.stage)return note('Defeat Reed to unlock Heritage')
     k[key]=i
     if(page==='Body kits')poseAt(['PipeKit','DiffuserKit'].includes(key)?key==='PipeKit'&&j===9?-1.57:2.75:['ArchKit','SillKit','Ride'].includes(key)?1.41:.54)
     const scroll=dock.scrollTop;update();get('dock').scrollTop=scroll
    },(k[key]||0)===i);b.dataset.part=key;b.dataset.value=String(i)
   })
  }
  if(page==='Wheels')colorRow('RimColor')
  if(page==='Brake calipers')colorRow('Caliper')
  if(page==='Livery'){
   const r=row('Plate'),input=document.createElement('input');input.value=data.plates[j];input.maxLength=8;input.setAttribute('aria-label','Number plate');r.append(input)
   add(r,'Apply plate',()=>{data.plates[j]=input.value.toUpperCase().replace(/[^A-Z0-9 -]/g,'').trim()||'ACELAP';poseAt(3.14);update()})
  }
 }
 add(foot,'Main menu',menu)
 add(foot,'Factory reset',()=>ask('Restore factory appearance?','Resets paint, cosmetics and plate. Performance upgrades stay installed.',()=>{data.kits[j]={Damage:k.Damage||0,dx:k.dx||0,dz:k.dz||0};data.paint[j]=paints[j];data.finishes[j]=data.rims[j]=0;data.plates[j]='ACELAP';update()}))
 add(foot,'Repair / Free',()=>{k.Damage=0;update()}).disabled=!k.Damage
 add(foot,inspect===4?'Exterior':'Interior view',()=>{inspect=inspect===4?0:4;zoom=0;render()})
 add(foot,'Photo mode',()=>{ui.classList.add('clean')})
 add(ui,'Exit photo mode',()=>ui.classList.remove('clean'),false,'exitPhoto')
 if(owned)add(foot,next===menu?'Save & equip':'Continue',()=>{data.car=j;save();next()},true,'go')
 else add(foot,'Unlock / '+money(specs[j][5]),()=>{
  if(j===7&&data.stage<3)return note('Win 3 rival races first')
  if(data.credits<specs[j][5])return note('Need '+money(specs[j][5]-data.credits)+' more')
  ask('Unlock '+names[j]+'?',money(specs[j][5]),()=>{data.owned.push(j);data.credits-=specs[j][5];save();render()})
 },true,'go')
 }
 render()
}
const venuePhotos=import.meta.glob('../assets/textures/venue*.jpg',{eager:true,query:'?url',import:'default'}) as Record<string,string>
function select(next:()=>void){
 panel('Circuit')
 button(expanded?'Route / World 1.0 ↔':'Route / Classic ↔',()=>{expanded=!expanded;select(next)})
 tracks.forEach((name,i)=>{
  const weather=['City rain','Dry · Dust','Fog · Snow','Haze · Rain','Coastal mist','Variable','City rain'][i]
  const difficulty=['Medium','Fast','Expert','Technical','Medium','Fast','Technical'][i]
  const route=(expanded?extendedCircuit:circuit)(i)
  const b=button(name+'  /  '+Math.round(route.length)+' m',()=>{data.track=i;save();next()},i===data.track)
  b.classList.add('venue')
  b.style.setProperty('--venue','url("'+venuePhotos['../assets/textures/venue'+i+'.jpg']+'")')
  const info=document.createElement('span')
  info.textContent=difficulty+' · '+weather+'  /  Race · Trial · Sprint · Drift · Free drive'
  b.append(info)
 })
 button('Back',menu)
}
function leader(){
 panel('Local bests','<article>'+(data.records.length?[...data.records].sort((a,b)=>a.time-b.time).slice(0,20).map(r=>'<p><i>'+fmt(r.time)+'</i> '+(r.event===6?'Drag strip':tracks[r.track]+(r.expanded?' / World':' / Classic')+(r.event===4?' / Sprint':''))+'<br>'+names[r.car]+'</p>').join(''):'Finish a timed event to record a lap.')+'</article>');button('Back',menu)
}
function settings(){
 const lists:Record<string,string[]>={...climateLists,FPSLimit:['Unlimited','30','45','60','90','120'],Camera:['V','B','X'],Drive:['WASD','IJKL'],Boost:['Shift','E'],Drift:['Space','Q'],Minimal:['Off','On'],Damage:['Off','On'],Vibration:['Off','On'],Handling:['Arcade','Sport','Simulation-inspired'],Assist:['Off','On'],Graphics:['Low','Medium','High','Ultra'],Difficulty:['Easy','Normal','Hard'],Particles:['Off','Low','High'],Shadows:['Off','Low','High'],Sound:['Off','On'],Shake:['Off','On']}
 const cores=navigator.hardwareConcurrency||4
 const memory=(navigator as Navigator & {deviceMemory?:number}).deviceMemory??8
 const pixels=innerWidth*innerHeight*devicePixelRatio**2
 const suggested=memory<=2||cores<=2?0:cores<=6||memory<=4||pixels>4200000?1:cores>=16&&pixels<2100000?3:2
 panel('Settings','<article>'+Object.keys(opt).map(k=>'<label>'+(k==='Graphics'?'Graphics (suggested '+lists.Graphics[suggested]+')':k==='WeatherMode'?'Weather mode':k==='FixedWeather'?'Fixed weather':k==='DriftAssist'?'Drift assist':k==='ShakeStrength'?'Shake strength':k)+(lists[k]?'<select>'+lists[k].map((v,i)=>'<option '+(opt[k]===i?'selected':'')+' value="'+i+'">'+v+'</option>').join('')+'</select>':'<input type=range min="'+(k==='FOV'?46:k==='Distance'?90:k==='Sensitivity'?50:0)+'" max="'+(k==='FOV'?74:k==='Distance'?135:k==='Sensitivity'?150:100)+'" value="'+opt[k]+'">')+'</label>').join('')+'</article>')
 main.querySelectorAll<HTMLInputElement>('select,input').forEach((e,i)=>e.oninput=()=>{const key=Object.keys(opt)[i];opt[key]=+e.value
 if(key==='FixedWeather'){opt.WeatherMode=1;main.querySelectorAll<HTMLInputElement>('select,input')[Object.keys(opt).indexOf('WeatherMode')].value='1'}
 if(key==='Graphics'){
  for(const k of Object.keys(climateLists).slice(3))opt[k]=+e.value
  opt.Shadows=Math.min(2,+e.value);opt.Particles=Math.min(2,+e.value);settings()
 }
 resize();save()})
 button('Fullscreen',()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())
 saveControls(button,data,defaults,lists,parts,names.length,tracks.length)
 button('Reset progress',()=>{if(confirm('Erase all progress and settings?')){data=structuredClone(defaults);opt=data.options;cam=0;save();resize();menu()}})
 button('Back',menu)
}
const skidSegments=1536
let smoke:ReturnType<typeof tireCloud>,marks:T.Mesh,trail=0
const contacts=[new V(),new V()]
let previousTracks:T.Vector3[]=[]
function rubber(root:T.Object3D,active:boolean){
 if(!active){previousTracks=[];return}
 const offset=new V(.098,0,0).applyQuaternion(root.quaternion)
 const edges=contacts.flatMap(v=>[v.clone().sub(offset),v.clone().add(offset)])
 const distance=previousTracks.length?edges[0].distanceTo(previousTracks[0]):Infinity
 if(distance<.44)return
 if(distance<8){
 const attr=marks.geometry.attributes.position
 for(const k of [0,2]){
 const start=(trail++%skidSegments)*6
 ;[previousTracks[k],edges[k],previousTracks[k+1],edges[k],edges[k+1],previousTracks[k+1]].forEach((v,i)=>attr.setXYZ(start+i,v.x,v.y,v.z))
 }
 attr.needsUpdate=true;marks.geometry.setDrawRange(0,Math.min(skidSegments,trail)*6)
 }
 previousTracks=edges
}
let vapour:T.Points<T.BufferGeometry,T.PointsMaterial>
function exhaust(){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(new Float32Array(24),3).setUsage(T.DynamicDrawUsage))
 vapour=new T.Points(geo,new T.PointsMaterial({color:0xe2ecff,transparent:true,depthWrite:false,map:feather(),size:.61,opacity:.15}))
 vapour.frustumCulled=false;vapour.visible=false;cars[0].chassis.add(vapour)
}
let gantry:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>[]=[]
let debris:ReturnType<typeof sparks>
function launch(){
 map.canvas.classList.remove('wide')
 linkRegion=false
 panel('Loading','<progress></progress>',venue());save()
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
 const track=trial?8:mode===6?7:data.track;clear();path=(expanded?extendedCircuit:circuit)(track);sun=landscape(scene,track,path,opt.Lighting,mode,opt.Reflections,opt.Vegetation)

 const region=Number([1,3,7].includes(track))
 scene.environment=outdoor[region]
 scene.userData.illuminate=(day:number,gold:number,cover:number,tunnel:number)=>{
  probes[region](scene,track,day,gold,cover)
  renderer.toneMappingExposure=1.095-.15*day+.052*cover-.035*gold+.08*tunnel
 }
 if(track!==0)scene.environmentIntensity=track===6?.53:.72
 sun.castShadow=!!opt.Shadows;sun.shadow.mapSize.setScalar(opt.Shadows===2?2048:512);Object.assign(sun.shadow.camera,{left:-23,right:23,top:23,bottom:-23});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=opt.Shadows===2?-.00023:-.00048;sun.shadow.normalBias=opt.Shadows===2?.018:.046;sun.shadow.radius=opt.Shadows===2?2.1:1.15
 race=new Race(path,mode,data.car,data.levels[data.car],stage);race.handling=opt.Handling;race.assist=!!opt.Assist;race.sensitivity=opt.Sensitivity/100;race.driftAssist=opt.DriftAssist/100
 gantry=scene.children.filter(o=>o.name==='gridLamp') as typeof gantry
 debris=sparks(scene)
 cars=race.cars.map(c=>{const boss=c.id===1&&mode===7;const car=vehicle(c.model,boss?paints[stage%paints.length]:c.id?paints.filter(v=>v!==data.paint[data.car])[c.id-1]:data.paint[c.model],c.id?0:data.finishes[c.model],c.id?stage%4:data.rims[c.model],boss?{Vinyl:stage%3+1,WingKit:stage%2,WheelKit:1,Stripes:stage%4}:c.id?{}:opt.Damage?data.kits[c.model]:{...data.kits[c.model],Damage:0},boss?rivals[stage]:c.id?'ACELAP':data.plates[c.model]);if(!c.id&&opt.Graphics>=2){if(opt.Bloom)car.chassis.add(car.flare);if(mode!==6&&opt.Reflections>0)car.root.add(car.reflection)};scene.add(car.root);return car})
 exhaust()
 climate=living(scene,path,sun,opt,cars[0].root)
 // Three computes visibility after attenuation. Skip the BRDF for lights
 // outside their range without changing light counts or recompiling at dusk.
 const guarded=T.ShaderChunk.lights_fragment_begin.replace(/RE_Direct\( directLight,[^;]+;/g,
  call=>'if (directLight.visible) { '+call+' }')
 const prepared=new Set<T.Material>()
 const level=Math.min(renderer.capabilities.getMaxAnisotropy(),[1,2,4,8][opt.Textures])
 scene.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(m instanceof T.MeshStandardMaterial&&!prepared.has(m)){
    prepared.add(m)
    const compile=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey()
    m.onBeforeCompile=(shader,r)=>{
     compile(shader,r)
     shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',guarded)
    }
    m.customProgramCacheKey=()=>key+'-bounded'
   }
   if(m.aoMap)m.aoMapIntensity=[0,.38,.69,.88][opt.Occlusion]
   if(o.name==='Paint'||o.name==='Carbon'||o.name==='SmokeGlass'){
    o.receiveShadow=!!opt.Shadows&&o.name!=='Carbon'
    if(o.name==='Paint'&&m.clearcoat>.5)m.clearcoatRoughness=.2
    if(o.name==='SmokeGlass')m.roughness=.125
    if(o.name==='Carbon')m.roughness=.38
   }
   for(const tex of [m.map,m.normalMap,m.roughnessMap]){
    const demand=m.map===tex?level:Math.max(1,level/2)
    if(tex&&tex.anisotropy!==demand){tex.anisotropy=demand;tex.needsUpdate=true}
   }
  }
 })
 footprint=beamFootprint(scene)
 beamMode=0
 spill=undefined
 if(cars[0].lamps&&opt.Lighting>=2&&opt.Reflections){
  spill=new T.PointLight(0xff1420,0,2.6)
  spill.position.set(0,.18,-2.69)
  cars[0].root.add(spill)
 }
 head=new T.SpotLight(0xbdffff,105,42,.52,.6);scene.add(head,head.target)
 smoke=tireCloud(scene)
 const tracksGeo=new T.BufferGeometry()
 tracksGeo.setAttribute('position',new T.BufferAttribute(new Float32Array(skidSegments*18),3).setUsage(T.DynamicDrawUsage));tracksGeo.setDrawRange(0,0)
 marks=new T.Mesh(tracksGeo,new T.MeshBasicMaterial({color:0x0b1019,side:T.DoubleSide,transparent:true,opacity:.48,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
 marks.frustumCulled=false;marks.renderOrder=2;scene.add(marks);trail=0;previousTracks=[]
 delete el("#grid").dataset.step;tape=new Highlights();settled=false;prepareFinish();snap=true;clock=-4;accum=steer=gear=0;resume()
 }))
}
function resume(){sampleCount=pressure=headroom=0;cooldown=.55;average=.016;screen='run';main.hidden=true;hud.hidden=false;keys.clear()}
function pause(){climate?.hideGlass();panel('Paused');button('Resume',resume,true);
 if(mode===2&&expanded&&!trial)button(linkRegion?'Stay on this circuit':'Next lap / '+tracks[(data.track+1)%tracks.length],()=>{linkRegion=!linkRegion;resume()})
 button('Photo mode',photo);button('Navigation',navigation);button('Restart',launch);button('Main menu',menu)}
function navigation(){
 panel('Navigation','','Leaving the race ends this run')
 button('↩  Resume',resume,true)
 button('◎  Open World · Planned',()=>{}).disabled=true
 button('◉  Photo Mode',photo)
 function leave(name:string,fn:()=>void){button(name,()=>{menu();fn()})}
 leave('⚑  Race Events',choose)
 leave('▤  Garage',()=>{garage(menu);main.querySelectorAll<HTMLButtonElement>('.tabs button')[2].click()})
 leave('◇  Customization',()=>garage(menu))
 leave('▥  Dealership',()=>{garage(menu);main.querySelectorAll<HTMLButtonElement>('.tabs button')[3].click()})
 leave('☆  Career',apex)
 leave('⚙  Settings',settings)
}
const driver=(i:number)=>mode===7&&i===1?rivals[stage]:['You','Nova','Kai','Ash','Lux','Rio'][i]
import {Highlights,playFrame,podium,type Clip} from './highlights'
import {finishCue,prepareFinish,endCue} from './sound'
import './finish.css'
let tape=new Highlights(),settled=false,cupEncore=false
let finishTick:(dt:number)=>void=()=>{},skipFinish=()=>{}
const finishLayer=document.createElement('div')
finishLayer.id='finish';document.body.append(finishLayer)
function resetFinish(){
 finishLayer.replaceChildren();finishLayer.className=''
 hud.style.opacity='';canvas.style.filter=''
 finishTick=skipFinish=()=>{};endCue()
}

function results(){
 const p=race.cars[0]
 if(settled||!p.finish)return
 settled=true
 const order=race.order(),rank=order.indexOf(p)+1,record=p.best<best(),medal=podium(mode,rank,p.drift)
 const won=mode===7&&rank===1&&stage===data.stage
 if(won)data.stage++
 const cr=(won?650+stage*80:mode===5?p.drift>=300?480:65:mode===6?rank===1?180:65:mode===1?100:420-45*rank)+Math.floor(p.drift/100),xp=Math.round(cr/2)
 data.records.push({expanded:expanded&&mode!==6,event:eventId(),time:p.best,track:data.track,car:data.car})
 data.total++;data.credits+=cr;data.xp+=xp;if(medal===1)data.wins++
 const cup=mode===3,final=cup&&!cupEncore&&data.round===2
 if(cup&&!cupEncore){
  if(!data.round)data.points.fill(0)
  order.forEach((c,i)=>data.points[c.id]+=[10,7,5,3,2,1][i]);data.round=(data.round+1)%3
 }
 save()
 const clips=tape.clips(),finish=clips[clips.length-1]
 const solo=order.length===1
 const place=solo?(mode===5?'Drift challenge':'Time trial'):rank+(['','st','nd','rd'][rank]||'th')+' place'
 const title=solo?(mode===5?medal?'Drift gold':'Target missed':'Trial complete'):['Race complete','Victory','Silver','Bronze'][medal]
 const accent=['#53ebef','#ffce60','#d6e6fa','#eda26c'][medal]
 const unlock=won?(stage===0?'Heritage livery unlocked':stage===2?'Solace GT available':stage===14?'Apex champion':'Next rival / '+rivals[stage+1]):''
 const fastest=order.reduce((a,b)=>a.best<=b.best?a:b)
 const start=camera.position.clone(),rotation=camera.quaternion.clone(),fov=camera.fov
 const mix=T.MathUtils.lerp
 const origin=cars[0].root.position
 const target=new V(),forward=new V()
 const side=p.x>0?-1:1
 let progress=0,replaying=false,shown=false,clipIndex=-1,focusD=p.d
 const line=path.length*race.goal/8
 const gold=medal===1&&opt.Particles&&!matchMedia('(prefers-reduced-motion: reduce)').matches?streamers(scene,path.pos(line),path.dir(line),opt.Graphics>1?128:54):undefined
 let lastFraction=0
 const duration=medal===1?5.65:medal?3.75:2.35
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 finishLayer.style.setProperty('--metal',accent)
 keys.clear();climate?.hideGlass();hud.classList.remove('boost')
 function stageFrame(clip:Clip,fraction:number,delta:number){
  const frames=clip.frames
  const step=Math.max(0,fraction-lastFraction)*(frames[frames.length-1].time-frames[0].time)
  lastFraction=fraction
  const weather=climate!.forecast
  playFrame(clip,fraction,(id,[x,z,yaw,d,lane,v,turn,roll,pitch,brake,boost,done])=>{
   const car=cars[id],root=car.root
   if(!id){focusD=d}
   root.visible=!id||(!done&&Math.hypot(x-origin.x,z-origin.z)<165)
   if(!root.visible)return
   root.userData.filmBrake=brake
   const grade=path.dir(d).y
   root.position.set(x,path.pos(d,lane).y+.014,z)
   root.rotation.set(-Math.asin(grade),-yaw,0,'YXZ')
   car.detail(root.position.distanceTo(origin),opt.Graphics)
   car.animate(v*step,-turn,!!brake,boost,roll,pitch,false,0,undefined,undefined,true)
  })
  // Freeze the forecast while allowing rain, sky and track lighting to keep moving.
  const state=climate!.update(delta,origin,0,false,covered(focusD),focusD)
  forward.set(0,0,1).applyQuaternion(cars[0].root.quaternion)
  const level=beamLevel(beamMode,state.night,weather.rain,covered(focusD))
  roadBeam(head,level,origin,forward);footprint?.(level,origin,forward)
  for(const car of cars)if(car.root.visible)car.lamps?.(car===cars[0]?level:beamLevel(0,state.night,state.rain,covered(focusD)),state.wet,!!car.root.userData.filmBrake)
 }
 function cameraShot(angle:number,height:number,radius:number,blend=1,layout=false){
  const a=cars[0].root.rotation.y+side*angle
  const r=radius*Math.max(1,1.48/camera.aspect)
  target.set(Math.sin(a)*r,height,Math.cos(a)*r).add(origin)
  target.y+=path.dir(focusD).y*r*Math.cos(angle)
  camera.position.lerpVectors(start,target,blend)
  camera.lookAt(origin.x,origin.y+.66,origin.z)
  if(blend<1)camera.quaternion.slerp(rotation,1-blend)
  camera.fov=mix(fov,layout?42:44,blend)
  if(layout&&camera.aspect>1.22)camera.translateX(r*.158*camera.aspect)
  if(!layout)camera.translateY(.53*blend)
 }
 function leave(fn:()=>void){
  if(screen!=='classification')return
  resetFinish();cupEncore=false;screen='';fn()
 }
 function board(){
  if(screen!=='cinema'&&screen!=='replay')return
  const first=!shown;shown=true;screen='classification'
  hud.hidden=true;hud.style.opacity='';canvas.style.filter=''
  lastFraction=1;stageFrame(finish,1,0)
  for(const car of cars.slice(1))car.root.visible=false
  cameraShot(.75,1.62,8.75,1,true)
  if(first){gold?.dispose();finishCue(medal,true)}
  const stats=[
   ['Total time',fmt(p.finish)], [eventId()?'Best run':'Best lap',fmt(p.best)],
   [eventId()?'Fastest run':'Fastest lap',fmt(fastest.best)+' · '+driver(fastest.id)],
   ['Top speed',Math.round(tape.peak*3.6)+' km/h'],['Drift score',Math.floor(p.drift).toLocaleString('en-US')],
   ['Wins',data.wins]
  ]
  const cupSummary=final?'<div class="cup">Cup final · '+[...order].sort((a,b)=>data.points[b.id]-data.points[a.id]).map(c=>driver(c.id)+' '+data.points[c.id]).join(' / ')+'</div>':''
  finishLayer.className='board'
  finishLayer.innerHTML=`<div class="signature">ACE<span>LAP</span><small>${venue()} &nbsp; / &nbsp; ${names[p.model]}</small></div>
  <div class="report"><div class="eyebrow">${modes[mode]} &nbsp; / &nbsp; ${place}${cupEncore?' · EXHIBITION':''}</div>
   <div class="outcome">${title}</div>
   ${record?'<div class="personal">◆ &nbsp; NEW PERSONAL BEST &nbsp; '+fmt(p.best)+'</div>':''}
   ${unlock?'<div class="unlock">'+unlock+'</div>':''}
   <div class="facts">${stats.map(([k,v])=>'<div><small>'+k+'</small>'+v+'</div>').join('')}</div>
   <div class="payout"><span>+<em>0</em> CR</span><span>+<em>0</em> XP</span><span class="level"></span></div>
   <div class="meter"><div></div></div>
   ${solo?'':'<div class="eyebrow">Order at finish &nbsp; / &nbsp; '+order.length+' drivers</div>'+order.map((c,i)=>`<div class="standing ${c.id?'':'mine'}"><span>0${i+1}</span><span>${driver(c.id)}</span><span>${names[c.model]}</span><span>${c.finish?fmt(c.finish):'Racing'}</span>${cup&&!cupEncore?'<span>'+data.points[c.id]+' pts</span>':''}</div>`).join('')}
   ${cupSummary}
  </div><div class="finishActions"></div>`
  function add(label:string,fn:()=>void){
   const b=document.createElement('button');b.textContent=label
   b.onclick=()=>{if(screen==='classification'){tone(510);fn()}}
   finishLayer.querySelector('.finishActions')!.append(b)
  }
  add('Continue',()=>leave(menu))
  add('Race Again',()=>leave(()=>{cupEncore=cup;launch()}))
  if(cup)el('#finish .finishActions button:nth-child(2)').title='Exhibition race. Cup points are already recorded.'
  add('Watch Replay',()=>begin(true))
  add('Return to Garage',()=>leave(()=>{preview=data.car;showroom();garage(menu)}))
  add('Next Event',()=>leave(()=>{
   if(cup&&!final&&data.round){data.track=data.round;launch()}
   else {preview=data.car;showroom();if(mode===7)apex();else choose()}
  }))
  const [money,experience]=finishLayer.querySelectorAll('em'),level=el('#finish .level'),meter=el('#finish .meter div')
  let t=first&&!reduced?0:2
  finishTick=dt=>{
   t+=dt
   if(t<1.7||!money.dataset.done){
    const u=1-(1-Math.min(1,t/1.4))**3,total=data.xp-xp+Math.round(xp*u)
    money.textContent=String(Math.round(cr*u));experience.textContent=String(Math.round(xp*u))
    level.textContent='LV '+(1+Math.floor(total/500))+' · '+total+' REP'
    meter.style.width=(total%500)/5+'%'
    if(u===1)money.dataset.done='yes'
   }
   climate?.update(dt*.23,origin,0,false,covered(focusD),focusD)
   cameraShot(.75+(reduced?0:.09*Math.sin(t*.39)),1.62,8.75,1,true)
  }
  finishTick(0)
 }
 function begin(replay:boolean){
  replaying=replay;progress=0;clipIndex=-1;lastFraction=0
  screen=replay?'replay':'cinema';main.hidden=true;keys.clear()
  if(!replay)finishCue(medal)
  else endCue()
  finishLayer.className='film'
  finishLayer.innerHTML=`<div class="flash"></div><div class="ribbon"><div>${place}</div><b>${title}</b></div><div class="skip"><button>Skip &nbsp; / &nbsp; Space</button></div>`
  const ribbon=el('#finish .ribbon')
  if(replay){ribbon.className='highlight';ribbon.textContent='Replay'}
  else if(medal===1&&opt.Particles&&!reduced){
   const field=document.createElement('div');field.className='confetti'
   for(let i=0;i<(opt.Graphics?66:26);i++){
    const chip=document.createElement('span')
    chip.style.cssText='left:'+((i%2?70:0)+i*17%31)+'%;animation-delay:'+(i%13*.17)+'s;animation-duration:'+(2.3+i%8*.28)+'s'
    field.append(chip)
   }
   finishLayer.prepend(field)
  }
  el('#finish button').onclick=board
  skipFinish=board
  finishTick=dt=>{
   progress+=dt
   if(!replay)gold?.update(progress)
   const index=replaying?Math.floor(progress/3.5):clips.length-1
   if(index>=clips.length||(!replaying&&progress>=duration)){board();return}
   const clip=clips[index]
   if(index!==clipIndex){
    lastFraction=0;clipIndex=index
    if(replaying)ribbon.textContent='●  REPLAY   /   '+clip.label+'   '+(index+1)+' / '+clips.length
   }
   const u=replaying?(progress%3.5)/3.5:progress/duration
   const blend=T.MathUtils.smoothstep(progress,0,.46)
   if(!replaying){
    hud.style.opacity=String(1-blend)
    if(blend===1)hud.hidden=true
   }
   const cut=!replay&&progress<.48
   if(!reduced&&opt.PostFX)canvas.style.filter=cut?'blur('+(1.45*Math.sin(progress/.48*Math.PI))+'px)':''
   const part=replay?u:Math.max(0,(progress-.48)/(duration-.48))
   if(cut){lastFraction=1;stageFrame(clip,1,0)}
   else stageFrame(clip,replay?part:.38+.62*(1-(1-part)**1.35),dt*.36)
   const angle=replay&&index%2?mix(.42,2.93,u):mix(3.51,.34,T.MathUtils.smoothstep(u,.04,1))
   cameraShot(angle,1.38+1.04*Math.sin(u*Math.PI),6.45+.62*Math.sin(u*Math.PI),replay?1:blend)
  }
  if(reduced&&!replay)board()
 }
 begin(false)
}

function press(k:string){
 startAudio()
 if(screen==='intro'){skipIntro();return}
 if(screen==='photo'){if(k==='Escape'||k==='KeyP'){photos.close();snap=true;pause()}else{photos.key(k);keys.add(k)};return}
 if(screen==='run'&&k==='KeyP'){photo();return}
 if(k==='KeyM'&&screen==='run'&&!keys.has('ShiftLeft')&&!keys.has('ShiftRight')){map.canvas.classList.toggle('wide');drawMap();return}
 if(k==='KeyM'){opt.Sound=1-opt.Sound;save();return}
 if(k==='Escape'){if(screen==='run')pause();else if(screen==='Paused')resume();else if(screen==='Navigation')pause();return}
 if(screen!=='run')return
 if(k==='KeyH'&&cars[0]?.lamps){
  beamMode=(beamMode+1)%3
  const tag=el('#notice')
  tag.textContent=['LIGHTS / AUTO','LOW BEAM','HIGH BEAM'][beamMode]
  tag.animate([{opacity:1},{opacity:1,offset:.7},{opacity:0}],{duration:1100})
  return
 }
 if(k==='Enter'&&clock<0){clock=0;snap=true}
 if(k==='KeyC'||k===['KeyV','KeyB','KeyX'][opt.Camera]){
  cam=[3,4,5,2,3,1][cam]??3;snap=true;data.camera=cam;save()
  const tag=el('#notice')
  tag.textContent=['CHASE','CLOSE CHASE','HOOD','COCKPIT','FAR CHASE','BUMPER'][cam]
  tag.animate([{opacity:1},{opacity:1,offset:.68},{opacity:0}],{duration:1020})
 }
 if(k==='KeyR'){const p=race.cars[0];race.recover(p);steer=0;snap=true}
 keys.add(k)
}
onkeydown=e=>{
 if(screen==='intro'&&['Space','Enter','Escape'].includes(e.code)){e.preventDefault();if(!e.repeat){startAudio();skipIntro()}return}
 if(screen===''&&['Enter','Space'].includes(e.code)&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();if(!e.repeat)main.querySelector<HTMLButtonElement>('nav .primary')?.click();return}
 if(screen==='cinema'||screen==='replay'){
  e.preventDefault()
  if(!e.repeat&&['Enter','Space','Escape'].includes(e.code))skipFinish()
  return
 }
 if(screen==='classification'){if(e.repeat)e.preventDefault();return}
 if(e.target instanceof HTMLInputElement)return
 if(e.code==='F3'){e.preventDefault();if(!e.repeat){showDebug=!showDebug;debug.hidden=!showDebug}return}
 if(screen==='run'&&e.code==='KeyM'&&e.shiftKey){e.preventDefault();if(!e.repeat){opt.Sound=1-opt.Sound;save()}return}
 if(screen==='run')e.preventDefault()
 if(e.repeat)return
 if(screen==='Garage'&&['ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();main.querySelector<HTMLButtonElement>(e.code==='ArrowLeft'?'.prev':'.next')?.click();return}
 if(screen==='Garage'&&e.code==='Escape'&&!main.querySelector('dialog')){const ui=el('#bay');if(ui.classList.contains('clean'))ui.classList.remove('clean');else menu();return}
 if(!main.hidden&&['ArrowDown','ArrowUp'].includes(e.code)&&!(e.target instanceof HTMLSelectElement)){
 e.preventDefault();const bs=Array.from(main.querySelectorAll('button'));bs[(Math.max(screen===''?0:-1,bs.indexOf(document.activeElement as HTMLButtonElement))+(e.code==='ArrowUp'?-1:1)+bs.length)%bs.length]?.focus();return
 }
 press(e.code)
}
onkeyup=e=>keys.delete(e.code)
onblur=()=>{keys.clear();if(screen==='run')pause()}
onwheel=e=>{if(screen==='Garage'&&!(e.target as HTMLElement).closest('.rail,.dock,.perf,.foot,dialog'))zoom=T.MathUtils.clamp(zoom+e.deltaY*.003,-3.4,3)}
main.onpointerdown=e=>{if(screen==='Garage'&&!(e.target as HTMLElement).closest('button,input,.rail,.dock,.perf,dialog')){drag=e.clientX;lastY=e.clientY}}
onpointermove=e=>{if(drag){orbit+=(e.clientX-drag)*.01;tilt=clamp(tilt+(e.clientY-lastY)*.008,-.75,2.8);lastY=e.clientY;drag=e.clientX}}
onpointerup=()=>drag=0
hud.querySelectorAll('button').forEach(b=>{b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);press(b.dataset.k!)};b.onlostpointercapture=()=>keys.delete(b.dataset.k!)})
const map=el<HTMLCanvasElement>('#map').getContext('2d')!

map.canvas.width=map.canvas.height=420
map.scale(2,2)
let bearing=0,previousRace:Race|undefined
const climatePanel=document.createElement('div')
climatePanel.id='climate';hud.append(climatePanel)
let zoomScale=.65
const bounds=new T.Box3(),midpoint=new T.Vector3()
const rival=document.createElement('div')
rival.id='rival';hud.append(rival)
const marker=new T.Vector3()
function drawMap(){
 const player=race.cars[0],wide=map.canvas.classList.contains('wide')
 zoomScale+=(.83/(1+player.speed*.017)-zoomScale)*.14
 if(previousRace!==race){
  bounds.makeEmpty()
  if(mode===6){bounds.expandByPoint(path.pos(0));bounds.expandByPoint(path.pos(path.length/8))}
  else for(const q of race.road.points)bounds.expandByPoint(new V(q.x,0,q.z))
  bounds.getCenter(midpoint)
 }
 const scale=wide?168/Math.max(1,bounds.max.x-bounds.min.x,bounds.max.z-bounds.min.z):zoomScale
 if(previousRace!==race){bearing=player.heading;previousRace=race}
 bearing+=Math.atan2(Math.sin(player.heading-bearing),Math.cos(player.heading-bearing))*.47
 const orientation=wide?0:bearing,cos=Math.cos(orientation),sin=Math.sin(orientation)
 function project(x:number,z:number){
  x-=wide?midpoint.x:player.X;z-=wide?midpoint.z:player.Z
  return [105-(x*cos+z*sin)*scale,(wide?105:128)+(x*sin-z*cos)*scale] as const
 }
 map.clearRect(0,0,210,210);map.save();map.lineJoin='round';map.lineCap='round'
 map.beginPath()
 if(mode===6){map.moveTo(...project(0,0));map.lineTo(...project(0,path.length/8))}
 else for(let i=0;i<=race.road.points.length;i+=2){
  const q=race.road.point(i);map.lineTo(...project(q.x,q.z))
 }
 if(path.expanded&&path.site!==4&&path.site!==2){
  const d=48*path.length/Math.ceil(path.length/2),left=path.pos(d,-52),right=path.pos(d,52)
  map.moveTo(...project(left.x,left.z));map.lineTo(...project(right.x,right.z))
 }
 map.strokeStyle='#bac6d880';map.lineWidth=wide?4:11;map.stroke()
 map.strokeStyle='#111b2bd4';map.lineWidth=wide?2:8;map.stroke()
 const goal=path.length*(mode===6?1:mode===4?5:8)/8
 const gate=(player.gates+1)*path.length/8
 map.beginPath()
 for(let i=0;i<=(wide?Math.max(0,gate-player.d):360);i+=4){
  const q=path.pos(mode===6?Math.min(goal,player.d+i):player.d+i)
  map.lineTo(...project(q.x,q.z))
 }
 map.strokeStyle='#54f4ff';map.lineWidth=3;map.shadowColor='#1dceed';map.shadowBlur=6;map.stroke();map.shadowBlur=0
 const flag=path.pos(goal),[fx,fy]=project(flag.x,flag.z)
 for(let j=0;j<8;j++){map.fillStyle=(j+(j>>2))%2?'#fff':'#121421';map.fillRect(fx-6+j%4*3,fy-4+(j>>2)*3,3,3)}
 const q=path.pos(gate),[x,y]=project(q.x,q.z)
 const r=wide?1:Math.max(1,Math.hypot(x-105,y-105)/91)
 map.beginPath();map.arc(105+(x-105)/r,105+(y-105)/r,4,0,7);map.fillStyle='#ffd15c';map.fill()
 for(const c of race.cars)if(c.id&&!c.finish){
  map.beginPath();map.arc(...project(c.X,c.Z),3.6,0,7);map.fillStyle='#ff3757';map.fill()
 }
 map.fillStyle='#fff';map.font='bold 12px Arial';map.textAlign='center'
 map.fillText('N',105-95*sin,109-95*cos)
 map.translate(...project(player.X,player.Z));map.rotate(player.heading-orientation)
 if(wide)map.scale(.69,.69)
 map.beginPath();map.moveTo(0,-10);map.lineTo(7,7);map.lineTo(0,4);map.lineTo(-7,7);map.closePath()
 map.fillStyle='#fff';map.strokeStyle=map.shadowColor='#00ecff';map.shadowBlur=12;map.lineWidth=2;map.fill();map.stroke();map.restore()
 rival.hidden=true
 if(cam===3||opt.Minimal)return
 camera.updateMatrixWorld()
 let near=46
 for(const c of race.cars)if(c.id&&!c.finish&&c.d>player.d+2&&c.d-player.d<near){
  marker.copy(cars[c.id].root.position);marker.y+=1.85;marker.project(camera)
  if(Math.abs(marker.x)>.73||Math.abs(marker.y)>.65||marker.z>1||marker.z<0)continue
  near=c.d-player.d;rival.hidden=false
  rival.style.left=50+50*marker.x+'%';rival.style.top=50-50*marker.y+'%'
  rival.textContent=driver(c.id)+'  /  '+names[c.model]
 }
}
function down(...codes:string[]){
 const bindings:Record<string,string>={...(opt.Drive?{KeyA:'KeyJ',KeyD:'KeyL',KeyW:'KeyI',KeyS:'KeyK'}:{}),...(opt.Drift?{Space:'KeyQ'}:{}),...(opt.Boost?{ShiftLeft:'KeyE',ShiftRight:'KeyE'}:{})}
 return Number(codes.some(k=>keys.has(bindings[k]||k)))
}
let padView=false
const samples=new Float32Array(180)
let sampleCount=0,pressure=0,headroom=0,cooldown=0
function adapt(dt:number,cap:number){
 const target=1/Math.min(cap||60,60)
 if(cooldown>0){cooldown-=dt;return}
 const ratio=renderer.getPixelRatio(),limit=targetRatio(),floor=Math.min(.65,limit)
 pressure=average>target*1.15?pressure+dt:Math.max(0,pressure-2*dt)
 headroom=average<target*1.025?headroom+dt:0
 let next=ratio
 if(pressure>.85)next=Math.max(floor,ratio-(average>target*1.65?.15:.075))
 else if(headroom>5)next=Math.min(limit,ratio+.05)
 if(Math.abs(next-ratio)>.001){
  renderer.setPixelRatio(next)
  pressure=headroom=0;cooldown=1
 }
}
let nowHud=1,showDebug=false,average=.016
const debug=document.createElement('pre');hud.append(debug)
debug.style.cssText='position:absolute;left:2%;top:24%;background:#041024e8;color:#9ff;padding:12px;font:12px monospace;pointer-events:none'
debug.hidden=true
function covered(d:number){
 const phase=(d%path.length+path.length)%path.length
 return path.site===0&&phase>180&&phase<274||path.expanded&&path.site!==4&&path.site!==5&&phase/path.length>.275&&phase/path.length<.34
}
// Only timed competition after the start signal can have occupants.
// Test drive and free drive share the run screen with races.
function syncDrivers(){
 const active=screen==='run'&&clock>=0&&!trial&&mode!==2&&!settled&&!race.cars[0]?.finish
 for(let i=0;i<cars.length;i++){
  const entry=race.cars[i]
  cars[i].setDriving(active&&!!entry&&!entry.finish)
 }
}
function drive(dt:number,elapsedFrame:number){
 nowHud+=dt;average+=(dt-average)*(1-Math.exp(-dt*5))
 if(elapsedFrame>0)samples[sampleCount++%samples.length]=elapsedFrame
 const pad=navigator.getGamepads?.()[0]
 if(pad?.buttons[3]?.pressed&&!padView)press('KeyC');padView=!!pad?.buttons[3]?.pressed
 const p=race.cars[0],old=Math.ceil(clock)
 clock+=dt
 if(old!==Math.ceil(clock)&&clock<=1)tone(clock>0?950:440,.24)
 const axis=pad?.axes[0]||0
 const target=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')||Math.sign(axis)*clamp((Math.abs(axis)-.09)/.91,0,1)
 steer=target
 const input={turn:steer,gas:down('KeyW','ArrowUp')-down('KeyS','ArrowDown')||((pad?.buttons[7]?.value||0)-(pad?.buttons[6]?.value||0)),brake:!!(down('Space')||pad?.buttons[0]?.pressed),nitro:!!(down('ShiftLeft','ShiftRight')||pad?.buttons[1]?.pressed)}
 if(clock>=0)accum+=Math.min(dt,clock)
 if(clock<0)p.rpm=960+(input.gas>0?3520+1300*Math.sin(clock*10):Math.max(0,1-Math.abs(clock+3.5)*2)*2080)
 const gate=p.gates,hit=p.event
 climate!.advance(dt);race.weatherGrip=climate!.forecast.grip;race.wetness=climate!.forecast.wet
 while(accum>=1/120&&!p.finish){race.step(1/120,input,opt.Difficulty);if(mode!==2)tape.sample(race);accum-=1/120}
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
 syncDrivers()
 for(const c of race.cars){
 const car=cars[c.id],root=car.root
 const mix=snap||c.finish?1:clamp(accum*120,0,1)
 const visualD=c.prevD+(c.d-c.prevD)*mix,grade=path.dir(visualD).y
 const heading=c.prevHeading+Math.atan2(Math.sin(c.heading-c.prevHeading),Math.cos(c.heading-c.prevHeading))*mix
 root.position.set(c.prevX+(c.X-c.prevX)*mix,path.pos(visualD,c.x).y+.014,c.prevZ+(c.Z-c.prevZ)*mix)
 root.rotation.set(-Math.asin(grade)*Math.cos(c.yaw),-heading,0,'YXZ')
 root.visible=!c.finish||!c.id
 car.detail(Math.hypot(c.X-p.X,c.Z-p.Z),opt.Graphics);car.animate(c.finish?0:c.v*dt,-c.delta,c.braking,opt.Particles?c.boostFX:0,c.roll,c.pitch,!c.id&&cam===3,opt.Particles?c.pop/.112:0,c.travel,c.spring,true)
 }
 const origin=cars[0].root.position,t=new V(-Math.sin(p.heading),path.dir(p.d).y*Math.cos(p.yaw),Math.cos(p.heading))
 sun.target.position.copy(origin);sun.position.copy(origin).add(mode!==6&&data.track===3?new V(11,12,58):new V(30,55,20))
 const distance=((p.d%path.length)+path.length)%path.length
 const underground=covered(distance)
 const state=climate!.update(dt,origin,p.speed,cam===3,underground,p.d)
 const pipe=cars[0].chassis.userData.pipe
 vapour.visible=!!opt.Particles&&cam!==3&&p.speed<19&&Number.isFinite(pipe)&&!cars[0].chassis.userData.sideExit&&p.boostFX<.01
 if(vapour.visible){
  const coords=vapour.geometry.attributes.position
  vapour.material.opacity=(.14+.055*state.night)*(1-p.speed/19)
  for(let j=0;j<8;j++){
   const phase=(race.time*1.6+j*.379)%1
   coords.setXYZ(j,(j%2?1:-1)*(pipe+.088*phase)+.04*Math.sin(phase*7+j), (p.model===9?.139:.33)+.18*phase,(p.model===9?-2.34:-2.29)-phase*(.69+p.speed*.048))
  }
  coords.needsUpdate=true
 }
 // Hysteresis keeps detail stable near the frame-time threshold.
 if(average>.032)scene.userData.conserve=true
 else if(average<.022)scene.userData.conserve=false
 const shadowInterval=cam===3&&average>.023?4:scene.userData.conserve?2:1
 renderer.shadowMap.autoUpdate=shadowInterval===1
 if(shadowInterval>1&&(frame%shadowInterval===0||snap))renderer.shadowMap.needsUpdate=true
 cars[0].reflection.visible=state.wet>.12||path.site===0||path.site===3
 for(const c of race.cars){
  const car=cars[c.id]
  if(!car.lamps)continue
  const level=beamLevel(c.id?0:beamMode,state.night,state.rain,c.id?covered(c.d):underground)
  car.lamps(level,state.wet,c.braking)
  if(!c.id){
   roadBeam(head,level,origin,t)
   footprint?.(level,origin,t)
   if(spill)spill.intensity=(c.braking?.39:level?.085:.02)*(.22+state.wet)
  }
 }
 if(!cars[0].lamps){
 const level=beamLevel(beamMode,state.night,state.rain,underground)
 roadBeam(head,level,origin,t);footprint?.(level,origin,t)

 }
 const player=cars[0]
 player.root.updateMatrixWorld()
 player.rear.forEach((wheel,i)=>{
  const at=contacts[i].copy(wheel.position)
  at.y+=.006-.38
  at.applyMatrix4(player.root.matrixWorld)
 })
 debris(dt,p,origin.y,!!opt.Particles&&((hit!==p.event&&p.force>6)||(p.contact>0&&p.speed>14&&frame%3===0)),hit!==p.event)
 smoke(dt,p,contacts,opt.Particles,state.wet)
 rubber(player.root,!!opt.Particles&&p.off<.2&&state.wet<.67&&(p.squeal>.09||p.scrub>.55)&&!snap)
 if(cam===3){
  cars[0].dashboard(p.v<0?-p.speed:p.speed,p.rpm,redlines[p.model],p.gear,-p.delta,p.tank/p.stats[4])
  if(snap||(frame+1)%(average>.03?20:state.wet>.1?12:[8,5,3,2][opt.Graphics])===0){
   const puddles=scene.userData.puddles,shown=puddles?.visible
   if(puddles)puddles.visible=false
   try{mirrors(renderer,scene,cars[0].root)}finally{if(puddles)puddles.visible=!!shown}
  }
 }
 el('#speed').style.visibility=cam===3&&opt.Minimal?'hidden':''
 follow(camera,p,path,origin,cam,dt,clock,opt.Shake*opt.ShakeStrength/100,snap,opt.Distance,opt.FOV,-player.root.rotation.y);snap=false
 hud.classList.toggle('boost',p.boostFX>.12)
 const meter=el<HTMLProgressElement>('#speed progress')
 if(meter){meter.max=p.stats[4];meter.value=p.tank}
 const countdown=el('strong')
 const grid=el('#grid')
 for(let i=0;i<gantry.length;i++)gantry[i].material.color.setHex(clock>=.7?0x303541:clock>=0?0x39ff97:clock>=i-3?0xff1835:0x303541)
 grid.hidden=clock>=.7
 if(!grid.hidden){
 const step=clock<0?Math.ceil(-clock):0
 if(grid.dataset.step!==String(step)){
 grid.dataset.step=String(step)
 grid.innerHTML='<div>'+[1,2,3].map(i=>'<i style="background:'+(step===0?'#61fcb5':i<=4-step?'#ff3049':'#343846')+'"></i>').join('')+'</div>'+(step===4?(race.cars.length>1?driver(1)+' / '+names[race.cars[1].model]:names[p.model]):step?'ENTER TO SKIP':'')
 }
 }
 if(old!==Math.ceil(clock)&&clock<=1)countdown.animate([{opacity:0,scale:'1.42'},{opacity:1,scale:'1'}],{duration:195})
 const warning=clock< -3?'':clock<0?String(Math.ceil(-clock)):clock<.75?'GO!':(p.vx*path.dir(p.d).x+p.vz*path.dir(p.d).z)< -2?'WRONG WAY':''
 const showing=!warning&&clock>=.75&&p.chain>0
 const tier=showing?Math.floor(p.combo*2):0
 if(countdown.dataset.tier!==String(tier)){
  countdown.dataset.tier=String(tier)
  countdown.style.fontSize=showing?'clamp(17px,2.45vw,36px)':''
  countdown.style.color=showing?(tier>=4?'#ffe299':'#8dfaff'):''
  if(showing)countdown.animate([{translate:'0 6px',opacity:.55},{translate:'0 -2px',opacity:1},{translate:'0 0'}],{duration:230})
 }
 countdown.style.opacity=showing?String(Math.min(1,p.chain*6)):''
 const caption=showing?(tier>=3?'COMBO':'DRIFT')+'  +'+Math.floor(p.chainPoints)+'   ×'+p.combo.toFixed(1):warning
 if(countdown.textContent!==caption)countdown.textContent=caption
 if(nowHud>=.05||snap||showing&&countdown.dataset.points!==String(Math.floor(p.drift))){
 countdown.dataset.points=String(Math.floor(p.drift));nowHud=0;
 drawMap()
 const minute=Math.floor(state.hour*60),kind=climate!.forecast.kind
 climatePanel.hidden=!!opt.Minimal
 climatePanel.textContent=String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0')+'   '+[state.night>.5?'☾':'☀','⛅','☁','☂','☂','☂','ϟ','≋','≈','❄'][kind]+' '+conditions[kind]+'   '+state.temperature+'°C'
 if(showDebug){
 const n=(x:number)=>x.toFixed(2)
 const sorted=samples.slice(0,Math.min(samples.length,sampleCount)).sort()
 const worst=sorted[Math.max(0,Math.ceil(sorted.length*.99)-1)]||average
 debug.textContent=[
 'P99 '+n(worst*1000)+' ms   Scale '+n(renderer.getPixelRatio())+'   Textures '+renderer.info.memory.textures,
 'FPS '+Math.round(1/average)+'   '+n(average*1000)+' ms   Physics 120 Hz',
 'Speed '+n(p.speed*3.6)+' km/h   Local m/s '+n(p.v)+' / '+n(p.side),
 'Input '+n(p.input)+'   Steer '+n(p.delta*57.3)+' deg',
 'Yaw '+n(p.omega*57.3)+' deg/s   Slip '+n(p.slip*57.3)+' deg',
 'Surface '+p.surface+' '+n(p.grip)+'   Roll '+n(p.roll*57.3)+' deg',
 'Drive '+n(p.accel)+' m/s2   Brake '+(p.braking?Math.round(Math.abs(p.accel)*1380):0)+' N est.',
 'Gear '+p.gear+'   RPM '+Math.round(p.rpm)+'   Contact '+(p.impact||p.contact?'yes':'no'),
 'Tire '+n(p.squeal)+'  Boost '+n(p.boostFX)+'  Tank '+n(p.tank)+'  FOV '+n(camera.fov),
 'Camera '+n(camera.position.distanceTo(origin))+' m   Calls '+renderer.info.render.calls+'   Triangles '+renderer.info.render.triangles
 ].join('\n')
 }
 const ranking=race.order(),rank=ranking.indexOf(p)
 const lead=ranking[rank-1]||ranking[rank+1]
 const gap=(o:typeof p)=>Math.round(Math.abs(o.d-p.d))+' m'
 const field=ranking.length===1?'':ranking.slice(Math.max(0,Math.min(rank-1,ranking.length-3)),Math.max(3,Math.min(rank+2,ranking.length))).map(o=>'<div class="row '+(o===p?'self':'')+'"><span>'+(ranking.indexOf(o)+1)+' &nbsp; '+driver(o.id)+'</span><span>'+(o===p?'':o.finish?'FIN':gap(o))+'</span></div>').join('')
 el('#stats').innerHTML=(lead?'<small>Position</small><br><b>0'+(rank+1)+'</b> / 0'+ranking.length+'<div class="order">'+field+'</div>':'<i>'+modes[mode]+'</i>')+'<div class="timing"><small>LAP　'+(p.laps+1)+(mode===2?'':race.goal<=8?'/1':'/3')+'</small><br>'+fmt(race.time)+'<br><small>BEST　'+fmt(Math.min(best(),p.best))+'</small></div><div class="gates">GATE　'+(1+p.gates%8)+' / 8　 ·　 DRIFT '+Math.floor(p.drift)+'</div>'
 if(mode===4||mode===6)el('.timing').innerHTML='<small>'+Math.max(0,Math.ceil(path.length*race.goal/8-p.d))+' M LEFT</small><br>'+fmt(race.time)
 if([4,5,6].includes(mode))el('.gates').innerText=mode===5?'DRIFT '+Math.floor(p.drift)+' / 300':'GATE '+Math.min(p.gates+1,race.goal)+' / '+race.goal
 const speed=el('#speed')
 speed.style.setProperty('--rpm',Math.min(242,p.rpm/redlines[p.model]*242)+'deg')
 if(!speed.querySelector('progress'))speed.innerHTML='<i>'+(p.v<-.2?'R':'G'+gear)+'</i><br><b>'+Math.round(p.speed*3.6)+'</b><br><small>KM/H　•　'+Math.round(p.rpm)+' RPM</small><br><progress max="'+p.stats[4]+'" value="'+p.tank+'"></progress><br><small>NITRO</small>'
 const gearLabel=speed.querySelector('i')!,nextGear=p.v<-.2?'R':'G'+gear
 if(gearLabel.textContent!==nextGear){gearLabel.textContent=nextGear;gearLabel.animate([{transform:'scale(1.55)',color:'white'},{transform:'scale(1)'}],{duration:180})}
 speed.querySelector('b')!.textContent=String(Math.round(p.speed*3.6))
 speed.querySelector('small')!.textContent='KM/H  /  '+Math.round(p.rpm)+' RPM'
 }
 if(p.finish)results()
}
// Count resolved model jobs, the hardware kit, the roof rig and the first rendered frame.
const fleet=[new URL('../assets/models/AceR1.glb',import.meta.url).href,new URL('../assets/models/PhantomGT.glb',import.meta.url).href,new URL('../assets/models/VortexX.glb',import.meta.url).href,new URL('../assets/models/Nightblade.glb',import.meta.url).href,new URL('../assets/models/ApexRS.glb',import.meta.url).href,new URL('../assets/models/Vector36.glb',import.meta.url).href,new URL('../assets/models/Ironvale.glb',import.meta.url).href,new URL('../assets/models/Solace.glb',import.meta.url).href,new URL('../assets/models/VortexSVX.glb',import.meta.url).href,new URL('../assets/models/E46.glb',import.meta.url).href,new URL('../assets/models/Falcon992.glb',import.meta.url).href,new URL('../assets/models/Divo.glb',import.meta.url).href]
const totalJobs=fleet.length+4
let done=0,skipRequested=false,fleetReady=false
function skipIntro(){
 skipRequested=true
 if(fleetReady&&screen==='intro')menu()
 else if(screen==='intro')progress.parentElement!.querySelector('button')!.textContent='Loading…'
}
panel('intro','<progress aria-label="Loading AceLap" max="'+totalJobs+'" value="0"></progress>')
const progress=el<HTMLProgressElement>('nav progress')
button('Skip intro &rarr;',skipIntro)
function loaded(){progress.value=++done}
async function asset(work:Promise<unknown>){
 try{await work}catch(e){console.warn('Showroom asset unavailable',e)}finally{loaded()}
}
await Promise.all([asset(loadRoadside()),asset(loadHardware()),asset(loadRig()),asset(loadMeridian(fleet[preview],preview))])
showroom()
const remaining=Promise.all(fleet.map((url,i)=>i===preview?null:asset(loadMeridian(url,i))))
remaining.then(()=>{fleetReady=true})
let last=performance.now(),elapsed=0,firstFrame=true
let due=0
function tick(now:number){
 const cap=[0,30,45,60,90,120][opt.FPSLimit]
 if(cap&&screen==='run'){
  if(now+.6<due){requestAnimationFrame(tick);return}
  due=Math.max(now-500/cap,Math.min(now,due||now))+1000/cap
 }else due=0
 const elapsedFrame=(now-last)/1000,dt=clamp(elapsedFrame,0,.1);last=now;frame++;elapsed+=dt
 if(screen==='intro'&&fleetReady&&!firstFrame&&(skipRequested||elapsed>2.65))menu()
 if(screen==='run'){
 const laps=race.cars[0].laps
 drive(dt,elapsedFrame)
 if(linkRegion&&race.cars[0].laps>laps){data.track=(data.track+1)%tracks.length;launch()}
 adapt(dt,cap)
 }
 else if(['cinema','classification','replay'].includes(screen))finishTick(dt)
 else if(screen==='photo'){
 const origin=cars[0].root.position
 photoAngle+=dt*1.6*(down('ArrowRight')-down('ArrowLeft'))
 photoHeight=clamp(photoHeight+dt*3*(down('ArrowUp')-down('ArrowDown')),.24,6)
 photoRadius=clamp(photoRadius+dt*4*(down('KeyS')-down('KeyW')),3,11)
 camera.position.set(Math.sin(photoAngle)*photoRadius,photoHeight,Math.cos(photoAngle)*photoRadius).add(origin)
 photos.move(camera,origin,photoAngle,dt,down)
 }
 else if(rim.parent===scene){
 const startup=screen==='intro',ease=startup&&!skipRequested?Math.pow(1-Math.min(1,elapsed/2.65),3):0
 rim.intensity=28+2*Math.sin(elapsed*.72)
 renderer.toneMappingExposure=1.02-.72*ease
 if(screen===''&&!matchMedia('(prefers-reduced-motion: reduce)').matches)spin+=dt*.021
 platform.rotation.y=cars[0].root.rotation.y=spin
 const interior=screen==='Garage'&&inspect===4
 cars[0].animate(0,0,false,0,0,0,interior)
 if(interior){
 cars[0].dashboard(0,900,redlines[preview],1,0,1)
 if(frame%5===0)mirrors(renderer,scene,cars[0].root)
 camera.position.set(.32,1.19,-.12);camera.lookAt(.32,.66,2);camera.fov=78
 }else{

 const bay=screen==='Garage',full=bay&&main.querySelector('.clean')
 pose=bay?pose+(orbit-pose)*(1-Math.exp(-15*dt)):orbit
 garageZoom+=(zoom-garageZoom)*(1-Math.exp(-12*dt))
 const framing=bay?Math.max(3.15,Math.max(5.25,(full?7.8:innerWidth<700?8.3:11.76)/camera.aspect)+garageZoom):Math.max(6.45,13.34/camera.aspect)+ease*.8
 const distance=Math.min(8.68-2.85*Math.max(0,-Math.cos(pose-1.03)),framing)
 camera.position.set(Math.sin(pose)*distance,bay?1.42+tilt:1.55+.18*ease,Math.cos(pose)*distance)
 camera.lookAt(0,bay?(full?.69:.805-framing*(innerWidth<700?.071:.005)):.974,0);camera.translateX(-distance*(bay?.004:innerWidth<700?.074:.13)*camera.aspect);camera.fov=2*Math.atan(Math.tan(41*Math.PI/360)*framing/distance)*180/Math.PI
 }
 }
 if(screen!=='run')syncDrivers()
 const p=race.cars[0];audio(screen==='run'?p.speed:-1,opt,p,race.cars,covered(p.d),screen==='Garage'||screen==='intro'||screen==='',screen==='Paused'||screen==='photo',screen==='run'&&cam===3,trial?8:mode===6?7:data.track,preview)
 camera.updateProjectionMatrix();renderer.info.reset();renderer.render(scene,camera);if(screen==='photo')photos.afterRender()
 if(screen==='run'&&opt.Particles&&opt.PostFX>0&&opt.Graphics>0&&(cam!==3||p.boostFX>.01))composite(p.boostFX*(.6+opt.PostFX*.2),camera,cars[0].chassis,cars[0].chassis.visible,opt.MotionBlur,opt.Bloom)
 if(firstFrame){firstFrame=false;loaded();main.classList.add('lit')}
 requestAnimationFrame(tick)
}
requestAnimationFrame(tick)
