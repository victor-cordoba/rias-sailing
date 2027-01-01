import assert from 'node:assert/strict'
import test from 'node:test'
import {readFile} from 'node:fs/promises'
import {localHarbour} from '../scripts/geo/passage-homes.mjs'

const url='./geodata/casas-4-3.bin'
const tile=async file=>{
  const b=await readFile(new URL('../public/geodata/'+file,import.meta.url))
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)
}

test('La travesía lee el binario de Cangas y restaura fetch antes de salir de update',async t=>{
  const native=t.mock.method(globalThis,'fetch',async()=>new Response('otro'))
  const port=localHarbour({
    name:'Cangas',
    update(x,z){
      assert.equal(this.name,'Cangas')
      assert.deepEqual([x,z],[4,-3])
      return Promise.all([fetch(url).then(r=>r.arrayBuffer()),
        fetch('./geodata/casas-4-4.bin').then(r=>r.text()),fetch('./geodata/4-3.webp').then(r=>r.text())])
    }
  },['4-3'],tile)
  const result=port.update(4,-3)
  assert.equal(globalThis.fetch,native)
  assert.deepEqual(await result,[await tile('casas-4-3.bin'),'otro','otro'])
  assert.equal(native.mock.callCount(),2)
  assert.deepEqual(await port.checkHomes(),{tiles:1,buildings:1823})
})

test('La travesía detecta una respuesta vacía aunque el juego haya atrapado el error',async()=>{
  const empty=async()=>new ArrayBuffer(0)
  const port=localHarbour({update:()=>fetch(url).then(r=>r.arrayBuffer())},['4-3'],empty)
  await port.update()
  await assert.rejects(port.checkHomes(),RangeError)
})

test('Una excepción en el puerto no deja instalado el lector de ficheros',()=>{
  const native=globalThis.fetch
  const port=localHarbour({update(){throw Error('fuera de campo')}},[],tile)
  assert.throws(()=>port.update(),/fuera de campo/)
  assert.equal(globalThis.fetch,native)
})
