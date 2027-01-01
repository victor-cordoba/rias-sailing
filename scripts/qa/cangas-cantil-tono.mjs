// node scripts/qa/cangas-cantil-tono.mjs ANTES/cantil.jpg DESPUÉS/cantil.jpg
// Tono de áreas equivalentes en el teleobjetivo. La posición del fotógrafo
// es aproximada, de ahí las dos ventanas para cada material.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

function image(path,w,h){
  const rgb=execFileSync('ffmpeg',['-loglevel','error','-threads','1','-i',path,
    '-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','pipe:1'],{maxBuffer:2e6})
  assert.equal(rgb.length,w*h*3)
  return ([left,top,right,bottom])=>{
    let luma=0,count=0,r=0,g=0,b=0
    for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
      const k=3*(y*w+x)
      r+=rgb[k]
      g+=rgb[k+1]
      b+=rgb[k+2]
      luma+=.299*rgb[k]+.587*rgb[k+1]+.114*rgb[k+2]
      count++
    }
    return {Y:Math.round(luma/count),RGB:[r,g,b].map(a=>Math.round(a/count)).join(' ')}
  }
}

const [before,after]=process.argv.slice(2)
assert.ok(before&&after,'Indica las dos capturas originales de cantil de 960 × 640')
const photo=image(fileURLToPath(new URL('../../docs/revisiones/cangas-salgueiron/rampa/rampa-real.webp',import.meta.url)),1000,330)
const old=image(before,960,640),now=image(after,960,640)
const regions=[
  ['Friso',[147,96,518,110],[146,272,452,285]],
  ['Reparación',[286,118,422,137],[322,294,404,306]],
  ['Saliente',[728,105,861,134],[651,310,865,326]],
  ['Sombra bajo el saliente',[743,147,776,178],[669,336,698,363]],
  ['Piedra vista',[872,151,934,179],[787,337,851,362]],
  ['Piedra húmeda',[848,186,915,209],[787,370,851,386]]
]
console.table(regions.map(([zona,p,s])=>{
  const real=photo(p),a=old(s),b=now(s)
  return {zona,foto:real.Y,antes:a.Y,ahora:b.Y,rgbFoto:real.RGB,rgbAntes:a.RGB,rgbAhora:b.RGB}
}))
