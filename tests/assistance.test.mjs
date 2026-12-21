import test from 'node:test'
import assert from 'node:assert/strict'
import {coach} from '../src/assistance.ts'
import {start,defaults,knot,step} from '../src/sim.ts'

test('VMG al viento en nudos, positiva a barlovento y negativa a sotavento',()=>{
  const at=heading=>coach({...start(),heading,speed:4*knot},defaults()).vmg
  assert.equal(at(15),4)
  assert.equal(at(105),0)
  assert.equal(at(195),-4)
  assert.ok(Math.abs(at(315)-2)<1e-10)
})

test('la ayuda no mueve los mandos y aconseja en ambas amuras',()=>{
  const s=Object.freeze({...start(),speed:0})
  const c=Object.freeze({...defaults(),sheet:80})
  const a=coach(s,c)
  assert.equal(a.sheet,43)
  assert.deepEqual(a,coach(s,c))
  assert.deepEqual(a,coach({...s,heading:105},c))
  assert.ok(a.advice.startsWith('Caza'))
  assert.ok(coach(s,{...c,sheet:5}).advice.startsWith('Amolla'))
  assert.ok(coach(start(),c).sheet<a.sheet)
})

test('calma real y aparente conservan la apertura de mayor',()=>{
  const c=defaults()
  const calm=coach(start(),{...c,wind:0})
  assert.equal(calm.sheet,c.sheet)
  assert.equal(calm.vmg,0)
  const aft=coach({...start(),heading:195,speed:c.wind*knot},c)
  assert.equal(aft.sheet,c.sheet)
  assert.equal(aft.vmg,-c.wind)
})

test('la apertura sugerida cabe en el mando y los consejos caben en el HUD',()=>{
  for(let heading=0;heading<360;heading++){
    for(const speed of [0,2,6])for(const sheet of [0,33,88]){
      const a=coach({...start(),heading,speed},{...defaults(),sheet})
      assert.ok(Number.isInteger(a.sheet) && a.sheet>=0 && a.sheet<=88)
      assert.ok(a.advice.length>0 && a.advice.length<=42)
      assert.ok(Number.isFinite(a.vmg))
    }
  }
})

test('el trimado de Paseo recupera más velocidad que la mayor floja al través',()=>{
  function run(auto){
    const s=start(),c={...defaults(),sheet:88}
    for(let i=0;i<600;i++){
      if(auto)c.sheet=coach(s,c).sheet
      step(s,c,1/60)
    }
    return s.speed
  }
  assert.ok(run(true)>run(false))
})
