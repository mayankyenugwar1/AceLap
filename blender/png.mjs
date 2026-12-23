import {deflateSync,inflateSync,crc32} from 'node:zlib'
import {readFileSync,writeFileSync} from 'node:fs'
export function png(path,w,h,fn){
 const data=Buffer.alloc(h*(1+w*3)),head=Buffer.alloc(13)
 head.writeUInt32BE(w);head.writeUInt32BE(h,4);head[8]=8;head[9]=2
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)data.set(fn(x,y).map(v=>Math.max(0,Math.min(255,Math.round(v)))),y*(w*3+1)+1+x*3)
 function chunk(tag,b){const c=Buffer.alloc(12+b.length);c.writeUInt32BE(b.length);c.write(tag,4);b.copy(c,8);c.writeUInt32BE(crc32(c.subarray(4,-4)),c.length-4);return c}
 writeFileSync(path,Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',head),chunk('IDAT',deflateSync(data)),chunk('IEND',Buffer.alloc(0))]))
}
