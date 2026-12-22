import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,available,callGaspar,helping,cutter,onRadar,visibleCutter,race,raceClock,spyDuration,flight,patrols,canal,goal,pierX,delivered,gateX,gates} from '../src/express.ts'

test('Tres segundos de cuenta atrás y 550 ms de vuelo efectivo, sin adelantar un tick',()=>{
  const s={...race(),phase:'countdown'}
  const tick=raceClock()
  tick(s,3,0,false)
  assert.equal(s.phase,'run')
  assert.equal(s.delay,0)
  s.distance=patrols[0]-310
  s.x=canal(s.distance).x
  tick(s,1/60,0,false)
  assert.notEqual(s.lock,null)
  assert.equal(s.shot,0)
  tick(s,flight-1/60,0,false)
  assert.equal(s.patrol,0)
  tick(s,1/60,0,false)
  assert.equal(s.patrol,1)
})
test('Los últimos ocho metros cuentan incluso con el barco ya alineado',()=>{
  const s={...race(),phase:'run',time:89.999,cargo:4,patrol:6,gate:7,distance:goal-7.75,x:pierX}
  advance(s,1/60,0,false)
  assert.equal(s.phase,'finish')
  assert.equal(delivered(s),false)
})

for(const jet of [false,true])test('Gaspar intercepta una sola patrulla por carrera · '+(jet?'moto':'planeadora'),()=>{
  const s=race(jet)
  assert.equal(callGaspar(s),false)
  s.phase='run'
  assert.equal(callGaspar(s),false)
  const tick=raceClock()
  for(let i=0;i<3600&&s.lock===null;i++)tick(s,1/60,.12*(gateX(s.gate)-s.x),true)
  assert.notEqual(s.lock,null)
  const before=[s.time,s.distance,s.x,s.hull,s.cargo,s.gate,s.speed]
  assert.ok(callGaspar(s))
  assert.equal(s.spy,0)
  assert.equal(s.patrol,1)
  assert.equal(s.lock,null)
  assert.equal(callGaspar(s),false)
  tick(s,spyDuration-1/60,1,true)
  assert.ok(helping(s))
  tick(s,1/60,1,true)
  assert.equal(helping(s),false)
  assert.equal(s.hits,0)
  assert.deepEqual([s.time,s.distance,s.x,s.hull,s.cargo,s.gate,s.speed],before)
  for(let i=0;i<5800&&s.phase!=='finish';i++){
    tick(s,1/60,.12*((s.gate>gates?pierX:gateX(s.gate))-s.x),true)
    assert.equal(available(s),false)
  }
  assert.ok(delivered(s))
  assert.equal(s.patrol,6)
  assert.equal(callGaspar(s),false)
  const fresh={...race(jet),phase:'run',distance:420}
  assert.ok(callGaspar(fresh))
})

for(const jet of [false,true])test('Gaspar temprano · la patrullera interceptada queda fuera de escena y radar · '+(jet?'moto':'planeadora'),()=>{
  const s={...race(jet),phase:'run',distance:216}
  assert.equal(visibleCutter(s,0),0)
  assert.ok(callGaspar(s))
  assert.equal(visibleCutter(s,0),0)
  assert.equal(onRadar(s,0),true)
  raceClock()(s,spyDuration,0,false)
  assert.equal(visibleCutter(s,0),-1)
  assert.equal(onRadar(s,0),false)
  assert.equal(onRadar(s,1),true)
  s.distance=1410
  assert.equal(visibleCutter(s,0),2)
  assert.equal(onRadar(s,0),false)
  // A patrol that simply fired stays in the water until it passes.
  s.patrol=2
  s.distance=1350
  assert.ok(cutter(1,s.distance).distance>s.distance)
  assert.equal(visibleCutter(s,1),1)
  assert.equal(onRadar(s,1),true)
  s.distance=1580
  assert.equal(onRadar(s,1),false)
  assert.notEqual(visibleCutter(s,1),1)
})
