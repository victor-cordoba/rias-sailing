// node scripts/qa/cangas-rampa-medidas.mjs RUTA_ANTES [RUTA_DESPUÉS]
// Usar dos copias de la misma base con la rampa como único cambio del juego.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {Scene} from 'three/webgpu'

async function measure(root){
  const load=name=>import(pathToFileURL(resolve(root,'src',name+'.ts')))
  const read=name=>readFile(resolve(root,'src',name+'.b64'),'utf8')
  const {coastField}=await load('height-field')
  const {buildPort,portObstacles}=await load('port')
  const {salgueironMouths}=await load('cangas-salgueiron')
  const {height,patches}=await coastField(await read('vigo'),await read('harbours'))
  const scene=new Scene(),port=buildPort(scene,height)
  for(const level of [0,.65,1.2])port.update(-4758,-1554,true,level)
  const stats={meshes:0,instances:0,triangles:0,bytes:0,contacts:portObstacles.length,skyline:port.skyline.length}
  scene.traverse(mesh=>{
    if(!mesh.isInstancedMesh)return
    const {geometry:g,count}=mesh
    stats.meshes++
    stats.instances+=count
    stats.triangles+=count*(g.index?.count??g.attributes.position.count)/3
    stats.bytes+=mesh.instanceMatrix.array.byteLength+(mesh.instanceColor?.array.byteLength??0)
    for(const a of Object.values(g.attributes))if(a.isInstancedBufferAttribute)stats.bytes+=a.array.byteLength
  })
  const terrain=patches.filter(p=>p.contains(-4782,-1554)).map(p=>p.surface)
  assert.ok(terrain.length&&stats.contacts&&stats.skyline)
  return {stats,terrain,contacts:portObstacles,skyline:port.skyline,mouths:salgueironMouths()}
}

assert.ok(process.argv[2],'Indica la carpeta anterior al remate de Salgueirón')
const before=await measure(process.argv[2]),after=await measure(process.argv[3]||process.cwd())
console.table([before.stats,after.stats])
for(const key of ['terrain','contacts','skyline','mouths'])assert.deepEqual(after[key],before[key],key)
assert.equal(after.stats.meshes,before.stats.meshes)
assert.equal(after.stats.instances-before.stats.instances,3)
assert.equal(after.stats.triangles-before.stats.triangles,36)
assert.equal(after.stats.bytes-before.stats.bytes,228)
