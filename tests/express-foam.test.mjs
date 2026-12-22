import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {foamTile} from '../src/express-foam.ts'
import {nightSea,nightWater} from '../src/express-sea.ts'
import {race,jumpHeight} from '../src/express.ts'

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

test('Augacero · los dos cascos dejan estela continua, sin alterar olas ni encenderla al saltar',()=>{
  const scene=new T.Scene(),sea=nightSea(scene)
  const surface=scene.children[0],{position:p,wash}=surface.geometry.attributes
  assert.ok(surface.material.outputNode)
  assert.equal(wash.count,p.count)
  const t=8.19
  for(const jet of [false,true])for(const distance of [378,135]){
    const s={...race(jet),phase:'run',speed:360,distance,x:3,steer:.6}
    s.jump=jumpHeight(distance,s.speed)
    sea.draw({...s,speed:0},t)
    const idle=wash.array.slice()
    sea.draw(s,t)
    const trail=wash.array.slice()
    assert.ok(trail.every(Number.isFinite))
    const rows=new Map()
    let caps=0
    for(let i=0;i<p.count;i++){
      const z=p.getZ(i),x=p.getX(i)
      assert.ok(Math.abs(p.getY(i)-nightWater(x+s.x,z-distance,t))<1e-6)
      if(idle[i*3]>.15&&Math.abs(x)<10&&Math.abs(z)<25){
        assert.ok(p.getY(i)>.10,'la espuma libre debe estar en una cresta')
        caps++
      }
      const wake=wash.getX(i)-idle[3*i]
      if(z<=0||z>=58||s.jump>1)assert.equal(wake,0)
      if(z>7&&z<22&&Math.abs(x+s.steer*z*.268)<1){
        rows.set(z,Math.max(rows.get(z)??0,wake))
      }
    }
    assert.ok(caps>5&&rows.size>8)
    if(!s.jump)for(const peak of rows.values())assert.ok(peak>.67)
    sea.draw(s,t)
    assert.deepEqual(wash.array,trail)
  }
  sea.dispose()
  assert.equal(scene.children.length,0)
})
