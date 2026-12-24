import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three/webgpu'
import {readRocks} from '../src/martino-stone.ts'
import {canal,goal} from '../src/express.ts'
import {expressRia,riaBank} from '../src/express-ria.ts'

test('La costa ficticia respeta el canal de carrera y abre las dos ensenadas',()=>{
  for(let d=0;d<=goal;d++){
    const lane=canal(d)
    for(const s of [-1,1]){
      const {x,lit}=riaBank(s,d)
      const gap=s*(x-lane.x)-lane.half
      assert.ok(lit>=0&&lit<=1)
      assert.ok(gap>=-1e-6)
      if(d>=984&&d<=3736)assert.ok(Math.abs(gap)<1e-6)
      if(!d||d===goal)assert.ok(gap>1)
      assert.ok(Math.abs(riaBank(s,d+1).x-x)<2.5)
    }
  }
})

test('Augacero conserva el paso libre, el relieve continuo y el fondo en los contracampos',()=>{
  const scene=new T.Scene(),view=expressRia(scene)
  const land=scene.getObjectByName('Augacero · granito y monte').geometry
  assert.ok(land.attributes.position.count<65536)
  assert.ok(land.attributes.position.array.every(Number.isFinite))
  assert.ok(land.attributes.normal.array.every(Number.isFinite))
  const matrix=new T.Matrix4(),p=new T.Vector3()
  const kinds=new Set()
  scene.traverse(mesh=>{
    if(!mesh.isInstancedMesh)return
    kinds.add(mesh.name)
    // Halos are transparent light falloff. All solid vertices below
    // the span must be outside the racing lane, even around a bend.
    if(mesh.name==='halo')return
    const points=mesh.geometry.attributes.position
    for(let k=0;k<mesh.instanceMatrix.count;k++){
      mesh.getMatrixAt(k,matrix)
      for(let i=0;i<points.count;i++){
        p.fromBufferAttribute(points,i).applyMatrix4(matrix)
        if(p.y>8||p.y< -1)continue
        const lane=canal(-p.z)
        assert.ok(Math.abs(p.x-lane.x)>=lane.half-.002,mesh.name+' en el canal')
      }
    }
  })
  for(const part of ['wall','roof','light','stone','tower','trees'])assert.ok(kinds.has(part))
  for(let d=0;d<=goal;d+=10){
    view.draw(d)
    const {start,count}=land.drawRange
    assert.ok(start>=0&&count>0&&start+count<=land.index.count)
    let calls=0,faces=0
    scene.traverseVisible(mesh=>{
      if(!mesh.isInstancedMesh)return
      assert.ok(mesh.count>0&&mesh.count<=mesh.instanceMatrix.count)
      calls++
      faces+=mesh.count*(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3
    })
    assert.ok(calls>0&&calls<=28)
    assert.ok(faces+count/3<115000)
  }
  const cam=new T.PerspectiveCamera()
  cam.position.set(0,4,-2400)
  cam.lookAt(0,4,-2000)
  view.draw(2400)
  const forward=land.drawRange.start
  view.draw(2400,cam)
  assert.ok(land.drawRange.start<forward)
  view.draw(2400)
  assert.equal(land.drawRange.start,forward)
  view.dispose()
  assert.equal(scene.children.length,0)
})

test('Las rocas escaneadas de la ría nocturna tampoco invaden el canal ni disparan el dibujo',async()=>{
  const file=await readFile(new URL('../public/geodata/martino-rocas.bin',import.meta.url))
  const pieces=readRocks(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength))
  const scene=new T.Scene(),view=expressRia(scene,pieces),matrix=new T.Matrix4(),p=new T.Vector3()
  const stones=new Set()
  scene.traverse(mesh=>{
    if(!mesh.isInstancedMesh||!/^(stone|rubble)$/.test(mesh.name))return
    stones.add(mesh.geometry)
    const points=mesh.geometry.attributes.position
    for(let k=0;k<mesh.instanceMatrix.count;k++){
      mesh.getMatrixAt(k,matrix)
      for(let i=0;i<points.count;i++){
        p.fromBufferAttribute(points,i).applyMatrix4(matrix)
        if(p.y>8||p.y< -1)continue
        const lane=canal(-p.z)
        const into=lane.half-Math.abs(p.x-lane.x)
        if(into>.05)assert.fail(`${mesh.name} entra ${into} m en el canal a ${-p.z} m`)
      }
    }
  })
  assert.equal(stones.size,6)
  let most=0
  for(let d=0;d<=goal;d+=20){
    view.draw(d)
    let faces=0,calls=0
    scene.traverseVisible(mesh=>{
      if(!mesh.isInstancedMesh)return
      calls++
      faces+=mesh.count*(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3
    })
    assert.ok(calls<=42,'llamadas '+calls)
    most=Math.max(most,faces)
  }
  assert.ok(most<420000,'triángulos '+most)
  view.dispose()
})
