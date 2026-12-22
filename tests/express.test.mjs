import test from 'node:test'
import assert from 'node:assert/strict'
import {race,advance,gateX,goal,points,sequence,gates,pierX,canal,delivered,patrols} from '../src/express.ts'

test('La clave requiere pausa y caduca al interrumpirla',()=>{
  const hit=sequence()
  const keys=(pause,delay=150)=>Array.from('cccccbbc',(key,i)=>hit(key,pause,i*delay)).filter(Boolean)
  assert.equal(keys(false).length,0)
  assert.equal(keys(true,4000).length,0)
  assert.equal(keys(true).length,1)
})
test('El pasillo ficticio deja margen para las puertas y la playa',()=>{
  for(let i=1;i<=gates;i++){
    const p=canal(i*600)
    assert.ok(Math.abs(p.x-gateX(i))+13<p.half)
  }
  assert.ok(pierX+11<canal(goal).half)
})

for(const jet of [false,true])test('Entrega nocturna · '+(jet?'moto':'planeadora'),()=>{
  function play(aim,turbo){
    const s=race(jet)
    advance(s,1,0,true)
    assert.equal(s.time,0)
    s.phase='loading'
    let boom=false,jump=false,fire=false
    for(let i=0;i<6500&&s.phase!=='finish';i++){
      const target=s.gate>gates?pierX:gateX(s.gate)
      const input=aim?(target-s.x)*.12:0
      advance(s,1/60,input,turbo)
      if(s.phase==='countdown')assert.equal(s.cargo,3)
      if(s.shock>0)boom=true
      if(s.jump>1)jump=true
      if(s.lock!==null)fire=true
      if(s.cargo<0||s.cargo>6||!Number.isFinite(s.x+s.distance+s.hull))assert.fail('Estado inválido')
    }
    assert.equal(s.phase,'finish')
    assert.ok(boom&&jump&&fire)
    const score=points(s)
    advance(s,1/60,1,true)
    assert.equal(points(s),score)
    return s
  }
  const good=play(true,true),steady=play(true,false),bad=play(false,false)
  assert.equal(good.distance,goal)
  assert.ok(delivered(good)&&delivered(steady))
  assert.equal(good.loaded,gates)
  assert.ok(good.time<steady.time)
  assert.ok(bad.hits>0&&bad.hull<100)
  assert.ok(!delivered(bad)&&points(bad)===0)
})

test('Los disparos conservan el punto de impacto y una avería grave termina la partida',()=>{
  const s={...race(),phase:'run',x:canal(patrols[1]-310).x,cargo:3,time:6,speed:58,distance:patrols[1]-310,patrol:1,gate:3,hull:12}
  advance(s,1/60,0,false)
  assert.equal(s.lock,s.x)
  for(let i=0;i<40;i++)advance(s,1/60,0,false)
  assert.equal(s.phase,'finish')
  assert.equal(s.hull,0)
  assert.equal(s.cargo,2)
})
