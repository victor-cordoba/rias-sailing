import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {packLevels} from '../src/astc.ts'
import {sheetOf,show,tilePrinter} from '../src/photo-pack.ts'

const plain=(width=12,height=8)=>({picture:{width,height}})
function packed(width=12,height=8){
  const w=Math.ceil(width/4)*4,h=Math.ceil(height/4)*4
  return {...plain(width,height),levels:packLevels(new Uint8Array(w*h*4).fill(187),w,h,true)}
}
function upload(print){
  const map=print.map
  assert.equal(map.source.dataReady,true)
  assert.equal(map.colorSpace,T.SRGBColorSpace)
  assert.equal(map.anisotropy,4)
  const {levels,picture}=sheetOf(map)
  if(levels){
    assert.equal(map.format,T.RGBA_ASTC_4x4_Format)
    assert.equal(map.isCompressedTexture,true)
    assert.equal(map.flipY,false)
    assert.equal(map.generateMipmaps,false)
    assert.equal(map.mipmaps,levels)
    for(const l of levels)assert.equal(l.data.byteLength,16*Math.ceil(l.width/4)*Math.ceil(l.height/4))
    map.onUpdate(map)
    assert.equal(map.source.dataReady,false)
    assert.ok(levels.every(l=>!l.data.byteLength))
  }else{
    assert.equal(map.format,T.RGBAFormat)
    assert.ok(!map.isCompressedTexture)
    assert.equal(map.flipY,true)
    assert.equal(map.generateMipmaps,true)
    assert.equal(map.image,picture)
    assert.equal(map.mipmaps.length,0)
    assert.equal(map.onUpdate,null)
  }
  print.free=true
}

test('al perder y recuperar ASTC nunca se reutilizan niveles ya vacíos ni se cambia el formato reservado',()=>{
  for(const choices of [[packed,plain],[plain,packed]]){
    const print=tilePrinter(),seen=[]
    for(let i=0;i<40;i++){
      const k=i%2,sheet=choices[k]()
      const loaded=show(new T.Texture(),sheet)
      const current=print(i%4<2?loaded:sheet)
      if(i<2)assert.equal(current.map,loaded)
      else assert.equal(current,seen[k])
      assert.equal(sheetOf(current.map),sheet)
      assert.equal(current.free,false)
      seen[k]=current
      upload(current)
    }
    assert.notEqual(seen[0].map,seen[1].map)
  }
})

test('volver a una tesela sin hueco crea una textura limpia y conserva la que sigue en pantalla',()=>{
  const print=tilePrinter(),s=packed(),visible=print(s),raw=print(plain()),another=print(packed())
  assert.equal(new Set([visible.map,raw.map,another.map]).size,3)
  upload(raw)
  upload(another)
  const repaint=print(packed())
  assert.equal(repaint,another)
  assert.equal(sheetOf(visible.map),s)
  upload(visible)
  upload(repaint)
})

test('también coinciden la altura, las dimensiones de los bloques y la cadena de niveles',()=>{
  const print=tilePrinter(),a=print(packed(11,7))
  upload(a)
  const tall=print(packed(12,12)),wide=print(packed(16,8))
  assert.notEqual(tall,a)
  assert.notEqual(wide,a)
  const cropped=packed()
  cropped.levels.pop()
  const shorter=print(cropped)
  assert.notEqual(shorter,a)
  assert.equal(print(packed(12,8)),a)
  const raw=print(plain(11,7))
  upload(raw)
  assert.notEqual(print(plain(11,8)),raw)
})
