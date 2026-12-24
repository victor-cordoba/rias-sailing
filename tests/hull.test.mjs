import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {station,hullGeometry,fleetGeometry,fitHull} from '../src/hull.ts'
import {raked,unraked} from '../src/lines-plan.ts'

test('Las cuadernas perfilan proa y popa, con manga y calado de un velero de ocho metros',()=>{
  for(let i=0;i<=800;i++){
    const z=-4+i*.01,{beam,sheer,bottom}=station(z)
    assert.ok(beam>0&&beam<=1.255001&&sheer>=.65999&&bottom<.04)
    if(z>=-1&&z<=2.7)assert.ok(Math.abs(sheer-.66)<1e-6)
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

test('J/80 · la roda cae hacia popa hasta la flotación y la quilla acaba en bulbo',()=>{
  // Stem head at the bow, waterline about 0.38 m farther aft, bands level.
  assert.equal(raked(-4,station(-4).sheer),-4)
  assert.ok(Math.abs(raked(-4,0)+3.62)<.001)
  assert.equal(raked(-2.4,0),-2.4)
  for(let z=-4;z<-2.4;z+=.05)assert.ok(raked(z+.05,0)>raked(z,0))
  for(const z of [-3.9,-3.5,-3,-2.5,0])assert.ok(Math.abs(raked(unraked(z),0)-z)<.001||unraked(z)===-4)
  const position=hullGeometry().attributes.position
  let nose=0
  for(let i=0;i<position.count;i++)if(Math.abs(position.getY(i)-.06)<.001)nose=Math.min(nose,position.getZ(i))
  assert.ok(nose>-3.7&&nose<-3.55)
  const boat=new T.Group()
  fitHull(boat)
  const keel=boat.children.find(part=>part.name.startsWith('Quilla'))
  const p=keel.geometry.attributes.position
  const width=level=>{
    let w=0
    for(let i=0;i<p.count;i++)if(Math.abs(p.getY(i)-level)<.001)w=Math.max(w,Math.abs(p.getX(i)))
    return w
  }
  assert.ok(width(-1.39)>2*width(-.95))
})
