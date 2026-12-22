import test from 'node:test'
import assert from 'node:assert/strict'
import {start,defaults,step,apparent,signed,rad} from '../src/sim.ts'
import {coach} from '../src/assistance.ts'

function run(board,from=15,sheet=33,id='ilca'){
  const s={...start(id),board},c={...defaults(),from,sheet}
  s.boom=signed(from-s.heading)>0?-sheet:sheet
  for(let i=0;i<720;i++)step(s,c,1/60)
  return s
}
test('ILCA · al subir la orza al través aumenta el abatimiento y baja la escora',()=>{
  const down=run(1),half=run(.5),up=run(0),port=run(0,195)
  assert.ok(up.leeway<half.leeway&&half.leeway<down.leeway&&down.leeway<0)
  assert.ok(up.heel>half.heel&&half.heel>down.heel&&up.heel<0)
  assert.ok(Math.abs(port.leeway+up.leeway)<1e-6)
  assert.ok(down.speed>up.speed)
  assert.ok(coach(down,defaults()).vmg>coach(up,defaults()).vmg)
  const {x,z}=up
  step(up,defaults(),1/60)
  const track=Math.atan2(up.x-x,z-up.z)/rad
  assert.ok(Math.abs(signed(track-up.heading)-up.leeway)<1e-6)
  const calm=apparent(up,{...defaults(),wind:0})
  assert.ok(Math.abs(calm.angle-up.leeway)<1e-6)
})
test('ILCA · en popa redonda la recogida reduce la resistencia, en calma no hay empuje',()=>{
  assert.ok(run(0,105,85).speed>run(1,105,85).speed)
  const s={...start('ilca'),board:0,speed:0}
  step(s,{...defaults(),wind:0},1/60)
  assert.equal(s.speed,0)
  assert.equal(s.leeway,0)
})
test('Solo el ILCA responde a la orza',()=>{
  for(const id of ['j80','oceanis'])assert.deepEqual({...run(0,15,33,id),board:1},run(1,15,33,id))
})
