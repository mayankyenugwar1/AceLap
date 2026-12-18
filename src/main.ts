import './style.css'
import {follow} from './camera'
import * as T from 'three'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {vehicle,V} from './models'
import {circuit,studio,landscape} from './world'
import {Race,names,tracks,modes,specs,paints,clamp} from './race'
import {audio,tone,startAudio} from './sound'
const el=<E extends HTMLElement=HTMLElement>(s:string)=>document.querySelector(s) as E
const main=el('main'),hud=el('aside'),canvas=el<HTMLCanvasElement>('#view')
const renderer=new T.WebGLRenderer({canvas,antialias:true})
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02
const camera=new T.PerspectiveCamera(52,1,.045,1100)
const env=new RoomEnvironment(),pm=new T.PMREMGenerator(renderer),texture=pm.fromScene(env).texture
env.dispose();pm.dispose()
let scene=new T.Scene(),cars:ReturnType<typeof vehicle>[]=[],path=circuit(0),race=new Race(path,0,0)
const defaults={credits:0,xp:0,wins:0,total:0,owned:[0],car:0,track:0,paint:paints.slice(),records:[] as {time:number,track:number,car:number}[],points:[0,0,0,0,0,0],round:0,
 options:{Master:65,Music:0,Effects:55,Graphics:2,Shadows:1,Particles:1,Shake:1,Difficulty:1,Sensitivity:100,Sound:1} as Record<string,number>}
