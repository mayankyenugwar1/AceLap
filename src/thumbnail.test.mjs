import {uprightFrame} from './thumbnail.ts'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const w=128,h=65
for(const [left,right,top,bottom] of [[5,105,7,43],[11,84,11,60],[0,127,0,64]]){
 const pixels=new Uint8Array(w*h*4)
 const set=(x,y,color)=>pixels.set([color,20,30,255],4*((h-1-y)*w+x))
 set(left,top,101);set(right,top,102);set(left,bottom,201);set(right,bottom,202)
 const {image,x,y,scale}=uprightFrame(pixels,w,h)
 assert.equal(image[(top*w+left)*4],101)
 assert.equal(image[(bottom*w+right)*4],202)
 assert.ok(Math.abs(x+(left+right+1)*scale/2-w/2)<1e-6)
 assert.ok(Math.abs(y+(top+bottom+1)*scale/2-h/2)<1e-6)
 assert.ok(x+left*scale>=.049*w&&y+top*scale>=.049*h)
}
const source=f=>readFileSync(new URL(f,import.meta.url),'utf8')
assert.doesNotMatch(source('style.css')+source('garage.css'),/scaleY\(-1\)/)
assert.match(source('main.ts'),/uprightFrame\(pixels,width,height\)/)
console.log('Thumbnail row order, full-frame padding, uniform centering and CSS orientation passed')
