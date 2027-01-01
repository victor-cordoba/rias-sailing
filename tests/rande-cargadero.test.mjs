import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import * as T from 'three/webgpu'
import {cargoFrame} from '../src/rande-cargadero.ts'
import {caissons,cargoContacts,cargoPoint,endPier,link,loader,pierAngle,pierLength,shoe,spanFloor,startPier} from '../src/rande-cargadero-site.ts'
import {rigContact,spars} from '../src/rig-contact.ts'
import {findContact,nearbyObstacles} from '../src/navigation.ts'
import {start} from '../src/sim.ts'

const obstacles=[]
cargoContacts(obstacles)
const nearby=nearbyObstacles(obstacles,obstacles.length)
const flat=()=>0,boat=(id,x,z)=>({...start(id),...cargoPoint(x,z),heading:180-pierAngle*180/Math.PI,heel:0,boom:0})
const rig=(s,water=0)=>rigContact(s,flat,nearby(s),water)
const paint={masonry:new T.MeshStandardMaterial(),iron:new T.MeshStandardMaterial()}
const model=cargoFrame(paint)
model.updateMatrixWorld(true)

test('Los dos extremos del bastidor y el apoyo de tierra comparten el sistema del juego',()=>{
  assert.deepEqual(cargoPoint(0,0),startPier)
  assert.ok(Math.abs(pierLength-152.45)<.02)
  const last=cargoPoint(pierLength,0)
  assert.ok(Math.hypot(last.x-endPier.x,last.z-endPier.z)<1e-6)
  const toe=cargoPoint(link.u,link.last)
  assert.ok(Math.abs(toe.x-6213)<1&&Math.abs(toe.z+4795)<1)
  const cap=model.getObjectByName('Cajones'),m=new T.Matrix4(),centre=new T.Vector3()
  for(let i=0;i<3;i++){
    cap.getMatrixAt(2*i,m)
    centre.setFromMatrixPosition(m).applyMatrix4(cap.matrixWorld)
    const p=cargoPoint(caissons[i]+shoe.length/2,shoe.w)
    assert.ok(Math.hypot(centre.x-p.x,centre.z-p.z)<.0001)
  }
})

test('La punta y el apoyo de la pasarela se proyectan donde aparecen en la foto de Meirande',()=>{
  const shots=JSON.parse(readFileSync(new URL('../scripts/qa/rande-cargadero-vistas.json',import.meta.url)))
  const {ojo,mira,fov}=shots['desde-meirande']
  const c=new T.PerspectiveCamera(fov,1.5,.1,5000)
  c.position.fromArray(ojo)
  c.lookAt(...mira)
  c.updateMatrixWorld()
  for(const [u,w,y,left,top] of [[loader.u,loader.tipW,loader.top,591,246],[link.u,link.pier,0,940,437]]){
    const pos=cargoPoint(u,w)
    const ndc=new T.Vector3(pos.x,y,pos.z).project(c)
    // Cámara nivelada. La foto y la hora de la marea no son una restitución topográfica.
    assert.ok(Math.abs((ndc.x+1)*480-left)<5)
    assert.ok(Math.abs((1-ndc.y)*320-top)<16)
  }
})

test('Los tres cajones y el apoyo exterior detienen el casco cerca de su perímetro real',()=>{
  for(const u of caissons){
    for(const side of [-1,1]){
      const edge=shoe.w+side*shoe.width/2
      const clear=boat('oceanis',u+7,edge+side*6.5)
      const hit=boat('oceanis',u+7,edge+side*3)
      assert.equal(findContact(clear,flat,nearby(clear)),undefined)
      assert.equal(findContact(hit,flat,nearby(hit))?.object?.top,shoe.top)
    }
  }
  const pile=boat('ilca',link.u,link.pier-3)
  assert.equal(findContact(pile,flat,nearby(pile))?.object?.top,link.floor)
})

test('En ambos huecos pasa el ILCA en bajamar. La pleamar puede hacer que toque el mástil',()=>{
  for(const x of [40,107]){
    const dinghy=boat('ilca',x,0)
    const limit=spanFloor-spars.ilca.head
    assert.equal(findContact(dinghy,flat,nearby(dinghy)),undefined)
    assert.equal(rig(dinghy,limit-.05),undefined)
    assert.equal(rig(dinghy,limit+.05)?.part,'mast')
    for(const id of ['oceanis','j80']){
      const s=boat(id,x,0)
      assert.equal(findContact(s,flat,nearby(s)),undefined)
      assert.equal(rig(s)?.object?.clear,spanFloor)
    }
  }
})

test('La pasarela a costa tiene su propio gálibo y queda agua libre junto al cargadero',()=>{
  for(const z of [25,68]){
    assert.equal(rig(boat('oceanis',link.u,z))?.object?.clear,link.floor)
    assert.equal(rig(boat('j80',link.u,z)),undefined)
  }
  for(let x=-20;x<180;x+=5){
    const s=boat('oceanis',x,-23)
    assert.equal(rig(s),undefined)
    assert.equal(findContact(s,flat,nearby(s)),undefined)
  }
})

test('La celosía tiene perfiles de detalle, menos de siete lotes y ningún duplicado exacto',()=>{
  const counts=[]
  for(const {object} of model.levels){
    let total=0
    const seen=new Set()
    for(const mesh of object.children){
      assert.ok(mesh.isInstancedMesh&&mesh.boundingSphere.radius>0)
      for(let i=0;i<mesh.count;i++){
        const matrix=new T.Matrix4()
        mesh.getMatrixAt(i,matrix)
        assert.ok(matrix.determinant()>0)
        const key=matrix.elements.join(',')
        assert.ok(!seen.has(key),mesh.name+' '+i)
        seen.add(key)
      }
      total+=mesh.count*((mesh.geometry.index??mesh.geometry.attributes.position).count/3)
    }
    counts.push(total)
  }
  assert.ok(counts[0]<21000&&counts[0]>counts[1]&&counts[1]>counts[2]&&counts[2]&&counts[3]===0)
  assert.ok(model.levels[0].object.children.length<=6)
})
