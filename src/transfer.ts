type Fields=Record<string,unknown>
const object=(v:unknown):v is Fields=>!!v&&typeof v==='object'&&!Array.isArray(v)
const integer=(v:unknown,max=Number.MAX_SAFE_INTEGER,min=0):v is number=>
 typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max
const bytes=2*1024*1024
const key='ace.v1'
const backup=key+'.beforeImport'
type Menu=Record<string,string[]>
export function decodeSave(raw:string,defaults:Fields,lists:Menu,parts:Menu,count:number,tracks:number){
 const file=JSON.parse(raw)
 const bad=()=>{throw Error('Invalid or incompatible AceLap save')}
 if(raw.length>bytes||file?.format!=='AceLap' ||file.version!==1||!object(file.progress))return bad()
 const d:Fields=file.progress
 const exact=(a:Fields,b:Fields)=>Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k))
 if(!exact(d,defaults)||!object(d.options)||!object(defaults.options)||!exact(d.options,defaults.options))return bad()
 for(const [k,v] of Object.entries(d.options)){
  const [lo,hi]=k==='FOV'?[46,74]:k==='Distance'?[90,135]:k==='Sensitivity'?[50,150]:[0,100]
  if(!integer(v,lists[k]?lists[k].length-1:hi,lo))return bad()
 }
 if(!integer(d.stage,15)||!integer(d.round,2)||!integer(d.camera,5)||!integer(d.track,tracks-1)||!integer(d.car,count-1))return bad()
 for(const name of ['credits','total','wins','xp'])if(!integer(d[name]))return bad()
 if(!Array.isArray(d.owned)||!d.owned.includes(d.car)||!d.owned.every(i=>integer(i,count-1))||new Set(d.owned).size!==d.owned.length)return bad()
 if(!Array.isArray(d.points)||d.points.length!==6||!d.points.every(v=>integer(v,30)))return bad()
 if(!Array.isArray(d.records))return bad()
 for(const r of d.records){
  if(!object(r)||Object.keys(r).some(k=>!['car','track','time','event','expanded'].includes(k))||
     !integer(r.car,count-1)||!integer(r.track,tracks-1)||typeof r.time!=='number'||!Number.isFinite(r.time)||r.time<0||
     ('event'in r&&!integer(r.event,7))||('expanded'in r&&typeof r.expanded!=='boolean'))return bad()
 }
 const each=(key:string,check:(v:unknown)=>boolean)=>{
  const a=d[key]
  if(!Array.isArray(a)||a.length!==count||!a.every(check))bad()
 }
 each('levels',v=>Array.isArray(v)&&[6,9].includes(v.length)&&v.every(l=>integer(l,3)))
 each('paint',v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v))
 each('plates',v=>typeof v==='string'&&/^[A-Z0-9 -]{1,8}$/.test(v))
 each('finishes',v=>integer(v,3))
 each('rims',v=>integer(v,3))
 each('kits',v=>object(v)&&Object.entries(v).every(([k,x])=>{
  if(Object.hasOwn(parts,k))return integer(x,parts[k].length-1)
  if(['Accent','Caliper','RimColor'].includes(k))return integer(x,0xffffff)
  if(typeof x!=='number'||!Number.isFinite(x))return false
  return k==='Damage'?x>=0&&x<=1:k==='dz'?Math.abs(x)<=2.24:k==='dx'&&Math.abs(x)<=1
 }))
 return d
}
export function saveControls(button:(label:string,action:()=>void)=>unknown,data:Fields,defaults:Fields,lists:Menu,parts:Menu,count:number,tracks:number){
 const serialize=(progress:Fields)=>JSON.stringify({format:'AceLap',version:1,progress})
 const read=(s:string)=>decodeSave(s,defaults,lists,parts,count,tracks)
 button('Export save',()=>{
  const url=URL.createObjectURL(new Blob([serialize(data)],{type:'application/json'}))
  const a=document.createElement('a')
  a.href=url;a.download='acelap-save-'+Date.now()+'.json';a.click()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
 })
 const replace=(next:Fields)=>{
  if(!confirm('Replace progress on this site with '+next.wins+' wins and '+next.credits+' CR? Your current save will be backed up here.'))return
  localStorage.setItem(backup,serialize(data))
  localStorage.setItem(key,JSON.stringify(next))
  location.reload()
 }
 const failed=()=>alert('Could not restore this save. Check the file version and available browser storage. Your active save was kept.')
 button('Import save',()=>{
  const input=document.createElement('input')
  input.type='file';input.accept='.json,application/json'
  input.onchange=async()=>{
   const f=input.files?.[0]
   if(!f)return
   if(f.size>bytes)return failed()
   try{replace(read(await f.text()))}catch{failed()}
  }
  input.click()
 })
 if(localStorage.getItem(backup))button('Undo import',()=>{
  try{replace(read(localStorage.getItem(backup)!))}catch{failed()}
 })
}
