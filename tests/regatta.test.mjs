import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {breeze,countdown,course,crossing,heading,lineUp,markGate,pins,progress,regattaStep,score,separation,signals,startBoat,startLine} from '../src/regatta.ts'
import {start,step,rad,signed} from '../src/sim.ts'
import {coach} from '../src/assistance.ts'
import {findContact} from '../src/navigation.ts'
import {raceView} from '../src/rivals.ts'

function shift(p,h,m){
  return {x:p.x+m*Math.sin(h*rad),z:p.z-m*Math.cos(h*rad)}
}
test('Regata · dos extremos, arco de aproximación, salida y llegada en sentidos opuestos',()=>{
  assert.ok(Math.abs(separation(...pins)-72)<1e-8)
  const h=startBoat().heading,back=shift(startLine,h,-2),front=shift(startLine,h,2)
  assert.ok(crossing(back,front,0).valid)
  assert.equal(crossing(front,back,0),undefined)
  assert.ok(crossing(front,back,3).valid)
  assert.equal(crossing(back,front,3),undefined)
  for(const side of [-37,37]){
    const p=markGate(0,side)
    assert.equal(crossing(shift(p,h,-2),shift(p,h,2),0).valid,false)
  }
  for(const i of [1,2]){
    const normal=heading(course[i],markGate(i,15))-90
    for(const side of [-12,2,9,39,48]){
      const p=markGate(i,side),a=shift(p,normal,-5),b=shift(p,normal,3)
      const pass=crossing(a,b,i)
      assert.equal(pass.valid,side===9||side===39)
      assert.ok(Math.abs(pass.f-.625)<1e-8)
      assert.equal(crossing(b,a,i),undefined)
    }
  }
})

test('Salida anticipada · cuenta la proa, hay que regresar y no vale atajar a meta',()=>{
  const s=startBoat(),p=progress(),h=s.heading
  const prev={heading:h,...shift(startLine,h,-4.01)}
  Object.assign(s,shift(startLine,h,-3.99),{time:countdown+.001})
  score(p,prev,s)
  assert.ok(p.recall)
  assert.equal(p.leg,0)
  const before={...startLine}
  const race=lineUp()
  Object.assign(race.player,p)
  assert.equal(signals(race,s).title,'Salida anticipada')
  assert.deepEqual(startLine,before)
  const saved={...s}
  Object.assign(s,prev,{time:11})
  score(p,saved,s)
  assert.ok(!p.recall)
  Object.assign(s,saved,{time:12})
  score(p,prev,s)
  assert.equal(p.leg,1)
  Object.assign(s,prev,{time:20})
  score(p,saved,s)
  assert.equal(p.leg,1)
  assert.equal(p.finish,Infinity)
})

test('Manga completa · las referencias se pueden seguir sin abordar ni tocar una boya',()=>{
  const race=lineUp(),s=startBoat(),c={...breeze,sheet:33,tiller:0}
  assert.equal(signals(race,s).title,'Salida en 10 s · J/80')
  assert.equal(race.rivals.length,3)
  assert.equal(signals(race,{...s,time:countdown-1e-12}).title.startsWith('¡Salida!'),true)
  const atStart=startBoat()
  let end
  for(let n=0;n<60*420;n++){
    const previous={...s}
    if(n%10===0){
      const desired=heading(s,signals(race,s).target)
      c.tiller=-Math.max(-1,Math.min(1,signed(desired-s.heading)/22))
      c.sheet=coach(s,c).sheet
    }
    if(!end)step(s,c,regattaStep)
    race.tick()
    if(!end){
      if(findContact(s,()=>0,race.contacts))assert.fail('Contacto del jugador a '+s.time)
      score(race.player,previous,s)
      if(race.player.leg===4)end={...race.player}
    }
    for(let i=0;i<3;i++){
      const {s:other}=race.rivals[i]
      assert.ok(other.x>240&&other.x<816&&other.z> -600&&other.z< -144)
      if(findContact(other,()=>0,race.contacts.slice(0,4+3*i)))assert.fail('Solape de flota a '+other.time)
    }
  }
  assert.ok(end&&end.finish>260&&end.finish<315)
  assert.equal(race.rank(s),2)
  assert.ok(signals(race,s).title.includes('Meta'))
  for(const r of race.rivals){
    assert.equal(r.p.leg,4)
    assert.ok(r.p.finish<350)
    assert.ok(r.s.speed<.02)
  }
  score(race.player,atStart,start())
  assert.deepEqual(race.player,end)
  assert.deepEqual(lineUp().player,progress())
  assert.deepEqual(startBoat(),atStart)
})

test('Regata 3D · tres cascos sobre la misma marea, paños finitos y puertas de control',()=>{
  const race=lineUp(),scene=new T.Scene()
  const view=raceView(scene,race.rivals,null,null)
  const frame=new T.Matrix4(),p=new T.Vector3()
  for(const level of [0,.44,1.2]){
    race.tick()
    const x=666,z=-344
    view.draw(race,x,z,()=>level)
    scene.updateMatrixWorld()
    const hull=scene.getObjectByName('Cascos de regata')
    assert.equal(hull.count,3)
    race.rivals.forEach(({s},i)=>{
      hull.getMatrixAt(i,frame)
      p.setFromMatrixPosition(frame).applyMatrix4(hull.matrixWorld)
      assert.ok(p.distanceTo(new T.Vector3(s.x,level,s.z))<1e-5)
    })
    for(const part of ['Mayores de regata','Foques de regata']){
      const g=scene.getObjectByName(part).geometry
      assert.ok(g.attributes.position.array.every(Number.isFinite))
      assert.ok(g.attributes.normal.array.every(Number.isFinite))
    }
  }
  const guide=scene.getObjectByName('Puerta activa')
  assert.equal(guide.count,36)
  race.player.leg=1
  view.draw(race,666,-344,()=>0)
  assert.equal(guide.count,21)
  race.player.leg=4
  view.draw(race,666,-344,()=>0)
  assert.equal(guide.visible,false)
})