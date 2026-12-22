import test from 'node:test'
import assert from 'node:assert/strict'
import {rates,changeRate,voyageClock,instruments} from '../src/dashboard.ts'
import {start,defaults,knot,step} from '../src/sim.ts'
import {roseScale} from '../src/compass.ts'
import {flowLabel} from '../src/wind-dial.ts'

test('Magnitudes independientes a la salida del Náutico',()=>{
  const d=instruments(start(),defaults())
  assert.equal(d.speed.toFixed(1),'4.4')
  assert.equal(d.course,'285')
  assert.equal(d.real.knots,12)
  assert.equal(flowLabel(d.real.from),'195°')
  assert.equal(d.sensed.knots.toFixed(1),'12.8')
  assert.equal(flowLabel(d.sensed.from),'175°')
})
test('Sin viento real hay aparente al avanzar. Con viento en popa se puede anular',()=>{
  const s={...start(),heading:0,speed:6*knot}
  const a=instruments(s,{...defaults(),wind:0})
  assert.equal(a.sensed.knots,6)
  assert.equal(flowLabel(a.sensed.from),'180°')
  assert.equal(instruments(s,{...defaults(),wind:6,from:180}).sensed.knots,0)
  assert.equal(instruments({...s,heading:359.7},defaults()).course,'000')
})
test('Tiempo de travesía acumulado, límites de avance y reloj sin vueltas a medianoche',()=>{
  assert.equal(voyageClock(59.999999999),'00:01:00')
  assert.equal(voyageClock(90004.6),'25:00:04')
  assert.equal(changeRate(1,-1),1)
  assert.equal(changeRate(128,1),128)
  for(let i=1;i<rates.length;i++){
    assert.equal(changeRate(rates[i-1],1),rates[i])
    assert.equal(changeRate(rates[i],-1),rates[i-1])
  }
  const c=defaults(),s=start()
  for(let i=0;i<128*60;i++)step(s,c,1/60)
  assert.equal(voyageClock(s.time),'00:02:08')
  assert.ok(instruments(s,c).speed<=8)
})

test('La rosa cubre 360° a intervalos de cinco grados',()=>{
  const rose=roseScale()
  assert.equal((rose.match(/<path /g)||[]).length,72)
  for(const label of ['N','000','E','090','S','180','O','270','330'])assert.ok(rose.includes('>'+label+'</text>'))
  assert.ok(rose.includes('rotate(15)'))
})
