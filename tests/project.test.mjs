import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {project} from '../scripts/qa/project.mjs'

const width=128,height=96
const camera=new T.PerspectiveCamera(50,width/height,.16,60)
function pixel(scene,x,y){
  const {result}=project(scene,camera,{width,height,aa:2,far:48})
  const i=(x+y*width)*3
  return [...result.slice(i,i+3)]
}
function square(color,z){
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({color}))
  mesh.position.z=z
  return mesh
}
test('Diagnóstico de geometría · profundidad, orden y visibilidad por instancia',()=>{
  const scene=new T.Scene()
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(.5,.5),new T.MeshBasicMaterial(),2)
  for(const [i,x] of [[0,-.4],[1,.4]]){
    mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(x,0,-2))
    mesh.setColorAt(i,new T.Color(i?0xff0000:0x00ff00))
  }
  scene.add(mesh,square(0x0000ff,-3))
  assert.deepEqual(pixel(scene,45,48),[0,255,0])
  assert.deepEqual(pixel(scene,85,48),[255,0,0])
  assert.deepEqual(pixel(scene,64,48),[0,0,255])
  mesh.visible=false
  assert.deepEqual(pixel(scene,45,48),[0,0,255])
})

test('Diagnóstico de geometría · un triángulo que cruza el ojo conserva su extremo visible',()=>{
  const scene=new T.Scene()
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-.6,-.5,-2,.6,-.5,-2,0,.39,.18],3))
  const needle=new T.Mesh(g,new T.MeshBasicMaterial({color:0x663300}))
  scene.add(needle,square(0x0000ff,-3))
  assert.deepEqual(pixel(scene,64,48),[102,51,0])
  needle.position.z=5
  assert.deepEqual(pixel(scene,64,48),[0,0,255])
})
