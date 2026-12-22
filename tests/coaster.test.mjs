import test from 'node:test'
import assert from 'node:assert/strict'
import {feederHull,freightPanels} from '../src/coaster.ts'

test('Guixar · extremos del casco, manga y normales de los dos costados y la cubierta',()=>{
  const g=feederHull()
  g.computeBoundingBox()
  const {min,max}=g.boundingBox
  assert.equal(max.z-min.z,120)
  assert.ok(min.y<0&&max.y>8)
  assert.ok(max.x-min.x>=24&&max.x-min.x<24.1)
  const {position:p,normal:v}=g.attributes
  assert.ok(v.array.every(Number.isFinite))
  for(const side of [-1,1]){
    const k=Array.from({length:p.count},(_,i)=>i).find(i=>side*p.getX(i)>11&&p.getY(i)>3&&p.getY(i)<4&&p.getZ(i)===34)
    assert.ok(side*v.getX(k)>.98)
    assert.ok(v.getY(k+4)>.9)
  }
  assert.ok(g.index.array.every(i=>i<p.count))
  g.dispose()
})

test('Guixar · enderezar contenedores conserva puertas y paredes en caras distintas',()=>{
  const {box,material}=freightPanels()
  const uv=box.attributes.uv
  for(let i=0;i<uv.count;i++)assert.equal(uv.getX(i)>.75,i<8)
  assert.equal(material.map,material.bumpMap)
  assert.ok(material.map.generateMipmaps)
  material.map.dispose()
  material.dispose()
  box.dispose()
})
