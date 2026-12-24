import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {buildDinghy} from '../src/dinghy.ts'
import {dinghyBilge,dinghyFrame} from '../src/sections.ts'

function assemble(){
  const boat=new T.Group(),tiller=new T.Group(),boom=new T.Group()
  boat.add(tiller,boom)
  boom.position.set(0,.9,-1.22)
  const trim=buildDinghy(boat,tiller,boom)
  trim(0,.6)
  boat.updateMatrixWorld(true)
  const fixed=boat.children.filter(m=>m.isMesh&&!m.isInstancedMesh)
  const hull=fixed.find(m=>m.userData.topsides)
  const cast=(x,z,meshes=fixed)=>new T.Raycaster(new T.Vector3(x,.6,z),
    new T.Vector3(0,-1,0)).intersectObjects(meshes,false)[0]
  return {boat,hull,cast,trim}
}

test('ILCA · gelcoat continuo en las dos bandas y contacto con las cuadernas al escorar',()=>{
  const {hull}=assemble()
  assert.ok(hull.geometry.hasAttribute('deckGrip'))
  for(const s of [-1,1]){
    const side=(y,z)=>new T.Raycaster(new T.Vector3(s,y,z),new T.Vector3(-s,0,0)).intersectObject(hull)[0]
    for(const z of [.42,.58,.95,1.19,1.48]){
      for(const y of [.044,.074,.096,.124]){
        const hit=side(y,z)
        assert.ok(hit.point.x*s>.46&&hit.normal.x*s>.56)
        for(const index of [hit.face.a,hit.face.b,hit.face.c]){
          assert.equal(hull.geometry.attributes.deckGrip.getX(index),0)
        }
      }
    }
    // Horizontal cuts through the immersed bilge, fuller toward the stern, including
    // the chine that touches the sea as the hull rolls.
    for(const z of [-1.6,-.75,0,.48,1.5,1.9]){
      const {w,bottom,edge}=dinghyFrame(z)
      const power=2/dinghyBilge(z)
      for(const a of [.1,.2,.3,.4,.5].map(f=>f*Math.PI)){
        const y=bottom+(edge-.078-bottom)*(1-Math.cos(a)**power)
        assert.ok(Math.abs(side(y,z).point.x*s-.938*w*Math.sin(a)**power)<.001)
      }
    }
  }
})

test('ILCA · el rompeolas pierde altura hacia las bandas y la cincha deja sitio para los pies',()=>{
  const {cast,hull}=assemble()
  for(const s of [-1,1]){
    let previous=.065
    for(const t of [.18,.38,.63,.86]){
      const x=s*.468*t,z=-1.012+.675*t*t
      const height=cast(x,z).point.y-cast(x,z,[hull]).point.y
      assert.ok(height>.006&&height<previous)
      previous=height
    }
    for(const z of [.68,.82,.95]){
      const shoe=cast(s*.023,z)
      assert.ok(shoe.normal.y>.9&&shoe.point.y>.182&&shoe.point.y<.204)
      assert.ok(Math.abs(cast(s*.12,z).point.y-.052)<.001)
      assert.ok(cast(s*.302,z).object!==hull)
    }
    // Aft of the cockpit the tiller sweeps over a flush deck.
    assert.equal(cast(s*.225,1.74).object,hull)
  }
})

test('ILCA · el elástico despeja el rompeolas con cualquier altura de orza',()=>{
  const {boat,cast,trim}=assemble()
  const rope=boat.getObjectByName('ILCA · escota, carro y mandos')
  const matrix=new T.Matrix4()
  for(const down of [0,.5,1]){
    trim(0,.6,down)
    rope.getMatrixAt(31,matrix)
    const a=new T.Vector3(0,-.5,0).applyMatrix4(matrix)
    const b=new T.Vector3(0,.5,0).applyMatrix4(matrix)
    for(const z of [-1.03,-1.01,-.99]){
      const t=(z-a.z)/(b.z-a.z)
      assert.ok(t>0&&t<1)
      assert.ok(T.MathUtils.lerp(a.y,b.y,t)-.0055>cast(0,z).point.y)
    }
  }
})

test('ILCA · el motón de la escota va en cubierta, por delante de una bañera de frente recto',()=>{
  const {cast,hull}=assemble()
  const deck=cast(0,.1,[hull]).point.y
  assert.ok(Math.abs(deck-.207)<.004)
  assert.ok(cast(0,.1).point.y>deck+.12)
  for(const s of [-1,1])assert.ok(Math.abs(cast(s*.25,.28,[hull]).point.y-.052)<.002)
  // La cincha nace del frente de la bañera, no del suelo.
  const root=cast(0,.29).point.y
  assert.ok(root>.15&&root<.19)
  assert.ok(Math.abs(cast(.1,.29).point.y-.052)<.002)
})
