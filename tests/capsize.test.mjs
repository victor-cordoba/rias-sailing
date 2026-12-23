import test from 'node:test'
import assert from 'node:assert/strict'
import {defaults,start,step,waterSpeed} from '../src/sim.ts'
import {coach} from '../src/assistance.ts'
import {rescuePress} from '../src/capsize.ts'

const run=(s,c,seconds)=>{
  for(let i=0;i<60*seconds;i++)step(s,c,1/60)
}
for(const from of [15,195])test('ILCA · vuelco y recuperación con viento de '+from+'°',()=>{
  const s={...start('ilca'),damage:21,board:.12},c={...defaults(),wind:19,sheet:5,from}
  run(s,c,7)
  const side=from===15?-1:1
  assert.equal(s.heel,side*95)
  assert.equal(s.capsize.phase,'swim')
  const {x,z,time,heading}=s
  run(s,c,8)
  assert.equal(s.capsize.progress,0)
  assert.equal(waterSpeed(s),0)
  assert.ok(s.time>time+7.99)
  rescuePress(s,true)
  run(s,c,1)
  rescuePress(s,false)
  run(s,c,1)
  assert.ok(s.capsize.progress>.2&&s.capsize.progress<.3)
  rescuePress(s,true)
  run(s,c,5)
  assert.equal(s.capsize.phase,'right')
  assert.equal(s.capsize.progress,0)
  rescuePress(s,true)
  run(s,c,1)
  assert.ok(s.heel*side>8&&s.heel*side<95)
  run(s,c,2)
  assert.equal(s.board,1)
  assert.equal(s.capsize.phase,'board')
  assert.deepEqual([s.x,s.z,s.heading,s.damage],[x,z,heading,21])
  for(let i=0;i<4;i++){
    rescuePress(s,true)
    rescuePress(s,false)
    run(s,{...c,sheet:88},.6)
  }
  assert.equal(s.capsize,undefined)
  assert.ok(Math.abs(s.heel)<8)
  run(s,{...c,sheet:35},5)
  assert.ok(s.speed>1)
})

test('Amollar a tiempo descarga el ILCA. Ni calma, ni viento de popa, ni los dos quillados vuelcan',()=>{
  const c={...defaults(),sheet:3,wind:18},s=start('ilca')
  run(s,c,2)
  assert.ok(Math.abs(s.risk)>.25&&Math.abs(s.risk)<1)
  run(s,{...c,sheet:65},2)
  assert.equal(Math.abs(s.risk),0)
  for(const [boat,wind,from,sheet] of [['ilca',5,15,0],['ilca',25,105,0],['ilca',23,15,34],
    ['j80',25,15,0],['oceanis',25,15,0]]){
    const a=start(boat)
    run(a,{...c,wind,from,sheet},45)
    assert.equal(a.capsize,undefined)
  }
})

for(const from of [15,195])test('Cat 16 · vuelca con la mayor cazada, se adriza entre dos y vuelve a navegar · '+from+'°',()=>{
  const s=start('cat16'),c={...defaults(),wind:25,sheet:22,from}
  let warned=0
  for(let i=0;i<60*25&&!s.capsize;i++){step(s,c,1/60);if(Math.abs(s.risk)>.2)warned+=1/60}
  const side=from===15?-1:1
  assert.equal(s.capsize?.side,side)
  assert.ok(warned>1.2,'avisa '+warned)
  run(s,c,2)
  assert.equal(s.heel,side*95)
  for(const phase of ['swim','right','board']){
    assert.equal(s.capsize.phase,phase)
    rescuePress(s,true)
    for(let i=0;i<60*6&&s.capsize?.phase===phase;i++)step(s,{...c,sheet:58},1/60)
  }
  assert.equal(s.capsize,undefined)
  run(s,{...c,wind:14,sheet:35},8)
  assert.ok(s.speed>1.5&&!s.capsize)
})
test('Cat 16 · con la mayor en Auto, o amollando al aviso, no vuelca',()=>{
  for(const trapeze of ['auto','deck','both'])for(const from of [335,15,45]){
    const s={...start('cat16'),trapeze},c={...defaults(),wind:25,from}
    for(let i=0;i<60*30;i++){c.sheet=coach(s,c).sheet;step(s,c,1/60)}
    assert.equal(s.capsize,undefined)
  }
  const s=start('cat16'),c={...defaults(),wind:25,sheet:22}
  for(let i=0;i<60*30;i++){if(Math.abs(s.risk)>.35)c.sheet=coach(s,c).sheet;step(s,c,1/60)}
  assert.equal(s.capsize,undefined)
})
