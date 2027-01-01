// node scripts/qa/cangas-cantil-textura.mjs [--check]
// Rob Tuytel, Medieval Wall 02, CC0. Procedencia y adaptación en
// docs/revisiones/cangas-salgueiron/cantil/. No se toca la foto de Baiona.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFile,writeFile} from 'node:fs/promises'

const at=name=>new URL('../../public/geodata/'+name+'.webp',import.meta.url)
const target=at('cangas-cantil')
const size='512x512',count=512*512
function ffmpeg(input,...args){
  return execFileSync('ffmpeg',['-loglevel','error','-threads','1','-filter_threads','1',...args,'pipe:1'],{input})
}
function decode(bytes){
  const data=ffmpeg(bytes,'-i','pipe:0','-vf','scale=512:512:flags=area','-pix_fmt','rgb24','-frames:v','1','-f','rawvideo')
  assert.equal(data.length,count*3)
  return data
}
const photo=decode(await readFile(at('muralla')))
const normal=decode(await readFile(at('muralla-relieve')))
const luminance=(b,i)=>.299*b[i]+.587*b[i+1]+.114*b[i+2]
const packed=new Uint8ClampedArray(count*3)
for(let i=0;i<packed.length;i+=3){
  // WebP conserva más resolución en la luminancia que en el color.
  // Las dos diferencias respecto al gris llevan las pendientes X e Y.
  const l=127+(luminance(photo,i)-122)*1.65
  const x=(normal[i]-126)*1.4,y=(normal[i+1]-127)*1.4
  packed[i]=l+x
  packed[i+1]=l-(.299*x+.114*y)/.587
  packed[i+2]=l+y
}
const check=process.argv.includes('--check')
const bytes=check?await readFile(target):ffmpeg(packed,'-f','rawvideo','-pix_fmt','rgb24','-s',size,'-i','pipe:0',
  '-frames:v','1','-map_metadata','-1','-pix_fmt','yuv420p','-c:v','libwebp','-quality','60','-compression_level','6','-f','webp')
const actual=decode(bytes)
const error=[0,0,0],power=[0,0,0]
for(let i=0;i<actual.length;i+=3){
  const l=luminance(actual,i)
  const desired=[luminance(photo,i)-122,normal[i]-126,normal[i+1]-127]
  const read=[(l-127)/1.65,(actual[i]-l)/1.4,(actual[i+2]-l)/1.4]
  for(let j=0;j<3;j++){
    error[j]+=(desired[j]-read[j])**2
    power[j]+=desired[j]**2
  }
}
const relative=error.map((e,i)=>+Math.sqrt(e/power[i]).toFixed(3))
console.log({size,bytes:bytes.length,relative})
assert.ok(bytes.length<=64*1024)
assert.ok(relative[0]<.4&&relative[1]<.8&&relative[2]<.8)
if(!check)await writeFile(target,bytes)
