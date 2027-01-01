import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {release,slim} from '../src/slim.ts'
import {forgetWithGeometry} from '../src/draw-guard.ts'

test('La malla ligera dibuja los mismos triángulos con solo sus vértices',()=>{
  const whole=new T.PlaneGeometry(8,8,8,8),list=[0,9,1,1,9,10,80,71,79]
  const own=slim(whole,list)
  assert.equal(own.attributes.position.count,new Set(list).size)
  assert.equal(own.index.count,list.length)
  for(const name of ['position','normal','uv'])list.forEach((k,i)=>{
    const a=whole.attributes[name],b=own.attributes[name],q=own.index.getX(i)
    for(let c=0;c<a.itemSize;c++)assert.equal(b.array[q*b.itemSize+c],a.array[k*a.itemSize+c])
  })
  assert.equal(slim(whole,[]).index.count,0)
})
test('Más de 65.535 vértices llevan índices de 32 bits',()=>{
  const whole=new T.PlaneGeometry(1,1,299,299),own=slim(whole,whole.index.array)
  assert.equal(own.attributes.position.count,90000)
  assert.ok(own.index.array instanceof Uint32Array)
  assert.ok(slim(whole,[0,1,2]).index.array instanceof Uint16Array)
})
test('Se sueltan solo los niveles que se dicen',()=>{
  const scene=new T.Scene(),meshes=new Map(),gone=[]
  for(const d of [1,2,4]){
    const mesh=new T.Mesh(new T.BufferGeometry())
    mesh.geometry.addEventListener('dispose',()=>gone.push(d))
    scene.add(mesh);meshes.set(d,mesh)
  }
  release(scene,meshes,d=>d===1)
  assert.deepEqual([gone,[...meshes.keys()],scene.children.length],[[1],[2,4],2])
  release(scene,meshes)
  assert.deepEqual([gone,meshes.size,scene.children.length],[[1,2,4],0,0])
})
test('Lo que Three apunta de una malla se borra una vez, con su geometría',async()=>{
  const cleaned=[],objects={createRenderObject(name,geometry){
    return {geometry,onDispose:()=>cleaned.push(name),dispose(){this.onDispose()}}
  }}
  forgetWithGeometry(objects)
  const shared=new T.BufferGeometry(),other=new T.BufferGeometry()
  objects.createRenderObject('a',shared);objects.createRenderObject('sombra de a',shared)
  const moved=objects.createRenderObject('otra geometría',shared)
  const early=objects.createRenderObject('material soltado antes',shared)
  objects.createRenderObject('b',other)
  moved.geometry=other
  early.dispose()
  shared.dispose()
  assert.deepEqual(cleaned,['material soltado antes'])
  await Promise.resolve()
  assert.deepEqual(cleaned,['material soltado antes','a','sombra de a'])
  shared.dispose();await Promise.resolve()
  assert.equal(cleaned.length,3)
})
