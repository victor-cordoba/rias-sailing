// node scripts/qa/cangas-desagues-coste.mjs
// Coste solo de los desagües, sin reloj de física, navegador ni dibujo.
// Se conserva la malla del mar en t = 27 s para repetir las consultas.
import {Scene} from 'three/webgpu'
import {readFile} from 'node:fs/promises'
import {coastField} from '../../src/height-field.ts'
import {manualTide} from '../../src/tide.ts'
import {waterGrid} from '../../src/water-grid.ts'
import {salgueironWater} from '../../src/cangas-desagues.ts'

const src=n=>readFile(new URL('../../src/'+n+'.b64',import.meta.url),'utf8')
const {height}=await coastField(await src('vigo'),await src('harbours'))
const tide=manualTide(height),grid=waterGrid(),wave=tide.grid(grid.lines)
const scene=new Scene(),draw=salgueironWater(scene,height)
const x=-4758,z=-1554
let samples=0
function sea(u,v){
  samples++
  return grid.surfaceY(u-x,v-z)
}
const round=n=>+n.toFixed(4)
function run(level,far=false){
  tide.set(level)
  wave(grid.pos.array,27,.55,x,z)
  const frame=i=>draw(far?0:x,z,27+i/60,sea,false)
  for(let i=0;i<120;i++)frame(i)
  samples=0
  const times=[]
  for(let i=0;i<360;i++){
    const begin=performance.now()
    frame(i)
    times.push(performance.now()-begin)
  }
  times.sort((a,b)=>a-b)
  const [m]=scene.children
  return {nivel:level,lejos:far,consultas:samples/times.length,
    triangulos:m?.visible?m.geometry.drawRange.count/3:0,
    mediana_ms:round(times[180]),p95_ms:round(times[342])}
}
const results=[run(0,true),run(0),run(.65),run(1.2)]
const [{geometry:g,material}]=scene.children
console.log(JSON.stringify({node:process.version,results,vertices:g.attributes.position.count,
  atributos_y_indices:Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,g.index.array.byteLength),
  textura_base:material.map.image.data.byteLength},null,2))
