import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three/webgpu'
import {uniform} from 'three/tsl'
import {buildSalgueiron} from '../src/cangas-salgueiron.ts'
import {peirao} from '../src/cangas-salgueiron-site.ts'
import {belowPromenade,dressCantil} from '../src/cangas-cantil.ts'

const walls=[]
buildSalgueiron((x,z,a)=>{
  const at=(u,v)=>({x:x+u*Math.cos(a)+v*Math.sin(a),z:z-u*Math.sin(a)+v*Math.cos(a)})
  return {at,beam(){},slope(){},put(colour,u,y,v,w,h,d,kind){
    if(kind!=='wall')return
    const p=at(u,v)
    walls.push({color:colour,matrix:new T.Matrix4().makeRotationY(a).scale(new T.Vector3(w,h,d)).setPosition(p.x,y,p.z)})
  }}
})
const lower=walls.filter(belowPromenade)
const batch=()=>new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),lower.length)

test('Salgueirón · los dieciséis paños y los seis remates de las bocas dejan fuera la galería de la casa',()=>{
  assert.equal(lower.length,22)
  const upper=walls.filter(p=>!belowPromenade(p))
  assert.equal(upper.length,1)
  assert.equal(upper[0].matrix.elements[13],7.46)
  const mesh=batch()
  dressCantil(mesh,lower)
  const cover=mesh.geometry.getAttribute('quayCover')
  assert.equal(cover.count,22)
  assert.equal(cover.itemSize,4)
  assert.equal(cover.array.byteLength,88)
  const cement=lower.filter((_,i)=>cover.getX(i)===1)
  assert.deepEqual(centres(cement),[.99,.99,1.33,1.33,1.33,1.33,1.76,1.76,2.72])
  function centres(parts){return parts.map(p=>+p.matrix.elements[13].toFixed(3)).sort((a,b)=>a-b)}
  // La misma hilada pasa por varias instancias. Medir solo la
  // diferencia que introducen sus tintes, sin depender de la luz.
  const stone=lower.flatMap((part,i)=>{
    if(cover.getX(i))return []
    const tint=new T.Color(part.color).toArray()
    return [{tint,scale:[cover.getY(i),cover.getZ(i),cover.getW(i)]}]
  })
  const range=values=>Math.max(...values)-Math.min(...values)
  for(let j=0;j<3;j++){
    const before=range(stone.map(p=>p.tint[j]))
    const after=range(stone.map(p=>p.tint[j]*p.scale[j]*255/128))
    assert.ok(after<before*.24)
  }
  mesh.material.dispose()
  mesh.geometry.dispose()
})

test('Salgueirón · un solo WebP de piedra con pendiente y luminosidad en 64 KiB',async()=>{
  const img=await readFile(new URL('../public/geodata/cangas-cantil.webp',import.meta.url))
  assert.equal(img.toString('ascii',8,16),'WEBPVP8 ')
  assert.equal(img.readUInt16LE(26)&16383,512)
  assert.equal(img.readUInt16LE(28)&16383,512)
  assert.ok(img.length>8192&&img.length<=65536)
})

test('Salgueirón · la marea cambia color y rugosidad sin mover el relieve',t=>{
  const requests=[]
  t.mock.method(T.TextureLoader.prototype,'load',function(url,done){
    requests.push({url,done})
    return new T.Texture()
  })
  const camera=new T.PerspectiveCamera(60,1.5,.15,58000)
  const mesh=batch(),basic=mesh.material,level=uniform(0)
  const old=globalThis.document
  try{
    globalThis.document={}
    dressCantil(mesh,lower,level)
    const visit=(x,z)=>{
      camera.position.set(x,2.1,z)
      camera.updateMatrixWorld()
      mesh.onBeforeRender(null,null,camera)
    }
    visit(150,-60)
    visit(peirao.x+800,peirao.z)
    assert.equal(requests.length,0)
    camera.fov=10
    camera.updateProjectionMatrix()
    visit(peirao.x+2010,peirao.z)
    assert.equal(requests.length,0)
    visit(peirao.x+1700,peirao.z)
    assert.equal(requests.length,1)
    visit(peirao.x+40,peirao.z)
    assert.equal(requests.length,1)
    assert.equal(requests[0].url,'./geodata/cangas-cantil.webp')
    assert.equal(mesh.material,basic)
    const map=new T.Texture()
    requests[0].done(map)
    assert.notEqual(mesh.material,basic)
    assert.equal(map.colorSpace,T.NoColorSpace)
    assert.equal(map.wrapS,T.RepeatWrapping)
    assert.equal(map.wrapT,T.RepeatWrapping)
    assert.equal(map.generateMipmaps,true)
    const {colorNode,normalNode,roughnessNode}=mesh.material
    const sources=new Set()
    for(const part of [colorNode,roughnessNode,normalNode]){
      let tide=false
      part.traverse(node=>{
        if(node===level)tide=true
        if(node.isTextureNode)sources.add(node.value)
      })
      assert.equal(tide,part!==normalNode)
    }
    assert.deepEqual([...sources],[map])
    visit(150,-60)
    visit(peirao.x+40,peirao.z)
    assert.equal(requests.length,1)
    map.dispose()
    mesh.material.dispose()
    basic.dispose()
    mesh.geometry.dispose()
  }finally{
    if(old===undefined)delete globalThis.document
    else globalThis.document=old
  }
})

test('Salgueirón · conserva el muro durante un corte y solo reintenta con la cámara cerca',t=>{
  const requests=[],camera=new T.PerspectiveCamera(60,1.5,.15,58000)
  const mesh=batch(),original=mesh.material
  let clock=150
  t.mock.method(performance,'now',()=>clock)
  t.mock.method(T.TextureLoader.prototype,'load',function(url,done,progress,fail){
    requests.push(fail)
    return new T.Texture()
  })
  const old=globalThis.document
  try{
    globalThis.document={}
    dressCantil(mesh,lower)
    const show=distance=>{
      camera.position.set(peirao.x+distance,2.1,peirao.z)
      camera.updateMatrixWorld()
      mesh.onBeforeRender(null,null,camera)
    }
    show(20)
    assert.equal(requests.length,1)
    requests[0]()
    clock+=999
    show(20)
    assert.equal(requests.length,1)
    clock+=100
    show(5000)
    assert.equal(requests.length,1)
    show(20)
    assert.equal(requests.length,2)
    requests[1]()
    clock+=5000
    show(20)
    assert.equal(requests.length,2)
    assert.equal(mesh.material,original)
  }finally{
    mesh.geometry.dispose()
    original.dispose()
    if(old===undefined)delete globalThis.document
    else globalThis.document=old
  }
})
