import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {batch} from '../src/deck.ts'
import {joinery} from '../src/deck-hardware.ts'
import {station} from '../src/lines-plan.ts'
import {bracket} from '../src/sheet-route.ts'

function assemble(){
  const group=new T.Group(),deck=batch(group,.02,.73),metal=batch(group,.46,.28,.013)
  joinery(deck,metal)
  deck.finish()
  metal.finish()
  assert.equal(group.children.length,2)
  const ray=new T.Raycaster()
  function down(x,z){
    ray.set(new T.Vector3(x,1.5,z),new T.Vector3(0,-1,0))
    return ray.intersectObjects(group.children)[0]
  }
  return {group,down}
}

test('J/80 · tapas, ventanas y jambas con normales exteriores y biseles continuos',()=>{
  const parent=new T.Group(),deck=batch(parent,.02,.73)
  for(const face of ['port','starboard','aft','grip']){
    deck.panel(0,.7,0,.4,.08,.8,.065,0xffffff,face)
  }
  deck.finish()
  const {attributes:{position:p,normal:n,deckGrip:grip,color},index}=parent.children[0].geometry
  const tri=new T.Triangle(),normal=new T.Vector3(),v=new T.Vector3()
  let raised=0,bevels=0
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
    tri.a.fromBufferAttribute(p,a)
    tri.b.fromBufferAttribute(p,b)
    tri.c.fromBufferAttribute(p,c)
    tri.getNormal(normal)
    for(const k of [a,b,c])assert.ok(normal.dot(v.fromBufferAttribute(n,k))>.8)
  }
  for(let i=0;i<p.count;i++){
    if(grip.getX(i)){
      assert.ok(Math.abs(p.getY(i)-.78)<1e-6&&n.getY(i)===1)
      raised++
    }
    if(Math.abs(n.getY(i)-Math.SQRT1_2)<1e-6)bevels++
  }
  assert.ok(raised>8&&bevels>8)
  assert.ok(color.getX(0)<color.getX(color.count-1),'sombra de contacto')
})

test('J/80 · cofres por encima del arrufo, con la junta, el cierre y las bisagras en su sitio',()=>{
  const {group,down}=assemble()
  const [deck,metal]=group.children
  for(const side of [-1,1]){
    const x=side*.609
    const lid=down(x,3.33)
    assert.equal(lid.object,deck)
    assert.equal(deck.geometry.attributes.deckGrip.getX(lid.face.a),1)
    assert.ok(down(x+side*.175,3.33).point.y<lid.point.y)
    for(const z of [3.052,3.608]){
      const hinge=down(x+side*.171,z)
      assert.equal(hinge.object,metal)
      assert.ok(hinge.point.y>lid.point.y)
    }
    assert.equal(down(x-side*.114,3.33).object,metal)
    for(const z of [2.91,3.33,3.75]){
      assert.ok(down(x,z).point.y>station(z).sheer)
    }
    const {postX,postZ,foot}=bracket(false,side,true)
    for(const u of [-.034,.034])for(const v of [-.058,.058]){
      const p=down(postX+u,postZ+v).point
      assert.ok(Math.abs(p.y-foot)<1e-6,'soporte suspendido')
    }
  }
})

test('J/80 · el canal de las mordazas deja pasar las drizas de 12 mm',()=>{
  const {group}=assemble()
  for(const side of [-1,1])for(let i=0;i<16;i++){
    const a=i*Math.PI/8
    const ray=new T.Raycaster(new T.Vector3(side*.44+.006*Math.cos(a),1.067+.006*Math.sin(a),-.1),
      new T.Vector3(0,0,1),0,.235)
    assert.equal(ray.intersectObjects(group.children).length,0)
  }
})
