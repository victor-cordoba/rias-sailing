import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import * as T from 'three/webgpu'
import {craftFor,crafts,mooredFleet} from '../src/moored-fleet.ts'

test('Barcos amarrados · cada tipo tiene su modelo y su autor anotado',()=>{
  const credits=readFileSync('ASSETS.md','utf8')
  for(const c of crafts){
    assert.ok(existsSync('public/modelos/amarrados/'+c+'.glb'),c)
    assert.ok(credits.includes('`'+c+'`'),c+' sin autor en ASSETS.md')
  }
  for(const role of ['vela','motor','pesca','barca','bateeiro','pasaje','yate','remolcador','ferry','seco','playa'])
    for(let l=3;l<60;l+=1.3)for(let tone=-3;tone<9;tone++)assert.ok(crafts.includes(craftFor(role,l,tone)),role+' '+l)
})

test('Barcos amarrados · conservan sitio, eslora y suben con la marea; los varados, no',()=>{
  const root=new T.Group(),fleet=mooredFleet(root)
  fleet.add('vela',100,-50,.5,9,3)
  fleet.add('seco',20,10,0,4.2,2,3)
  const [a,b]=fleet.boats
  assert.deepEqual([a.x,a.z,a.length,a.dry,b.dry],[100,-50,9,false,true])
  assert.ok(b.y>3&&b.y<4)
  const eye=new T.PerspectiveCamera(50,1)
  fleet.update(eye,1.4)
  const [afloat,ashore]=root.children[0].children
  assert.equal(afloat.position.y,1.4)
  assert.equal(ashore.position.y,0)
})
