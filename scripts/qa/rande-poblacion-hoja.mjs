// Dos series de la misma cámara, sin reescalar los edificios.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {marks} from './rande-poblacion-vistas.mjs'

const [before,after,name,out]=process.argv.slice(2)
const crops={'cangas-vigo':[368,216,448,80],norte:[0,144,448,144]}
assert.ok(out&&Object.hasOwn(crops,name),'Indica carpeta anterior, carpeta nueva, cangas-vigo o norte y destino PNG')
const [x,y,w,h]=crops[name],dirs=[before,after]
const [a,b]=await Promise.all(dirs.map(async dir=>JSON.parse(await readFile(join(dir,name+'.json'),'utf8'))))
assert.deepEqual(a.camera,b.camera)
assert.equal(a.backend,b.backend)
for(const run of [a,b])assert.deepEqual(run.frames.map(f=>f.mark),marks)
const final=run=>[run.frames.at(-1).visible,run.frames.at(-1).triangles]
assert.deepEqual(final(a),final(b),'La geometría final ha cambiado')

const images=await Promise.all(marks.flatMap(m=>dirs.map(dir=>readFile(join(dir,name+'-'+m+'.jpg')))))
const gap=4,pad=64,top=42,bg='0x122837'
const label=(s,c,r)=>'drawtext=font=sans-serif:text='+s+':fontsize=20:fontcolor=white:x='+c+'-tw/2:y='+r+'-th/2'
const filters=[
  'crop='+[w,h,x,y].join(':'),'format=rgb24',
  'tile=2x'+marks.length+':padding='+gap+':color='+bg,
  'pad=iw+'+pad+':ih+'+top+':'+pad+':'+top+':'+bg,
  label('Antes',pad+w/2,top/2),label('Ahora',pad+gap+1.5*w,top/2),
  ...marks.map((m,i)=>label(m,pad/2,top+h/2+i*(h+gap)))
]
execFileSync('ffmpeg',['-v','error','-threads','1','-f','image2pipe','-c:v','mjpeg','-i','pipe:0',
  '-filter_threads','1','-vf',filters.join(','),'-frames:v','1','-threads','1','-n',out],{input:Buffer.concat(images)})
