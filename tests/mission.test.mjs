import test from 'node:test'
import assert from 'node:assert/strict'
import {start,defaults,step,loadRatio,wave} from '../src/sim.ts'
import {exercise,buoy,closest,approach} from '../src/mission.ts'

test('boya a 100 m y 12° por estribor, inmóvil',()=>{
  const {distance,bearing}=approach(start())
  assert.ok(Math.abs(distance-100)<1e-8 && Math.abs(bearing-12)<1e-8)
  assert.ok(Object.isFrozen(buoy))
})

test('puntúa el segmento, con límite estricto y reinicio',()=>{
  for(const d of [14.9,15,15.1]){
    const a={...start(),x:buoy.x+30,z:buoy.z-d},b={...a,x:buoy.x-30}
    assert.ok(Math.abs(closest(a,b)-d)<1e-8)
    const m=exercise('buoy')
    m.update(a,defaults())
    m.update(b,defaults())
    assert.equal(m.score.done,d<15)
  }
  assert.equal(exercise('buoy').score.done,false)
})

function sail(mode,steer,seconds){
  const s=start(),c=defaults(),m=exercise(mode)
  for(let i=0;i<60*seconds;i++){
    c.tiller=steer(i/60)
    step(s,c,1/60)
    m.update(s,c)
  }
  return {s,...m.score}
}
test('recto falla y una corrección corta basta',()=>{
  const straight=sail('buoy',()=>0,50)
  assert.ok(Math.abs(straight.best-20.79)<.1 && !straight.done)
  assert.ok(sail('buoy',t=>t<.85?-1:0,50).done)
})
test('la virada exige recuperar, con mayor y escora en la otra banda',()=>{
  const helm=t=>t>=6 && t<26.4?-1:0
  const entry=sail('tack',helm,6),turn=sail('tack',helm,18),exit=sail('tack',helm,32)
  assert.ok(entry.s.heel<0 && entry.s.boom<0)
  assert.ok(turn.s.speed<entry.s.speed && !turn.done)
  assert.ok(exit.done && exit.s.heel>0 && exit.s.boom>0 && exit.s.speed>turn.s.speed)
})
test('trasluchada y cambio de viento sin gobernar no puntúan',()=>{
  assert.equal(sail('tack',t=>t>=6 && t<20?1:0,40).done,false)
  const m=exercise('tack'),s=start(),c=defaults()
  for(let i=0;i<1800;i++){
    if(i===360)c.from=195
    step(s,c,1/60)
    m.update(s,c)
  }
  assert.equal(m.score.done,false)
})
test('la escota floja descarga',()=>{
  assert.ok(loadRatio(start(),defaults())>0)
  assert.equal(loadRatio(start(),{...defaults(),sheet:88}),0)
})

test('el mar corto decae con retraso y queda mar de fondo',()=>{
  const s=start(),c={...defaults(),wind:0}
  step(s,c,1/60)
  assert.ok(s.chop<1 && s.chop>.99)
  for(let i=0;i<3600;i++)step(s,c,1/60)
  assert.ok(s.chop<.01)
  assert.ok(Math.abs(wave(1,0,0,0))>.05)
})

test('la misma secuencia a 60 Hz da idéntica trayectoria y resultado en lotes de 1 y 2 pasos',()=>{
  function replay(batch,mode){
    const s=start(),c=defaults(),m=exercise(mode),track=[]
    for(let frame=0;frame<3000;frame+=batch){
      for(let i=0;i<batch;i++){
        const tick=frame+i
        const steer=mode==='buoy' ? tick<51 : tick>=360 && tick<1584
        c.tiller=steer?-1:0
        step(s,c,1/60)
        m.update(s,c)
      }
      if((frame+batch)%60===0)track.push([s.x,s.z,s.heading,m.score.best,m.score.done])
    }
    assert.ok(m.score.done)
    return track
  }
  for(const mode of ['buoy','tack'])assert.deepEqual(replay(1,mode),replay(2,mode))
})

test('virar sin estabilizar la salida no puntúa',()=>{
  assert.equal(sail('tack',t=>t>=6?-1:0,40).done,false)
  const helm=t=>t>=6 && t<26.4?-1:0
  assert.equal(sail('tack',helm,28).done,false)
  assert.equal(sail('tack',helm,30).done,true)
})
