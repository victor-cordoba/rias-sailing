import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {expressDriver} from '../src/express-driver.ts'

for(const jet of [false,true])test((jet?'Moto':'Planeadora')+' · el piloto gira sin soltar los mandos y se libera con el casco',()=>{
  const hull=new T.Group()
  const {face,visor,hat}=expressDriver(hull,jet)
  assert.equal(hat.parent,face)
  assert.equal(visor.parent,face)
  const coat=hull.children.find(m=>m.isMesh)
  const released=new Set()
  function watch(item){item.addEventListener('dispose',()=>released.add(item))}
  watch(coat.material.map)
  hull.traverse(m=>{
    if(!m.isMesh)return
    for(const a of Object.values(m.geometry.attributes))assert.ok(a.array.every(Number.isFinite))
    assert.ok(m.geometry.index.array.every(i=>i<m.geometry.attributes.position.count))
    watch(m.geometry)
    watch(m.material)
  })
  const p=coat.geometry.attributes.position,v=new T.Vector3()
  for(const side of [-1,1]){
    const target=jet?new T.Vector3(side*.69,2.016,-.451):new T.Vector3(side*.31,1.9,-.321)
    let distance=Infinity
    for(let i=0;i<p.count;i++)distance=Math.min(distance,target.distanceTo(v.fromBufferAttribute(p,i)))
    assert.ok(distance<.084)
  }
  const rest=coat.matrixWorld.clone()
  face.rotation.y=-.29
  visor.position.y=.26
  hat.visible=false
  hull.updateMatrixWorld()
  assert.deepEqual(coat.matrixWorld,rest)
  const head=new T.Box3().setFromBufferAttribute(face.children.find(m=>m.isMesh).geometry.attributes.position)
  assert.ok(head.max.y<.55&&head.max.x-head.min.x<.41)
  coat.geometry.dispose()
  coat.material.dispose()
  assert.equal(released.size,9)
})
