import assert from 'node:assert/strict'
import test from 'node:test'
import {dikeCangas,dikeHeight,alongDike,bend,cangasHead} from '../src/cangas.ts'
import {rippleTexture} from '../src/ocean.ts'

test('Los dos tramos de Cangas comparten el codo y la referencia del morro',()=>{
  for(const [i,{a,b,length}] of dikeCangas.entries()){
    const p=alongDike(i,0,0),q=alongDike(i,length,0)
    assert.ok(Math.hypot(p.x-a.x,p.z-a.z)<1e-8)
    assert.ok(Math.hypot(q.x-b.x,q.z-b.z)<1e-8)
    const surface=alongDike(i,100,9)
    assert.ok(dikeHeight(surface.x,surface.z,2)<0)
    assert.equal(dikeHeight(surface.x,surface.z,5),5)
  }
  assert.equal(dikeCangas[0].b,bend)
  assert.equal(dikeCangas[1].a,bend)
  assert.equal(dikeCangas[1].b,cangasHead)
})

test('Se conservan el arranque del dique, la plataforma interior y la bocana',()=>{
  for(const [x,z] of [[-4768,-1616],[-4472,-1640],[-4584,-1808],[-4320,-1880]]){
    for(const h of [-7,0,1,3,4,9])assert.equal(dikeHeight(x,z,h),h)
  }
})

test('El microdetalle óptico conserva el brillo medio y filtra las dos escalas',()=>{
  const {ripples,detail}=rippleTexture()
  assert.ok(ripples.generateMipmaps&&detail.generateMipmaps)
  const data=detail.image.data
  let sum=0,sq=0
  for(let i=0;i<data.length;i+=4){
    sum+=data[i]
    sq+=data[i]**2
  }
  const mean=sum*4/data.length
  assert.ok(Math.abs(mean-191)<1)
  assert.ok(sq*4/data.length-mean**2>100)
  assert.ok(detail.repeat.x!==detail.repeat.y)
  ripples.dispose()
  detail.dispose()
})
