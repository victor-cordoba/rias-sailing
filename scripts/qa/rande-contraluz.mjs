// node scripts/qa/rande-contraluz.mjs
// Puntos leídos en el original de juantiagues, 22/06/2014, CC BY-SA 2.0.
// https://commons.wikimedia.org/?curid=41954141 · 4608 × 3456 píxeles.
// El pilono se ha ampliado desde entonces. El vuelo del PNOA manda en planta.
import {strict as assert} from 'node:assert'
import * as T from 'three/webgpu'
import {buildRande} from '../../src/rande.ts'
import {halfSpan} from '../../src/navigation.ts'
import {pylonTop,portalTop} from '../../src/rande-elevacion.ts'
import {dolphins,dolphinCrown,lensHeight} from '../../src/rande-balizas-site.ts'
import {roadY} from '../../src/rande-traffic.ts'
import {minutesOf} from '../../src/carta.ts'
import {cameras} from './rande-cimentacion.mjs'
const bridge=buildRande(new T.Scene(),[]).structure
bridge.updateMatrixWorld(true)
const rad=Math.PI/180
const world=p=>bridge.localToWorld(new T.Vector3(...p))
const local=p=>bridge.worldToLocal(p.clone())
const round=n=>Math.round(n*100)/100
const rounded=arr=>arr.map(round)
const pose=cameras['contraluz-sur']
const contour=bridge.getObjectByName('Rande · defensas con escalas y ópticas')
const xyz=contour.geometry.getAttribute('position')
const n=halfSpan
const cam=new T.PerspectiveCamera(pose.fov,4/3,.15,58000)
cam.position.copy(world(pose.ojo));cam.up.set(0,1,0);cam.lookAt(world(pose.mira))
cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
const dir=cam.getWorldDirection(new T.Vector3()),coord=minutesOf(cam.position)
const azimuth=(360+Math.atan2(dir.x,-dir.z)/rad)%360,altitude=Math.asin(dir.y)/rad
const eye=cam.position.toArray(),aim=world(pose.mira).toArray()
const px=p=>{
  const q=world(p).project(cam)
  assert.ok(q.z>-1 && q.z<1)
  return [(q.x+1)*480,(1-q.y)*360]
}
const bridgeDistance=Math.hypot(pose.ojo[0]-n,pose.ojo[2])
const lens=cam.getEffectiveFOV()
const pole=p=>world(p).applyMatrix4(cam.matrixWorldInverse).z
const from=[pose.ojo[0]-18,0,pose.ojo[2]]
const boat=world(from).toArray()
const actual={eye,aim,boat,latitude:coord.lat/60,longitude:-coord.lon/60,azimuth,altitude,
  hfov:2*Math.atan(4/3*Math.tan(lens*rad/2))/rad,lens,bridgeDistance,
  depthDomaio:-pole([-n,pylonTop,0]),depthBoat:-pole(from)}
const events=[]
function add(desc,meas,orig){
  const reference=orig?.map(v=>v/4.8)
  events.push({desc,px:rounded(meas),reference:reference?rounded(reference):undefined,
    delta:reference?rounded(meas.map((v,i)=>v-reference[i])):undefined})
}
add('Cabeza este, centro del borde original',px([n-3.8,pylonTop,-11.8]),[2007,743])
add('Cabeza oeste, centro del borde original',px([n-3.8,pylonTop,11.8]),[2428,833])
add('Canto superior del dintel antiguo',px([n-3.4,pylonTop-7.5,0]),[2190,890])
add('Travesaño bajo la calzada',px([n+4,roadY-8.5,0]),[2198,2170])
add('Apoyo de la transición',px([n+147,roadY-8.12,0]),[1679,2456])
add('Cota máxima de la zapata, eje',px([n,4.9,0]),[2218,2772])
// Comparar el centro aparente de la línea en el mar, no el punto medio de la cara próxima.
const shifts=[]
for(const d of [-11.5,11.5])for(const z of [-17.5,17.5])shifts.push(px([n+d,0,z]))
const middle=pts=>[0,1].map(i=>(Math.max(...pts.map(p=>p[i]))+Math.min(...pts.map(p=>p[i])))*.5)
add('Centro aparente al pie de la zapata',middle(shifts),[2235,2970])
const c=cam.position.clone().add(new T.Vector3(dir.x,0,dir.z).normalize().multiplyScalar(10000))
add('Fuga horizontal del mar a la derecha',[px(local(c))[1]],[2835])
for(const {id,x,z,u,v}of dolphins.filter(d=>d.x>0)){
  const rim=[]
  for(let j=0;j<xyz.count;j++){
    const p=local(contour.localToWorld(new T.Vector3().fromBufferAttribute(xyz,j)))
    if(Math.abs(p.x-x)>8||Math.abs(p.z-z)>8||Math.abs(p.y-(dolphinCrown-.125))>.00002)continue
    rim.push(px([p.x,0,p.z]),px([p.x,p.y,p.z]))
  }
  assert.ok(rim.length>0)
  const xs=rim.map(p=>p[0]),ys=rim.map(p=>p[1])
  add('Límites de la defensa '+id,[Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)],
    id==='SE'?[1225,1527,2810,2988]:[2900,3169,2797,2948])
  if(id==='SW')add('Óptica SO',px([x-u,lensHeight,z-v]),[3044,2746])
}
for(const side of [-1,1])add('Pórtico moderno '+(side<0?'E':'O'),px([n-2.81,portalTop,16.37*side]))
for(const [z,h]of [[-11.73,roadY-.05],[11.1,roadY-3.66],[-21.55,roadY-.05],[21.55,roadY-.65]]){
  const a=px([n-75,h,z]),b=px([n,h,z])
  add('Línea de calzada z='+z,[2800,3420,4400].map(u=>a[1]+(u/4.8-a[0])*(b[1]-a[1])/(b[0]-a[0])),
    z===-11.73?[1375,883,99]:z===11.1?[1817,1466,908]:undefined)
}
console.log(JSON.stringify({pose,actual,events},null,2))
