// node scripts/qa/cangas-cantil-medidas.mjs RUTA_ANTES [RUTA_DESPUÉS]
// Comparar dos copias con el mismo contenido, salvo el acabado del cantil
// o los seis recercos que pasan de la pintura a la piedra.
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
  const mouths=salgueironMouths()
  const walls=[],north=[],stats={meshes:0,local:0,paint:0,instances:0,triangles:0,bytes:0,wallBytes:0,contacts:portObstacles.length}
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
    const stone=local||m.name==='Puerto · wall'
    if(stone){
      stats.wallBytes+=m.geometry.index?.array.byteLength??0
      for(const a of Object.values(m.geometry.attributes))if(!a.isInstancedBufferAttribute)stats.wallBytes+=a.array.byteLength
    }
    if(!stone&&m.name!=='Puerto · box')return
    for(let i=0;i<m.count;i++){
      const matrix=matrices.subarray(i*16,i*16+16)
      const [x,y,z]=matrix.subarray(12,15)
      const frame=y>=1.3&&y<=1.8?mouths.findIndex(p=>Math.hypot(p.x-x,p.z-z)<.5):-1
      if(!stone&&frame<0)continue
      if(!stone)stats.paint++
      // Solo cambian de tinte el dintel y las jambas del norte.
      // Se cotejan sus tres matrices y todos los demás colores.
      if(frame===0)north.push([...matrix])
      else walls.push([...matrix,...colour.subarray(i*3,i*3+3)])
    }
  })
  const terrain=patches.filter(p=>p.contains(-4782,-1554)).map(p=>p.surface)
  assert.ok(walls.length&&terrain.length&&stats.contacts&&port.skyline.length)
  assert.equal(north.length,3)
  return {stats,walls:walls.sort(),north:north.sort(),terrain,contacts:portObstacles,skyline:port.skyline,mouths}
}

assert.ok(process.argv[2],'Indica la carpeta anterior a la nueva mampostería')
const before=await portAt(process.argv[2]),after=await portAt(process.argv[3]||process.cwd())
console.table([before.stats,after.stats])
for(const field of ['walls','north','terrain','mouths','contacts','skyline'])assert.deepEqual(after[field],before[field],field)
assert.equal(before.stats.paint,6)
assert.ok(before.stats.local===0||before.stats.local===16)
assert.equal(after.stats.local+after.stats.paint,22)
assert.ok(after.stats.paint===0||!before.stats.local&&after.stats.paint===6)
const newBatch=before.stats.local===0?1:0
assert.equal(after.stats.meshes-before.stats.meshes,newBatch)
assert.equal(after.stats.instances,before.stats.instances)
assert.equal(after.stats.triangles,before.stats.triangles)
// Cada pieza de cantil recibe cuatro bytes de quayCover. Al pasar de
// pintura a muro recibe además los tres componentes de fenders.
const cover=4*(after.stats.local-before.stats.local)
const fenders=3*Float32Array.BYTES_PER_ELEMENT*(before.stats.paint-after.stats.paint)
assert.equal(after.stats.bytes-before.stats.bytes,cover+fenders)
assert.equal(after.stats.wallBytes-before.stats.wallBytes,840*newBatch)
