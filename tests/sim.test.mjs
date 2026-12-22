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
test('proa al viento pierde velocidad',()=>{
  // The keelboat shoots about four lengths before the breeze stops it.
  const s=start(),c={...defaults(),from:285},at=[]
  for(let i=1;i<=1500;i++){step(s,c,1/60);if(i%300===0)at.push(s.speed)}
  assert.ok(at.every((v,i)=>!i||v<at[i-1]))
  assert.ok(at[1]<1.05&&at[4]<.4)
})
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

test('la calma y la cancelación por popa dan aparente nulo sin banda',()=>{
  const zero={angle:0,speed:0}
  assert.deepEqual(apparent({...start(),speed:0},{...defaults(),wind:0}),zero)
  assert.deepEqual(apparent({...start(),heading:195,speed:12*knot},defaults()),zero)
})

test('con la mayor al viento no hay empuje ni escora desde reposo',()=>{
  for(const sheet of [60,88]){
    const s=run({sheet},{speed:0,heading:315,boom:-60})
    assert.equal(s.speed,0)
    assert.equal(s.heel,0)
  }
  assert.ok(run({sheet:25},{speed:0,heading:315,boom:-60}).speed>0)
})
