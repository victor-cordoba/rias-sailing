// CIMIENTOS=1 SIZE=960x640 node scripts/qa/rande-referencias.mjs /tmp/luces centelleo-entrada eclipse-entrada
// node scripts/qa/rande-balizas.mjs /tmp/luces
import {PerspectiveCamera,Vector3} from 'three'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {randeLights} from '../../src/rande-balizas-site.ts'
import {shining} from '../../src/beacons.ts'

const [folder,id='entrada']=process.argv.slice(2)
assert.ok(folder,'Falta la carpeta de capturas')
async function read(prefix){
  const name=join(folder,prefix+'-'+id)
  const view=JSON.parse(await readFile(name+'.json','utf8'))
  assert.deepEqual(view.errors,[])
  assert.equal(view.shot.luz,'night')
  const image=execFileSync('ffmpeg',['-v','error','-threads','1','-i',name+'.jpg',
    '-pix_fmt','rgb24','-frames:v','1','-f','rawvideo','-'],{maxBuffer:32*1024*1024})
  assert.equal(image.length,view.width*view.height*3)
  return {view,image}
}
const on=await read('centelleo'),off=await read('eclipse')
const {shot,width,height,renderer}=on.view
const {segundos,...pose}=shot,{segundos:t,...control}=off.view.shot
assert.deepEqual(pose,control)
assert.equal(off.view.renderer,renderer)
assert.equal(off.view.width,width)
assert.equal(off.view.height,height)
const camera=new PerspectiveCamera(shot.fov,width/height,.05,60000)
camera.position.set(...shot.ojo)
camera.lookAt(...shot.mira)
camera.updateMatrixWorld()
let hits=0
for(const b of randeLights){
  const point=new Vector3(b.x,b.y,b.z).project(camera)
  if(Math.max(Math.abs(point.x),Math.abs(point.y),Math.abs(point.z))>=1)continue
  assert.ok(shining(b.rhythm,segundos)&&!shining(b.rhythm,t))
  // Una centésima de grado ocupa menos de un píxel. El JPEG puede repartir
  // luz entre vecinos. Buscar el núcleo en un disco de tres píxeles.
  const x0=(1+point.x)*width*.5-.5,y0=(1-point.y)*height*.5-.5
  let peak=0,col=0,lit=0,dark=0
  const channel=b.colour==='red'?0:1
  // De cerca el núcleo blanco se satura. La banda exterior del halo
  // conserva el color. De lejos basta con los tres píxeles del disco.
  const range=camera.position.distanceTo(new Vector3(b.x,b.y,b.z))
  const px=height/(2*range*Math.tan(shot.fov*Math.PI/360))
  const r=Math.max(3,Math.round(px*.32))
  for(let v=-r;v<=r;v++)for(let u=-r;u<=r;u++){
    const x=Math.round(x0)+u,y=Math.round(y0)+v
    const d=u*u+v*v
    if(x<0||y<0||x>=width||y>=height||d>r*r)continue
    const k=3*(width*y+x)
    const gain=c=>on.image[k+c]-off.image[k+c]
    if(d<=9&&gain(channel)>peak){peak=gain(channel);lit=on.image[k+channel];dark=off.image[k+channel]}
    if(r===3||d>.16*r*r)col+=gain(channel)-gain(1-channel)
  }
  console.log(renderer,b.code,'píxel',x0.toFixed(1),y0.toFixed(1),'encendida',lit,'apagada',dark,'color',col)
  assert.ok(peak>80,'Falta un destello en '+b.code)
  assert.ok(col>0,'Color cambiado en '+b.code)
  hits++
}
assert.equal(hits,id==='entrada'?4:1)
