import test from 'node:test'
import assert from 'node:assert/strict'
import {complete,download,settled,shelf,validPack} from '../src/offline.ts'

function shelves(){
  const all=new Map()
  return {all,keys:async()=>[...all.keys()],delete:async n=>all.delete(n),open:async n=>{
    if(!all.has(n))all.set(n,new Map())
    const m=all.get(n)
    return {match:async u=>m.get(u)?.clone(),put:async(u,r)=>{m.set(u,r)}}
  }}
}
const packOf=(id,entry)=>({id,bytes:9,files:[entry,'geodata/ria.webp?v=aa11','fonts/Outfit.ttf']})
function site(entry,broken){
  const asked=[]
  const get=async url=>{
    asked.push(url)
    if(broken&&url.includes(broken))return new Response('',{status:503})
    return new Response(url==='./'?`<script type="module" src="./${entry}"></script>`:url)
  }
  return {asked,get}
}
const one='assets/index-AAAAAAAA.js',two='assets/index-BBBBBBBB.js'

test('la copia solo cuenta cuando está entera',async()=>{
  const store=shelves(),shares=[]
  await assert.rejects(download(packOf('v1',one),store,site(one,'fonts').get))
  assert.equal(await complete(store),undefined)
  const s=site(one)
  await download(packOf('v1',one),store,s.get,n=>shares.push(n))
  assert.equal(await complete(store),shelf('v1'))
  assert.equal(shares.at(-1),1)
  assert.ok(!s.asked.includes('./'+one),'retoma lo ya bajado')
})
test('una versión nueva reutiliza lo que no cambia y sustituye a la anterior',async()=>{
  const store=shelves()
  await download(packOf('v1',one),store,site(one).get)
  await assert.rejects(download(packOf('v2',two),store,site(two,'assets').get))
  assert.equal(await complete(store),shelf('v1'),'un fallo deja la copia anterior')
  const s=site(two)
  await download(packOf('v2',two),store,s.get)
  assert.ok(!s.asked.some(u=>u.includes('ria.webp')))
  assert.ok(s.asked.includes('./fonts/Outfit.ttf'),'sin huella se vuelve a pedir')
  assert.deepEqual(await store.keys(),[shelf('v2')])
})
test('si publican durante la descarga no se mezcla',async()=>{
  const store=shelves()
  await assert.rejects(download(packOf('v1',one),store,site(two).get))
  assert.equal(await complete(store),undefined)
})
test('la lista y las huellas se comprueban',()=>{
  assert.ok(validPack(packOf('v1',one)))
  for(const files of [[],['/etc'],['https://x.y/z'],['a/../b']])assert.ok(!validPack({id:'a',bytes:1,files}))
  assert.ok(settled(one)&&settled('a.bin?v=12ab')&&!settled('fonts/Outfit.ttf'))
})
