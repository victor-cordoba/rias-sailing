import assert from 'node:assert/strict'
import test from 'node:test'
import {bowMount,helmMount,nextShot,shotName,shots,shoulder,wideField} from '../src/cameras.ts'
import {skipperPose} from '../src/skipper.ts'

const boats=['j80','ilca','cat16','oceanis']
test('el botón recorre todas las cámaras y vuelve al exterior',()=>{
  let shot='chase'
  const seen=shots.map(()=>shot=nextShot(shot))
  assert.equal(new Set(seen).size,shots.length)
  assert.equal(shot,'chase')
  for(const boat of boats)assert.equal(new Set(shots.map(id=>shotName(id,boat))).size,shots.length)
})
test('la cámara de amura va siempre por barlovento y rodea el estay al virar',()=>{
  for(const boat of boats){
    for(const boom of [-60,-24,-12,12,24,60])assert.ok(bowMount(boat,boom).eye[0]*boom<0,boat+' '+boom)
    const crossing=bowMount(boat,0).eye,settled=bowMount(boat,24).eye
    assert.ok(Math.abs(crossing[0])<1e-9&&crossing[2]<settled[2]-.9,boat)
    // No jumps: the camera glides while the boom swings across.
    for(let boom=-30;boom<30;boom+=.5){
      const a=bowMount(boat,boom).eye,b=bowMount(boat,boom+.5).eye
      assert.ok(Math.hypot(...a.map((v,i)=>v-b[i]))<.45,boat+' '+boom)
    }
  }
})
test('a bordo se mira por encima del hombro, con la persona delante',()=>{
  for(const boat of ['j80','ilca','oceanis'])for(const boom of [-24,24]){
    const head=skipperPose({boat,heel:0,time:0,boom},0).frames[1].p,eye=shoulder(head)
    assert.ok(eye[2]-head[2]>1.3&&eye[1]>head[1]&&Math.abs(eye[0])<Math.abs(head[0]))
  }
})
test('la caña lleva gran angular en móvil y en apaisado',()=>{
  for(const aspect of [.46,.75,1.33,2.16]){
    const field=wideField(aspect)
    assert.ok(field>=68&&field<=100)
    for(const boat of boats){
      const {pitch}=helmMount(boat,20)
      assert.ok(pitch*180/Math.PI+field/2>10,'Se ve el horizonte y la vela')
    }
  }
})
