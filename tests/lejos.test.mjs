import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {faceted} from '../src/port-models.ts'

test('a far model reaches the card in whole words of four bytes, where it was',()=>{
  // As meshopt leaves it: normalised shorts, three to a point and one of padding.
  const packed=new T.BufferGeometry(),points=new T.InterleavedBuffer(new Int16Array([0,0,0,0,32767,0,0,0,0,32767,0,0,0,0,32767,0]),4)
  packed.setAttribute('position',new T.InterleavedBufferAttribute(points,3,0,true))
  packed.setIndex([0,1,2,0,2,3])
  const faces=faceted(packed)
  assert.equal(faces.index,null)
  assert.equal(faces.attributes.position.count,6)
  for(const a of Object.values(faces.attributes))assert.equal(a.itemSize*a.array.BYTES_PER_ELEMENT%4,0)
  assert.deepEqual([...faces.attributes.position.array.slice(3,9)],[1,0,0,0,1,0])
  assert.deepEqual([...faces.attributes.normal.array.slice(0,3)],[0,0,1])
})
