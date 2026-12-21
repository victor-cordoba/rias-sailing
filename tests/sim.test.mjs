import test from 'node:test'
import assert from 'node:assert/strict'
import {step,start,defaults,apparent,signed,knot} from '../src/sim.ts'
function run(changes={},boat={}) {
  const s={...start(),...boat}, c={...defaults(),...changes}
  for(let i=0;i<600;i++) step(s,c,1/60)
  return s
}
test('cruce del norte',()=>assert.equal(signed(1-359),2))
test('viento de popa disminuye con el avance',()=>{
  const a=apparent({...start(),speed:4*knot,heading:180},{...defaults(),from:0})
  assert.ok(Math.abs(a.speed/knot-8)<1e-8)
})
test('sin arrancada ni viento el timón no gira el casco',()=>assert.equal(run({wind:0,tiller:1},{speed:0}).heading,285))
test('caña a babor gira a estribor con arrancada',()=>assert.ok(run({tiller:-.12}).heading>285))
test('proa al viento pierde velocidad',()=>assert.ok(run({from:285}).speed<.4))
test('un mal ajuste de mayor reduce velocidad',()=>assert.ok(run().speed>run({sheet:85}).speed))
test('avance a poniente',()=>assert.ok(run().x<0))
