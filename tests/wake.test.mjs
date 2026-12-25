import test from 'node:test'
import assert from 'node:assert/strict'
import {fleet} from '../src/fleet.ts'
import {Scene} from 'three/webgpu'
import {makeWake} from '../src/wake.ts'
import {start} from '../src/sim.ts'

test('Espuma · las dos amuras y la estela siguen la marea, el giro y la arrancada',()=>{
  const scene=new Scene(),draw=makeWake(scene)
  assert.equal(scene.children.length,1)
  const g=scene.children[0].geometry,{position:p,color:c}=g.attributes
  const keys=()=>new Set(g.index.array.slice(0,g.drawRange.count))
  for(const boat of ['j80','ilca','oceanis']){
    const s={...start(boat),speed:0,heading:0,heel:17}
    draw(s,0,0,()=>0)
    const bow=keys()
    assert.ok(bow.size>0)
    for(const k of bow)assert.equal(c.getW(k),0)
    s.speed=3
    for(let i=1;i<=65;i++){
      s.time=i*.2
      s.z=-3*s.time
      s.yaw=i>57?12:0
      draw(s,0,s.z,()=>0)
    }
    const active=keys()
    assert.ok(active.size>bow.size)
    const peak=sign=>Math.max(...[...bow].filter(k=>sign*p.getX(k)>0).map(k=>c.getW(k)))
    assert.ok(peak(1)>peak(-1)&&peak(-1)>0)
    const level=p.array.slice()
    draw(s,0,s.z,()=>1.2,1.2)
    for(const k of active){
      assert.ok(Math.abs(p.getY(k)-level[3*k+1]-1.2)<1e-5)
      assert.ok(c.getW(k)>=0&&c.getW(k)<=1)
    }
    // La pista batida sale tan ancha como el espejo, a las dos bandas.
    const half=.85*fleet[boat].beam/2.51
    for(const side of [-1,1])assert.ok([...active].some(k=>!bow.has(k)&&side*p.getX(k)>.3*half&&side*p.getX(k)<half&&c.getW(k)>.1))
  }
})

test('La espuma despega del casco a velocidad y cada gota sigue la marea al pausar',()=>{
  for(const boat of ['ilca','j80','oceanis']){
    const scene=new Scene(),draw=makeWake(scene)
    const s={...start(boat),time:2.23,speed:0,heading:0,heel:12}
    draw(s,0,0,()=>0)
    const wave=scene.children[0].children[0]
    assert.equal(wave.visible,false)
    s.speed=3.8
    s.time+=.3
    draw(s,0,0,()=>0)
    assert.equal(wave.visible,true)
    const {position:p,color:c}=wave.geometry.attributes
    const before=p.array.slice()
    assert.ok(Math.max(...Array.from({length:p.count},(_,i)=>p.getY(i)))>.08)
    draw(s,0,0,()=>1.14,1.14)
    for(let i=0;i<p.count;i++){
      assert.ok(Math.abs(p.getY(i)-before[i*3+1]-1.14)<1e-5)
      assert.ok(c.getW(i)>=0&&c.getW(i)<=1)
    }
    s.speed=-1
    s.time+=.2
    draw(s,0,0,()=>0)
    assert.equal(wave.visible,false)
  }
})
