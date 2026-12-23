import {png} from './png.mjs'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../assets/textures/',import.meta.url)))
for(const name of ['twill','alloy','rubber','hide','cement','brick','stone','road']){
 const path=name+'-n.png',b=readFileSync(path),w=b.readUInt32BE(16),h=b.readUInt32BE(20)
 if(b[24]!==16||b[25]!==6)continue
 const blocks=[]
 for(let i=8;i<b.length;){const n=b.readUInt32BE(i);if(b.toString('ascii',i+4,i+8)==='IDAT')blocks.push(b.subarray(i+8,i+8+n));i+=12+n}
 const raw=inflateSync(Buffer.concat(blocks)),s=w*8+1
 for(let y=0;y<h;y++){
  const f=raw[y*s]
  for(let x=1;x<s;x++){
   const i=y*s+x,a=x>8?raw[i-8]:0,d=y?raw[i-s]:0,c=x>8&&y?raw[i-s-8]:0
   const p=Math.abs(d-c),q=Math.abs(a-c),r=Math.abs(a+d-2*c)
   raw[i]+=f===0?0:f===1?a:f===2?d:f===3?(a+d)>>1:p<=q&&p<=r?a:q<=r?d:c
  }
 }
 png(path,w,h,(x,y)=>{const i=y*s+1+x*8;return [raw[i],raw[i+2],raw[i+4]]})
 console.log(name,b.length,readFileSync(path).length)
}
