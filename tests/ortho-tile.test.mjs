import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {loadOrtho,tileName} from '../src/ortho-tile.ts'

test('Ortofotos · WebP sigue la ruta directa y los JPEG se decodifican sin otra compresión',async()=>{
  const urls=[]
  const direct={loadAsync:async url=>{urls.push(url);return url}}
  assert.equal(await loadOrtho(direct,'5-3'),'./geodata/5-3.webp')
  assert.equal(tileName('1-4'),'1-4.webp')
  const original=globalThis.fetch,create=URL.createObjectURL,revoke=URL.revokeObjectURL
  const open=new Map()
  try{
    globalThis.fetch=async path=>{
      urls.push(path)
      const photo=await readFile(new URL('../public/'+path,import.meta.url))
      return {ok:true,arrayBuffer:async()=>photo.buffer.slice(photo.byteOffset,photo.byteOffset+photo.length)}
    }
    URL.createObjectURL=blob=>{
      assert.equal(blob.type,'image/jpeg')
      const id='blob:prueba/'+urls.length
      open.set(id,blob)
      return id
    }
    URL.revokeObjectURL=id=>assert.ok(open.delete(id))
    const loader={async loadAsync(id){
      await Promise.resolve()
      assert.ok(open.has(id))
      return open.get(id).size
    }}
    for(const [n,bytes] of [['3-4',9587],['4-4',199010],['4-5',76377]]){
      assert.equal(await loadOrtho(loader,n),bytes)
      assert.equal(urls.at(-1),'./geodata/'+n+'.bin')
      assert.equal(open.size,0)
    }
    async function failure(task,reason){
      let error
      try{await task}catch(e){error=e}
      assert.match(error?.message??'',reason)
      assert.equal(open.size,0)
    }
    await failure(loadOrtho({async loadAsync(){throw Error('imagen dañada')}},'4-4'),/dañada/)
    globalThis.fetch=async()=>({ok:false,status:404})
    await failure(loadOrtho(loader,'4-4'),/HTTP 404/)
    globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>new Uint8Array([255,216,0,0]).buffer})
    await failure(loadOrtho(loader,'4-4'),/incompleta/)
  }finally{
    globalThis.fetch=original
    URL.createObjectURL=create
    URL.revokeObjectURL=revoke
  }
})
