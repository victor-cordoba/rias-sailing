import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Matrix4,Mesh,PerspectiveCamera,Raycaster,Scene,Vector3} from 'three/webgpu'
import {alongDike,dikeCangas} from '../src/cangas.ts'
import {stairAccess} from '../src/cangas-escalera.ts'
import {coastField} from '../src/height-field.ts'
import {buildPort,portObstacles} from '../src/port.ts'
import {contact} from '../src/navigation.ts'
import {start} from '../src/sim.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {height}=await coastField(await read('vigo'),await read('harbours'))
const scene=new Scene(),harbour=buildPort(scene,height)
const stairs=scene.getObjectByName('Cangas · escalera de la dársena')
const mesh=stairs.levels[0].object,u=dikeCangas[1].length-stairAccess.fromEnd
const local=(x,y,z)=>stairs.localToWorld(new Vector3(x,y,z))
const close=(x,y)=>assert.ok(Math.abs(x-y)<.002,x+' frente a '+y)
scene.updateMatrixWorld(true)

// Solo las instancias que pueden tapar el paso. Las barras largas
// atraviesan el claro aunque su centro quede a muchos metros de él.
const neighbours=[],boxes=[],world=new Matrix4()
scene.traverse(o=>{
  if(!o.isInstancedMesh||!/^Puerto · (box|rock|rubble)$/.test(o.name))return
  for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,world)
    world.premultiply(o.matrixWorld)
    const p=stairs.worldToLocal(new Vector3().setFromMatrixPosition(world))
    const reach=world.getMaxScaleOnAxis()
    if(Math.hypot(p.x,p.z)>9+reach)continue
    const instance=new Mesh(o.geometry,o.material)
    instance.matrixWorld.copy(world)
    neighbours.push(instance)
    if(o.name==='Puerto · box')boxes.push(p)
  }
})

test('Escalera de Cangas · dieciséis huellas descubiertas y acceso libre desde el paseo',()=>{
  const ray=new Raycaster(),targets=[mesh,...neighbours]
  for(const x of [-.62,0,.62]){
    for(const y of [3.75,4.07,4.55]){
      ray.set(local(x,y,-.15),new Vector3(0,0,-1).applyQuaternion(stairs.quaternion))
      ray.far=3.18
      assert.equal(ray.intersectObjects(targets,false).length,0)
    }
    ray.far=20
    for(let i=0;i<16;i++){
      ray.set(local(x,6,-3.37-i*.22),new Vector3(0,-1,0))
      const first=ray.intersectObjects(targets,false)[0]
      assert.equal(first?.object===mesh,true,'Peldaño oculto '+(i+1))
      close(first.point.y,3.5-(i+1)*.2)
    }
  }
})

test('Escalera de Cangas · el acabado de la piedra se distingue del esmalte de la barandilla',()=>{
  const colour=mesh.geometry.getAttribute('color')
  let stone=0,paint=0
  for(let i=0;i<colour.count;i++){
    const r=colour.getX(i)
    if(r<.52)stone++
    if(r>.69)paint++
  }
  assert.equal(stone+paint,colour.count)
  assert.ok(stone>0&&paint>0)
  const m=mesh.material
  for(const node of [m.colorNode,m.roughnessNode,m.metalnessNode,m.normalNode]){
    let readsPaint=false
    node.traverse(n=>{if(n.isVertexColorNode)readsPaint=true})
    assert.ok(readsPaint)
  }
})

test('Escalera de Cangas · el poste, la base, el brazo, el cuerpo y el difusor quedan a un lado',()=>{
  const at=stairAccess.lampOffset
  const five=boxes.filter(p=>Math.abs(p.x-at)<.002&&p.z> -2.01&&p.z< -1&&p.y>3.6)
  assert.equal(five.length,5)
  for(const [y,z] of [[7.12,-2],[3.81,-2],[11.055,-1.63],[11.23,-1.07],[11.15,-1.07]]){
    assert.ok(five.some(p=>Math.abs(p.y-y)<.002&&Math.abs(p.z-z)<.002))
  }
  assert.ok(at>stairAccess.half+1)
})

test('Escalera de Cangas · el pie queda dentro del talud y la marea no levanta la obra',()=>{
  const pos=mesh.geometry.getAttribute('position')
  for(let i=0;i<pos.count;i++){
    const d=pos.getZ(i)
    assert.ok(d< -2.7&&d> -6.85)
  }
  // La planta del eje se adapta al dique ya trazado. El PNOA real
  // coloca el arranque unos ocho metros más hacia el exterior.
  const top=local(0,3.5,-2.82)
  assert.ok(Math.hypot(top.x+4353.59,top.z+1754.26)<8.3)
  const before=stairs.matrixWorld.clone()
  harbour.update(-40000,38000,false,1.2)
  scene.updateMatrixWorld(true)
  assert.deepEqual(stairs.matrixWorld,before)
  let wet=false
  mesh.material.roughnessNode.traverse(n=>{if(n.isUniformNode&&n.value===1.2)wet=true})
  assert.ok(wet)
  for(const key of ['ilca','oceanis']){
    const state=start(key)
    for(const d of [-2.82,-6.75])assert.equal(contact({...state,...alongDike(1,u,d)},height,portObstacles),'Colisión')
    assert.equal(contact({...state,...alongDike(1,u,-16),heading:0},height,portObstacles),'')
  }
})

test('Escalera de Cangas · una malla cercana y ningún dibujo desde la costa de Vigo',()=>{
  const g=mesh.geometry,camera=new PerspectiveCamera()
  let bytes=g.index.array.byteLength
  for(const attr of Object.values(g.attributes)){
    assert.equal(attr.itemSize*attr.array.BYTES_PER_ELEMENT%4,0)
    assert.ok(attr.array.every(Number.isFinite))
    bytes+=attr.array.byteLength
  }
  assert.ok(g.index.count/3<=680)
  assert.ok(bytes<=32*1024)
  for(const [d,visible] of [[30,true],[315,true],[1400,false],[800,true]]){
    camera.position.copy(stairs.position).add(new Vector3(d,2,0))
    camera.updateMatrixWorld(true)
    stairs.update(camera)
    assert.equal(mesh.visible,visible)
  }
})