let data:typeof defaults=JSON.parse(localStorage.getItem('ace.v1')||'null')||structuredClone(defaults)
const save=()=>localStorage.setItem('ace.v1',JSON.stringify(data))
let opt=data.options,screen='intro',mode=0,preview=data.car,orbit=2.42,cam=0,clock=-4,accum=0,steer=0,frame=0,gear=0,drag=0
const keys=new Set<string>()
const fmt=(n:number)=>isFinite(n)?Math.floor(n/60)+':'+(n%60).toFixed(2).padStart(5,'0'):'--:--'
const best=()=>Math.min(Infinity,...data.records.filter(r=>r.track===data.track).map(r=>r.time))
function resize(){
 renderer.setPixelRatio([.65,.85,1,Math.min(2,devicePixelRatio*1.25)][opt.Graphics]);renderer.setSize(innerWidth,innerHeight)
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.shadowMap.enabled=!!opt.Shadows
}
window.onresize=resize;resize()
function clear(){
 scene.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.Points){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();if(o instanceof T.InstancedMesh)o.dispose()}if(o instanceof T.DirectionalLight)o.shadow.dispose()})
 scene=new T.Scene();scene.environment=texture;scene.environmentIntensity=.64
}
let snap=true
let rim:T.PointLight,sun:T.DirectionalLight,head:T.SpotLight
function showroom(){
 clear();rim=studio(scene);cars=[vehicle(preview,data.paint[preview])];scene.add(cars[0].root);orbit=2.42
}
const button=(name:string,fn:()=>void,primary=false)=>{
 const b=document.createElement('button');b.innerHTML=name;b.className=primary?'primary':''
 b.onclick=()=>{startAudio();tone(510);fn()};b.onmouseenter=()=>tone(310,.04);el('nav').append(b);return b
}
function panel(title:string,content='',label='Own the Track.   /   2.0'){
 main.hidden=false;hud.hidden=true;screen=title;keys.clear()
 main.innerHTML='<h1>Ace<i>Lap</i></h1><small>'+label+'</small><header>LV '+(1+Math.floor(data.xp/500))+'  /  <i>'+data.credits+' CR</i>  /  '+data.wins+' WINS  '+data.total+' STARTS</header><nav><h2>'+title+'</h2>'+content+'</nav><footer>'+tracks[data.track]+'  //  0'+(data.track+1)+'<br><b>'+names[preview]+'</b></footer>'
}
function menu(){
 preview=data.car;showroom();panel('')
 button('Play →',choose,true);button('Garage',()=>garage(menu));button('Select track',()=>select(menu));button('Leaderboard',leader);button('Settings',settings)
 button('How to play',()=>{panel('Controls','<article>WASD / Arrows  Drive<br>Space  Drift & recharge<br>Shift  Nitro<br>C  Camera  R  Recover<br>Esc  Pause  M  Sound<p>Follow the cyan gates. Ease off before bends and steer into the turn. Cross all eight gates in order to count a lap.</p>Gamepad  Left stick, triggers, A drift, B boost.</article>');button('Back',menu)})
 button('Credits',()=>{panel('Credits','<article>AceLap / Original circuits, vehicles and synthesized audio.<p>Built with Three.js, Vite, TypeScript and Web Audio.</p></article>');button('Back',menu)})
}
function choose(){
 panel('Race mode')
 modes.forEach((m,i)=>button(m+(i===3&&data.round?' • Round '+(data.round+1):''),()=>{mode=i;garage(()=>{if(mode===3){data.track=data.round;launch()}else select(launch)})}))
 button('Back',menu)
}
function garage(next:()=>void){
 const j=preview,[v,a,h,b,n,cost]=specs[j]
 panel('Garage','<p>'+Math.round(v*3.6)+' KM/H  '+a+' M/S²  '+n+' S NOS<br>Handling '+h+'  Brakes '+b+'</p>','Drag to orbit  /  '+names[j])
 button('<  Previous car',()=>{preview=(j+4)%5;showroom();garage(next)})
 button('Next car  >',()=>{preview=(j+1)%5;showroom();garage(next)})
 paints.forEach(color=>{const b=button('',()=>{data.paint[j]=color;save();showroom()});b.className='swatch';b.style.background=color;b.title=color})
 if(data.owned.includes(j))button(next===menu?'Equip':'Continue →',()=>{data.car=j;save();next()},true)
 else{const b=button('Unlock • '+cost+' CR',()=>{if(data.credits>=cost){data.owned.push(j);data.credits-=cost;save();garage(next)}else b.innerText='Need '+(cost-data.credits)+' more CR'})}
 button('Main menu',menu)
}
function select(next:()=>void){
 panel('Circuit')
 tracks.forEach((name,i)=>button(name+'  /  '+Math.round(circuit(i).length)+' m',()=>{data.track=i;save();next()},i===data.track))
 button('Back',menu)
}
function leader(){
 panel('Local bests','<article>'+(data.records.length?[...data.records].sort((a,b)=>a.time-b.time).slice(0,20).map(r=>'<p><i>'+fmt(r.time)+'</i> '+tracks[r.track]+'<br>'+names[r.car]+'</p>').join(''):'Finish a timed event to record a lap.')+'</article>');button('Back',menu)
}
function settings(){
 const lists:Record<string,string[]>={Graphics:['Low','Medium','High','Ultra'],Difficulty:['Easy','Normal','Hard'],Particles:['Off','Low','High'],Shadows:['Off','Low','High'],Sound:['Off','On'],Shake:['Off','On']}
 panel('Settings','<article>'+Object.keys(opt).map(k=>'<label>'+k+(lists[k]?'<select>'+lists[k].map((v,i)=>'<option '+(opt[k]===i?'selected':'')+' value="'+i+'">'+v+'</option>').join('')+'</select>':'<input type=range min="'+(k==='Sensitivity'?50:0)+'" max="'+(k==='Sensitivity'?150:100)+'" value="'+opt[k]+'">')+'</label>').join('')+'</article>')
 main.querySelectorAll<HTMLInputElement>('select,input').forEach((e,i)=>e.oninput=()=>{opt[Object.keys(opt)[i]]=+e.value;resize();save()})
 button('Fullscreen',()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())
 button('Reset progress',()=>{if(confirm('Erase all progress and settings?')){data=structuredClone(defaults);opt=data.options;save();resize();menu()}})
 button('Back',menu)
}
let smoke:T.Points,marks:T.InstancedMesh,trail=0
function launch(){
 panel('Loading','<progress></progress>',tracks[data.track]);save()
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
 clear();path=circuit(data.track);sun=landscape(scene,data.track,path)
 sun.castShadow=!!opt.Shadows;sun.shadow.mapSize.setScalar(opt.Shadows===2?2048:512);Object.assign(sun.shadow.camera,{left:-23,right:23,top:23,bottom:-23});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.0005
 race=new Race(path,mode,data.car)
 cars=race.cars.map(c=>{const car=vehicle(c.model,c.id?paints.filter(v=>v!==data.paint[data.car])[c.id-1]:data.paint[c.model]);scene.add(car.root);return car})
 head=new T.SpotLight(0xbdffff,105,42,.52,.6);scene.add(head,head.target)
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(180).fill(-500),3))
 smoke=new T.Points(g,new T.PointsMaterial({color:0xe3e8ef,size:.62,transparent:true,opacity:.35}));smoke.frustumCulled=false;scene.add(smoke)
 marks=new T.InstancedMesh(new T.BoxGeometry(.23,.02,1.8),new T.MeshBasicMaterial({color:0x121521}),240);marks.frustumCulled=false;marks.count=0;scene.add(marks);trail=0
 snap=true;clock=-4;accum=steer=gear=0;resume()
 }))
}
function resume(){screen='run';main.hidden=true;hud.hidden=false;keys.clear()}
function pause(){panel('Paused');button('Resume',resume,true);button('Restart',launch);button('Main menu',menu)}
const driver=(i:number)=>['You','Nova','Kai','Ash','Lux','Rio'][i]
function results(){
 const p=race.cars[0],order=race.order(),rank=order.indexOf(p)+1,record=p.best<best()
 const cr=(mode===1?100:420-45*rank)+Math.floor(p.drift/100),xp=Math.round(cr/2)
 data.records.push({time:p.best,track:data.track,car:data.car});data.total++;data.credits+=cr;data.xp+=xp;if(rank===1&&mode!==1)data.wins++
 const cup=mode===3,final=cup&&data.round===2
 if(cup){if(!data.round)data.points.fill(0);order.forEach((c,i)=>data.points[c.id]+=[10,7,5,3,2,1][i]);data.round=(data.round+1)%3}
 save();tone(880,.8)
 panel(final?'Cup final':mode===1?'Time trial':'P'+rank+' / 6','<article><i>'+(record?'PERSONAL BEST ':'')+fmt(p.best)+'</i><p>Total '+fmt(p.finish)+'  '+Math.round(p.distance*3.6/p.finish)+' km/h<br>Drift '+Math.floor(p.drift)+'  +'+cr+' CR  +'+xp+' XP</p>'+ (final?[...order].sort((a,b)=>data.points[b.id]-data.points[a.id]):order).map((c,i)=>(i+1)+' '+driver(c.id)+' '+(c.finish?fmt(c.finish):Math.floor(c.d/path.length*100/3)+'%')+(cup?'  '+data.points[c.id]+' pts':'')).join('<br>')+'</article>',tracks[data.track])
 if(!cup)button('Retry',launch)
 button(cup&&!final?'Next race':'Next event',()=>{if(cup&&!final){data.track=data.round;launch()}else choose()},true);button('Main menu',menu)
}
function press(k:string){
 startAudio()
 if(screen==='intro'){menu();return}
 if(k==='KeyM'){opt.Sound=1-opt.Sound;save();return}
 if(k==='Escape'){if(screen==='run')pause();else if(screen==='Paused')resume();return}
 if(screen!=='run')return
 if(k==='KeyC'){cam=(cam+1)%5;snap=true}
 if(k==='KeyR'){const p=race.cars[0];race.recover(p);steer=0;snap=true}
 keys.add(k)
}
onkeydown=e=>{
 if(screen==='run')e.preventDefault()
 if(e.repeat)return
 if(!main.hidden&&['ArrowDown','ArrowUp'].includes(e.code)&&!(e.target instanceof HTMLSelectElement)){
 e.preventDefault();const bs=Array.from(main.querySelectorAll('button'));bs[(bs.indexOf(document.activeElement as HTMLButtonElement)+(e.code==='ArrowUp'?-1:1)+bs.length)%bs.length]?.focus();return
 }
 press(e.code)
}
onkeyup=e=>keys.delete(e.code)
onblur=()=>{keys.clear();if(screen==='run')pause()}
main.onpointerdown=e=>{if(screen==='Garage')drag=e.clientX}
onpointermove=e=>{if(drag){orbit+=(e.clientX-drag)*.01;drag=e.clientX}}
onpointerup=()=>drag=0
hud.querySelectorAll('button').forEach(b=>{b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);press(b.dataset.k!)};b.onlostpointercapture=()=>keys.delete(b.dataset.k!)})
const map=el<HTMLCanvasElement>('#map').getContext('2d')!
function drawMap(){
 map.clearRect(0,0,220,180);map.beginPath()
 const player=race.cars[0],a=player.heading
 const project=(p:T.Vector3)=>{const x=p.x-player.X,z=p.z-player.Z;return [110-(x*Math.cos(a)+z*Math.sin(a))*.41,126+(x*Math.sin(a)-z*Math.cos(a))*.41] as const}
 for(let i=0;i<=120;i++)map.lineTo(...project(path.pos(i*path.length/120)))
 map.strokeStyle='#071121';map.lineWidth=9;map.stroke();map.strokeStyle='#dce5ef';map.lineWidth=3;map.stroke()
 map.fillStyle='#ffe355';map.beginPath();map.arc(...project(path.pos((player.gates+1)*path.length/8)),5,0,7);map.fill()
 for(const c of [...race.cars].reverse()){map.beginPath();map.arc(...project(path.pos(c.d,c.x)),c.id?4:6,0,7);map.fillStyle=c.id?'#ff3252':'cyan';map.fill()}
}
const down=(...codes:string[])=>Number(codes.some(k=>keys.has(k)))
function drive(dt:number){
 const pad=navigator.getGamepads?.()[0]
 const p=race.cars[0],old=Math.ceil(clock)
 clock+=dt
 if(old!==Math.ceil(clock)&&clock<=1)tone(clock>0?950:440,.24)
 const target=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')||(Math.abs(pad?.axes[0]||0)>.12?pad!.axes[0]:0)
 steer+=(target-steer)*(1-Math.exp(-dt*10))
 const input={turn:steer*opt.Sensitivity/100,gas:down('KeyW','ArrowUp')-down('KeyS','ArrowDown')||((pad?.buttons[7]?.value||0)-(pad?.buttons[6]?.value||0)),brake:!!(down('Space')||pad?.buttons[0]?.pressed),nitro:!!(down('ShiftLeft','ShiftRight')||pad?.buttons[1]?.pressed)}
 if(clock>=0)accum+=dt
 const hit=p.impact
 while(accum>=1/120&&!p.finish){race.step(1/120,input,opt.Difficulty);accum-=1/120}
 if(!hit&&p.impact)tone(57,.38)
 const next=p.gear;if(gear!==next){tone(142);gear=next}
 for(const c of race.cars){
 const car=cars[c.id],root=car.root
 const grade=path.dir(c.d).y
 root.position.set(c.X,path.pos(c.d,c.x).y+.035,c.Z)
 root.rotation.set(-Math.asin(grade)*Math.cos(c.yaw),-c.heading,0,'YXZ')
 root.visible=!c.finish||!c.id
 car.animate(c.finish?0:c.v*dt,-c.wheel*.4,c.braking,c.boosting,c.roll,c.pitch,!c.id&&clock>=-2.5&&(cam===2||cam===3))
 }
 const origin=cars[0].root.position,t=new V(-Math.sin(p.heading),path.dir(p.d).y*Math.cos(p.yaw),Math.cos(p.heading))
 sun.target.position.copy(origin);sun.position.copy(origin).add(new V(30,55,20))
 head.visible=data.track===0;head.position.copy(origin).addScaledVector(t,2.2).y+=.85;head.target.position.copy(origin).addScaledVector(t,17)
 smoke.material instanceof T.PointsMaterial && smoke.material.color.set(p.impact?0xffac38:p.boosting?0x44ddff:Math.abs(p.x)>7.5?0xdca56a:0xdbe6ed)
 const attr=smoke.geometry.attributes.position
 if(opt.Particles){
 for(let i=0;i<60;i++){const y=attr.getY(i);if(y>-400)attr.setY(i,y>origin.y+2?-500:y+dt*2)}
 if(p.sliding||p.boosting||p.impact||Math.abs(p.x)>7.5)for(const s of [-1,1]){
 const a=cars[0].root.localToWorld(new V(s*.82,.09,-1.55))
 if(opt.Particles===2||frame%2===0)attr.setXYZ((frame*2+(s+1)/2)%60,a.x,a.y,a.z)
 if(p.sliding){const m=new T.Matrix4().makeRotationFromQuaternion(cars[0].root.quaternion);m.setPosition(a);marks.setMatrixAt(trail++%240,m);marks.count=Math.min(240,trail);marks.instanceMatrix.needsUpdate=true}
 }
 attr.needsUpdate=true
 }
 follow(camera,p,path,origin,cam,dt,clock,opt.Shake,snap);snap=false
 hud.classList.toggle('boost',p.boosting)
 el('strong').innerText=clock< -3?'':clock<0?String(Math.ceil(-clock)):clock<.75?'GO!':(p.vx*path.dir(p.d).x+p.vz*path.dir(p.d).z)< -2?'WRONG WAY':p.sliding?'×'+p.combo.toFixed(1)+'　+'+Math.floor(p.drift):''
 if(frame%2===0||clock<0){
 drawMap()
 const ranking=race.order(),rank=ranking.indexOf(p)
 const lead=ranking[rank-1]||ranking[rank+1]
 el('#stats').innerHTML=(lead?'<small>Position</small><br><b>0'+(rank+1)+'</b> / 06<br><i>'+driver(lead.id)+'　'+Math.round(Math.abs(lead.d-p.d))+' m</i>':'<i>'+modes[mode]+'</i>')+'<div class="timing"><small>LAP　'+(p.laps+1)+(mode===2?'':mode===1?'/1':'/3')+'</small><br>'+fmt(race.time)+'<br><small>BEST　'+fmt(Math.min(best(),p.best))+'</small></div><div class="gates">GATE　'+(1+p.gates%8)+' / 8　 ·　 DRIFT '+Math.floor(p.drift)+'</div>'
 const speed=el('#speed')
 speed.style.setProperty('--rpm',p.rpm/8000*264+'deg')
 speed.innerHTML='<i>'+(p.v<-.2?'R':'G'+gear)+'</i><br><b>'+Math.round(p.speed*3.6)+'</b><br><small>KM/H　•　'+Math.round(p.rpm)+' RPM</small><br><progress max="'+specs[p.model][4]+'" value="'+p.tank+'"></progress><br><small>NITRO</small>'
 }
 if(p.finish)results()
}
showroom();panel('','<progress max="2.5" value="0"></progress>');button('Skip intro →',menu)
let last=performance.now(),elapsed=0
function tick(now:number){
 const dt=clamp((now-last)/1000,0,.1);last=now;frame++;elapsed+=dt
 if(screen==='intro'){el<HTMLProgressElement>('progress').value=elapsed;if(elapsed>=2.5)menu()}
 if(screen==='run'){
 drive(dt)
 if(frame%120===0&&opt.Graphics>0){
 const ratio=renderer.getPixelRatio(),limit=[.65,.85,1,Math.min(2,devicePixelRatio*1.25)][opt.Graphics]
 if(dt>.034&&ratio>.65)renderer.setPixelRatio(Math.max(.65,ratio-.1))
 else if(dt<.018&&ratio<limit)renderer.setPixelRatio(Math.min(limit,ratio+.05))
 }
 }
 else if(rim.parent===scene){
 orbit+=drag?0:dt*(screen==='intro'?.48:.13);rim.intensity=65+20*Math.sin(elapsed*2)
 const distance=innerWidth/innerHeight<1.1?9:7.2
 camera.position.set(Math.sin(orbit)*distance,1.75+Math.sin(elapsed*.45)*.25,Math.cos(orbit)*distance)
 camera.lookAt(0,.72,0);camera.translateX(-distance*.14*camera.aspect);camera.fov=43
 }
 const p=race.cars[0];audio(screen==='run'?Math.abs(p.v):-1,opt.Master*opt.Sound/100,opt.Effects/100,opt.Music/100,p.boosting,p,race.cars)
 camera.updateProjectionMatrix();renderer.render(scene,camera);requestAnimationFrame(tick)
}
requestAnimationFrame(tick)