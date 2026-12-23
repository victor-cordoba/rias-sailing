import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {foamTile} from '../src/express-foam.ts'
import {nightSea,nightWater} from '../src/express-sea.ts'
import {riaBank} from '../src/express-ria.ts'
import {swell} from '../src/express-water.ts'
import {race} from '../src/express.ts'

test('Augacero · textura de espuma, burbujas y destellos reproducible y filtrada',()=>{
  const map=foamTile(),other=foamTile()
  assert.deepEqual(map.image.data,other.image.data)
  assert.equal(map.wrapS,T.RepeatWrapping)
  assert.equal(map.wrapT,T.RepeatWrapping)
  assert.equal(map.colorSpace,T.NoColorSpace)
  assert.equal(map.minFilter,T.LinearMipmapLinearFilter)
  assert.ok(map.generateMipmaps&&map.image.width<=256)
  for(let i=0;i<3;i++){
    const channel=new Set()
    for(let j=i;j<map.image.data.length;j+=4)channel.add(map.image.data[j])
    assert.ok(channel.size>150)
  }
  map.dispose()
  other.dispose()
})

test('Augacero · la gráfica y los cascos flotan sobre las mismas cuatro olas',()=>{
  for(const [x,z,t] of [[0,0,0],[3.2,-378,8.19],[-41,-2600,63.4],[17,-4190,91]]){
    const h=swell.reduce((sum,[a,kx,kz,w,phase])=>sum+a*Math.sin(kx*x+kz*z+w*t+phase),0)
    assert.ok(Math.abs(h-nightWater(x,z,t))<1e-9)
  }
})

test('Augacero · el agua sigue a cada orilla, también en los contraplanos, y libera sus recursos',()=>{
  const scene=new T.Scene(),sea=nightSea(scene)
  const surface=scene.getObjectByName('Augacero · agua'),{position:p,shore}=surface.geometry.attributes
  assert.ok(surface.material.colorNode&&surface.material.positionNode)
  assert.ok(p.getZ(p.count-1)>750)
  for(const jet of [false,true])for(const [distance,eye] of [[378],[2050],[1136,new T.Vector3(9,3,-1190)]]){
    sea.draw({...race(jet),phase:'run',speed:360,distance,x:3},8.19,eye)
    const centre=eye?-eye.z:distance
    assert.equal(surface.position.z,-centre)
    for(let i=0;i<p.count;i+=61){
      const west=riaBank(-1,centre-p.getZ(i)),east=riaBank(1,centre-p.getZ(i))
      for(const [value,expected] of [[shore.getX(i),west.x],[shore.getY(i),east.x],[shore.getZ(i),west.lit],[shore.getW(i),east.lit]])
        assert.ok(Math.abs(value-expected)<1e-3)
    }
  }
  let released=false
  surface.material.addEventListener('dispose',()=>released=true)
  sea.dispose()
  assert.ok(released)
  assert.equal(scene.children.length,0)
})
