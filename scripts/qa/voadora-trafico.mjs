// Reproduce el volante del rodaje con las clases de Three del juego.
// Sustituye exclusivamente las escrituras del dispositivo por memoria.
// node scripts/qa/voadora-trafico.mjs [ruta/a/toma.json]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three/webgpu'
import Attributes from 'three/src/renderers/common/Attributes.js'
import Geometries from 'three/src/renderers/common/Geometries.js'
import {AttributeType} from 'three/src/renderers/common/Constants.js'
import WebGL from 'three/src/renderers/webgl-fallback/utils/WebGLAttributeUtils.js'
import WebGPU from 'three/src/renderers/webgpu/utils/WebGPUAttributeUtils.js'
import {parseBody} from '../../src/crew-body.ts'
import {parseFingers} from '../../src/crew-fingers.ts'
import {launchHands} from '../../src/launch-helm.ts'

const trace=process.argv[2]||new URL('../../docs/revisiones/voadora-patron/giro.json',import.meta.url)
const take=JSON.parse(readFileSync(trace,'utf8'))
const angles=take.steer??take.samples.map(s=>s.launch.steer)
assert.ok(angles.every(v=>Number.isFinite(v)&&Math.abs(v)<=1))
const data=name=>{
  const raw=readFileSync(new URL('../../public/tripulacion/'+name+'.bin',import.meta.url))
  return raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength)
}
const body=parseBody(data('capitan')),digits=parseFingers(data('capitan-dedos'))
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength)
function replay(Driver,previous){
  const {geo,hold}=launchHands('capitan',body,digits)
  const {position,normal,weft}=geo.attributes,streams=[position,normal.data]
  if(previous)for(const stream of streams)stream.setUsage(T.DynamicDrawUsage)
  const buffers=new Map(),info={render:{calls:0}}
  const stats={initial:0,bytes:0,writes:0,steady:0,steadyBytes:0}
  let bound
  function write(buffer,offset,a,start=0,count=a.length-start){
    const source=bytes(a.subarray(start,start+count))
    buffer.set(source,offset)
    stats.bytes+=source.byteLength
    stats.writes++
  }
  const backend={
    gl:{bindBuffer(_,buffer){bound=buffer},bufferSubData(_,offset,...args){write(bound,offset,...args)}},
    device:{queue:{writeBuffer:write}},
    createAttribute(attr){
      const stream=attr.data??attr
      if(buffers.has(stream))return
      const buffer=bytes(stream.array).slice()
      stats.initial+=buffer.byteLength
      buffers.set(stream,{buffer,bufferGPU:buffer,bufferType:1,version:stream.version})
    },
    get:attr=>buffers.get(attr),
    updateAttribute:attr=>driver.updateAttribute(attr)
  }
  const driver=new Driver(backend),geometry=new Geometries(new Attributes(backend),info)
  for(const [i,angle] of angles.entries()){
    const version=position.version,before=stats.bytes
    hold(angle)
    info.render.calls++
    for(const attr of [position,normal,weft])geometry.updateAttribute(attr,AttributeType.VERTEX)
    for(const stream of streams){
      const stored=buffers.get(stream).buffer
      assert.ok(Buffer.compare(stored,bytes(stream.array))===0,'Datos perdidos en el fotograma '+i)
    }
    if(position.version===version){
      stats.steady++
      stats.steadyBytes+=stats.bytes-before
    }
  }
  return stats
}
console.log('Three',T.REVISION,'·',angles.length,'fotogramas')
for(const Driver of [WebGL,WebGPU]){
  const before=replay(Driver,true),now=replay(Driver,false)
  assert.equal(before.initial,now.initial)
  assert.equal(before.steady,now.steady)
  assert.ok(now.steady>0&&now.steady<angles.length-1)
  assert.equal(now.steadyBytes,0)
  assert.ok(now.bytes<before.bytes)
  console.log(Driver.name,JSON.stringify({before,now}))
}
