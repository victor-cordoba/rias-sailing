import test from 'node:test'
import assert from 'node:assert/strict'
import {frameAt,gripAt,notchBy,valueAt} from '../src/engine-lever.ts'
import {detent} from '../src/engine.ts'

test('palanca · el puño sube al dar avante y baja al dar atrás, y el dedo lo sigue',()=>{
  for(let v=-100;v<100;v++)assert.ok(gripAt((v+1)/100)>gripAt(v/100))
  for(let v=-100;v<=100;v++)assert.ok(Math.abs(valueAt(gripAt(v/100))-v/100)<1e-9)
  assert.equal(valueAt(500),1)
  assert.equal(valueAt(-500),-1)
})
test('palanca · la figura descansa en punto muerto dentro de la muesca',()=>{
  assert.deepEqual([-1,-.1,0,.1,1].map(frameAt),[0,25,25,25,50])
  assert.ok(frameAt(.13)>=27&&frameAt(-.13)<=23)
})
test('palanca · con el teclado se para en punto muerto antes de cambiar de marcha',()=>{
  let v=notchBy(0,.05)
  assert.ok(Math.abs(detent(v)-.05)<1e-9)
  v=notchBy(v,.05)
  assert.ok(Math.abs(detent(v)-.1)<1e-9)
  assert.equal(notchBy(v,-.25),0)
  assert.ok(detent(notchBy(0,-.05))<0)
  assert.equal(notchBy(1,.05),1)
  assert.equal(notchBy(-1,-.05),-1)
})
