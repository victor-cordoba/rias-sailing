// Contrastar la escucha de los dos camiones con las oclusiones de la toma.
// Solo geometría. No inicia un segundo navegador ni dibuja otro fotograma.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import * as T from 'three/webgpu'

const root=process.env.RANDE_ROOT||process.cwd(),folder=process.argv[2]
const moduleAt=name=>import(pathToFileURL(resolve(root,'src',name+'.ts')).href)
const {buildRande}=await moduleAt('rande'),{roadTraffic,trafficX}=await moduleAt('rande-traffic')
const {randeField}=await moduleAt('rande-audio'),{sound}=await moduleAt('storm')
const read=name=>JSON.parse(readFileSync(join(folder,name+'.json'),'utf8'))
const {width,height,fps,samples}=read('rodaje')
const frames=read('camara'),crossing=f=>f.tick>=24*60&&f.tick<30*60
assert.ok(!samples&&frames.filter(crossing).length===6*fps,'La toma debe cubrir de 24 a 30 segundos de navegación')
const camera=new T.PerspectiveCamera(98,width/height,.07,58000)
const scene=new T.Scene(),move=buildRande(scene,[]),bridge=move.structure
const vehicles=bridge.children.find(m=>m.isInstancedMesh&&m.count===roadTraffic.length*2&&
  m.instanceMatrix.usage===T.DynamicDrawUsage)
assert.ok(vehicles,'Revisar las dos piezas de cada vehículo')
const solids=bridge.children.filter(m=>m!==vehicles),matrix=new T.Matrix4()
scene.updateMatrixWorld()
const trucks=roadTraffic.map((v,i)=>({i,truck:v.truck,crossing:27-trafficX(v.start,v.speed,27)/v.speed}))
  .filter(v=>v.truck&&Math.abs(v.crossing-27)<1)
assert.equal(trucks.length,2)
const stats={frames:frames.length,crossings:trucks.map(v=>v.crossing),sampled:0,inFrame:0,blocked:0,
  traffic:{nearby:0,blocked:0},echo:{vertical:0,meanMs:0,maxMs:0,stepMs:[0,0]},
  wing:{outside:0,meanMs:0,maxMs:0}}
const ray=new T.Raycaster(),up=new T.Vector3(0,1,0)
function hidden(point){
  ray.far=point.distanceTo(camera.position)-.02
  ray.set(camera.position,point.sub(camera.position).normalize())
  return !!ray.intersectObjects(solids,true).length
}
let last
for(const frame of frames){
  move(frame.time)
  camera.position.set(frame.x,frame.y,frame.z)
  camera.quaternion.fromArray(frame.rotation)
  camera.fov=frame.fov
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  // El sonido llega desde cualquier rumbo. Contar también los vehículos
  // que quedan fuera del campo de visión, con el mismo alcance de 340 m.
  for(let i=0;i<roadTraffic.length;i++){
    vehicles.getMatrixAt(2*i+1,matrix)
    const roof=new T.Vector3(0,.5,0).applyMatrix4(matrix).applyMatrix4(vehicles.matrixWorld)
    if(roof.distanceTo(camera.position)>=340)continue
    stats.traffic.nearby++
    if(hidden(roof))stats.traffic.blocked++
  }
  // La vertical sirve de referencia geométrica para el primer retardo.
  // En un hueco abierto no hay un rebote vertical con el que comparar.
  const field=randeField(frame.time,frame.sight,frame)
  if(field&&last){
    const delta=field.delay-last.delay
    const steps=stats.echo.stepMs
    steps[0]=Math.max(steps[0],Math.abs(delta)*1000)
    steps[1]=Math.max(steps[1],Math.abs(delta+field.water-last.water)*1000)
  }
  last=field
  ray.set(camera.position,up)
  ray.far=80
  const ceiling=ray.intersectObjects(solids,true)[0]
  if(field&&ceiling){
    const diff=Math.abs(field.delay-2*ceiling.distance/sound)*1000
    stats.echo.vertical++
    stats.echo.meanMs+=diff
    stats.echo.maxMs=Math.max(stats.echo.maxMs,diff)
  }
  // Fuera de la vertical del tablero, medir en la sección transversal
  // el menor trayecto hasta el ala. La malla, no la fórmula de sonido,
  // determina la altura de cada uno de los 37 puntos de la sección.
  const local=bridge.worldToLocal(camera.position.clone()),off=Math.abs(local.z)
  if(field&&Math.abs(local.x)<340&&off>21.55&&off<44){
    let closest=Infinity
    for(let i=0;i<=36;i++){
      const z=18+3.54*i/36
      const base=bridge.localToWorld(new T.Vector3(local.x,local.y,Math.sign(local.z)*z))
      ray.set(base,up)
      const hit=ray.intersectObjects(solids,true)[0]
      if(hit)closest=Math.min(closest,Math.hypot(hit.distance,off-z))
    }
    assert.ok(Number.isFinite(closest),'Falta la sección del ala')
    const diff=Math.abs(field.delay-2*closest/sound)*1000
    stats.wing.outside++
    stats.wing.meanMs+=diff
    stats.wing.maxMs=Math.max(stats.wing.maxMs,diff)
  }
  if(!crossing(frame))continue
  for(const truck of trucks){
    // La segunda caja es la carga. Examinar el centro y las cuatro esquinas
    // del techo evita confundir una carrocería tapada con un techo visible.
    vehicles.getMatrixAt(2*truck.i+1,matrix)
    for(const [x,z] of [[0,0],[-.5,-.5],[-.5,.5],[.5,-.5],[.5,.5]]){
      stats.sampled++
      const point=new T.Vector3(x,.5,z).applyMatrix4(matrix).applyMatrix4(vehicles.matrixWorld)
      const ndc=point.clone().project(camera)
      if(Math.max(Math.abs(ndc.x),Math.abs(ndc.y),Math.abs(ndc.z))>1)continue
      stats.inFrame++
      if(hidden(point))stats.blocked++
    }
  }
}
if(stats.echo.vertical)stats.echo.meanMs/=stats.echo.vertical
if(stats.wing.outside)stats.wing.meanMs/=stats.wing.outside
console.log(stats)
