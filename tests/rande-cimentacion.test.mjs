import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three/webgpu'
import {start} from '../src/sim.ts'
import {contact,nearbyObstacles,rande} from '../src/navigation.ts'
import {outline} from '../src/hull-contact.ts'
import {buildRande} from '../src/rande.ts'

function setup(){
  const scene=new T.Scene(),all=[],bridge=buildRande(scene,all).structure
  scene.updateMatrixWorld()
  const defences=all.filter(body=>body.hull)
  const mesh=bridge.getObjectByName('Rande · duques de alba')
  const query=nearbyObstacles(all,all.length)
  const at=(x,z,y=0)=>bridge.localToWorld(new T.Vector3(x,y,z))
  const trace=(origin,direction)=>new T.Raycaster(origin,direction).intersectObject(mesh)[0]
  return {bridge,mesh,all,defences,query,at,trace}
}

test('PNOA · los cuatro centros quedan a ambos lados de la calzada, sin clonar distancias',()=>{
  const {mesh,bridge,defences,trace}=setup()
  assert.equal(defences.length,4)
  const surveyed=[[5534.48,-5115.85],[5620.16,-5109.67],[5498.68,-4732.44],[5583.85,-4723.92]]
  for(const [i,[x,z]] of surveyed.entries()){
    const obstacle=defences[i]
    assert.ok(Math.hypot(obstacle.x-x,obstacle.z-z)<.03)
    const roof=trace(new T.Vector3(x,10,z),new T.Vector3(0,-1,0))
    assert.ok(Math.abs(roof.point.y-4.1)<.002)
    assert.equal(obstacle.top,4.1)
    assert.ok(obstacle.hull.dz*(rande.z-z)>0,'El frente mira al vano')
  }
  assert.equal(mesh.parent.isLOD,true)
  assert.equal(mesh.parent.parent,bridge)
  assert.equal(mesh.material,bridge.getObjectByName('Rande · hormigón de las pilas').material)
  const {normal,position,color}=mesh.geometry.attributes
  assert.ok(position.count/3<=352)
  assert.equal(color.count,position.count)
  for(let i=0;i<normal.count;i++)assert.ok(Math.abs(new T.Vector3().fromBufferAttribute(normal,i).length()-1)<1e-6)
})

test('Las ocho caras y los chaflanes dibujan el mismo borde que detiene al casco en ambas mareas',()=>{
  const {defences,trace}=setup()
  for(const {hull} of defences){
    const ring=outline(hull)
    assert.equal(ring.length,16)
    for(let i=0;i<ring.length;i+=2){
      const j=(i+2)%ring.length
      for(const level of [-1.8,1.8]){
        const mid=new T.Vector3((ring[i]+ring[j])/2,level,(ring[i+1]+ring[j+1])/2)
        const toward=new T.Vector3(hull.x,level,hull.z).sub(mid).normalize()
        const hit=trace(mid.clone().addScaledVector(toward,-2),toward)
        assert.ok(hit&&Math.abs(hit.distance-2)<.025,'Cara ausente o distinta del contorno')
      }
    }
    const along=new T.Vector3(hull.dx,0,hull.dz)
    const fromSea=new T.Vector3(hull.x,-5,hull.z).addScaledVector(along,14)
    const tube=trace(fromSea,along.negate())
    assert.ok(Math.abs(tube.distance-10.5)<.002)
  }
})

test('Contacto en la cabeza de cada defensa y paso libre en las dos bandas del pilono',()=>{
  const {defences,at,query}=setup()
  const boats=['ilca','j80','cat16','oceanis'].map(id=>start(id))
  const water=()=>0
  for(const boat of boats)for(const heading of [5.32,95.32,185.32,275.32]){
    const reason=p=>contact({...boat,x:p.x,z:p.z,heading},water,query(p))
    for(const d of defences)assert.equal(reason(d),'Colisión')
    for(const x of [-200,200])for(const z of [-28,27])assert.equal(reason(at(x,z)),'')
    for(const x of [-140,0,154])for(let z=-65;z<=65;z+=5)assert.equal(reason(at(x,z)),'')
  }
})
