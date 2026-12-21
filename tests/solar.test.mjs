import {test} from 'node:test'
import assert from 'node:assert/strict'
import {solarVector} from '../src/solar.ts'

test('El sol culmina al sur de Vigo a unos 71° en el solsticio de junio',()=>{
  const v=solarVector(Date.parse('2026-06-21T12:37:00Z'),42.244,-8.728)
  assert.ok(v.z>0&&Math.abs(v.x)<.03)
  assert.ok(Math.abs(Math.asin(v.y)*180/Math.PI-71)<1)
  assert.ok(Math.abs(Math.hypot(v.x,v.y,v.z)-1)<1e-10)
})
test('Amanecer al este y ocaso al oeste cerca del equinoccio',()=>{
  const at=hour=>solarVector(Date.UTC(2026,8,21,hour,30),42.244,-8.728)
  assert.ok(at(6).x>.98&&at(18).x<-.98)
  assert.ok(at(0).y<0)
})
