import assert from 'node:assert/strict'
import test from 'node:test'
import {readFile} from 'node:fs/promises'
import {Group,PerspectiveCamera,Raycaster,Scene,Vector3} from 'three/webgpu'
import {beacons,shining} from '../src/beacons.ts'
import {lights} from '../src/carta.ts'
import {alongDike,cangasHead,dikeCangas} from '../src/cangas.ts'
import {towerCangas} from '../src/cangas-baliza.ts'
import {landingY,lanternAccess,lightCangas} from '../src/cangas-baliza-site.ts'
import {coastField} from '../src/height-field.ts'
import {nightLights} from '../src/night-lights.ts'
import {contact} from '../src/navigation.ts'
import {buildPort,portObstacles} from '../src/port.ts'
import {start} from '../src/sim.ts'

const signal=beacons.find(b=>b.code==='04840')
const close=(a,b)=>assert.ok(Math.abs(a-b)<.001,a+' frente a '+b)

test('Cangas · el extremo conserva su destello rojo de cinco segundos y la carta sin altura oficial',()=>{
  assert.equal(beacons.filter(b=>b.code==='04840').length,1)
  assert.deepEqual([signal.x,signal.z,signal.colour,signal.range],[-4318,-1801.3,'red','5'])
  assert.equal(signal.focal,undefined)
  assert.deepEqual(lights.find(b=>b.code==='04840'),{
    name:'Morro de Cangas',x:signal.x,z:signal.z,colour:'red',code:'04840',text:'Fl R 5s 5M'
  })
  for(const start of [0,5,370]){
    assert.equal(shining(signal.rhythm,start+.25),1)
    for(const t of [.75,1.8,3.2,4.9])assert.equal(shining(signal.rhythm,start+t),0)
  }
})

test('Cangas · el centro del destello permanece dentro de la óptica al cambiar el detalle',()=>{
  const lod=towerCangas(),ray=new Raycaster()
  lod.updateMatrixWorld(true)
  let bytes=0
  for(const {object:mesh} of lod.levels.slice(0,2)){
    const g=mesh.geometry
    for(const attr of Object.values(g.attributes))assert.equal(attr.itemSize*attr.array.BYTES_PER_ELEMENT%4,0)
    for(let i=0;i<g.attributes.color.count;i++)assert.equal(g.attributes.color.getW(i),1)
    bytes+=Object.values(g.attributes).reduce((sum,attr)=>sum+attr.array.byteLength,g.index.array.byteLength)
    for(const v of [[0,0,1],[1,0,0],[-1,0,0],[0,0,-1]]){
      const direction=new Vector3(...v)
      ray.set(new Vector3(signal.x,signal.y,signal.z).add(direction),direction.negate())
      const hit=ray.intersectObject(mesh,false)[0]
      assert.ok(hit&&hit.distance>.79&&hit.distance<.87)
      const i=hit.face.a
      assert.ok(g.attributes.color.getX(i)>.6&&g.attributes.color.getY(i)<.1)
      assert.ok(g.attributes.acabado.getX(i)<.18)
    }
  }
  assert.ok(bytes<=56*1024)
  const camera=new PerspectiveCamera()
  for(const [range,index] of [[80,0],[600,1],[3500,2],[200,0]]){
    camera.position.copy(lod.position).add(new Vector3(0,0,range))
    camera.updateMatrixWorld()
    lod.update(camera)
    assert.equal(lod.getCurrentLevel(),index)
  }
})

test('Cangas · la luz de la escena se enciende en la lente y queda apagada entre destellos',()=>{
  const scene=new Scene(),lamps=nightLights(scene,[],()=>0,[])
  const g=scene.getObjectByName('Luces de la noche'),index=beacons.indexOf(signal)
  const {material}=g.children.at(-1)
  function buffer(node,size){
    let found
    node.traverse(n=>{if(n.value?.isInstancedBufferAttribute&&n.value.itemSize===size)found=n.value})
    return found
  }
  const xyz=buffer(material.positionNode,4),rgb=buffer(material.colorNode,3)
  const camera=new PerspectiveCamera(),state=start('oceanis'),boat=new Group()
  for(const [on,t,flash] of [[true,.25,true],[true,.75,false],[true,5.25,true],[false,6,false]]){
    lamps.update(on,camera,state,boat,t,.44,0)
    assert.equal(g.visible,on)
    if(!on)continue
    close(xyz.getX(index),lightCangas.x)
    close(xyz.getY(index),lightCangas.y)
    close(xyz.getZ(index),lightCangas.z)
    close(xyz.getW(index)*3.2,1.6)
    for(let i=0;i<beacons.length;i++)if(i!==index)close(xyz.getW(i),['04760','04761'].includes(beacons[i].code)?.68:beacons[i].quick ? .4 : 2.4)
    assert.equal(rgb.getX(index),flash?5:0)
    if(flash)assert.ok(rgb.getX(index)>10*rgb.getY(index))
  }
})

test('Cangas · acceso a nivel del paseo dentro de la escollera, sin perder contactos del morro',async()=>{
  const {across,fromEnd,outer}=lanternAccess
  const u=dikeCangas[1].length-fromEnd,p=alongDike(1,u,across)
  close(p.x,signal.x)
  close(p.z,signal.z)
  assert.ok(across+outer<4.65+4.4/2)
  const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
  const {height}=await coastField(await read('vigo'),await read('harbours'))
  const scene=new Scene()
  buildPort(scene,height)
  const tower=scene.getObjectByName('Cangas · baliza 04840')
  assert.ok(tower?.isLOD)
  close(tower.position.y,landingY)
  const boxes=[]
  scene.traverse(o=>{if(o.isInstancedMesh&&o.name==='Puerto · box')boxes.push(o)})
  scene.updateMatrixWorld(true)
  const ray=new Raycaster(),local=(x,y,z)=>tower.localToWorld(new Vector3(x,y,z))
  ray.set(local(.7,2,-1),new Vector3(0,-1,0))
  close(ray.intersectObjects(boxes,false)[0].point.y,landingY)
  // A través de la antigua barra superior, desde el paseo hacia la torre.
  ray.set(local(.7,1.05,-4),new Vector3(0,0,1).applyQuaternion(tower.quaternion))
  ray.far=2
  assert.equal(ray.intersectObjects(boxes,false).length,0)
  for(const boat of ['ilca','oceanis']){
    const state=start(boat)
    for(const point of [cangasHead,p])assert.equal(contact({...state,...point},height,portObstacles),'Colisión')
    assert.equal(contact({...state,...alongDike(1,u,16),heading:0},height,portObstacles),'')
  }
})
