import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {guide,cameraKeys} from './guide.ts'
for(const Drive of [0,1])for(const Drift of [0,1])for(const Boost of [0,1])for(const Camera of [0,1,2]){
 const html=guide({Drive,Drift,Boost,Camera})
 const keys=[...html.matchAll(/<kbd>(.*?)<\/kbd>/g)].map(m=>m[1])
 assert.deepEqual(keys,[...(Drive?'IJKL':'WASD'),'&uarr;','&darr;','&larr;','&rarr;',Drift?'Q':'Space',Boost?'E':'Shift',cameraKeys[Camera],'H','R','P','M','Shift','M','F3','Esc'])
 assert.equal((html.match(/<h3>/g)||[]).length,5)
 assert.doesNotMatch(html,/undefined/)
}
const css=readFileSync(new URL('./typography.css',import.meta.url),'utf8')
const fonts=[...css.matchAll(/url\('(.+?\.woff2)\?inline'\)/g)]
assert.equal(fonts.length,4)
for(const [,path] of fonts)assert.equal(readFileSync(new URL(path,import.meta.url)).toString('ascii',0,4),'wOF2')
assert.doesNotMatch(css,/#speed|#hud|@import|https?:/)
console.log('24 key profiles, five guide groups and four local fonts passed')
