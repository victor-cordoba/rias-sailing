import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three/webgpu'
import {sightlines} from '../scripts/qa/voadora-viaje-visor.mjs'

function fixture(){
  const camera=new T.PerspectiveCamera(60,1,.15,40)
  const craft=new T.Group(),wheel=new T.Group(),panel=new T.Mesh()
  const vertices=[]
  for(let i=0;i<10;i++){
    const x=(i-5)*.1
    vertices.push(x-.03,.04,0,x+.03,.04,0,x-.03,-.04,0,x+.03,-.04,0)
  }
  panel.geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  panel.position.z=-2
  wheel.position.set(.15,-.22,-1.6)
  const geo=new T.PlaneGeometry(.32,.42)
  const skin=new T.SkinnedMesh(geo)
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(new Uint16Array(16),4))
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(Array.from({length:16},(_,i)=>i%4?0:1),4))
  skin.bindMode=T.DetachedBindMode
  skin.bind(new T.Skeleton([new T.Bone()]),new T.Matrix4())
  function move(x,z){new T.Matrix4().makeTranslation(x,0,z).toArray(skin.skeleton.boneMatrices)}
  craft.add(panel,skin,wheel)
  craft.updateMatrixWorld()
  return {skin,camera,move,read:()=>sightlines({camera,craft,panel,wheel})}
}

test('La línea de visión sigue la paleta directa del piloto y no el esqueleto en reposo',()=>{
  const {move,read}=fixture()
  move(0,-1)
  assert.deepEqual(read(),{knots:['libre','libre','cuerpo'],kmh:['cuerpo','cuerpo','cuerpo'],
    course:['cuerpo','cuerpo','cuerpo'],limit:'libre',hub:'cuerpo'})
  move(.3,-1)
  assert.equal(read().limit,'cuerpo')
  assert.equal(read().hub,'libre')
})

test('Ni el plano cercano, ni el fondo ni la malla de sombras deben tapar el cuadro',()=>{
  const {skin,move,read}=fixture()
  move(0,-.08)
  assert.equal(read().hub,'libre')
  move(0,-2.2)
  assert.equal(read().kmh[0],'libre')
  move(0,-1)
  skin.layers.set(7)
  assert.equal(read().hub,'libre')
})

test('Mirar a una banda deja el puesto fuera de cuadro aunque esté delante del plano cercano',()=>{
  const {camera,move,read}=fixture()
  move(0,-1)
  camera.rotation.y=1.1
  camera.updateMatrixWorld()
  assert.equal(read().hub,'fuera')
  assert.equal(read().limit,'fuera')
})
