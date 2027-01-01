// Tras npm run check. Para ensayar, BASE=http://127.0.0.1:4173/
// node scripts/qa/entrega-web.mjs [rutas adicionales de la nueva costa]
// La comparación con producción usa la consulta de versión de cada recurso.
// No escribe en el servidor, ni refresca cachés ni modifica dist.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {worlds} from '../../src/world.ts'

const base=new URL(process.env.BASE||'https://sailing.victorcordoba.com/')
assert.ok(base.protocol==='https:'||['localhost','127.0.0.1'].includes(base.hostname))
const local=file=>readFile(join('dist',file))
const expected=JSON.parse(await local('version.json'))
const pack=JSON.parse(await local('sin-red.json'))
const paths=new Map(pack.files.map(s=>[s.split('?')[0],s]))
const queue=new Set(['','?experiencia=rande','sin-red.json','sw.js','app.webmanifest','THREE-LICENSE.txt'])
for(const name of paths.keys()){
  if(/^(assets|j80|sonido)\//.test(name)||
    /^geodata\/(coto-|salgueiron-|cangas-cantil|rias-ladera)/.test(name))queue.add(name)
}
for(const name of [
  'modelos/planeadora.glb','modelos/grua-muelle.glb','modelos/amarrados/bateeiro.glb',
  'geodata/sansimon.bin',
  ...worlds.filter(w=>w.id!=='rias').map(w=>'geodata/'+w.id+'/relieve.bin'),
  ...worlds.map(w=>'ajustes/mapa-'+w.id+'.webp'),
  'ajustes/puente-de-rande.webp','ajustes/cies-rodas.webp',...process.argv.slice(2)
]){
  assert.ok(paths.has(name),'Falta en la lista sin red '+name)
  queue.add(name)
}
let bytes=0,checked=0
async function compare(name){
  const file=name.split('?')[0]||'index.html'
  const url=new URL(paths.get(name)??name,base)
  const response=await fetch(url,{signal:AbortSignal.timeout(90000),redirect:'error',cache:'no-store'})
  assert.equal(response.status,200,url.pathname+' HTTP '+response.status)
  const got=Buffer.from(await response.arrayBuffer())
  const want=await local(file)
  if(name==='version.json'){
    const live=JSON.parse(got)
    assert.deepEqual(live,expected,'Dominio '+live.version+' '+live.build+' · dist '+expected.version+' '+expected.build)
  }else{
    assert.ok(got.length&&got.equals(want),'Contenido distinto en '+url.pathname+url.search+
      ' · '+got.length+' bytes recibidos y '+want.length+' esperados')
  }
  bytes+=got.length
  checked++
}

// Comprobar ambos extremos evita mezclar dos publicaciones seguidas.
await compare('version.json')
console.log(base.origin,expected.version,expected.build,'paquete sin red',pack.id)
const pending=queue.values(),failures=[]
async function worker(){
  for(const name of pending){
    try{await compare(name)}
    catch(error){failures.push([name,error.message,error.cause?.message]);console.error(...failures.at(-1))}
  }
}
await Promise.all(Array.from({length:4},worker))
await compare('version.json')
assert.equal(failures.length,0,'Quedan archivos sin verificar')
console.log(queue.size,'rutas idénticas a dist y dos lecturas de versión ·',checked,'respuestas ·',bytes,'bytes')
