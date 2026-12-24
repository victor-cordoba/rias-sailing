import test from 'node:test'
import assert from 'node:assert/strict'
import {felt,funnel,landWind,leeWords,openWater,settle,shelter} from '../src/lee.ts'

// One island 120 m high to the north, 400 m across.
const island=(x,z)=>Math.max(0,120*(1-Math.hypot(x,z+600)/400))
// Two steep shores running east and west, 500 m apart.
const strait=(x,z)=>Math.max(0,Math.min(90,(Math.abs(z)-250)*.5))
test('Abrigo · solo a sotavento de la isla y cada vez menos al alejarse',()=>{
  const near=shelter(island,0,0,0),mid=shelter(island,0,900,0),far=shelter(island,0,2900,0)
  assert.ok(near>.35&&near>mid&&mid>far&&far<.08,[near,mid,far].join())
  assert.ok(near<=.62)
  for(const from of [90,180,270])assert.equal(shelter(island,0,0,from),0)
  assert.equal(shelter(()=>0,0,0,45),0)
})
test('Canal · el viento a lo largo acelera, cruzado se frena',()=>{
  assert.ok(funnel(strait,0,0,90)>.12)
  assert.ok(landWind(strait,0,0,90,0).factor>1.1)
  const across=landWind(strait,0,0,0,0)
  assert.ok(across.factor<.8&&across.funnel<.05)
})
test('Rachas · a sotavento el viento rola y pulsa; en mar abierto queda igual',()=>{
  let low=9,high=0,turn=0
  for(let t=0;t<90;t++){
    const w=landWind(island,0,0,0,t)
    low=Math.min(low,w.factor);high=Math.max(high,w.factor);turn=Math.max(turn,Math.abs(w.shift))
  }
  assert.ok(high-low>.15&&turn>6&&low>=.12)
  assert.deepEqual(landWind(()=>0,5,5,200,33),{shelter:0,funnel:0,factor:1,shift:0})
  assert.deepEqual(felt(12,359,openWater()),{wind:12,from:359})
  assert.equal(felt(10,350,{...openWater(),shift:20}).from,10)
})
test('Transición · el viento a bordo cambia poco a poco y termina exacto',()=>{
  const goal=landWind(island,0,0,0,4)
  let now=settle(openWater(),goal,.25)
  assert.ok(now.factor<1&&now.factor>goal.factor)
  for(let i=0;i<200;i++)now=settle(now,goal,.25)
  assert.deepEqual(now,goal)
})
test('Aviso · dice de qué lado queda la tierra y calla sin viento',()=>{
  assert.match(leeWords({...openWater(),shelter:.4},12,2).hint,/al norte te quita un 40 %/)
  assert.match(leeWords({...openWater(),funnel:.16},12,90).hint,/15 % más/)
  assert.equal(leeWords(openWater(),12,0),undefined)
  assert.equal(leeWords({...openWater(),shelter:.5},0,0),undefined)
})
