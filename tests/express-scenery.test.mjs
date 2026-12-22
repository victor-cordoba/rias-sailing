import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {stoneMap} from '../src/granite.ts'
import {goal} from '../src/express.ts'
import {landingBeach} from '../src/express-beach.ts'
import {pineMap,buildingMap} from '../src/express-scenery.ts'

test('Las copas se afinan y dejan cielo libre en los márgenes del recorte',()=>{
  const pine=pineMap(),{width,height,data}=pine.image
  const area=(a,b)=>{
    let n=0
    for(let j=a;j<b;j++)for(let i=0;i<width;i++){
      if(!data[(j*width+i)*4+3])continue
      assert.ok(i>0&&i<width-1&&j<height-1)
      n++
    }
    return n
  }
  const roots=area(0,48),middle=area(88,136),tips=area(height-48,height)
  assert.ok(roots>0&&tips>0)
  assert.ok(middle>roots*3&&middle>tips*2)
  const repeat=pineMap(),facade=buildingMap(false),glass=buildingMap(true)
  assert.deepEqual(repeat.image.data,data)
  assert.ok(glass.image.data[4*(32*64+31)]<glass.image.data[4*(32*64+15)])
  assert.ok(facade.image.data[4*(127*128+42)]<facade.image.data[4*(63*128+42)])
  for(const map of [pine,repeat,facade,glass])map.dispose()
})

test('Las luces de los coches son fijas, el faro destella y la playa libera solo sus texturas',()=>{
  const scene=new T.Scene(),beach=landingBeach(scene),group=scene.children[0]
  const draws=group.children.filter(m=>m.isMesh)
  const ground=draws.find(m=>m.geometry.attributes.headlights)
  const {headlights,position}=ground.geometry.attributes
  assert.ok(ground.material.emissiveNode)
  const lit=new Set()
  for(let i=0;i<headlights.count;i++){
    if(headlights.getX(i)<=0)continue
    const x=position.getX(i),d=-position.getZ(i)
    assert.ok(d>7&&d<17&&Math.abs(x)<9)
    if(headlights.getX(i)>.62)lit.add(Math.round(x))
  }
  for(const centre of [-5,-3,3,5])assert.ok(lit.has(centre))
  const flare=group.getObjectByName('Rechupe · luz de llegada')
  assert.equal(flare.count,6)
  assert.equal(flare.material.depthWrite,false)
  assert.equal(flare.material.blending,T.AdditiveBlending)
  beach.draw(goal-921,0)
  assert.equal(group.visible,false)
  beach.draw(goal,0)
  assert.equal(group.visible,true)
  const peak=flare.instanceColor.array.slice()
  beach.draw(goal,1.5)
  const dim=flare.instanceColor.array
  assert.ok(dim[0]<peak[0]&&dim[3]<peak[3])
  assert.deepEqual(dim.slice(6),peak.slice(6))
  const maps=new Set(draws.map(m=>m.material.map).filter(Boolean))
  assert.ok(maps.has(stoneMap()))
  const released=new Set()
  for(const map of maps)map.addEventListener('dispose',()=>released.add(map))
  beach.dispose()
  maps.delete(stoneMap())
  assert.deepEqual(released,maps)
  assert.equal(scene.children.length,0)
})
