// Medida en CPU de obstrucción de hemisferio en una selección de puntos. Sin cámara de render.
import * as T from 'three/webgpu'
import {buildRande} from '../../src/rande.ts'
import {halfSpan} from '../../src/navigation.ts'
import {roadY} from '../../src/rande-traffic.ts'
import {shelterFit as fit} from '../../src/rande-luz-pilono.ts'
import assert from 'node:assert/strict'
const north=process.env.NORTE==='1',tower=north?-halfSpan:halfSpan
const scene=new T.Scene(),root=buildRande(scene,[]).structure
scene.updateMatrixWorld()
const tris=[]
const bridgeInverse=root.matrixWorld.clone().invert()
let totalTriangles=0
root.traverseVisible(node=>{
 if(!node.isMesh||node.instanceMatrix?.usage===T.DynamicDrawUsage)return
 const geometry=node.geometry,{position}=geometry.attributes
 const count=geometry.index?.count??position.count
 const local=new T.Matrix4().multiplyMatrices(bridgeInverse,node.matrixWorld)
 for(let k=0;k<(node.count??1);k++){
   const m=new T.Matrix4()
   if(node.isInstancedMesh)node.getMatrixAt(k,m)
   m.premultiply(local)
   for(let i=0;i<count;i+=3){
    totalTriangles++
    const point=j=>new T.Vector3().fromBufferAttribute(position,geometry.index?geometry.index.getX(i+j):i+j).applyMatrix4(m)
    const a=point(0),b=point(1),c=point(2)
    const min=a.clone().min(b).min(c),max=a.clone().max(b).max(c)
    if(max.y<2||min.x>tower+170||max.x<tower-170)continue
    tris.push({a,b,c,min,max,mid:min.clone().lerp(max,.5)})
   }
 }
})
function bounds(ts){
 const min=new T.Vector3(Infinity,Infinity,Infinity),max=new T.Vector3(-Infinity,-Infinity,-Infinity)
 for(const t of ts){min.min(t.min);max.max(t.max)}
 return new T.Box3(min,max)
}
// Dividir por el eje más largo permite descartar grupos enteros de triángulos.
function tree(ts){
 const box=bounds(ts)
 if(ts.length<=7)return {box,ts}
 const w=box.getSize(new T.Vector3())
 const axis=w.x>=w.y&&w.x>=w.z?'x':w.y>=w.z?'y':'z'
 ts.sort((a,b)=>a.mid[axis]-b.mid[axis])
 const middle=ts.length>>1
 return {box,low:tree(ts.slice(0,middle)),high:tree(ts.slice(middle))}
}
const geometry=tree(tris),point=new T.Vector3(),ray=new T.Ray()
function blocked(node){
 if(!ray.intersectsBox(node.box))return false
 if(node.ts){
  for(const {a,b,c} of node.ts)if(ray.intersectTriangle(a,b,c,false,point))return true
  return false
 }
 return blocked(node.low)||blocked(node.high)
}
const N=north?2048:4096
const normal=new T.Vector3(),up=new T.Vector3(),lateral=new T.Vector3()
// Hemisferio de coseno con espiral de ángulo áureo. Una dirección
// despejada hacia el agua recibe 0,32 veces el peso de una de cielo.
function probe(x,y,z,nx,ny,nz){
 ray.origin.set(tower+x,y,z)
 normal.set(nx,ny,nz)
 up.set(0,1,0)
 if(ny)up.set(0,0,1)
 lateral.crossVectors(up,normal)
 let hi=0,low=0,hitHi=0,hitLow=0
 for(let i=0;i<N;i++){
  const phi=i*Math.PI*(Math.sqrt(5)-1)
  const r=Math.sqrt((i+.5)/N)
  ray.direction.copy(normal).multiplyScalar(Math.sqrt(1-r*r)).addScaledVector(lateral,r*Math.cos(phi)).addScaledVector(up,r*Math.sin(phi))
  const hit=blocked(geometry)
  if(ray.direction.y>0){hi++;if(hit)hitHi++}
  else {low++;if(hit)hitLow++}
 }
 return {x,y,z,nx,ny,nz,lit:1-(hitHi+.32*hitLow)/(hi+.32*low)}
}
const heights=north?[5.0,5.5,6.3,7.5,8.6,11.9,16.3,19.8,23.7,27.4,31.3,34.2,36.4,37.7,38.8,39.6,40.4,41.8,43.3]:[4.95,5.2,5.8,6.5,8,11,15,20,25,30,34,36,38,39.4,39.85,40.2,42,43.9]
const rows={}
function column(key,x,z,nx,nz){rows[key]=heights.map(y=>probe(x,y,z,nx,0,nz))}
column('cara',north?-4.56:-4.54,north?12.15:11.3,-1,0)
column('caraEnfoque',-4.54,10.25,-1,0)
column('caraCostado',-4.54,13.5,-1,0)
column('exterior',north?-2.1:0,14.34,0,1)
column('interior',north?1.2:0,9.26,0,-1)
column('costadoOeste',0,-14.34,0,-1)
column('caraLado',-4.54,-11.3,-1,0)
column('caraRia',4.54,-11.3,1,0)
rows.dintel=(north?[-8,-6,-2.5,.8,3.7,6.7,8.4]:[-9,-7,-4,0,4,7,9]).flatMap(z=>(north?[40.4,41.5,42.7,43.2,44.4]:[40.1,41.1,42.2,43.6,44.6]).map(y=>probe(-4.04,y,z,-1,0,0)))
rows.abajo=(north?[-9.05,-8.25,-7.1,-5.9,-3.45,-1.8,-.7]:[0,1.5,4.0,6.5,8,8.7,9.1]).flatMap(z=>(north?[.25,1.3,3.44]:[-3.7,-1.85,0]).map(x=>probe(x,39.86,z,0,-1,0)))

console.log(north?'Domaio':'Redondela',tris.length,'triángulos cercanos de',totalTriangles)
function exposure(key,{x,y,z,nz}){
  if(key==='dintel')return 1-fit.beam[0]-(y-roadY+8.5)*fit.beam[1]
  if(key==='abajo'){
    const [base,cross,along,corner]=fit.underside
    return 1-base-z*z*cross+x*x*(along+z*z*corner)
  }
  const side=nz*Math.sign(z)
  const [base,...weights]=side>0?fit.outward:side<0?fit.inward:fit.front
  const loss=weights.reduce((v,w,i)=>v+w*Math.max(0,(y-fit.levels[i])*fit.rates[i])**2,base)
  return Math.max(fit.minimum,1-loss)
}

const rms=values=>Math.sqrt(values.reduce((sum,v)=>sum+v*v,0)/values.length)
const all=[],before=[]
for(const [key,points] of Object.entries(rows)){
  // Descartar puntos interiores, con todos los rayos cortados.
  const surface=points.filter(p=>p.lit>0)
  const errors=surface.map(p=>Math.abs(p.lit-exposure(key,p)))
  assert.ok(errors.length)
  before.push(...surface.map(p=>1-p.lit))
  all.push(...errors)
  console.log(key,errors.length,'RMSE',rms(errors).toFixed(4),'máximo',Math.max(...errors).toFixed(4))
  if(key==='abajo')assert.ok(Math.max(...errors)<.06,'Revisar las esquinas del travesaño')
}
console.log(all.length,'puntos',all.length*N,'rayos útiles, RMSE',rms(all).toFixed(4),'previo',rms(before).toFixed(4))
assert.ok(rms(all)<.04,'Revisar el abrigo del tablero')
