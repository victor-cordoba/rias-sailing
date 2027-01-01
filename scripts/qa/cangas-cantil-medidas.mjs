// node scripts/qa/cangas-cantil-medidas.mjs RUTA_ANTES [RUTA_DESPUÉS]
// Comparar dos copias con el mismo contenido, salvo el acabado del cantil.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {Scene} from 'three/webgpu'

async function portAt(root){
  const load=name=>import(pathToFileURL(resolve(root,'src',name+'.ts')))
  const read=name=>readFile(resolve(root,'src',name+'.b64'),'utf8')
  const {coastField}=await load('height-field')
  const {buildPort,portObstacles}=await load('port')
  const {height,patches}=await coastField(await read('vigo'),await read('harbours'))
  const {salgueironMouths}=await load('cangas-salgueiron')
  const scene=new Scene(),port=buildPort(scene,height)
  for(const level of [0,.65,1.2])port.update(-4758,-1554,true,level)
  const walls=[],stats={meshes:0,local:0,instances:0,triangles:0,bytes:0,wallBytes:0,contacts:portObstacles.length}
  scene.traverse(m=>{
    if(!m.isInstancedMesh)return
    stats.meshes++
    stats.instances+=m.count
    stats.triangles+=m.count*(m.geometry.index?.count??m.geometry.attributes.position.count)/3
    const colour=m.instanceColor?.array,matrices=m.instanceMatrix.array
    stats.bytes+=matrices.byteLength+(colour?.byteLength??0)
    for(const a of Object.values(m.geometry.attributes))if(a.isInstancedBufferAttribute)stats.bytes+=a.array.byteLength
    const local=m.name==='Peirao de Salgueirón · cantil'
    if(local)stats.local+=m.count
    if(local||m.name==='Puerto · wall'){
      stats.wallBytes+=m.geometry.index?.array.byteLength??0
      for(const a of Object.values(m.geometry.attributes))if(!a.isInstancedBufferAttribute)stats.wallBytes+=a.array.byteLength
      for(let i=0;i<m.count;i++)walls.push([...matrices.subarray(i*16,i*16+16),...colour.subarray(i*3,i*3+3)])
    }
  })
  const terrain=patches.filter(p=>p.contains(-4782,-1554)).map(p=>p.surface)
  assert.ok(walls.length&&terrain.length&&stats.contacts&&port.skyline.length)
  return {stats,walls:walls.sort(),terrain,contacts:portObstacles,skyline:port.skyline,mouths:salgueironMouths()}
}

assert.ok(process.argv[2],'Indica la carpeta anterior a la nueva mampostería')
const before=await portAt(process.argv[2]),after=await portAt(process.argv[3]||process.cwd())
console.table([before.stats,after.stats])
for(const field of ['walls','terrain','mouths','contacts','skyline'])assert.deepEqual(after[field],before[field],field)
assert.equal(before.stats.local,0)
assert.equal(after.stats.local,16)
assert.equal(after.stats.meshes-before.stats.meshes,1)
assert.equal(after.stats.instances,before.stats.instances)
assert.equal(after.stats.triangles,before.stats.triangles)
assert.equal(after.stats.bytes-before.stats.bytes,64)
assert.equal(after.stats.wallBytes-before.stats.wallBytes,840)
