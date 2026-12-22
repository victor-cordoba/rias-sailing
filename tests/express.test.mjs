import test from 'node:test'
import assert from 'node:assert/strict'
import {race,advance,gateX,goal,points,sequence} from '../src/express.ts'

test('La clave requiere pausa y caduca al interrumpirla',()=>{
  const hit=sequence()
  const keys=(pause,delay=150)=>Array.from('cccccbbc',(key,i)=>hit(key,pause,i*delay)).filter(Boolean)
  assert.equal(keys(false).length,0)
  assert.equal(keys(true,4000).length,0)
  assert.equal(keys(true).length,1)
})
for(const jet of [false,true])test('Carrera independiente · '+(jet?'moto':'lancha'),()=>{
  const play=aim=>{
    const s=race(jet)
    advance(s,1,0,true)
    assert.equal(s.time,0)
    s.phase='countdown'
    let boom=false,jump=false
    for(let i=0;i<1800&&s.phase!=='finish';i++){
      advance(s,1/60,aim?(gateX(s.gate)-s.x)*.12:0,true)
      if(s.shock>0)boom=true
      if(s.jump>1)jump=true
    }
    assert.equal(s.phase,'finish')
    assert.equal(s.distance,goal)
    assert.ok(boom&&jump&&s.time>10&&s.time<20)
    const score=points(s)
    advance(s,1/60,1,true)
    assert.equal(points(s),score)
    return s
  }
  const good=play(true),bad=play(false)
  assert.equal(good.lost,0)
  assert.ok(points(good)>points(bad))
})
