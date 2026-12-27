import assert from 'node:assert/strict'
import {WiperMotor,angleAt,swept} from './windshield.ts'

for(const fps of [15,30,60,120,144]){
 const dt=1/fps
 function cycles(rain){
  const motor=new WiperMotor()
  let turns=0
  for(let i=0;i<fps*10;i++){
   const before=motor.phase
   if(motor.step(dt,rain))turns++
   const after=motor.phase||(before?2*Math.PI:0)
   for(const x of [.665,.075]){
    for(const t of [0,.25,.5,.75,1]){
     const a=angleAt(before+t*(after-before))
     assert(swept(x-.36*Math.cos(a),.36*Math.sin(a),motor.low,motor.high,.002))
    }
   }
   assert(!swept(-.65,.54,motor.low,motor.high,.002))
  }
  for(let i=0;i<2*fps;i++)motor.step(dt,0)
  assert.equal(motor.phase,0)
  assert.equal(motor.step(dt,0),false)
  return turns
 }
 const light=cycles(.16),heavy=cycles(.84)
 assert(heavy>light&&heavy>=22&&heavy<=25)
 console.log(fps,'FPS, light/heavy half sweeps',light,heavy)
}

