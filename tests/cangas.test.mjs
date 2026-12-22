import assert from 'node:assert/strict'
import test from 'node:test'
import {dikeCangas,dikeHeight,alongDike,bend,cangasHead,marketHeight,marketPoint} from '../src/cangas.ts'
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

test('La cara de la lonja recorta la falda y conserva el muelle en seco',()=>{
  for(const v of [-60,-30,0,30,60]){
    const face=marketPoint(53,v),dry=marketPoint(20,v)
    assert.ok(marketHeight(face.x,face.z,3)<0)
    assert.equal(marketHeight(face.x,face.z,-5),-5)
    assert.equal(marketHeight(face.x,face.z,8),8)
    assert.ok(marketHeight(dry.x,dry.z,3)>0)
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
  // In the first render the same highlights repeated at 27 and 33 m.
  // Check autocorrelation at these shifts and the normal-map period.
  const n=detail.image.width,variance=sq*4/data.length-mean**2
  for(const [east,south] of [[27,0],[0,33],[14,0],[0,14]]){
    const dx=Math.round(n*east*detail.repeat.x/14),dy=Math.round(n*south*detail.repeat.y/14)
    let cov=0
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const a=data[4*(y*n+x)]-mean,b=data[4*((y+dy)%n*n+(x+dx)%n)]-mean
      cov+=a*b
    }
    assert.ok(Math.abs(cov/(n*n*variance))<.1,'Trama repetida a '+[east,south]+' m')
  }
  ripples.dispose()
  detail.dispose()
})
