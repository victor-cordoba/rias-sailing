import test from 'node:test'
import assert from 'node:assert/strict'
import {race,advance,gateX,goal,points,sequence,gates,pierX,canal,delivered,patrols,cutter,flight} from '../src/express.ts'

import * as T from 'three/webgpu'
import {expressCraft,landingParty,deckCrane} from '../src/express-craft.ts'
import {nightWater} from '../src/express-sea.ts'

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

test('Los seis encuentros son continuos y el disparo nace en la posición de la patrullera',()=>{
  for(let i=0;i<patrols.length;i++){
    const d=patrols[i]-310
    for(let a=d-500;a<=d+100;a+=2){
      const p=cutter(i,a),next=cutter(i,a+2)
      assert.ok(Number.isFinite(p.x+p.yaw+p.distance))
      assert.ok(Math.hypot(next.x-p.x,next.distance-p.distance)<1)
      assert.ok(Math.abs(p.x-canal(p.distance).x)<canal(p.distance).half-3)
    }
    const s={...race(),phase:'run',time:11,distance:d,patrol:i,speed:76,gate:1+Math.floor(d/600)}
    s.x=canal(d).x
    advance(s,1/60,0,false)
    const p=cutter(i,s.distance)
    assert.equal(s.launchX,p.x)
    assert.equal(s.launchD,p.distance)
    const target=s.aimX
    for(let t=1/60;t<flight+.04;t+=1/60)advance(s,1/60,1,false)
    assert.equal(s.aimX,target)
    assert.equal(s.hits,0)
    assert.equal(s.patrol,i+1)
  }
})

test('Sin el tercer fardo la playa no da puntos y agotar el tiempo no permite continuar',()=>{
  const s={...race(),phase:'run',cargo:2,distance:goal-2,x:pierX,patrol:6,gate:7}
  advance(s,1/60,0,false)
  assert.equal(s.phase,'finish')
  assert.equal(points(s),0)
  const late={...race(true),phase:'run',time:89.995,distance:4000,cargo:5,patrol:6,gate:7}
  advance(late,1/60,1,true)
  const x=late.x
  advance(late,1/60,1,true)
  assert.equal(x,late.x)
  assert.equal(late.phase,'finish')
  assert.equal(points(late),0)
})

test('Cascos distintos en dos lotes por vehículo y geometría válida de carga y entrega',()=>{
  for(const make of [g=>expressCraft(g,false),g=>expressCraft(g,true),landingParty,deckCrane]){
    const g=new T.Group()
    make(g)
    assert.ok(g.children.length>=1&&g.children.length<=2)
    for(const mesh of g.children){
      const geo=mesh.geometry
      for(const attr of Object.values(geo.attributes))assert.ok(attr.array.every(Number.isFinite))
      assert.ok(geo.index.array.every(i=>i<geo.attributes.position.count))
      assert.ok(geo.index.count<220000)
      geo.dispose()
      mesh.material.dispose()
    }
  }
  for(let z=0;z<goal;z+=7)assert.ok(Math.abs(nightWater(11,-z,15))<=.27)
})
