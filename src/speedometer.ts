// All artwork is in dial coordinates. Only the live elements change during a race.
const point=(r:number,a:number)=>{
 const t=a*Math.PI/180
 return [480+r*Math.sin(t),480-r*Math.cos(t)].map(x=>x.toFixed(2)).join(' ')
}
const arc=(r:number,a:number,b:number)=>`M${point(r,a)} A${r} ${r} 0 ${b-a>180?1:0} 1 ${point(r,b)}`
const tick=(a:number,r:number,R:number)=>'M'+point(r,a)+'L'+point(R,a)
const seq=(n:number,fn:(i:number)=>string)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const gradient=(id:string,colors:string[],horizontal=false)=>`<linearGradient id="sp-${id}" x2="${+horizontal}" y2="${+!horizontal}">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
const segments=['M3 0H29L24 5H8Z','M30 2V24L25 21V7Z','M30 27V49L25 44V30Z','M3 51L8 46H24L29 51Z','M2 27L7 30V44L2 49Z','M2 2L7 7V21L2 24Z','M3 25.5L8 23H24L29 25.5L24 28H8Z']
const digits=['012345','12','01346','01236','1256','02356','023456','012','0123456','012356'].map(s=>[...s].map(i=>segments[+i]).join(''))

function artwork(limit:number){
 const max=Math.ceil(limit/1000)+1
 const angle=(n:number)=>270*n/max-135
 const red=angle(limit/1000)
 const scale=seq(max*10+1,i=>{
  const a=angle(i/10),major=i%10===0,mid=i%5===0
  const color=a>=red?'#ff5663':'#e0f5ff'
  const [x,y]=point(304,a).split(' ')
  return `<path d="${tick(a,major?327:mid?333:343,355)}" stroke="${color}" opacity="${major?1:mid?.85:.48}" stroke-width="${major?7:mid?4:2.6}"/>`+
   (major?`<text x="${x}" y="${y}" dy="16" fill="${a>=red?'#ffe2e0':color}" font-size="49">${i/10}</text>`:'')
 })
 return `<svg viewBox="0 0 960 960" xmlns="http://www.w3.org/2000/svg" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" fill="#edfaff" aria-hidden="true">
 <defs>
  ${gradient('steel',['#fbfeff','#607b8c','#283b4c','#c9dce3','#394957','#142331','#8197a3'])}
  ${gradient('ice',['#f5fbff','#d6ecf5','#fff','#82f9ff','#27eaff'],true)}
  ${gradient('chrome',['#b3cbd6','#fff','#f8fdff','#98b8ca'])}
  ${gradient('gear',['#bcffff','#42eafa'])}
  <radialGradient id="sp-face" cx=".39" cy=".08" r=".95"><stop stop-color="#24323e"/><stop offset=".57" stop-color="#0c1826"/><stop offset="1" stop-color="#050c15"/></radialGradient>
  <pattern id="sp-weave" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(42)">
   <rect width="20" height="20" fill="#101b28"/><path d="M0 0h10v10H0zM10 10h10v10H10z" fill="#2a3744"/>
   <path d="M2 0v10m4 0V0m6 10v10m4 0V10" stroke="#111d27" stroke-width="1.6"/>
  </pattern>
  <linearGradient id="sp-glass" x2=".6" y2="1"><stop stop-color="#d7efff" stop-opacity=".28"/><stop offset=".56" stop-color="#8cd9ff" stop-opacity="0"/><stop offset="1" stop-color="#000915" stop-opacity=".28"/></linearGradient>
  <path id="sp-band" pathLength="1000" d="${arc(377,-135,135)}"/>
  <clipPath id="sp-nitro"><path d="${seq(16,i=>'M'+(319+i*20)+' 745h16l-11 22h-16z')}"/></clipPath>
  <g id="sp-side">
   <path d="${arc(253,-124,-56)}" fill="none" stroke="#66808e" stroke-width="3"/>
   <path d="${arc(253,-105,-75)}" fill="none" stroke="#5aeeff" stroke-width="3"/>
   <path d="${seq(5,i=>tick(-124+i*17,i===2?237:241,253))}" stroke="#95c9db" stroke-width="3"/>
   <path d="M303 310h20l15 15h-20zm-26 0h20l15 15h-20z" fill="#8595a0" opacity=".53"/>
   <path d="M359 306l8-8 9 9-8 8z" fill="#8cffff"/><path d="M334 280l7-7 9 9-7 7zm13 13 7-7 9 9-7 7z" opacity=".26"/>
  </g>
 </defs>
 <path d="${seq(44,i=>tick(i*360/44+2,426,439))}" stroke="#f8fcff" stroke-width="5" opacity=".8"/>
 <circle cx="480" cy="480" r="416" fill="#07131e" stroke="#1d2d38" stroke-width="3"/>
 <circle cx="480" cy="480" r="409" fill="none" stroke="url(#sp-steel)" stroke-width="12"/>
 <circle cx="480" cy="480" r="400" fill="none" stroke="#a7c9d8" stroke-width="2"/>
 <path d="${[-135,-45,45,135].map(a=>tick(a,396,416)).join('')}" stroke="#22303b" stroke-width="5"/>
 <circle cx="480" cy="480" r="359" fill="url(#sp-weave)" stroke="#748e9c" stroke-width="3"/>
 <circle cx="480" cy="480" r="398" fill="url(#sp-glass)"/>
 <g fill="none">
  <use href="#sp-band" stroke="#293c4a" stroke-width="21"/>
  <path d="${arc(377,red,135)}" stroke="#fa1435" stroke-width="44" opacity=".21"/>
  <path d="${arc(377,red,135)}" stroke="#ff4151" stroke-width="17" style="filter:drop-shadow(0 0 9px #ff1636)"/>
  <path d="${arc(360,red,135)}" stroke="#ff5663" stroke-width="3"/>
  <g class="sp-sweep" stroke-dasharray="1000" stroke-dashoffset="1000">
   <use href="#sp-band" stroke="#67eaff" opacity=".29" stroke-width="36"/>
   <use href="#sp-band" stroke="url(#sp-ice)" stroke-width="16"/>
  </g>
  <g class="sp-pointer"><path d="M476 99H484L491 213H469Z" fill="#37e8ff" opacity=".24"/><path d="M480 96V151M480 201V213" stroke="#abfeff" stroke-width="6"/></g>
 </g>
 ${scale}
 <circle cx="480" cy="480" r="268" fill="url(#sp-face)" stroke="url(#sp-steel)" stroke-width="6"/>
 <circle cx="480" cy="480" r="263" fill="none" stroke="#020911" stroke-width="4"/>
 <path d="M326 270L384 331Q392 340 405 340H555Q568 340 576 331L634 270" stroke="#538092" stroke-width="3" fill="none"/>
 <text x="257" y="489" fill="#738994" font-size="26">G</text><text x="703" y="489" fill="#738994" font-size="26">G</text>
 <path d="M403 340H557" stroke="#78eaff" stroke-width="3"/>
 <use href="#sp-side"/><use href="#sp-side" transform="translate(960 0) scale(-1 1)"/>
 <path d="${arc(253,98,124)}" fill="none" stroke="#ff4554" stroke-width="3"/>
 <text x="480" y="318" class="sp-gear" font-size="82" fill="url(#sp-gear)">G1</text>
 <text class="sp-speed" transform="translate(476 507) skewX(-10) scale(1.1 1)" font-size="183" font-weight="900" letter-spacing="-5" fill="url(#sp-chrome)" stroke="#deffff" stroke-width="2">0</text>
 <text x="480" y="562" font-size="43" fill="#8bf5ff">KM/H</text>
 <path d="M285 636L326 598Q332 591 346 591H614Q628 591 634 598L675 636" stroke="#395060" fill="none" stroke-width="3"/>
 <g transform="translate(362 614) scale(1.04)" fill="#b8f6ff">
  ${seq(4,i=>`<g transform="translate(${i*38} 0)"><path d="${digits[8]}" opacity=".08"/><path class="sp-digit"/></g>`)}
 </g>
 <text x="563" y="657" fill="#b5ced9" font-size="34">RPM</text>
 <path d="M254 770L318 702Q325 696 339 696H621Q635 696 642 702L706 770 A367 367 0 0 1 254 770Z" fill="url(#sp-weave)" stroke="url(#sp-steel)" stroke-width="4"/>
 <path d="M254 770L320 702H640L706 770A367 367 0 0 1 254 770Z" fill="#04111c" opacity=".52"/>
 <path d="M308 775Q302 775 305 769L319 743Q321 738 327 738H648Q656 738 652 746L640 771Q638 775 632 775Z" stroke="#51dff8" stroke-width="3" fill="#07172a"/>
 <g clip-path="url(#sp-nitro)">
  <rect x="306" y="743" width="338" height="27" fill="#264351"/>
  <rect class="sp-fill" x="306" y="743" width="332" height="27" fill="url(#sp-gear)"/>
 </g>
 <text x="480" y="819" font-size="35">NITRO</text>
 <path d="M353 805h51m152 0h51" stroke="#7095a7" stroke-width="3"/>
 </svg>`
}

export function speedometer(host:HTMLElement){
 let limit=0,lastRPM='',lastSpeed=-1,lastGear='',lastFuel=-1
 let speed:SVGTextElement,gear:SVGTextElement,display:NodeListOf<SVGPathElement>
 let sweep:SVGGElement,pointer:SVGGElement,fuel:SVGRectElement
 return (kmh:number,rpm:number,redline:number,label:string,nitro:number)=>{
  if(limit!==redline){
   limit=redline
   host.innerHTML=artwork(limit)
   speed=host.querySelector('.sp-speed')!
   gear=host.querySelector('.sp-gear')!
   display=host.querySelectorAll('.sp-digit')
   sweep=host.querySelector('.sp-sweep')!
   pointer=host.querySelector('.sp-pointer')!
   fuel=host.querySelector('.sp-fill')!
   lastRPM=lastGear='';lastSpeed=lastFuel=-1
  }
  const value=Math.round(kmh)
  if(lastSpeed!==value){speed.textContent=String(value);lastSpeed=value}
  if(lastGear!==label){gear.textContent=lastGear=label}
  const readout=String(Math.min(9999,Math.max(0,Math.round(rpm)))).padStart(4,' ')
  if(readout!==lastRPM){
   for(let i=0;i<4;i++)if(readout[i]!==lastRPM[i])display[i].setAttribute('d',readout[i]===' '?'M0 0':digits[+readout[i]])
   lastRPM=readout
   const fraction=Math.max(0,Math.min(1,rpm/((Math.ceil(limit/1000)+1)*1000)))
   sweep.style.strokeDashoffset=String(1000*(1-fraction))
   pointer.style.transform='rotate('+(270*fraction-135)+'deg)'
  }
  const fraction=Math.round(Math.max(0,Math.min(1,nitro))*500)/500
  if(lastFuel!==fraction){fuel.style.transform='scaleX('+fraction+')';lastFuel=fraction}
 }
}
