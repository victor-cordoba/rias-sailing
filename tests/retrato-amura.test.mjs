import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {dinghyPortrait} from '../src/retrato-amura.ts'
import {dinghyPose} from '../src/ilca-pose.ts'
import {at} from '../src/crew-frames.ts'
import {buildDinghy} from '../src/dinghy.ts'
import {cuts} from '../src/player-boat.ts'
import {shapeMembrane,sailColumns,sailRows} from '../src/cloth-shape.ts'
import {departureState,starts} from '../src/navigation.ts'
import {apparent,defaults,knot,loadRatio,rad,start,step} from '../src/sim.ts'

const initial=-15*rad,cut=cuts.ilca.main
function eye(face,{yaw,elevation}){
  const r=1.28*Math.cos(elevation)
  return new T.Vector3(...face.p).add(new T.Vector3(-r*Math.sin(yaw),r*Math.tan(elevation)-.14,-r*Math.cos(yaw)))
}

test('ILCA · el retrato inicial libra la mayor deformada, la botavara y la contra en ambas bandas',()=>{
  const hull=new T.Group(),tiller=new T.Group(),boom=new T.Group()
  hull.add(tiller,boom)
  boom.position.set(0,cut[0],cut[1])
  const update=buildDinghy(hull,tiller,boom)
  const sail=new T.Mesh(new T.PlaneGeometry(1,1,sailColumns-1,sailRows-1),new T.MeshBasicMaterial({side:T.DoubleSide}))
  boom.add(sail)
  // Las mismas poses que en BOATS=ilca BOOM=-24,24,-8,8,0 node scripts/cameras.mjs crew.
  for(const angle of [-24,24,-8,8,0]){
    const s=departureState('ilca',starts[0]),wind=defaults(),side=-Math.sign(angle)
    wind.wind=13
    wind.from=(s.heading+side*70+360)%360
    Object.assign(s,{boom:angle,heel:-side*14,speed:5.5*knot,time:2.4,hiker:{side,hold:side,goal:side,brace:0}})
    const pose=dinghyPose(s,.12),face=pose.frames[1],load=loadRatio(s,wind)
    boom.rotation.y=angle*rad
    tiller.rotation.y=-.12*.76
    shapeMembrane(sail.geometry.attributes.position,cut,angle,load,s.time,apparent(s,wind),'ilca')
    sail.geometry.computeBoundingSphere()
    update(.12,load,s.board,0,pose.sheet,s)
    hull.updateMatrixWorld(true)
    const cast=(from,to)=>{
      const d=to.clone().sub(from)
      return new T.Raycaster(from,d.clone().normalize(),.06,d.length()).intersectObject(hull,true)
    }
    const neck=new T.Vector3(...face.p),centre=neck.clone()
    centre.y-=.14
    const old=eye(face,{yaw:initial+Math.atan2(face.z[0],face.z[2]),elevation:.19})
    if(angle===24)assert.ok(cast(old,neck).some(h=>h.object===sail&&h.distance<.1))
    const from=eye(face,dinghyPortrait(initial,face,pose,angle))
    if(angle===-24)assert.ok(from.distanceTo(old)<1e-9,'La vista despejada conserva su encuadre')
    for(const target of [centre,neck,...[-.065,.065].map(x=>new T.Vector3(...at(face,x,.15,-.065)))]){
      assert.equal(cast(from,target).length,0,'Obstáculo con botavara a '+angle+'°')
    }
  }
})

test('ILCA · con la vela cerca de crujía el encuadre sigue al asiento y respeta la pausa y el arrastre',()=>{
  for(const side of [-1,1])for(const helm of [-1,0,1])for(const hike of [0,.42,1]){
    let last
    for(let i=-10;i<=10;i++){
      const boom=i*.2,hiker={side,hold:side,goal:side,brace:0}
      const pose=dinghyPose({boom,hike,heel:-side*14,time:2.4,hiker},helm),face=pose.frames[1]
      const shot=orbit=>dinghyPortrait(orbit,face,pose,boom)
      const first=shot(initial),p=eye(face,first)
      const across=p.x*Math.cos(boom*rad)-(p.z-cut[1])*Math.sin(boom*rad)
      assert.ok(across*side>=.14-1e-9)
      if(last)assert.ok(Math.abs(first.yaw-last.yaw)<rad,'Sin salto al cambiar el signo de la botavara')
      for(const turn of [-7,-.3,.47,8])assert.ok(Math.abs(shot(initial+turn).yaw-first.yaw-turn)<1e-10)
      assert.deepEqual(shot(initial),first)
      last=first
    }
  }
})

test('ILCA · al virar y variar la escora la cámara se agacha con la tripulación sin saltar de banda',()=>{
  const s=start('ilca'),wind=defaults()
  let previous,low=0
  for(const side of [1,-1,1])for(let i=0;i<137;i++){
    wind.from=(s.heading+side*60+360)%360
    step(s,wind,1/60)
    const pose=dinghyPose(s,0),shot=dinghyPortrait(initial,pose.frames[1],pose,s.boom)
    if(previous){
      assert.ok(Math.abs(shot.yaw-previous.yaw)<6*rad)
      assert.ok(Math.abs(shot.elevation-previous.elevation)<.011)
    }
    if(shot.elevation<.1)low++
    previous=shot
  }
  assert.ok(low>0)
})
