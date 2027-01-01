import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {buildCruiser} from '../src/cruiser.ts'
import {sheetTurnsKey} from '../src/ropework.ts'
import {knot,rad} from '../src/sim.ts'

const boat=new T.Group(),helm=new T.Group(),boom=new T.Group()
boat.add(helm,boom)
boom.position.set(0,2.62,-1.1)
const steer=buildCruiser(boat,helm,boom)
const cards=boat.getObjectByName('Oceanis · Rosas de rumbo')
const screen=boat.getObjectByName('Oceanis · Rumbo y velocidad')
const read=(heading,kn,input=0)=>steer(input,.6,1,0,undefined,{heading,speed:kn*knot})
const pose=new T.Matrix4()

test('Oceanis · el rumbo del simulador se alinea con las dos líneas de fe, incluso con toda la caña',()=>{
  assert.equal(cards.count,2)
  for(const a of [0,90,180,285.25,359.92,-46,361]){
    read(a,1,1)
    for(const i of [0,1]){
      cards.getMatrixAt(i,pose)
      const mark=new T.Vector3(Math.sin(a*rad),0,-Math.cos(a*rad)).transformDirection(pose)
      assert.ok(mark.distanceTo(new T.Vector3(0,0,-1))<1e-6)
    }
  }
})

test('Oceanis · se leen los mismos grados y nudos en ambas bandas y no se suben datos durante la pausa',()=>{
  assert.equal(screen.count,2)
  const uv=screen.geometry.attributes.uv
  const atlas=[...'0123456789−.°','kn','│',' ']
  function digits(){
    const cells=[]
    for(let i=0;i<uv.count;i+=4)cells.push(atlas[Math.floor(uv.getX(i)*16)])
    return cells.join('').replaceAll(' ','')
  }
  for(const [a,v,label] of [[359.8,0,'000°│0.0kn'],[90,-1.2,'090°│−1.2kn'],
    [-75,4.37,'285°│4.4kn'],[34.6,10.36,'035°│10.4kn'],[21,-.01,'021°│0.0kn']]){
    read(a,v)
    assert.equal(digits(),label)
  }
  const tex=uv.version,mat=cards.instanceMatrix.version
  read(21,-.01,.4)
  assert.equal(uv.version,tex)
  assert.equal(cards.instanceMatrix.version,mat)
  read(21.05,0)
  assert.equal(uv.version,tex)
  assert.ok(cards.instanceMatrix.version>mat)
})

test('Oceanis · el aro conserva los agarres y deja leer la pantalla desde 2,72 m',()=>{
  const rings=helm.getObjectsByProperty('name','Oceanis · Aro cosido')
  assert.equal(rings.length,2)
  assert.equal(rings[0].material,rings[1].material)
  assert.equal(rings[0].geometry,rings[1].geometry)
  const {radius,tube}=rings[0].geometry.parameters
  assert.equal(radius,.435)
  assert.equal(tube,.014)
  steer(0,.6)
  boat.updateMatrixWorld(true)
  for(const [i,ring] of rings.entries()){
    const x=i===0?-.99:.99
    assert.deepEqual(ring.parent.position.toArray(),[x,1.7,3.82])
    const eye=new T.Vector3(x,2.72,4.08)
    screen.getMatrixAt(i,pose)
    for(const u of [-.103,-.05,0,.05,.103])for(const v of [-.021,0,.021]){
      const to=new T.Vector3(u,v,0).applyMatrix4(pose)
      const ray=new T.Raycaster(eye,to.sub(eye).normalize())
      const hit=ray.intersectObject(boat)[0]
      assert.ok(hit?.object===screen&&hit.instanceId===i,'oculto en '+[x,u,v])
    }
  }
})

test('Oceanis · la escota apoya en la brazola, cae por fuera del respaldo y libra la bitácora',()=>{
  const rope=boat.getObjectByName('Cabos de labor'),p=rope.geometry.attributes.position
  for(const side of [-1,1]){
    const {from,count}=rope.userData[sheetTurnsKey(side)],points=[]
    // The circular section has eight points and a second copy of the seam.
    for(let k=from;k<from+count;k+=9){
      const centre=new T.Vector3()
      for(let i=0;i<8;i++)centre.add(new T.Vector3().fromBufferAttribute(p,k+i))
      points.push(centre.divideScalar(8))
    }
    const first=points.findIndex(s=>Math.abs(s.z-3.051)<1e-5&&Math.abs(s.y-1.94)<1e-5)
    assert.ok(first>0)
    const run=points.slice(first)
    assert.ok(run.at(-1).distanceTo(new T.Vector3(side*1.04981,1.53625,3.32813))<.0001)
    assert.ok(run.every(s=>s.z+.006<3.42))
    const bounds=new T.Box3().setFromPoints(run).expandByScalar(.012)
    const triangles=[],box=new T.Box3()
    for(const o of boat.children){
      if(!o.isMesh||o===rope||o.isInstancedMesh)continue
      const {index,attributes:{position}}=o.geometry
      for(let i=0;i<(index?.count??0);i+=3){
        const t=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(position,index.getX(i+k)))
        if(!bounds.intersectsBox(box.setFromPoints(t)))continue
        const face=new T.Triangle(...t)
        if(face.getArea()>1e-13)triangles.push(face)
      }
    }
    let contact=false
    const centre=new T.Vector3(),nearest=new T.Vector3()
    for(let i=0;i<run.length-1;i++)for(let j=0;j<6;j++){
      centre.copy(run[i]).lerp(run[i+1],j/6)
      let d=Infinity
      for(const face of triangles)d=Math.min(d,face.closestPointToPoint(centre,nearest).distanceTo(centre))
      assert.ok(d>=.00595,'penetra el cabo en '+centre.toArray())
      if(Math.abs(centre.y-1.743)<.001&&d<.0061)contact=true
    }
    assert.ok(contact,'la escota flota sobre la brazola')
  }
})
