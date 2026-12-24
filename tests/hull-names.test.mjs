import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {lettering} from '../src/hull-names.ts'
import {fitHull} from '../src/hull.ts'
import {cockpit,cockpitTub} from '../src/j80-cockpit.ts'
import {skipperPose} from '../src/skipper.ts'
import {batch} from '../src/deck.ts'

test('Rotulación · tres nombres y un catamarán sin vinilo',()=>{
  assert.deepEqual(Object.keys(lettering).sort(),['ilca','j80','oceanis'])
  assert.equal(lettering.ilca.name,'Fariña')
  assert.equal(lettering.oceanis.name,'El Kraken')
  // The J/80 text is editable in Blender and may be re-exported.
  assert.ok(lettering.j80.name.trim()&&lettering.j80.name.length<=18)
  const boat=new T.Group()
  fitHull(boat)
  const [hull]=boat.children.filter(m=>m.userData.topsides)
  const {y,z,w,h,edge,nx}=lettering.j80
  for(const side of [-1,1])for(let j=0;j<=6;j++)for(let i=0;i<=12;i++){
    const ray=new T.Raycaster(new T.Vector3(side*2,y+(j/6-.5)*h,z+(i/12-.5)*w),new T.Vector3(-side,0,0))
    const [hit]=ray.intersectObject(hull)
    assert.ok(hit.point.x*side>edge+.02&&hit.normal.x*side>nx+.065)
  }
})

test('J/80 · bañera abierta, apoyapiés debajo del carril y pies sobre la tarima',()=>{
  const boat=new T.Group()
  fitHull(boat)
  const deck=batch(boat,.02,.37),metal=batch(boat,.46,.28)
  cockpitTub(deck,metal)
  deck.finish()
  metal.finish()
  boat.updateMatrixWorld(true)
  const down=(x,z)=>new T.Raycaster(new T.Vector3(x,1,z),new T.Vector3(0,-1,0)).intersectObjects(boat.children)[0].point.y
  assert.ok(down(0,.55)<down(0,.64)&&down(0,.55)>cockpit.sole+.045)
  for(const z of [.64,.91,1.48,2.45]){
    assert.ok(Math.abs(down(0,z)-cockpit.sole-.063)<.001)
    for(const side of [-1,1]){
      assert.ok(Math.abs(down(.28*side,z)-cockpit.sole+.002)<.0001)
      assert.ok(down(.68*side,z)>.65)
    }
  }
  for(const boom of [-62,-32,-8,0,8,32,62]){
    const {frames}=skipperPose({boat:'j80',heel:12,boom,time:5},0)
    for(const i of [7,13]){
      const [x,y,z]=frames[i].p
      assert.ok(Math.abs(x)<.6&&z>cockpit.front&&z<cockpit.aft)
      // Seated, both feet are on the boards. Crossing, one of them is in the air.
      const lift=y-cockpit.sole-.086
      assert.ok(Math.abs(boom)>30?Math.abs(lift)<1e-6:lift>-1e-6&&lift<.08)
    }
  }
})
