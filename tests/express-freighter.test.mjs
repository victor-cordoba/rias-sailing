import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {cargoLamps,freighterHull} from '../src/express.ts'
import {deckCrane} from '../src/express-freighter.ts'

test('El Augacero permite izar los fardos y deja libres la guía y la cubierta',()=>{
  const ship=new T.Group()
  deckCrane(ship)
  ship.updateMatrixWorld(true)
  assert.equal(ship.children.length,2)
  const skin=ship.children.find(o=>o.material.map)
  assert.ok(skin)
  assert.ok(skin.geometry.attributes.uv.array.every(v=>v>=0&&v<=1))
  const mat=skin.material
  assert.equal(mat.bumpMap,mat.roughnessMap)
  assert.equal(mat.bumpMap,mat.metalnessMap)
  assert.equal(mat.map.colorSpace,T.SRGBColorSpace)
  const lights=mat.emissiveMap.image
  // Each physical work light in express-view has its pool on the hull.
  for(const z of cargoLamps){
    const x=Math.floor((2+1019*(.5-z/(2*freighterHull.halfLength)))/2)
    const i=4*(42*lights.width+x)
    assert.ok(lights.data[i]>50&&lights.data[i+22*4]<12)
  }
  function cast(x,y,z,dir,far){
    const ray=new T.Raycaster(new T.Vector3(x,y,z),new T.Vector3(0,dir,0),0,far)
    return ray.intersectObjects(ship.children,false)
  }
  for(const z of [7.65,8,8.35]){
    const floor=cast(10.22,5.26,z,-1,1)[0]
    assert.ok(floor&&Math.abs(floor.point.y-4.769)<.002)
    for(const x of [9.56,10.22,10.88])assert.equal(cast(x,5.26,z,1,4.32).length,0)
    for(const x of [10.22,11.6,15,19,21])assert.equal(cast(x,6,z,1,10.2).length,0)
  }
  const freed=new Set()
  for(const texture of [mat.map,mat.bumpMap,mat.emissiveMap]){
    assert.ok(texture.generateMipmaps)
    texture.addEventListener('dispose',()=>freed.add(texture))
  }
  for(const {geometry,material} of ship.children){
    geometry.dispose()
    material.dispose()
  }
  assert.equal(freed.size,3)
})
