import {test} from 'node:test'
import assert from 'node:assert/strict'
import {breeze,createGuide,departure,passage} from '../src/guide.ts'
import {defaults,start,step} from '../src/sim.ts'
import {logFix} from '../src/route.ts'

test('El piloto gobierna sin desplazar el barco por su cuenta y cambia de tramo a cinco metros',()=>{
  const pilot=createGuide(),s={...start(),...departure},c={...defaults(),...breeze}
  const before={...s}
  pilot.steer(s,c)
  assert.deepEqual(s,before)
  assert.ok(c.tiller>0&&c.tiller<=1)
  assert.equal(c.wind,12)
  assert.equal(c.from,345)
  for(const p of passage){
    assert.equal(pilot.target,p)
    pilot.check({...s,x:p.x+5.1,z:p.z})
    assert.equal(pilot.target,p)
    pilot.check({...s,x:p.x+5,z:p.z})
  }
  assert.ok(pilot.done)
})

test('El mismo piloto a ritmo normal y agrupado llega a la misma posición',()=>{
  function run(batch){
    const pilot=createGuide(),s={...start(),...departure},c={...defaults(),...breeze}
    for(let i=0;i<60000;i+=batch)for(let n=0;n<batch;n++){
      pilot.steer(s,c)
      step(s,c,1/60)
      pilot.check(s)
    }
    assert.equal(pilot.leg,1)
    return s
  }
  assert.deepEqual(run(1),run(480))
})

test('La derrota conserva la salida hasta Cíes y limita la memoria en viajes largos',()=>{
  const track=[]
  for(let x=0;x<=25000;x++)logFix(track,{x,z:0})
  assert.equal(track.length,6251)
  assert.equal(track[0].x,0)
  for(let x=25004;x<=100000;x+=4)logFix(track,{x,z:0})
  assert.ok(track.length<=8192)
  assert.equal(track[0].x,0)
  assert.equal(track.at(-1).x,100000)
  assert.equal(track.at(-2).x,99996)
  assert.ok(track.every((p,i)=>!i||p.x>track[i-1].x))
})

import {rande} from '../src/navigation.ts'
import {bridgeLight} from '../src/bridge-light.ts'
test('El tablero afecta al agua en la dirección del sol y se refleja según la mirada',()=>{
  const {x,z}=rande
  const up={x:0,y:1,z:0},west={x:-.8,y:.6,z:0}
  const down={x:0,y:-1,z:0}
  assert.ok(bridgeLight(up,1)(x,z,down,0)<.6)
  assert.equal(bridgeLight(west,1)(x,z,down,0),1)
  const east=x+46*.8/.6
  assert.ok(bridgeLight(west,1)(east,z,down,0)<.6)
  assert.ok(bridgeLight(up,1)(east,z,west,1)<.55)
  assert.equal(bridgeLight(up,1)(east,z,west,0),1)
  assert.equal(bridgeLight(up,1)(0,0,west,1),1)
})
