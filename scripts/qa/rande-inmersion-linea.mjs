// node scripts/qa/rande-inmersion-linea.mjs /tmp/linea-gl [/tmp/linea-gpu ...]
// La misma ola de Rodas y lente a varias alturas, siempre sin HUD.
// No vale sustituir dos pasadas por dos fotos con nombres distintos.
import {execFileSync} from 'node:child_process'
import {readFile,readdir} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const dirs=process.argv.slice(2),levels=[60,34,14,6,1,-1,-6,-14,-34,-60]
assert.ok(dirs.length,'Indica una serie de la línea de agua')
let reference
const first=new Map(),failures=[]
const delta=(a,b)=>Math.max(...a.map((x,i)=>Math.abs(x-b[i])))
for(const dir of dirs){
  const rows=new Map()
  for(const file of (await readdir(dir)).filter(f=>/^agua-\d+\.json$/.test(f)).sort()){
    const meta=JSON.parse(await readFile(join(dir,file),'utf8'))
    const {name,width,height,quality,utc,sim,shot,boat,heading,hull,wind,from,level,eye,direction,verticalFov,errors}=meta
    const mm=Math.round(shot.sobreOla*1000)
    if(!levels.includes(mm))continue
    assert.deepEqual(errors,[])
    assert.equal(name+'.json',file)
    assert.equal(sim,27)
    assert.equal(boat,'oceanis')
    assert.deepEqual([width,height],[512,288])
    assert.ok(Math.abs(shot.sobreOla*1000-mm)<.0001)
    const framing={utc,sim,quality,boat,heading,hull,wind,from,level,direction,verticalFov,
      point:[eye[0],+(eye[1]-mm/1000).toFixed(5),eye[2]]}
    reference??=framing
    assert.deepEqual(framing,reference,'Se ha movido la cámara, el barco o la cresta')
    assert.ok(!rows.has(mm),'Altura repetida en '+dir)
    const pixels=execFileSync('ffmpeg',['-v','error','-threads','1','-i',join(dir,name+'.jpg'),
      '-pix_fmt','rgb24','-frames:v','1','-f','rawvideo','-'])
    assert.equal(pixels.length,width*height*3)
    function zone(x,y,w,h){
      const rgb=[0,0,0]
      for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
        for(let k=0;k<3;k++)rgb[k]+=pixels[3*(j*width+i)+k]
      }
      return rgb.map(v=>Math.round(v/(w*h)))
    }
    const sky=zone(400,16,80,46),sand=zone(370,270,100,14)
    const row={mm,sky,sand}
    rows.set(mm,row)
    first.set(mm,first.get(mm)??row)
    function check(ok,why){if(!ok)failures.push(dir+' · '+mm+' mm · '+why)}
    if(mm>=-6)check(sky[0]>100&&sky[2]>sky[0]+36,'El agua ha invadido el cielo')
    if(mm<=-34)check(sky[0]<30&&sky[1]>60,'La vista sumergida sigue viendo el cielo exterior')
    if(mm>=34)check(sand[0]<100&&sand[1]>sand[0]+38,'El recorte ha dejado una franja gris')
    if(mm<=6)check(sand[0]<38&&sand[1]>70,'El fondo ha perdido la absorción')
    check(Math.max(delta(first.get(mm).sky,sky),delta(first.get(mm).sand,sand))<=12,'Los colores divergen entre series')
  }
  assert.deepEqual([...rows.keys()].sort((x,y)=>y-x),levels)
  console.log(dir,levels.length,'alturas · cielo +34 mm',rows.get(34).sky,
    '· base +60 mm',rows.get(60).sand,'· fondo +1 mm',rows.get(1).sand)
}
assert.deepEqual(failures,[])
