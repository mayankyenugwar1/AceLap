import {Race} from './src/race.ts'
import {circuit} from './src/world.ts'
import assert from 'node:assert/strict'
const h=1/120,gas={gas:1,turn:0,brake:false,nitro:false}
const paths=[0,1,2].map(circuit)
for(const [i,mode,car] of [[0,0,0],[1,3,1],[2,0,2],[0,1,3],[1,2,4]]){
 const r=new Race(paths[i],mode,car),p=r.cars[0]
 for(let j=0;j<120*240;j++){
 r.step(h,r.pilot(p,1),1)
 if(r.cars.every(c=>c.finish)||mode===2&&p.laps>=2)break
 }
 console.log(i,mode,car,r.cars.map(c=>[c.finish.toFixed(1),c.gates,c.d.toFixed(0),c.x.toFixed(1)]))
 assert(r.cars.every(c=>mode===2?c.laps>=2&&!c.finish:c.finish&&c.gates===(mode===1?8:24)))
}const solo=new Race(paths[1],1,3),driver=solo.cars[0]
const run=(seconds,input)=>{for(let j=0;j<seconds*120;j++)solo.step(h,input,1)}

run(12,gas)
console.log('W only',driver.d,driver.x,driver.gates)
assert(driver.gates<3&&Math.abs(driver.x)>7)
solo.place(driver,0,0)
const previous=driver.gates;run(2,{...gas,gas:-1});assert(driver.d<0&&driver.gates===previous)
solo.place(driver,0,0)
run(1.6,gas);run(.65,{...gas,turn:1,brake:true})
console.log('slide',driver.slip,driver.drift);assert(driver.drift>0)
const d=driver.d;solo.recover(driver);assert(driver.d<=d)
solo.place(driver,0,0);run(1,gas);run(1,{...gas,nitro:true});assert(driver.tank<5.5)
function arc(speed,braking){
 const r=new Race(paths[0],1,0),p=r.cars[0]
 p.vz=speed
 for(let i=0;i<95;i++)r.integrate(p,h,{...gas,gas:braking?-1:0,turn:1})
 return Math.abs(p.omega/p.speed)
}
console.log('curvature at 50/150/250 km/h',...[50,150,250].map(s=>arc(s/3.6,false)))
assert(arc(55,true)>arc(55,false))
for(const v of [3,20,45]){
 solo.place(driver,3,9.5)
 driver.impact=0;const s=Math.sin(driver.heading),c=Math.cos(driver.heading);driver.vx=-v*c-9*s;driver.vz=9*c-v*s;solo.wall(driver)
 assert(driver.impact>0&&Math.abs(driver.x)<9.1&&driver.speed<Math.hypot(v,9))
}
const duel=new Race(paths[0],0,0),[a,b]=duel.cars
duel.place(a,0,0);duel.place(b,3.9,0);a.vz=20;duel.collide(a,b)
assert(a.vz<20&&b.vz>0)
console.log('barriers, reverse, reset, boost, collision and turning passed')
const u=new Race(paths[1],1,0),car=u.cars[0]
u.place(car,40,-6)
const start=car.heading
for(let j=0;j<650;j++){
 u.step(h,{...gas,gas:car.v<4.5?.5:0,turn:1},1)
 if(Math.abs(car.heading-start)>3)break
}
console.log('turn radians',car.heading-start,'offset',car.x)
assert(Math.abs(car.heading-start)>3)
const off=new Race(paths[1],1,0),road=off.cars[0]
off.place(road,50,8);road.vz=30;off.integrate(road,.01,gas)
const shoulder=road.speed
off.place(road,50,0);road.vz=30;off.integrate(road,.01,gas)
assert(road.speed>shoulder)
