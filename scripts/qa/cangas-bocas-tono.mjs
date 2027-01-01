// node scripts/qa/cangas-bocas-tono.mjs ANTES DESPUÉS [foto-recortada.webp]
// Ventanas en los JPEG completos de saliente y vuelo. El encuadre del
// fotógrafo es oblicuo. Las muestras son del mismo elemento, no del mismo
// píxel. No moverlas entre el ensayo inicial y el final.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

function sample(path,w,h){
  const raw=execFileSync('ffmpeg',['-loglevel','error','-threads','1','-i',path,
    '-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','pipe:1'],{maxBuffer:2e6})
  assert.equal(raw.length,w*h*3)
  return ([x,y,width,height])=>{
    let sum=0
    for(let j=y;j<y+height;j++)for(let i=x;i<x+width;i++){
      const a=(j*w+i)*3
      sum+=.299*raw[a]+.587*raw[a+1]+.114*raw[a+2]
    }
    return Math.round(sum/(width*height))
  }
}

const [before,after,reference]=process.argv.slice(2)
assert.ok(before&&after,'Indica dos directorios con saliente.jpg y vuelo.jpg')
const source=new URL('../../docs/revisiones/cangas-salgueiron/desagues/salgueiron-2013.webp',import.meta.url)
const photo=sample(reference??fileURLToPath(source),1030,325)
const realSouth=[[364,111,7,16],[375,102,16,5],[371,111,3,16],[391,111,4,16],[381,111,8,16]]
const realNorth=[[699,123,7,10],[711,114,19,5],[707,122,3,10],[738,122,3,10],[728,122,5,8]]
const parts=['Piedra contigua','Dintel','Jamba izquierda','Jamba derecha','Hueco']
const rows=[]
for(const shot of ['saliente','vuelo']){
  const a=sample(join(before,shot+'.jpg'),960,640),b=sample(join(after,shot+'.jpg'),960,640)
  function measure(mouth,reference,windows){
    parts.forEach((part,i)=>rows.push({vista:shot,boca:mouth,zona:part,
      foto:photo(reference[i]),antes:a(windows[i]),ahora:b(windows[i])}))
  }
  if(shot==='saliente'){
    measure('sur',realSouth,[[559,348,7,12],[570,343,25,3],[571,348,3,12],[592,348,3,12],[578,349,11,8]])
    measure('norte',realNorth,[[858,348,8,12],[872,343,24,3],[871,348,2,12],[892,348,2,12],[877,349,12,7]])
  }else measure('sur',realSouth,[[409,397,29,35],[446,381,70,10],[446,395,9,40],[504,395,9,40],[461,395,36,35]])
}
console.table(rows)
