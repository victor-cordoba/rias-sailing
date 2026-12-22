import test from 'node:test'
import assert from 'node:assert/strict'
import {RepeatWrapping,LinearMipmapLinearFilter,NoColorSpace} from 'three/webgpu'
import {gelcoat} from '../src/gelcoat.ts'
test('El barniz comparte relieve lineal y mantiene separadas las tres escalas de brillo',()=>{
  const map=gelcoat()
  assert.equal(gelcoat(),map)
  assert.equal(map.colorSpace,NoColorSpace)
  assert.equal(map.wrapS,RepeatWrapping)
  assert.equal(map.wrapT,RepeatWrapping)
  assert.equal(map.minFilter,LinearMipmapLinearFilter)
  const {data,width:w,height:h}=map.image
  let dx=0,dy=0
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4
    assert.equal(data[i+3],255)
    dx+=Math.abs(data[i+2]-data[(y*w+(x+1)%w)*4+2])
    dy+=Math.abs(data[i+2]-data[(((y+1)%h)*w+x)*4+2])
  }
  assert.ok(dx>dy*2)
})
