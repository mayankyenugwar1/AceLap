import assert from 'node:assert/strict'
import {Forecast,conditions} from './src/forecast.ts'
import {Race,tracks} from './src/race.ts'
import {extendedCircuit} from './src/world.ts'

// Repeatable only in tests. Gameplay uses the browser random source.
let seed=824701
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
let dry=0,wet=0,changes=0,flashes=0,clearing=0
for(let site=0;site<9;site++){
 const clear=new Forecast(site,2,6,random)
 const storm=new Forecast(site,1,6,random)
 const f=new Forecast(site,0,0,random)
 for(let i=0;i<36000;i++){
  const previous=f.wet, rain=f.rain
  clear.step(.1);storm.step(.1);f.step(.1)
  assert.equal(clear.grip,1);assert.equal(clear.rain,0)
  assert.equal(storm.kind,6)
  assert(f.grip>.68&&f.grip<=1&&Math.abs(f.wet-previous)<.006)
  assert(Math.abs(rain-f.rain)<.018)
  if(f.strike){assert(f.rain>.37);flashes++}
  if(f.wet>.1&&f.rain<.02)clearing++
  if(site!==2)assert.equal(f.snow,0)
  if(site!==1)assert.equal(f.dust,0)
 }
}
for(const site of tracks.keys()){
 const route=extendedCircuit(site)
 for(let run=0;run<2;run++){
  const race=new Race(route,0,0),f=new Forecast(site,0,0,random)
  let peak=0
  const history=[conditions[f.kind]]
  for(let j=0;j<120*480&&!race.cars.every(c=>c.finish);j++){
   const k=f.kind
   f.step(1/120)
   if(f.kind!==k){changes++;history.push(conditions[f.kind])}
   race.weatherGrip=f.grip
   peak=Math.max(peak,f.rain)
   race.step(1/120,race.pilot(race.cars[0],1),1)
  }
  assert(race.cars.every(c=>c.finish&&c.gates===24),tracks[site])
  if(peak===0)dry++;else wet++
  console.log(tracks[site],history.join(' -> '),peak.toFixed(2))
 }
}
assert(dry&&wet&&changes&&flashes&&clearing)
console.log({dry,wet,changes,flashes,clearing})
