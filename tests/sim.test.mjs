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
test('maniobra del README: virada completa con caña a fondo y recuperación',()=>{
  const s=start(),c=defaults()
  for(let i=0;i<360;i++)step(s,c,1/60)
  assert.ok(apparent(s,c).angle>0)
  c.tiller=-1
  for(let i=0;i<1800 && (s.heading>255 || s.heading<90);i++)step(s,c,1/60)
  assert.ok(s.heading>=90 && s.heading<91)
  const exitSpeed=s.speed
  c.tiller=0
  for(let i=0;i<300;i++)step(s,c,1/60)
  assert.ok(apparent(s,c).angle<0 && s.boom>0 && s.speed>exitSpeed)
})

test('rumbos simétricos respecto al viento invierten escora y banda',()=>{
  const starboard=run({from:15,wind:12},{heading:285})
  const port=run({from:15,wind:12},{heading:105,boom:33})
  assert.ok(starboard.heel<0 && port.heel>0)
  assert.ok(starboard.boom<0 && port.boom>0)
  assert.ok(Math.abs(starboard.heel+port.heel)<1e-8)
  assert.ok(Math.abs(starboard.speed-port.speed)<1e-8)
})

test('proa al viento suma el avance al viento aparente',()=>{
  const a=apparent({...start(),speed:4*knot,heading:0},{...defaults(),from:0})
  assert.ok(Math.abs(a.speed/knot-16)<1e-8)
  assert.equal(a.angle,0)
})
