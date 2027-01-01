// Con RANDE_ROOT se puede medir una copia anterior desde este mismo guion.
// Los directorios de capturas son opcionales. Necesitan los .json de cámara.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {Frustum,Matrix4,PerspectiveCamera,Scene} from 'three/webgpu'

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
function batches(){
  const list=[]
  scene.traverse(o=>{if(o.isInstancedMesh)list.push(o)})
  return list
}
const initial=new Set(batches())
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

// TALUD=1 comprueba la selección de objetos, sin dibujar fotogramas.
// Omitirlo al medir la versión anterior sin matorral.
if(process.env.TALUD==='1'){
  const added=batches().filter(o=>!initial.has(o))
  const triangles=added.reduce((n,m)=>n+m.count*(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0)
  assert.ok(triangles<65000)
  const shrubs=added.find(m=>m.name==='Puerto · tree'&&m.boundingSphere.center.z>13000)
  const roots=shrubs?.geometry.getAttribute('stand')
  assert.ok(roots)
  let count=0
  for(let j=0;j<roots.count;j++){
    const x=roots.getX(j),z=roots.getY(j)
    if(x> -10180&&x< -9780&&z>12940&&z<13220)count++
  }
  assert.ok(count>180&&count<350)
  const camera=new PerspectiveCamera(24,16/9,.15,58000),frustum=new Frustum(),projection=new Matrix4()
  const contacts=hash(portObstacles)
  for(let j=0;j<=32;j++){
    const x=-9500-16*j,z=12765+6*j
    assert.equal(height(x,z),0)
    approach(x,z)
    camera.position.set(x,2.67,z)
    camera.lookAt(-9860,17,13173)
    camera.updateMatrixWorld(true)
    scene.updateMatrixWorld(true)
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const o of [mesh,shrubs])assert.ok(o.visible&&frustum.intersectsObject(o),o.name+' en la posición '+j)
  }
  assert.equal(hash(portObstacles),contacts)
  console.log('33 posiciones ante Monterreal',count,'matas',added.length,'lotes diferidos',triangles,'triángulos')
}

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
