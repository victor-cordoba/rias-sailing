// node scripts/qa/cangas-talud-tono.mjs ANTES DESPUÉS [foto-recortada.webp]
// Las cuatro zonas del juego están a los lados de los chorros, sin espuma.
// En la foto usamos como referencia la última hilada de piedra visible
// por encima del agua. Se desconoce la marea a la hora de la fotografía.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

const [before,after,reference]=process.argv.slice(2)
assert.ok(before&&after,'Indica dos carpetas con las vistas saliente y vuelo')
function rgb(path,w,h){
  const bytes=execFileSync('ffmpeg',['-loglevel','error','-threads','1','-i',path,
    '-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','pipe:1'],{maxBuffer:2e6})
  assert.equal(bytes.length,w*h*3)
  return {bytes,sample([x0,y0,x1,y1]){
    let luma=0,warm=0
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
      const k=3*(y*w+x),r=bytes[k],g=bytes[k+1],b=bytes[k+2]
      luma+=.299*r+.587*g+.114*b
      warm+=r-b
    }
    const n=(x1-x0)*(y1-y0)
    return [Math.round(luma/n),Math.round(warm/n)].join(' / ')
  }}
}
const url=new URL('../../docs/revisiones/cangas-salgueiron/desagues/salgueiron-2013.webp',import.meta.url)
const real=rgb(reference??fileURLToPath(url),1030,325)
const zones=[
  ['Sur, izquierda',[246,152,320,166],[443,379,547,386],[300,489,412,518]],
  ['Sur, derecha',[448,152,510,166],[622,379,703,386],[538,478,645,502]],
  ['Norte, izquierda',[596,159,681,172],[749,379,845,386]],
  ['Norte, derecha',[774,162,860,174],[909,379,949,386]]
]
const results=[]
for(const shot of ['saliente','vuelo']){
  const [a,b]=[before,after].map(dir=>{
    const base=join(dir,shot)
    const meta=JSON.parse(readFileSync(base+'.json','utf8'))
    assert.deepEqual(meta.errors,[])
    assert.deepEqual(meta.warnings,[])
    return {...rgb(base+'.jpg',960,640),meta}
  })
  for(const key of ['renderer','width','height','quality','eye','direction','verticalFov','utc','sim','level','boat'])
    assert.deepEqual(a.meta[key],b.meta[key],key+' de '+shot)
  let first=640,last=-1
  for(let i=0;i<a.bytes.length;i++)if(a.bytes[i]!==b.bytes[i]){
    const y=Math.floor(i/(3*960))
    if(y<first)first=y
    last=y
  }
  assert.ok(last>=first,shot+' sin cambios')
  console.log(shot,'· diferencias entre filas',first,'y',last)
  for(const [zona,foto,wide,close] of zones){
    const region=shot==='saliente'?wide:close
    if(region)results.push({vista:shot,zona,foto:real.sample(foto),antes:a.sample(region),ahora:b.sample(region)})
  }
}
console.log('Tono visible / rojo menos azul, en niveles de pantalla')
console.table(results)
