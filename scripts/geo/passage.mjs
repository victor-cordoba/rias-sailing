// Node 24: node --experimental-strip-types scripts/geo/passage.mjs
// Static connectivity followed by an automated exercise of the game physics.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {buildFerry} from '../../src/ferry.ts'
import {gunzipSync} from 'node:zlib'
import * as T from 'three/webgpu'
import {contact,starts} from '../../src/navigation.ts'
import {departure,passage as gates,breeze,createGuide} from '../../src/guide.ts'
import {start,defaults,step as advance,knot} from '../../src/sim.ts'
import {randeRafts} from '../../src/rafts.ts'
import {buildPort,portObstacles} from '../../src/port.ts'
import {buildRande} from '../../src/rande.ts'

const data=await readFile(new URL('../../src/vigo.b64',import.meta.url),'utf8')
const raw=gunzipSync(Buffer.from(data,'base64'))
const w=raw.readUInt16LE(4), h=raw.readUInt16LE(6)
const x0=raw.readInt32LE(8), z0=raw.readInt32LE(12)
const step=raw.readUInt32LE(16), count=w*h
assert.equal(raw.toString('ascii',0,4),'VIG1','Se esperaba VIG1')
assert.equal(step,32)
assert.equal(raw.length,20+2*count)
const land=new Float32Array(count)
for(let i=0;i<count;i++){
  const v=raw[20+i]|(raw[20+count+i]<<8)
  land[i]=(i%w?land[i-1]:0)+((v>>>1)^-(v&1))
  assert.ok(land[i]>=0 && land[i]<2000,'Altura no válida')
}
const col=x=>(x-x0)/step, row=z=>(z-z0)/step
const nearest=({x,z})=>Math.round(col(x))+w*Math.round(row(z))

// Match terrain.ts. The negative skirt is only for shoreline interpolation.
const mesh=land.slice()
for(let i=0;i<count;i++){
  if(!land[i])mesh[i]=-Math.max(2,land[i-w]||0,land[i+w]||0,land[i-1]||0,land[i+1]||0)
}
function height(x,z){
  const a=col(x), b=row(z)
  if(a<0||b<0||a>w-1||b>h-1)return NaN
  const i=Math.min(Math.floor(a),w-2),j=Math.min(Math.floor(b),h-2)
  const k=i+j*w,u=a-i,v=b-j
  return Math.max(0,u+v<=1 ? mesh[k]*(1-u-v)+mesh[k+1]*u+mesh[k+w]*v
    : mesh[k+w+1]*(u+v-1)+mesh[k+w]*(1-u)+mesh[k+1]*(1-v))
}

const scene=new T.Scene()
// The only browser dependency of buildPort is its procedural window atlas.
globalThis.document={createElement(tag){
  assert.equal(tag,'canvas')
  return {getContext(){return {fillRect(){}}}}
}}
try{buildPort(scene,height)}finally{delete globalThis.document}
const portCount=portObstacles.length
for(const {x,z} of randeRafts){
  assert.equal(height(x,z),0,'Batea de Rande en tierra')
  assert.equal(contact({...start(),x,z},height,portObstacles),'Colisión','Batea de Rande sin colisión')
}
console.log('Bateas de Rande probadas en la carta de obstáculos',randeRafts.length)
assert.ok(portCount>0,'No hay obstáculos de puerto')
buildRande(scene,portObstacles)
assert.ok(portObstacles.length>portCount,'Faltan los soportes del puente')
const bridge=scene.getObjectByName('Rande · recreación aproximada')
assert.ok(bridge,'No hay referencia al centro del vano')
console.log('Discos estáticos',portCount,'de puerto y',portObstacles.length-portCount,'de Rande')

// Moving traffic is not permanent land.
const withTraffic=portObstacles.slice()
const ferry=buildFerry(scene,height,withTraffic)
console.log('Discos móviles excluidos solo de la red estática',withTraffic.length-portObstacles.length)

// Keep a one-cell water ring around every accepted node. For a cardinal
// 32 m edge, every point lies within 16 m of an endpoint. Even the corners
// of its adjacent triangles are checked by the ring. Keep a radius of 4 m
// for the hull (2.6 + 1.35 m in navigation.ts), including at turns.
const clear=new Uint8Array(count)
for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){
  const k=j*w+i
  if(!land[k]&&!land[k-1]&&!land[k+1]&&!land[k-w]&&!land[k+w]&&
    !land[k-w-1]&&!land[k-w+1]&&!land[k+w-1]&&!land[k+w+1])clear[k]=1
}
// A waypoint can be up to half a cell diagonal away from its grid node.
// Inflate every disc to protect that complete connector as well as each edge.
const margin=4+step/Math.SQRT2
for(const {x,z,radius} of portObstacles){
  const r=radius+margin
  assert.ok(Number.isFinite(x+z+r)&&radius>0)
  for(let j=Math.max(0,Math.ceil(row(z-r)));j<=Math.min(h-1,row(z+r));j++){
    for(let i=Math.max(0,Math.ceil(col(x-r)));i<=Math.min(w-1,col(x+r));i++){
      if((x0+i*step-x)**2+(z0+j*step-z)**2<=r*r)clear[j*w+i]=0
    }
  }
}

