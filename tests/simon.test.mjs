import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three/webgpu'
import {coastField} from '../src/height-field.ts'
import {alongBridge,crossing,islesWatch,sanAnton,sanSimon} from '../src/simon-site.ts'
import {bridgeMasonry,openings} from '../src/simon-bridge.ts'
import {starts} from '../src/navigation.ts'
import {openingView} from '../src/chart-sight.ts'
import {landmarks} from '../src/landmarks.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {base,patches,height}=await coastField(await read('vigo'),await read('harbours'))

test('El estrecho recorta la superficie de juego y conserva la muestra de partida',()=>{
  const islands=patches.filter(p=>p.interpolated&&p.source==='san-simon')
  assert.equal(islands.length,1)
  const [p]=islands
  assert.deepEqual([p.x0,p.z0,p.width,p.rows,p.step],[7936,-7456,57,81,8])
  const {x,z}=crossing
  assert.equal(base.sample(x,z),1)
  assert.equal(height(x,z),0)
  assert.ok(height(sanAnton.x,sanAnton.z)>1)
  assert.ok(height(sanSimon.x,sanSimon.z)>1)
  let cuts=0
  for(let j=0;j<p.rows;j++)for(let i=0;i<p.width;i++){
    const u=p.x0+p.step*i,v=p.z0+p.step*j,k=j*p.width+i
    const original=base.sample(u,v)
    assert.equal(p.land[k],Math.max(0,original))
    assert.ok(p.surface[k]<=original)
    if(p.surface[k]!==original){
      assert.ok(Math.hypot(u-x,v-z)<124)
      cuts++
    }
  }
  assert.ok(cuts>0&&cuts<150)
  for(let i=-60;i<=60;i++){
    const q=alongBridge(i,0)
    assert.equal(height(q.x,q.z),0)
  }
  for(const end of [-1,1]){
    const bank=alongBridge(0,26*end)
    assert.ok(height(bank.x,bank.z)>1.2)
  }
})

test('Las tres bóvedas quedan abiertas por ambas caras y mantienen sus pilas',()=>{
  const g=bridgeMasonry()
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}))
  for(const side of [-1,1]){
    const solid=(u,y)=>{
      const ray=new T.Raycaster(new T.Vector3(u,y,side*10),new T.Vector3(0,0,-side))
      return ray.intersectObject(mesh).length>0
    }
    for(const u of openings){
      assert.equal(solid(u,1.4),false)
      assert.equal(solid(u,2.9),false)
      assert.equal(solid(u,3.6),true)
    }
    for(const u of [-18,-5,5,18])assert.equal(solid(u,.62),true)
  }
  const v=g.attributes.position
  for(let i=0;i<v.count;i+=3){
    const point=k=>new T.Vector3().fromBufferAttribute(v,i+k)
    assert.ok(new T.Triangle(point(0),point(1),point(2)).getArea()>1e-7)
  }
  g.dispose()
  mesh.material.dispose()
})

test('Las tres referencias arrancan en la misma salida sin sustituir la ensenada',()=>{
  assert.equal(starts[4].name,'San Simón')
  assert.equal(starts[17],islesWatch)
  assert.equal(height(islesWatch.x,islesWatch.z),0)
  assert.ok(Math.abs(Math.hypot(islesWatch.x-crossing.x,islesWatch.z-crossing.z)-320)<1e-8)
  for(const [key,target] of [['san-simon',crossing],['san-anton',sanAnton],['lazareto',sanSimon]]){
    const {place,mark}=openingView(key)
    assert.equal(starts[place],islesWatch)
    assert.equal(landmarks[mark].x,target.x)
    assert.equal(landmarks[mark].z,target.z)
  }
})

test('Los edificios leídos de la foto de 2023 caen en tierra y las farolas, en las islas',async()=>{
  const {houses}=await import('../src/simon.ts')
  const {isleLamps}=await import('../src/simon-site.ts')
  assert.equal(houses.length,11)
  for(const [x,z,w,d] of houses){
    assert.ok(height(x,z)>.3,`edificio en ${x},${z}`)
    assert.ok(w>=d&&w<40)
  }
  for(const [x,z] of isleLamps){
    assert.ok(Math.min(Math.hypot(x-sanSimon.x,z-sanSimon.z),Math.hypot(x-sanAnton.x,z-sanAnton.z))<150)
  }
})
