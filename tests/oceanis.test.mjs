import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {buildCruiser} from '../src/cruiser.ts'
import {cruiserFrame} from '../src/sections.ts'

const boat=new T.Group(),helm=new T.Group(),boom=new T.Group()
boat.add(helm,boom)
boom.position.set(0,2.62,-1.1)
const steer=buildCruiser(boat,helm,boom)
steer(0,0)
boat.updateMatrixWorld(true)
const shell=boat.children.find(o=>o.userData.topsides)

// Check the first visible surface, including its winding and the clearance
// over the hull skin, rather than simply counting vertices with a glass tag.
function flank(side,y,z){
  const ray=new T.Raycaster(new T.Vector3(3*side,y,z),new T.Vector3(-side,0,0))
  const hit=ray.intersectObject(shell)[0]
  assert.ok(hit&&side*hit.point.x>0,'costado ausente en '+[side,y,z])
  const {a,b,c}=hit.face,{x,y:v,z:w}=hit.barycoord
  const value=attr=>attr.getX(a)*x+attr.getX(b)*v+attr.getX(c)*w
  return {hit,glass:value(shell.geometry.attributes.acrylic),grip:value(shell.geometry.attributes.deckGrip)}
}

test('Oceanis · dos portillos visibles por banda y cristal continuo de la cabina',()=>{
  assert.ok(shell)
  const {position,acrylic,deckGrip}=shell.geometry.attributes
  assert.equal(acrylic.count,position.count)
  for(let i=0;i<position.count;i++)if(acrylic.getX(i))assert.equal(deckGrip.getX(i),0)
  for(const side of [-1,1]){
    const spans=[]
    for(let i=-72;i<94;i++){
      const z=i*.05,{hit,glass}=flank(side,.686,z)
      if(glass<.5)continue
      assert.ok(side*hit.point.x<cruiserFrame(z).beam)
      if(!spans.length||z-spans.at(-1)[1]>.06)spans.push([z,z])
      spans.at(-1)[1]=z
    }
    assert.equal(spans.length,2)
    assert.ok(spans[0][0]<-3&&spans[0][1]<-2.3&&spans[0][1]>-2.5)
    assert.ok(spans[1][0]<-1&&spans[1][1]>-.1)
    for(let i=-13;i<=7;i++){
      const z=i/10
      assert.ok(flank(side,cruiserFrame(z).deck+.31,z).glass>.99,'cristal interrumpido en '+z)
    }
  }
})

test('Oceanis · reserva del vinilo bajo el filete y antes del espejo',()=>{
  const color=shell.geometry.attributes.color
  for(const side of [-1,1])for(const z of [3.14,3.55,3.95,4.36,4.76]){
    for(const y of [.59,.71,.83]){
      const {hit,glass,grip}=flank(side,y,z)
      assert.ok(side*hit.point.x>1.51&&side*hit.normal.x>.865)
      assert.equal(glass+grip,0)
      assert.ok(color.getY(hit.face.a)>.4)
    }
    if(z<3.9){
      const {a}=flank(side,.89,z).hit.face
      assert.ok(color.getX(a)>4*color.getY(a))
    }
  }
})

test('Oceanis · las dos ruedas giran con tres radios bifurcados y las palas conservan el calado',()=>{
  const wheels=helm.children.filter(o=>o.position.y>1),blades=helm.children.filter(o=>o.position.y===0)
  assert.equal(wheels.length,2)
  assert.equal(blades.length,2)
  const ray=new T.Raycaster()
  function crossings(wheel,radius){
    const hits=Array.from({length:180},(_,i)=>{
      const a=i*Math.PI/90
      ray.set(new T.Vector3(wheel.position.x+radius*Math.cos(a),1.7+radius*Math.sin(a),4.5),
        new T.Vector3(0,0,-1))
      return !!ray.intersectObject(wheel)[0]
    })
    return hits.filter((b,i)=>b&&!hits[(i+179)%180]).length
  }
  for(const input of [0,.8,-1]){
    steer(input,.5)
    helm.updateMatrixWorld(true)
    for(const wheel of wheels){
      assert.equal(wheel.rotation.z,2.36*input)
      assert.equal(crossings(wheel,.158),3)
      assert.equal(crossings(wheel,.369),6)
    }
    for(const blade of blades){
      assert.equal(blade.rotation.y,-.58*input)
      assert.ok(Math.abs(new T.Box3().setFromObject(blade,true).min.y+1.41)<.04)
    }
  }
})