const queue=new Int32Array(count),distance=new Int32Array(count)
function passage(from,to){
  distance.fill(-1)
  let head=0,tail=0
  distance[from]=0
  queue[tail++]=from
  while(head<tail){
    const p=queue[head++]
    if(p===to)return distance[p]
    for(const q of [p-w,p+w,p-1,p+1]){
      if(clear[q]&&distance[q]===-1){
        distance[q]=distance[p]+1
        queue[tail++]=q
      }
    }
  }
  return -1
}

function anchor(name){
  const p=starts.find(s=>s.name===name)
  assert.ok(p,'Falta la salida '+name)
  assert.equal(height(p.x,p.z),0,'Salida en tierra o fuera del mapa '+name)
  return {name,k:nearest(p)}
}
const center=bridge.position
assert.equal(height(center.x,center.z),0,'Centro del vano bloqueado por el relieve')
const west=Math.floor(col(center.x))+w*Math.round(row(center.z))
const east=west+1
// Cross the exact span centre between its two adjacent water nodes.
for(const [k,sign] of [[east,-1],[west,1]]){
  const node=new T.Vector3(x0+(k%w)*step,0,z0+Math.floor(k/w)*step)
  const local=bridge.worldToLocal(node)
  // Only the nearest node is necessarily within half a diagonal. The
  // other may be a full column away on the same nearest row.
  const limit=k===nearest(center)?step/Math.SQRT2:Math.hypot(step,step/2)
  assert.ok(local.z*sign>0 && local.length()<=limit,'Cruce del vano fuera de tolerancia')
}
const route=[anchor('San Simón'),{name:'Vano este',k:east},{name:'Vano oeste',k:west},
  anchor('Puente de Rande'),anchor('Vigo · Náutico'),anchor('Cangas'),anchor('Cíes · Rodas')]
for(const {k,name} of route)assert.ok(clear[k],'Punto de paso bloqueado '+name)
for(let i=1;i<route.length;i++){
  const a=route[i-1],b=route[i],steps=passage(a.k,b.k)
  assert.ok(steps>0,'Sin conexión entre '+a.name+' y '+b.name)
  if(i===2)assert.equal(steps,1,'El cruce debe ser directo')
  console.log(a.name+' → '+b.name,steps,'pasos de',step,'m')
}
console.log('Conectividad teórica del juego. Sin validar maniobras, tráfico, gálibo ni profundidades.')

// Independent of the graph above: steer a single hull continuously in Paseo.
// Nominal courses 221°–275°. A constant, simulated 12 kn from 345° keeps
// every leg outside the no-go zone, with the game's original heading and speed.
const pilot=createGuide()
const boat={...start(),x:departure.x,z:departure.z}
const input={...defaults(),...breeze}
const mobile=withTraffic.slice(portObstacles.length)
assert.equal(mobile.length,3,'El ferry debe circular en la travesía de control')
assert.equal(gates[0].x,center.x)
assert.equal(gates[0].z,center.z)
let ticks=0,travelled=0,nearby=[]
const local=new T.Vector3()
function spanPosition(){
  return bridge.worldToLocal(local.set(boat.x,0,boat.z))
}
assert.ok(spanPosition().z<0,'La salida debe quedar al este del puente')
let crossed=false
assert.equal(contact(boat,height,withTraffic),'','Contacto en la salida')
for(const goal of gates){
  const range=()=>Math.hypot(goal.x-boat.x,goal.z-boat.z)
  while(range()>5){
    assert.ok(ticks<3*3600*60,'Más de tres horas simuladas antes de '+goal.name)
    // Refresh only static candidates every second. At the 8 kn speed cap
    // the boat moves <4.2 m in that interval, plus <4 m of hull. Include
    // every mobile disc by reference and move it before each contact test.
    if(ticks%60===0){
      nearby=portObstacles.filter(o=>Math.abs(boat.x-o.x)<o.radius+16 &&
        Math.abs(boat.z-o.z)<o.radius+16).concat(mobile)
    }
    pilot.steer(boat,input)
    advance(boat,input,1/60)
    pilot.check(boat)
    ticks++
    assert.ok(boat.speed>=0 && boat.speed<=8*knot && Number.isFinite(boat.x+boat.z))
    travelled+=boat.speed/60
    ferry(boat.time,false)
    const reason=contact(boat,height,nearby)
    if(reason)assert.fail(reason+' hacia '+goal.name+' en '+boat.x+', '+boat.z+' a '+boat.time+' s')
    if(!crossed && spanPosition().z>=0){
      assert.ok(Math.abs(local.x)<20,'Paso fuera del centro del vano')
      crossed=true
    }
  }
  console.log(goal.name,'· distancia restante',range().toFixed(2),'m ·',boat.time.toFixed(1),'s simulados')
}
assert.ok(pilot.done,'El piloto no ha llegado al destino')
assert.ok(crossed,'No se atravesó el vano')
console.log('Pilotaje automático a 60 Hz ·',ticks,'pasos ·',(travelled/1852).toFixed(2),
  'millas ·',mobile.length,'discos móviles · sin contactos')
console.log('Ensayo de física del juego, sin jugador, renderizado, validación de gálibo ni batimetría.')
