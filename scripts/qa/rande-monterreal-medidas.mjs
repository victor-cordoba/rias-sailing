// Con RANDE_ROOT se puede medir una copia anterior desde este mismo guion.
// Los directorios de capturas son opcionales. Necesitan los .json de cámara.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {Scene} from 'three/webgpu'

const src=resolve(process.env.RANDE_ROOT||process.cwd(),'src')
const source=name=>import(pathToFileURL(join(src,name+'.ts')))
const read=name=>readFile(join(src,name+'.b64'),'utf8')
const {coastField}=await source('height-field')
const {buildPort,portObstacles}=await source('port')
const {curtain,outwork,spur}=await source('monterreal-trace')
const hash=data=>createHash('sha256').update(JSON.stringify(data)).digest('hex')
const detail=await Promise.all(['harbours','cies','alcabre','toralla','baiona','cabos'].map(read))
const {height}=await coastField(await read('vigo'),detail.join('\n'))
const scene=new Scene(),port=buildPort(scene,height)
const fort=()=>scene.getObjectByName('Monterreal · muralla')
function approach(x,z){
  // En Node no hay URL de la página para resolver las teselas del puerto.
  const network=globalThis.fetch
  globalThis.fetch=async(file,...args)=>{
    const local=/^(?:\.\/)?geodata\/(casas-[n0-9-]+\.bin)(?:\?.*)?$/.exec(String(file))
    return local?new Response(await readFile(join(src,'../public/geodata',local[1]))):network(file,...args)
  }
  try{port.update(x,z,false)}finally{globalThis.fetch=network}
}
approach(150,-60)
assert.ok(!fort(),'Se cargó la muralla en Vigo')
approach(-9568,12812)
const mesh=fort()
assert.ok(mesh?.visible)
const {position,normal}=mesh.geometry.attributes
let degenerate=0
for(let i=0;i<position.count;i+=3)if(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))<1e-6)degenerate++
const bytes=Object.values(mesh.geometry.attributes).reduce((k,a)=>k+a.array.byteLength,0)
console.log({triangles:position.count/3,degenerate,bytes,trace:hash([curtain,outwork,spur]),obstacles:portObstacles.length,contacts:hash(portObstacles)})
approach(150,-60)
assert.ok(!mesh.visible)
approach(-9824,13096)
assert.ok(fort()===mesh&&mesh.visible)

// Parches interiores al lienzo en las cámaras de 960 × 540. No incluyen
// almenas, garitas, tierra, árboles ni cielo. Usar la misma toma y tamaño.
const patches={baiona:[550,255,620,271],bateria:[380,220,639,266],garita:[305,213,848,363]}
for(const [view,[x0,y0,x1,y1]] of Object.entries(patches)){
  let first
  for(const path of process.argv.slice(2)){
    const meta=JSON.parse(await readFile(join(path,view+'.json'),'utf8'))
    const pose=[meta.eye,meta.direction,meta.verticalFov,meta.utc,meta.level,meta.sim,meta.quality]
    if(first)assert.deepEqual(pose,first)
    else first=pose
    assert.deepEqual([meta.width,meta.height,meta.errors],[960,540,[]])
    const pixels=execFileSync('ffmpeg',['-loglevel','error','-threads','1','-i',join(path,view+'.jpg'),'-pix_fmt','gray','-f','rawvideo','-'])
    assert.equal(pixels.length,960*540)
    let n=0,sum=0,square=0
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
      const value=pixels[y*960+x]
      n++;sum+=value;square+=value*value
    }
    const mean=sum/n,contrast=Math.sqrt(square/n-mean*mean)
    console.log(view,meta.renderer,path,meta.stats,'media',mean.toFixed(2),'desviación',contrast.toFixed(2))
  }
}
