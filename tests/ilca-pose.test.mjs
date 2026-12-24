import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {dinghyPose} from '../src/ilca-pose.ts'
import {crossDinghy} from '../src/hiking.ts'
import {crewFrames} from '../src/skipper.ts'
import {start,step,defaults} from '../src/sim.ts'
import {buildDinghy} from '../src/dinghy.ts'

const point=a=>new T.Vector3(...a)
const distance=(a,b)=>point(a).distanceTo(point(b))
const dt=1/60

test('ILCA · transferencia de manos después de cruzar, sin cambiar de banda por flameo',()=>{
  let h=crossDinghy(undefined,-30,-30,dt)
  for(let i=0;i<50;i++)h=crossDinghy(h,i%2?1:-1,i%2?-1:1,dt)
  assert.equal(h.side,1)
  assert.equal(h.hold,1)
  for(const sign of [1,-1]){
    let passed=false
    for(let i=0;i<90;i++){
      const before=h
      h=crossDinghy(h,i?30*sign:-30*sign,30*sign,dt)
      assert.ok(Math.abs(h.side-before.side)<=1.84*dt+1e-9)
      if(sign*h.side>0)assert.equal(h.hold,sign)
      if(sign*h.side<0&&h.hold===sign)passed=true
    }
    assert.ok(passed)
    assert.equal(h.side,-sign)
    assert.equal(h.hold,-sign)
  }
  for(let i=0;i<62;i++)h=crossDinghy(h,-1,-1,dt)
  assert.equal(dinghyPose({time:1,heel:0,boom:-1,hiker:h},0).duck,0)
})

test('ILCA · la mano de popa gobierna y la de proa lleva la escota en ambas amuras',()=>{
  const s=start('ilca'),c=defaults()
  const spar=new T.Line3(),nearest=new T.Vector3()
  for(const sign of [1,-1,1]){
    let lowest=0,upright=1
    for(let i=0;i<137;i++){
      c.from=(s.heading+sign*60+360)%360
      step(s,c,dt)
      const {frames:f,duck}=dinghyPose(s,0)
      assert.ok(distance(f[4].p,f[10].p)>.103)
      // Antes se exigía ir plegado del todo al pasar por el centro. La
      // botavara ya ha pasado entonces: lo que cuenta es que la cabeza
      // libre el tubo en cada instante, agachada solo mientras lo tiene encima.
      const a=s.boom*Math.PI/180
      spar.set(point([0,.9,-1.22]),point([2.7*Math.sin(a),.9,2.7*Math.cos(a)-1.22]))
      spar.closestPointToPoint(point(crewFrames.at(f[1],0,.16,0)),true,nearest)
      assert.ok(nearest.distanceTo(point(crewFrames.at(f[1],0,.16,0)))>.3)
      if(Math.abs(s.hiker.side)<.12){
        upright=Math.min(upright,duck)
        assert.ok(f[0].p[1]>.32)
      }
      lowest=Math.max(lowest,duck)
    }
    // Se pliega bajo la botavara y cruza ya incorporado, con las caderas en alto.
    if(upright<1){
      assert.equal(lowest,1)
      assert.ok(upright<.6)
    }else assert.equal(sign,1)
    assert.equal(s.hiker.side,sign)
    const snap=JSON.stringify(s)
    for(const helm of [-1,-.35,0,.35,1]){
      const pose=dinghyPose(s,helm)
      const {frames:f,grip,sheet}=pose
      assert.deepEqual(dinghyPose(s,helm),pose)
      assert.ok(distance(f[sign===1?4:10].p,grip)<1e-7)
      assert.ok(distance(f[sign===1?10:4].p,sheet)<1e-7)
      for(const i of [7,13])assert.ok(Math.abs(f[i].p[0])<.14&&f[i].p[1]<.16)
    }
    assert.equal(JSON.stringify(s),snap)
  }
})

test('ILCA · prolongador libre de rodillas durante el cruce en ambos sentidos',()=>{
  for(const sign of [-1,1])for(const helm of [-1,-.6,0,.6,1]){
    let hiker
    for(let i=0;i<96;i++){
      const boom=sign*Math.min(38,3+i*.89)
      hiker=crossDinghy(hiker,-28*sign,boom,dt)
      const {frames,base,grip}=dinghyPose({boom,time:9+i*dt,heel:sign*(8-.24*i),hiker},helm)
      const start=point(base),end=point(grip).sub(start).setLength(.981).add(start)
      const line=new T.Line3(start,end),p=new T.Vector3(),closest=new T.Vector3()
      for(const k of [5,6,11,12]){
        for(let j=0;j<=10;j++){
          p.lerpVectors(point(frames[k].p),point(frames[k+1].p),j/10)
          line.closestPointToPoint(p,true,closest)
          // Con el patrón a proa el tubo roza el muslo de popa un par de
          // fotogramas al sentarse: eje con eje, sin llegar a cruzarse.
          assert.ok(p.distanceTo(closest)>.085)
        }
      }
    }
  }
})

test('ILCA · la escota enlaza la polea, el guante y la bañera sin saltos',()=>{
  const boat=new T.Group(),boom=new T.Group(),tiller=new T.Group()
  boat.add(tiller,boom)
  boom.position.set(0,.9,-1.22)
  const update=buildDinghy(boat,tiller,boom)
  const rope=boat.getObjectByName('ILCA · escota, carro y mandos')
  const m=new T.Matrix4()
  function tip(i,sign){
    rope.getMatrixAt(i,m)
    return new T.Vector3(0,sign*.5,0).applyMatrix4(m)
  }
  for(const angle of [-67,-30,0,30,67]){
    const {sheet}=dinghyPose({time:2,heel:11,boom:angle},.27)
    boom.rotation.y=angle*Math.PI/180
    tiller.rotation.y=-.27*.76
    update(.27,.68,1,0,sheet)
    assert.ok(tip(24,-1).distanceTo(tip(54,-1))<.0011)
    for(let i=55;i<rope.count;i++)assert.ok(tip(i-1,1).distanceTo(tip(i,-1))<.0011)
    assert.ok(tip(65,1).distanceTo(point(sheet))<.00051)
    assert.ok(tip(66,-1).distanceTo(point(sheet))<.00051)
    assert.ok(tip(rope.count-1,1).y<.09)
  }
})

test('ILCA · el patrón navega a proa de la bañera y vuelve atrás para agacharse',()=>{
  for(const side of [-1,1]){
    const {frames:f,sheet}=dinghyPose({time:2,heel:6,boom:-20*side,hike:.4},0)
    // Bañera de 0,21 a 1,5 m: las caderas, en el tercio de proa.
    assert.ok(f[0].p[2]>.5&&f[0].p[2]<.72)
    for(const i of [7,13])assert.ok(f[i].p[2]>.36&&f[i].p[2]<.72)
    // La mano de la escota queda por detrás del motón de cubierta.
    assert.ok(sheet[2]>.14)
    const low=dinghyPose({time:2,heel:0,boom:2*side},0)
    assert.equal(low.duck,1)
    assert.ok(low.frames[0].p[2]>.78)
  }
})
