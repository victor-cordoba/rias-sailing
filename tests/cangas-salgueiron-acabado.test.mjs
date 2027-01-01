import assert from 'node:assert/strict'
import test from 'node:test'
import {stat} from 'node:fs/promises'
import * as T from 'three/webgpu'
import {salgueironCoats} from '../src/cangas-salgueiron-acabado.ts'
import {buildSalgueiron} from '../src/cangas-salgueiron.ts'
import {peirao} from '../src/cangas-salgueiron-site.ts'
import {PhotoLoader} from '../src/photo-pack.ts'

test('Cangas · cuatro paños y diez faldones, sin teñir viviendas, galería ni muelle',()=>{
  const panels=[]
  buildSalgueiron(()=>({
    put:(colour,u,y,v,w,h,d,kind='box',floors,coat)=>{
      if(coat)panels.push({w,h,d,kind,floors,coat})
    },
    at:(x,z)=>({x,z}),beam(){}
  }))
  assert.equal(panels.length,14)
  const walls=panels.filter(p=>p.coat==='cal'),roof=panels.filter(p=>p.coat==='placa')
  assert.equal(walls.length,4)
  assert.equal(walls.filter(p=>p.w===peirao.shed).length,3)
  assert.equal(walls.filter(p=>p.w===peirao.house).length,1)
  assert.ok(walls.every(p=>p.kind==='box'&&p.h>6))
  assert.equal(roof.length,10)
  assert.ok(roof.every(p=>p.kind==='gable'&&!p.floors))
})

test('Cangas · las cuatro fotos de detalle caben en 80 KiB',async()=>{
  let bytes=0
  for(const coat of ['placa','cal'])for(const part of ['','-relieve']){
    const file=new URL('../public/geodata/salgueiron-'+coat+part+'.webp',import.meta.url)
    const size=(await stat(file)).size
    assert.ok(size>1024)
    bytes+=size
  }
  assert.ok(bytes<80*1024,bytes+' bytes')
})

test('Cangas · las fotos solo se piden a corta distancia y se colocan juntas',async t=>{
  const requests=[],camera=new T.PerspectiveCamera(63,1.5,.15,58000)
  const roof=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),10)
  const walls=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),4)
  const plain=walls.material,plainRoof=roof.material
  t.mock.method(PhotoLoader.prototype,'load',function(url,done){
    const map=new T.Texture()
    requests.push({url,done,map,colour:this.way.colour})
    return map
  })
  const prev=globalThis.document
  try{
    globalThis.document={}
    const add=salgueironCoats()
    add(roof,'placa')
    add(walls,'cal')
    const visit=()=>{
      camera.updateMatrixWorld()
      for(const mesh of [roof,walls])mesh.onBeforeRender(null,null,camera)
    }
    camera.position.set(150,4,-60)
    visit()
    camera.position.set(peirao.x+1275,5,peirao.z)
    visit()
    assert.equal(requests.length,0)
    camera.position.x=peirao.x+355
    visit()
    visit()
    assert.equal(new Set(requests.map(r=>r.url)).size,4)
    assert.equal(requests.length,4)
    for(const {url,map,colour} of requests){
      assert.equal(colour,!url.includes('-relieve'))
      assert.equal(map.colorSpace,colour?T.SRGBColorSpace:T.NoColorSpace)
      assert.equal(map.wrapS,T.RepeatWrapping)
      assert.equal(map.wrapT,T.RepeatWrapping)
    }
    for(const i of [2,3,0])requests[i].done(requests[i].map)
    assert.equal(walls.material,plain)
    assert.equal(roof.material,plainRoof)
    requests[1].done(requests[1].map)
    for(const [mesh,term] of [[roof,'placas'],[walls,'revoco']]){
      assert.ok(mesh.material.name.includes(term))
      assert.ok(mesh.material.normalNode&&mesh.material.roughnessNode&&mesh.material.colorNode)
    }
    visit()
    assert.equal(requests.length,4)
  }finally{
    if(prev===undefined)delete globalThis.document
    else globalThis.document=prev
  }
})
