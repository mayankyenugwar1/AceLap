import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {speedometer} from './speedometer.ts'
import {redlines,names} from './race.ts'

// Exercise the actual SVG updater without browser or GPU dependencies.
const node=()=>({style:{},setAttribute(k,v){this[k]=v}})
const cells=Array.from({length:4},node),nodes=new Map()
let renders=0,svg=''
const host={
 set innerHTML(value){svg=value;renders++;nodes.clear()},
 querySelector(selector){
  assert(svg.includes('class="'+selector.slice(1)+'"'),selector)
  if(!nodes.has(selector))nodes.set(selector,node())
  return nodes.get(selector)
 },
 querySelectorAll(selector){
  assert.equal(selector,'.sp-digit')
  assert.equal(svg.split('class="sp-digit"').length,5)
  return cells
 }
}
const update=speedometer(host)
assert.equal(redlines.length,names.length)
for(const limit of redlines){
 update(193.3,6707,limit,'G6',.75)
 for(const id of ['sp-weave','sp-ice','sp-steel','sp-chrome','sp-nitro'])assert(svg.includes('id="'+id+'"'),id)
 assert.equal(svg.match(/<clipPath id="sp-nitro"><path d="([^"]+)/)[1].split('M').length-1,16)
 const max=Math.ceil(limit/1000)+1
 assert.deepEqual([...svg.matchAll(/font-size="49">([0-9]+)</g)].map(m=>+m[1]),Array.from({length:max+1},(_,i)=>i))
 assert.equal(nodes.get('.sp-gear').textContent,'G6')
 assert.equal(nodes.get('.sp-speed').textContent,'193')
 assert.equal(nodes.get('.sp-fill').style.transform,'scaleX(0.75)')
 assert.equal(+nodes.get('.sp-sweep').style.strokeDashoffset,1000*(1-6707/(max*1000)))
 assert(cells.every(c=>c.d?.startsWith('M')))
 assert.equal(cells[1].d,cells[3].d)
 const count=renders
 update(0,900,limit,'R',0)
 assert.equal(renders,count)
 assert.equal(nodes.get('.sp-gear').textContent,'R')
 assert.equal(nodes.get('.sp-speed').textContent,'0')
 assert.equal(nodes.get('.sp-fill').style.transform,'scaleX(0)')
 assert.equal(cells[0].d,'M0 0')
}
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const main=read('main.ts')
assert.match(main,/dial\(p\.speed\*3\.6,p\.rpm,redlines\[p\.model\],p\.v<-.2\?'R':'G'\+p\.gear,p\.tank\/p\.stats\[4\]\)/)
assert.doesNotMatch(main+read('speedometer.ts')+read('world-ui.css')+read('style.css'),/cockpitGauge|#speed progress|--rpm\b|speed\.innerHTML/)
console.log('Speedometer telemetry and SVG checks passed for '+names.length+' vehicles')
