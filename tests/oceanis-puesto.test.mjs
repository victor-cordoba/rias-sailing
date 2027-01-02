import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import * as T from 'three/webgpu'
import {parseBody} from '../src/crew-body.ts'
import {parseFingers,articulate} from '../src/crew-fingers.ts'
import {onFeet,parseHands} from '../src/crew-stand.ts'
import {wheelHands} from '../src/crew-wheel-hands.ts'
import {crewOrder,skipperPose} from '../src/skipper.ts'
import {wheelEyes} from '../src/cameras.ts'

function file(id){
  const b=readFileSync(resolve('public/tripulacion',id+'.bin'))
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
}

// Collar cut in the actual first-person mesh. The renderer shares these
// bone matrices with the full figure that still casts the shadow.
function boundary(actor){
  const mesh=actor.group.getObjectByName('A la rueda')
  const kept=new Set(mesh.geometry.index.array)
  const index=actor.mesh.geometry.index.array,edge=new Set()
  for(let i=0;i<index.length;i+=3){
    if(kept.has(index[i])&&kept.has(index[i+1])&&kept.has(index[i+2]))continue
    for(let j=i;j<i+3;j++)if(kept.has(index[j]))edge.add(index[j])
  }
  assert.ok(edge.size)
  const {position,skinWeight,skinIndex}=actor.geo.attributes
  const matrices=actor.mesh.skeleton.boneMatrices
  const v=new T.Vector3(),m=new T.Matrix4()
  return ()=>Array.from(edge,i=>{
    const p=new T.Vector3()
    for(let k=0;k<4;k++){
      const weight=skinWeight.getComponent(i,k)
      if(weight){
        m.fromArray(matrices,16*skinIndex.getComponent(i,k))
        p.addScaledVector(v.fromBufferAttribute(position,i).applyMatrix4(m),weight)
      }
    }
    return p
  })
}

test('Oceanis · recoger el aro no sacude el ojo y repetir un fotograma conserva el encuadre',t=>{
  const camera=new T.PerspectiveCamera(98,16/9,.07,1000)
  let shift=0,screen=0,collars=0
  for(const id of crewOrder.filter(id=>id!=='gaspar')){
    const body=parseBody(file(id)),fingers=parseFingers(file(id+'-dedos'))
    const mat=new T.MeshStandardMaterial({side:T.DoubleSide})
    const actor=onFeet(id,{...body,material:()=>mat},parseHands(file(id+'-manos')),true)
    actor.firstPerson(true)
    const grip=wheelHands(id,body.header,actor,articulate(actor.geo,fingers,true))
    const edge=boundary(actor)
    for(const post of [-1,1])for(const angle of [2,12,24]){
      const s={boat:'oceanis',post,time:24,heel:-post*angle,boom:-post*39}
      function at(helm){
        const {frames,shafts}=skipperPose(s,helm,false,true)
        const balance=grip.solve(frames,shafts,helm*2.36)
        const {eye,pitch}=wheelEyes(frames[1].p.map((n,i)=>n+balance[i]),camera.aspect)
        camera.position.set(...eye)
        // Top of the rim in hull space, independent of the painted index.
        camera.rotation.set(0,0,s.heel*Math.PI/360,'ZXY')
        camera.rotateX(pitch)
        camera.updateMatrixWorld()
        const point=new T.Vector3(post*.99,2.135,3.82).project(camera)
        return {eye:camera.position.clone(),pixel:new T.Vector2(640*point.x,360*point.y)}
      }
      let last=at(-1)
      for(let j=-99;j<=100;j++){
        const next=at(j/100)
        shift=Math.max(shift,last.eye.distanceTo(next.eye))
        screen=Math.max(screen,last.pixel.distanceTo(next.pixel))
        last=next
      }
      // Stop and scrub in either direction. No wall time or frame history.
      const still=at(.22)
      assert.deepEqual(at(.22),still)
      at(-.64)
      assert.deepEqual(at(.22),still)
    }
    const view=new T.PerspectiveCamera(),p=new T.Vector3()
    for(const post of [-1,1])for(const heel of [0,-post*12,-post*24]){
      const s={boat:'oceanis',post,time:27,heel,boom:-post*39}
      for(const helm of [-1,-.6,0,.6,1]){
        const {frames,shafts}=skipperPose(s,helm,false,true)
        const balance=grip.solve(frames,shafts,helm*2.36)
        const neck=frames[1].p.map((n,i)=>n+balance[i]),seam=edge()
        for(const height of [1.51,1.61,1.76])for(const yaw of [0,Math.PI/2,-Math.PI/2])for(const tilt of [0,-.83]){
          const lens=wheelEyes(neck,.462,yaw,tilt,height)
          view.position.set(...lens.eye)
          view.aspect=.462
          view.near=lens.near
          view.fov=lens.fov
          view.rotation.set(0,0,heel*Math.PI/360,'ZXY')
          view.rotateY(-yaw)
          view.rotateX(lens.pitch+tilt)
          view.updateProjectionMatrix()
          view.updateMatrixWorld()
          if(seam.some(q=>{
            p.copy(q).project(view)
            return Math.abs(p.x)<=1&&Math.abs(p.y)<=1&&Math.abs(p.z)<=1
          }))collars++
        }
      }
    }
    actor.dispose()
    body.geo.dispose()
    mat.dispose()
  }
  t.diagnostic(JSON.stringify({stepMillimetres:1000*shift,pixels720:screen,collars}))
  assert.ok(shift<.01)
  assert.ok(screen<4)
  assert.equal(collars,0)
})
