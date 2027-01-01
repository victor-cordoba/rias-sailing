import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three/webgpu'
import {SailMaterial} from '../src/sail-material.ts'

function art(name,w=1024,h=2048){
  const create=(part,width,height)=>{
    const t=new T.CanvasTexture({name,part,width,height})
    t.colorSpace=T.SRGBColorSpace
    t.anisotropy=part==='sol'?8:1
    return t
  }
  return {map:create('sol',w,h),through:create('contraluz',256,512)}
}

test('Pañol · al cambiar la impresión se conservan los dos muestreadores y se actualiza el contraluz',()=>{
  const a=art('Clásica'),b=art('Regata'),other=art('Clásica')
  const foil=new SailMaterial({map:a.map,emissiveMap:a.through})
  const light=foil.setupLightingModel(),normal=foil.normalMap=new T.Texture()
  const neighbour=new SailMaterial({map:other.map,emissiveMap:other.through})
  const initial=[a.map.version,a.through.version,neighbour.map.version]
  const original=a.map.image
  let disposed=0
  for(const key of ['map','through'])a[key].addEventListener('dispose',()=>disposed++)
  foil.print(b)
  assert.equal(foil.map,a.map)
  assert.equal(foil.emissiveMap,a.through)
  assert.equal(light.through.image,b.through.image)
  assert.notEqual(foil.map.image,original)
  assert.equal(foil.map.image,b.map.image)
  assert.equal(foil.map.version,initial[0]+1)
  assert.equal(foil.emissiveMap.version,initial[1]+1)
  assert.equal(neighbour.map.version,initial[2])
  assert.equal(neighbour.map.image.name,'Clásica')
  assert.equal(foil.normalMap,normal)
  assert.equal(disposed,0)
})

test('Pañol · un spinnaker conserva las dos texturas aunque cambie de diseño varias veces',()=>{
  const cloth=new SailMaterial(),first=art('Sol',1024,1024)
  cloth.print(first)
  const {map,emissiveMap}=cloth
  const front=map.version,back=emissiveMap.version
  for(let i=1;i<=32;i++){
    const image=art(i%2?'Polbo':'Sol',1024,1024)
    cloth.print(image)
    assert.equal(cloth.map,map)
    assert.equal(cloth.emissiveMap,emissiveMap)
    assert.equal(map.image,image.map.image)
    assert.equal(emissiveMap.image,image.through.image)
    assert.equal(map.version,front+i)
    assert.equal(emissiveMap.version,back+i)
    assert.equal(map.anisotropy,8)
    assert.equal(map.colorSpace,T.SRGBColorSpace)
  }
})
