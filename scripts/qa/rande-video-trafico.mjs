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
const read=name=>JSON.parse(readFileSync(join(folder,name+'.json'),'utf8'))
const {width,height,fps,samples}=read('rodaje')
const frames=read('camara').filter(f=>f.tick>=24*60&&f.tick<30*60)
assert.ok(!samples&&frames.length===6*fps,'La toma debe cubrir de 24 a 30 segundos de navegación')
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
const stats={frames:frames.length,crossings:trucks.map(v=>v.crossing),sampled:0,inFrame:0,blocked:0}
for(const frame of frames){
  move(frame.time)
  camera.position.set(frame.x,frame.y,frame.z)
  camera.quaternion.fromArray(frame.rotation)
  camera.fov=frame.fov
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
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
      const distance=point.distanceTo(camera.position)
      const ray=new T.Raycaster(camera.position,point.sub(camera.position).normalize(),0,distance-.02)
      if(ray.intersectObjects(solids,true).length)stats.blocked++
    }
  }
}
console.log(stats)
