// TOMA_FPS=24, a 768 × 432. Los JPEG salen de rande-referencias.mjs.
// A pocos centímetros, la ventana de Snell no debería cuadricularse.
// Comprobamos su borde mientras se estrecha y el encuentro con el casco.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'

const dirs=process.argv.slice(2)
assert.ok(dirs.length,'Indica la carpeta de la película de Rodas a 24 fps')
const failures=[]
for(const dir of dirs){
  for(const frame of [53,60,61]){
    const file=join(dir,'agua-0'+frame)
    const m=JSON.parse(await readFile(file+'.json','utf8'))
    assert.deepEqual(m.errors,[])
    assert.equal(m.sim,27+frame/24)
    assert.deepEqual([m.boat,m.width,m.height,m.eye[0],m.eye[2],m.verticalFov],['oceanis',768,432,-14021,2371,64])
    if(frame===53){
      // Una cresta corta la visión antes de llegar al casco. Distancias en cm.
      const hit=new Map(m.interfaces)
      assert.ok(Math.abs(hit.get(55)-5)<=1&&Math.abs(hit.get(66)-42)<=2&&!hit.has(67))
      continue
    }
    const raw=execFileSync('ffmpeg',['-loglevel','error','-threads','1','-i',file+'.jpg',
      '-vf','crop=360:68:112:0','-pix_fmt','gray','-f','rawvideo','-'])
    assert.equal(raw.length,360*68)
    const bright=i=>raw[i]>136
    let samples=0,holes=0
    for(let i=0;i<raw.length;i++){
      if(bright(i))samples++
      if(i%360===0||i%360===359)continue
      if(bright(i-1)===bright(i+1)&&bright(i)!==bright(i+1))holes++
    }
    console.log(dir,frame,samples,'píxeles claros ·',holes,'interrupciones de un píxel')
    if(samples<1000||holes>=40)failures.push(file)
  }
}
assert.deepEqual(failures,[])
