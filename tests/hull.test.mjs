import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {station,hullGeometry,fleetGeometry,fitHull} from '../src/hull.ts'

test('Las cuadernas perfilan proa y popa, con manga y calado de un velero de ocho metros',()=>{
  for(let i=0;i<=800;i++){
    const z=-4+i*.01,{beam,sheer,bottom}=station(z)
    assert.ok(beam>0&&beam<=1.255001&&sheer>=.65999&&bottom<.04)
    if(z>=-1.55&&z<=2.7)assert.ok(Math.abs(sheer-.66)<1e-6)
  }
  const boat=new T.Group()
  fitHull(boat)
  const box=new T.Box3().setFromObject(boat)
  assert.ok(Math.abs(box.min.y+1.49)<.001)
  assert.equal(box.max.z-box.min.z,8)
  assert.ok(station(-4).beam<.02&&station(4).beam>.9)
})

test('Cascos · superficies válidas, colores en cada vértice y presupuesto de flota',()=>{
  for(const geo of [hullGeometry(),fleetGeometry()]){
    const {position,normal,color}=geo.attributes
    assert.equal(position.count,color.count)
    assert.ok(normal.array.every(Number.isFinite)&&color.array.every(Number.isFinite))
    const face=new T.Triangle()
    let volume=0
    for(let i=0;i<geo.index.count;i+=3){
      const ids=[0,1,2].map(k=>geo.index.getX(i+k))
      face.setFromAttributeAndIndices(position,...ids)
      assert.ok(face.getArea()>1e-10)
      volume+=face.a.dot(new T.Vector3().crossVectors(face.b,face.c))/6
    }
    assert.ok(volume>0)
    geo.dispose()
  }
  assert.ok(fleetGeometry().index.count/3<288)
})
