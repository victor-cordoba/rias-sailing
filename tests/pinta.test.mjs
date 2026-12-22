import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createPinta,pintaSections} from '../src/pinta.ts'
import {outline,overlap} from '../src/hull-contact.ts'

test('La Pinta · contacto por cuadernas con proa al norte y espejo al sur',()=>{
  for(let i=1;i<pintaSections.length;i++)assert.ok(pintaSections[i][0]>pintaSections[i-1][0])
  const hull={x:0,z:0,dx:0,dz:-1,sections:pintaSections}
  const points=outline(hull)
  assert.equal(points[1],-11.4)
  assert.equal(points[2*pintaSections.length-1],11.4)
  assert.equal(Math.max(...pintaSections.map(([,w])=>2*w)),6.6)
  const dinghy={x:1.4,z:-11.15,dx:0,dz:-1,sections:[[-.1,.15,.3],[.1,.15,.3]]}
  assert.equal(overlap(hull,dinghy),undefined)
  assert.ok(overlap(hull,{...dinghy,z:11.15}))
  assert.ok(overlap(hull,{...dinghy,x:3.32,z:-1.52}))
  assert.equal(overlap(hull,{...dinghy,x:3.5,z:-1.52}),undefined)
})

test('La Pinta · una malla por nivel, mismos extremos y normales aptas para PBR',()=>{
  const model=createPinta()
  const [lod]=model.children
  assert.equal(lod.levels.length,2)
  assert.equal(lod.levels[1].distance,410)
  assert.equal(lod.levels[1].hysteresis,.1)
  const [near,far]=lod.levels.map(level=>level.object)
  assert.equal(near.material,far.material)
  assert.ok(near.material.vertexColors)
  assert.ok(near.geometry.index.count/3<=18000)
  assert.ok(far.geometry.index.count/3<=2200)
  for(const mesh of [near,far]){
    const g=mesh.geometry
    g.computeBoundingBox()
    const {min,max}=g.boundingBox
    assert.ok(min.z < -15&&min.z > -16&&max.z>14&&max.z<15)
    assert.ok(min.y< -2&&max.y>18&&max.y<19)
    assert.ok(min.x< -6&&max.x>6)
    const {position,normal,color}=g.attributes
    assert.equal(position.count,normal.count)
    assert.equal(position.count,color.count)
    assert.ok(position.array.every(Number.isFinite)&&color.array.every(Number.isFinite))
    assert.ok(g.index.array.every(j=>j<position.count))
    for(let j=0;j<normal.count;j++){
      assert.ok(Math.abs(Math.hypot(normal.getX(j),normal.getY(j),normal.getZ(j))-1)<1e-4)
    }
    g.dispose()
  }
  near.material.dispose()
})
