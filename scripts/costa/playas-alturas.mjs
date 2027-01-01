// Alturas del juego en los marcos de playas.py: node --experimental-strip-types playas-alturas.mjs rias|formentera carpeta
import {readFile,writeFile} from 'node:fs/promises'
import {coastField,joinSheets,sheetField} from '../../src/height-field.ts'
import {sheets} from '../../src/sheets.ts'
import {farField} from '../../src/far-field.ts'
const [map,out]=process.argv.slice(2),root=new URL('../../',import.meta.url)
const text=n=>readFile(new URL(n,root),'utf8'),buffer=async n=>{const b=await readFile(new URL('public/geodata/'+n,root));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
async function rias(){
  const south=await coastField(await text('src/vigo.b64'),(await Promise.all(['harbours','cies','alcabre','toralla','baiona','cabos'].map(n=>text('src/'+n+'.b64')))).join('\n'))
  return joinSheets([south,...await Promise.all(sheets.filter(s=>s.relief).map(async s=>sheetField(await buffer(s.relief),await Promise.all(s.patches.map(buffer)))))])
}
const height=map==='rias'?await rias():(await farField(new Uint8Array(await buffer('eivissa/relieve.bin')),await text('public/geodata/eivissa/finos.txt'))).height
for(const q of JSON.parse(await readFile(out+'/marcos.json','utf8'))){
  const a=new Float32Array(q.w*q.h)
  for(let j=0;j<q.h;j++)for(let i=0;i<q.w;i++)a[j*q.w+i]=height(q.x0+(i+.5)*q.step,q.z0+(j+.5)*q.step)
  await writeFile(out+'/'+q.id+'.f32',Buffer.from(a.buffer))
}
