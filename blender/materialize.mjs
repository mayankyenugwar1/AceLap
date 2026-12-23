import {png} from './png.mjs'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('../assets/textures/',import.meta.url)))
// Materialize PNG project export, quadrants road/rubber/twill/hide.
function read(channel){
 const b=readFileSync('acepbr_'+channel+'.png')
 assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
 assert.equal(b.readUInt32BE(16),1024);assert.equal(b.readUInt32BE(20),1024)
 assert(b[24]===8&&[2,6].includes(b[25])&&!b[28])
 const blocks=[],k=b[25]===6?4:3,s=1024*k+1
 for(let i=8;i<b.length;){const n=b.readUInt32BE(i);if(b.toString('ascii',i+4,i+8)==='IDAT')blocks.push(b.subarray(i+8,i+8+n));i+=12+n}
 const raw=inflateSync(Buffer.concat(blocks))
 assert.equal(raw.length,s*1024)
 for(let y=0;y<1024;y++){
  const f=raw[y*s];assert(f<=4)
  for(let x=1;x<s;x++){
   const i=y*s+x,a=x>k?raw[i-k]:0,d=y?raw[i-s]:0,c=x>k&&y?raw[i-s-k]:0
   const p=Math.abs(d-c),q=Math.abs(a-c),r=Math.abs(a+d-2*c)
   raw[i]+=f===0?0:f===1?a:f===2?d:f===3?(a+d)>>1:p<=q&&p<=r?a:q<=r?d:c
  }
 }
 return (x,y,c=0)=>raw[y*s+x*k+1+c]
}
const h=read('height'),n=read('normal'),ao=read('ao')
// Match tangent space against actual slopes, independent of editor Y convention.
let dx=0,dy=0
for(let y=16;y<496;y++)for(let x=16;x<496;x++){
 dx+=(h(x-1,y)-h(x+1,y))*(n(x,y)-127.5)
 dy+=(h(x,y+1)-h(x,y-1))*(n(x,y,1)-127.5)
}
console.log('slope correlation',dx,dy)
assert(dx>0&&Math.abs(dy)>0)
for(const [i,id] of ['road','rubber','twill','hide'].entries()){
 const u=i%2*512,v=(i>>1)*512,size=i?256:512,step=512/size
 const height=(x,y)=>h(u+(x&511),v+(y&511))
 const sample=(x,y,orm)=>{
  const X=x+u,Y=y+v,H=h(X,Y)
  // Avoid filtering unrelated neighboring materials into tile edges.
  const t=Math.min(1,Math.min(x,y,511-x,511-y)/14)
  if(orm){
   const smooth=[45,48,158,81][i]+(H-128)*.39
   return [255-(255-ao(X,Y))*t,255-smooth,0]
  }
  const a=t*(n(X,Y)-127.5)+(1-t)*(height(x-1,y)-height(x+1,y))
  const b=t*Math.sign(dy)*(n(X,Y,1)-127.5)+(1-t)*(height(x,y+1)-height(x,y-1))
  return [a,b,Math.max(30,t*(n(X,Y,2)-127.5)+(1-t)*127)]
 }
 for(const orm of [false,true]){
  png(id+(orm?'-orm.png':'-n.png'),size,size,(x,y)=>{
   const p=[0,0,0]
   for(let j=0;j<step;j++)for(let k=0;k<step;k++){
    const s=sample(x*step+j,y*step+k,orm)
    for(let c=0;c<3;c++)p[c]+=s[c]/(step*step)
   }
   return orm?p:p.map(c=>127.5+127.5*c/Math.hypot(...p))
  })
 }
 console.log(id,size)
}
