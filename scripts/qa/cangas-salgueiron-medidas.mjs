// Ejecutar desde la rama nueva con la carpeta de la versión anterior.
// Se comparan ambas escenas en memoria, sin depender de cifras de otras costas.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {Scene} from 'three/webgpu'
import {insideSalgueiron} from '../../src/cangas-salgueiron-site.ts'

async function measure(root){
  const load=name=>import(pathToFileURL(resolve(root,'src',name+'.ts')))
  const read=name=>readFile(resolve(root,'src',name+'.b64'),'utf8')
  const data=async name=>{
    const bytes=await readFile(resolve(root,'public/geodata',name+'.bin'))
    return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)
  }
  const {coastField}=await load('height-field')
  const {buildPort,portObstacles}=await load('port')
  const {readHomes,terrace}=await load('homes')
  const {readRocks}=await load('martino-stone')
  const {shoreStones}=await load('coast-rocks')
  const {height}=await coastField(await read('vigo'),await read('harbours'))
  const scene=new Scene()
  buildPort(scene,height)
  const stats={meshes:0,instances:0,triangles:0,instanceBytes:0}
  scene.traverse(o=>{
    if(!o.isInstancedMesh)return
    stats.meshes++
    stats.instances+=o.count
    stats.triangles+=o.count*(o.geometry.index?.count??o.geometry.attributes.position.count)/3
    stats.instanceBytes+=o.instanceMatrix.array.byteLength+(o.instanceColor?.array.byteLength??0)
    for(const attr of Object.values(o.geometry.attributes))if(attr.isInstancedBufferAttribute)stats.instanceBytes+=attr.array.byteLength
  })
  const homes=readHomes(await data('casas-4-3'),'4-3').flatMap(terrace)
  const pieces=readRocks(await data('martino-rocas'))
  const rocks=shoreStones(await data('rocas-4-3'),'4-3',height,pieces)
  const rockTriangles=rocks.reduce((n,s)=>n+pieces[s.kind].index.count/3,0)
  return {stats:{...stats,homes:homes.length,rocks:rocks.length,rockTriangles,contacts:portObstacles.length},
    rocks,homes,contacts:portObstacles}
}

assert.ok(process.argv[2],'Indica la carpeta anterior a Salgueirón')
const before=await measure(process.argv[2])
const after=await measure(process.argv[3]||process.cwd())
console.table([before.stats,after.stats])
assert.deepEqual(after.contacts,before.contacts)
assert.deepEqual(after.rocks,before.rocks.filter(p=>!insideSalgueiron(p.x,p.z)))
assert.equal(after.homes.length,before.homes.length)
const changed=[]
for(const [i,home] of after.homes.entries()){
  const old=before.homes[i]
  if(!home.facade){assert.deepEqual(home,old);continue}
  const {facade,h,...plot}=home
  assert.deepEqual({...plot,h:old.h},old)
  changed.push([home.x,home.z,old.h,h,facade.colour.toString(16)])
}
assert.equal(changed.length,2)
console.log('Portales con la misma planta y nueva altura y pintura',changed)
