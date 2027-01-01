import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import test from 'node:test'
import {Box3,DoubleSide,Mesh,MeshBasicMaterial,Ray,Raycaster,Vector3} from 'three/webgpu'
import {coastField} from '../src/height-field.ts'
import {canopy,curtain} from '../src/monterreal-trace.ts'
import {buildBaionaLand} from '../src/baiona-land.ts'
import {wallGeometry} from '../src/monterreal-walls.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {height}=await coastField(await read('vigo'),await read('harbours')+' '+await read('baiona'))
const geometry=wallGeometry(height)
const {position,normal,uv,stoneBand}=geometry.attributes
const wall=new Mesh(geometry,new MeshBasicMaterial({side:DoubleSide}))
const point=i=>new Vector3().fromBufferAttribute(position,i)

test('Monterreal · apoyos, remates y garitas en una sola malla sin caras degeneradas',()=>{
  assert.ok(position.count/3<16000)
  assert.ok(Object.values(geometry.attributes).reduce((k,a)=>k+a.array.byteLength,0)<1750000)
  for(let i=0;i<position.count;i++){
    const norm=Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))
    assert.ok(Math.abs(norm-1)<.00001,'normal del vértice '+i)
  }
  assert.equal(stoneBand.count,position.count)
  assert.equal(stoneBand.normalized,true)
  assert.equal(stoneBand.itemSize,4)
})

test('Monterreal · todas las hiladas están a nivel y el albedo sigue continuo al partir cada paño',()=>{
  const corners=new Map()
  let continuous=0
  for(let i=0;i<position.count;i++){
    if(stoneBand.getX(i)!==1)continue
    // Only the two ends of the closing ring can share different stations.
    const p=point(i),key=p.toArray().join(',')
    const u=uv.getX(i)*3.5,v=uv.getY(i)*3.5
    assert.ok(Math.abs(v-p.y)<.00001)
    const last=corners.get(key)
    if(last===undefined)corners.set(key,u)
    else if(Math.abs(last-u)>1e-4)assert.ok(Math.max(last,u)===0&&Math.min(last,u)<-1000,key)
    else continuous++
  }
  assert.ok(corners.size>400&&continuous>800)
})

test('Monterreal · las dos garitas orientales conservan sus centros y tienen mirillas en profundidad',()=>{
  for(const corner of [15,17]){
    const [x,z,top]=curtain[corner]
    const face=y=>new Raycaster(new Vector3(x+5,top+y,z),new Vector3(-1,0,0),0,5).intersectObject(wall,false)[0]
    const body=face(.89),slot=face(.45),tip=face(3)
    assert.ok(body&&slot&&tip&&!face(3.1))
    assert.ok(body.point.x-x>.9&&body.point.x-x<1.04)
    assert.ok(Math.abs(slot.distance-body.distance-.34)<.003)
    assert.ok(stoneBand.getW(slot.face.a)<stoneBand.getW(body.face.a)*.1)
    assert.ok(tip.point.x-x<.08)
  }
})

test('Monterreal · en la terraza, la tapa sobresale 10 cm y las ménsulas 28 cm',()=>{
  for(const i of [12,13,14]){
    const [x,z,y]=curtain[i],[x1,z1,y1]=curtain[i+1]
    const dx=x1-x,dz=z1-z,span=Math.hypot(dx,dz)
    const inward=new Vector3(-dz/span,0,dx/span)
    function depth(t,h){
      const here=new Vector3(x+dx*t,y+(y1-y)*t+h,z+dz*t).addScaledVector(inward,-2)
      return new Raycaster(here,inward,0,3).intersectObject(wall,false)[0]?.distance
    }
    const face=depth(.5,-1)
    assert.ok(Math.abs(face-depth(.5,-.1)-.1)<.003)
    assert.equal(depth(.5,.4),undefined)
    // Una ventana de 1,5 m atraviesa al menos una ménsula y su hueco.
    const shelf=Array.from({length:16},(_,k)=>face-depth(.5+(k-7.5)*.1/span,-.7))
    assert.ok(Math.abs(Math.max(...shelf)-.28)<.003)
    assert.ok(Math.abs(Math.min(...shelf))<.003)
  }
})

test('Monterreal · el matorral ocupa el talud entre el camino y la piedra, sin duplicar árboles',()=>{
  const shrubs=[]
  buildBaionaLand((x,z)=>({put(colour,u,y,v,w,h,d,kind){
    if(kind==='tree'&&x> -10180&&x< -9780&&z>12940&&z<13220)shrubs.push({x,z,u,v,y,w,h,d})
  }}),height)
  assert.ok(shrubs.length>180&&shrubs.length<350)
  assert.ok(shrubs.some(({x,z})=>x> -9850&&z<13165))
  assert.ok(shrubs.some(({x,z})=>x< -10025&&z<13078))
  for(const {x,z,u,v,y,w,h,d} of shrubs){
    const base=height(x,z)
    assert.equal(Math.abs(u)+Math.abs(v),0)
    assert.ok(w===d&&w*.57<2.8&&base>1.2)
    // La zona opaca de ambas copas se prolonga hasta 0,38 h por debajo
    // del centro. Su eje debe cruzar el relieve y el follaje quedar bajo.
    assert.ok(y-.37*h<base&&y>base&&y+.42*h<base+2.5)
    assert.ok(!canopy.some(([a,b])=>(a-x)**2+(b-z)**2<6))
    for(let i=0;i<curtain.length;i++){
      const [a,b]=curtain[i],[c,d]=curtain[(i+1)%curtain.length]
      const dx=c-a,dz=d-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
      assert.ok(Math.hypot(x-a-t*dx,z-b-t*dz)>1+w*.57)
    }
  }
})

test('Monterreal · cada almena apoya en el centro y a ambos lados de la pendiente',()=>{
  const support=[],spots=[]
  const ray=new Ray(new Vector3(),new Vector3(0,-1,0)),hit=new Vector3()
  for(let i=0;i<normal.count;i+=3){
    if(Math.abs(normal.getY(i))<.65)continue
    const a=point(i),b=point(i+1),c=point(i+2)
    support.push({a,b,c,...new Box3().setFromPoints([a,b,c])})
    // Una tapa de 1,25 × 0,6 m aparece tras las cuatro caras verticales
    // de cada bloque, seis vértices por cara. Las torres también cuentan.
    if(i<24||Math.abs(a.distanceTo(b)-1.25)>.003||Math.abs(c.distanceTo(b)-.6)>.003)continue
    if(Math.abs(normal.getY(i))<.999||Math.abs(uv.getY(i+1)-uv.getY(i))>.0001)continue
    const left=a.clone().lerp(point(i+5),.5),right=b.clone().lerp(c,.5)
    const base=position.getY(i-24)
    if(a.y-base<.96||a.y-base>1.6)continue
    for(const t of [.045,.5,.955])spots.push({p:left.clone().lerp(right,t),base})
  }
  assert.ok(spots.length>2700)
  for(const {p,base} of spots){
    ray.origin.copy(p).setY(base+.8)
    const supported=support.some(({a,b,c,min,max})=>
      p.x>=min.x&&p.x<=max.x&&p.z>=min.z&&p.z<=max.z&&
      ray.intersectTriangle(a,b,c,false,hit)&&hit.y>=base-.002)
    assert.ok(supported,`Almena sin apoyo en ${p.x.toFixed(2)}, ${p.z.toFixed(2)}`)
  }
})
