import test from 'node:test'
import assert from 'node:assert/strict'
import {knot,signed} from '../src/sim.ts'
import {easeStream,floodAt,phase,readTurn,streamNow} from '../src/tidal-stream.ts'

// Straight channel along a bearing, with its half width in metres.
const channel=(bearing,half)=>(x,z)=>{
  const a=bearing*Math.PI/180
  return Math.abs(x*Math.cos(a)+z*Math.sin(a))>half?5:-10
}
test('Corriente · entra por el canal hacia el fondo de la ría y corre más en lo estrecho',()=>{
  for(const bearing of [15,60,90]){
    const wide=floodAt(channel(bearing,900),0,0),narrow=floodAt(channel(bearing,300),0,0)
    assert.ok(Math.abs(signed(narrow.to-bearing))<=15,bearing+' '+narrow.to)
    assert.ok(narrow.speed>wide.speed*1.5)
    assert.ok(narrow.speed<=1.2*knot+1e-9)
  }
})
test('Corriente · dentro de una dársena casi no se nota',()=>{
  assert.ok(floodAt((x,z)=>Math.hypot(x,z)>200?3:-5,0,0).speed<.15*knot)
})
test('Corriente · da la vuelta con las horas y sin marea no hay ninguna',()=>{
  const flood={to:60,speed:.4}
  assert.deepEqual(streamNow(flood,'flood'),flood)
  assert.equal(streamNow(flood,'ebb').to,240)
  assert.equal(streamNow(flood,'flood',6).to,240)
  assert.ok(Math.abs(phase('flood',12.42/4))<1e-9)
  assert.equal(streamNow(flood,'off').speed,0)
})
test('Corriente · se establece poco a poco y desaparece del todo',()=>{
  let now
  for(let i=0;i<60;i++)now=easeStream(now,{to:60,speed:.4},1/60)
  assert.ok(now.speed>.01&&now.speed<.1)
  for(let i=0;i<6000;i++)now=easeStream(now,undefined,1/60)
  assert.equal(now,undefined)
})
test('Corriente · solo vale una marea conocida',()=>{
  assert.equal(readTurn('ebb'),'ebb')
  for(const bad of [undefined,'x',1,null])assert.equal(readTurn(bad),undefined)
})
