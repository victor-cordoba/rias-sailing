import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three/webgpu'
import {beacons,shining} from '../src/beacons.ts'
import {lights} from '../src/carta.ts'
import {buildRande} from '../src/rande.ts'
import {dolphins,randeLights} from '../src/rande-balizas-site.ts'
import {nightLights} from '../src/night-lights.ts'
import {start} from '../src/sim.ts'

const close=(a,b,err=.003)=>assert.ok(Math.abs(a-b)<err,`${a} frente a ${b}`)
const codes=['05100','05105','05110','05115']
const marks=codes.map(code=>beacons.find(b=>b.code===code))

test('Los números de Rande conservan margen, color, carácter y altura en la carta',()=>{
  assert.deepEqual(marks,randeLights)
  assert.deepEqual(marks.map(b=>b.name),['Rande NW','Rande NE','Rande SW','Rande SE'])
  for(const [i,b] of marks.entries()){
    assert.equal(beacons.filter(l=>l.code===b.code).length,1)
    assert.equal(b.colour,i<2?'red':'green')
    assert.equal(b.focal,7)
    assert.equal(b.range,'5')
    assert.equal(lights.find(l=>l.code===b.code).text,i<2?'Q R 7m 5M':'Q G 7m 5M')
    for(const minute of [-1,0,10,140]){
      const t=minute*60
      close(shining(b.rhythm,t),0)
      close(shining(b.rhythm,t+.12),1)
      close(shining(b.rhythm,t+.3),0)
      close(shining(b.rhythm,t+.9),0)
      close(shining(b.rhythm,t+1.12),1)
    }
  }
})

test('Cada círculo de luz está centrado en el vidrio y no en el centro del hormigón',()=>{
  const obs=[],bridge=buildRande(new T.Scene(),obs).structure
  bridge.updateMatrixWorld(true)
  const detail=bridge.getObjectByName('Rande · defensas con escalas y ópticas')
  const {position:p,randeMark:f,normal}=detail.geometry.attributes
  assert.equal(p.count,f.count)
  const hits=marks.map(()=>new T.Box3())
  const point=new T.Vector3(),n=new T.Vector3()
  const feet=obs.filter(o=>o.hull)
  for(let i=0;i<p.count;i++){
    close(n.fromBufferAttribute(normal,i).length(),1)
    if(f.getZ(i)!==3)continue
    point.fromBufferAttribute(p,i).applyMatrix4(detail.matrixWorld)
    const radius=Math.hypot(.151,.063)
    const id=marks.findIndex(l=>Math.abs(Math.hypot(point.x-l.x,point.z-l.z)-radius)<.00004)
    assert.notEqual(id,-1)
    hits[id].expandByPoint(point)
  }
  for(const [i,b] of marks.entries()){
    assert.equal(hits[i].isEmpty(),false)
    const p=hits[i].getCenter(point)
    close(p.x,b.x)
    close(p.y,b.y)
    close(p.z,b.z)
    const {u,v}=dolphins[i]
    close(Math.hypot(b.x-feet[i].x,b.z-feet[i].z),Math.hypot(u,v))
    const roof=new T.Raycaster(new T.Vector3(b.x,10,b.z),new T.Vector3(0,-1,0))
    close(roof.intersectObject(detail)[0].point.y,7.17)
  }
})

test('Una sola defensa por posición al cambiar al detalle o usar prismáticos',()=>{
  const bridge=buildRande(new T.Scene(),[]).structure
  bridge.updateMatrixWorld(true)
  const eye=new T.PerspectiveCamera()
  const foot=bridge.getObjectByName('Rande · cimentaciones')
  for(const [d,zoom,near] of [[2200,1,false],[2200,6,true],[200,1,true],[720,1,false],[640,1,false],[590,1,true]]){
    eye.zoom=zoom
    eye.position.copy(bridge.position).z+=d
    eye.updateMatrixWorld()
    bridge.traverse(o=>{if(o.isLOD)o.update(eye)})
    assert.equal(foot.levels[0].object.visible,near)
    assert.equal(foot.levels[1].object.visible,!near)
    let calls=0,cost=0
    bridge.traverseVisible(m=>{
      if(!m.isMesh)return
      calls++
      cost+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3*(m.isInstancedMesh?m.count:1)
    })
    assert.ok(calls<=10)
    assert.ok(cost<(d===2200&&zoom===1?42000:62000),String(cost))
  }
})

test('Los cuatro halos usan los postes del modelo y el reloj de la partida',()=>{
  const scene=new T.Scene(),night=nightLights(scene,[],()=>0,[])
  const group=scene.getObjectByName('Luces de la noche')
  const {material}=group.children.at(-1)
  function buffer(node,size){
    let found
    node.traverse(n=>{if(n.value?.isInstancedBufferAttribute&&n.value.itemSize===size)found=n.value})
    return found
  }
  const xyz=buffer(material.positionNode,4),rgb=buffer(material.colorNode,3)
  const state=start('oceanis'),camera=new T.PerspectiveCamera(),boat=new T.Group()
  for(const [t,lit,water] of [[.12,true,0],[.12,true,1.2],[.55,false,0],[1.12,true,-1.2]]){
    night.update(true,camera,state,boat,t,water,0)
    for(const b of marks){
      const i=beacons.indexOf(b)
      close(xyz.getX(i),b.x)
      close(xyz.getZ(i),b.z)
      close(xyz.getY(i),7)
      close(xyz.getW(i),.4)
      const red=rgb.getX(i),green=rgb.getY(i)
      close(Math.max(red,green),lit?5:0)
      if(lit)assert.equal(red>green,b.colour==='red')
    }
  }
  night.update(false,camera,state,boat,.12,0,0)
  assert.equal(group.visible,false)
})

test('La junta queda en la cara del canal y las cuatro escalas acaban por encima del agua',()=>{
  const bridge=buildRande(new T.Scene(),[]).structure
  const {levels}=bridge.getObjectByName('Rande · cimentaciones')
  const {position:p,randeMark:tag,normal:n}=levels[0].object.geometry.attributes
  for(const {x,z} of dolphins){
    const sign=x<0?1:-1
    let face=0,bottom=Infinity,top=-Infinity
    for(let i=0;i<p.count;i++){
      const u=sign*(p.getX(i)-x),v=p.getZ(i)-z
      if(Math.abs(u)>8||Math.abs(v)>7)continue
      if(tag.getZ(i)<0){
        face++
        close(u,6.5)
        close(n.getX(i),sign)
        close(tag.getX(i),z)
        close(tag.getY(i),z+(z>0?-.74:.74)*sign)
      }
      if(tag.getZ(i)===2&&u<-6.55){
        bottom=Math.min(bottom,p.getY(i))
        top=Math.max(top,p.getY(i))
      }
    }
    assert.equal(face,6,'Dos triángulos de la cara principal')
    close(bottom,1.42)
    close(top,4.75)
  }
  // El árido, la pintura y el acero comparten el único mosaico del puente.
  const tiles=new Set()
  for(const {object} of levels){
    object.material.colorNode.traverse(node=>{if(node.value?.isDataTexture)tiles.add(node.value)})
  }
  assert.equal(tiles.size,1)
  assert.equal([...tiles][0].image.data.length,128*128*4)
})
