import assert from 'node:assert/strict'
import test from 'node:test'
import {readFile} from 'node:fs/promises'
import {PerspectiveCamera,Raycaster,Scene,Vector3} from 'three/webgpu'
import {alongDike,cangasHead,dikeCangas} from '../src/cangas.ts'
import {espaldon} from '../src/cangas-espaldon.ts'
import {dikeQuay,stores} from '../src/cangas-quay.ts'
import {coastField} from '../src/height-field.ts'
import {landTile} from '../src/land-cover.ts'
import {contact,nearbyObstacles} from '../src/navigation.ts'
import {buildPort,portObstacles} from '../src/port.ts'
import {start} from '../src/sim.ts'

const base=dikeQuay.top+.08,span=stores.pitch*stores.count
const close=(a,b)=>assert.ok(Math.abs(a-b)<.001,a+' frente a '+b)

test('Cangas · los extremos del espaldón siguen las trece casetas y la coronación',()=>{
  const lod=espaldon(stores,base)
  const {geometry:g,material}=lod.levels[0].object
  g.computeBoundingBox()
  const {min,max}=g.boundingBox
  close(min.y,0)
  close(max.y,stores.eaves+1.1)
  for(const x of [min.x,max.x]){
    close(Math.abs(x),span/2)
    const end=alongDike(0,stores.from+x+span/2,stores.depth/2+.30)
    const edge=lod.localToWorld(new Vector3(x,0,0))
    close(edge.x,end.x)
    close(edge.z,end.z)
    close(edge.y,base)
  }
  // Ni la albardilla ni el zócalo rebasan la protección de la escollera.
  assert.ok(stores.depth/2+.30+max.z<4.65)
  assert.ok(g.index.count/3<=1000)
  const bytes=Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,g.index.array.byteLength)
  assert.ok(bytes<=64*1024)
  for(const attr of Object.values(g.attributes))assert.equal(attr.itemSize*attr.array.BYTES_PER_ELEMENT%4,0)
  for(let i=0;i<g.attributes.color.count;i++)assert.equal(g.attributes.color.getW(i),1)
  const textures=new Set()
  for(const node of [material.colorNode,material.normalNode,material.roughnessNode]){
    node.traverse(n=>{if(n.isTextureNode)textures.add(n.value)})
  }
  assert.equal(textures.size,1)
  assert.ok(textures.has(landTile('roca')))
})

test('Cangas · los doce encuentros no dejan ver el cielo entre los paños',()=>{
  const mesh=espaldon(stores,base).levels[0].object
  const ray=new Raycaster()
  for(let i=1;i<stores.count;i++){
    const x=i*stores.pitch-span/2
    for(const y of [.05,.41,.9,2.3,3.94,4.54,4.91,4.987]){
      for(const dx of [-.03,-.0001,0,.0001,.03]){
        ray.set(new Vector3(x+dx,y,1),new Vector3(0,0,-1))
        const hit=ray.intersectObject(mesh,false)[0]
        assert.ok(hit,'Junta '+i+' a '+y+' m')
        assert.ok(hit.point.z>-.10&&hit.point.z<.11)
      }
    }
  }
})

test('Cangas · las juntas se retiran a distancia y vuelven con los prismáticos',()=>{
  const lod=espaldon(stores,base),camera=new PerspectiveCamera()
  lod.updateMatrixWorld()
  for(const [range,zoom,shown] of [[170,1,true],[850,1,false],[750,1,false],[690,1,true],[750,1,true],[1600,1,false],[1600,3,true]]){
    camera.position.copy(lod.position).add(new Vector3(0,0,range))
    camera.zoom=zoom
    camera.updateMatrixWorld()
    lod.update(camera)
    assert.equal(lod.levels[0].object.visible,shown)
    assert.equal(lod.levels[1].object.children.length,0)
  }
})

test('Cangas · siguen libres ambos tramos por fuera y protegido el morro',async()=>{
  const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
  const {height}=await coastField(await read('vigo'),await read('harbours'))
  const scene=new Scene(),harbour=buildPort(scene,height)
  const wall=scene.getObjectByName('Cangas · espaldón')
  assert.ok(wall?.isLOD)
  const fixed=wall.position.clone(),state=start('oceanis')
  harbour.update(-40000,38000,false,1.2)
  assert.deepEqual(wall.position,fixed)
  const local=nearbyObstacles(portObstacles,portObstacles.length)
  let positions=0
  for(const [i,leg] of dikeCangas.entries()){
    // Los primeros 53 m del tramo sur empalman con tierra.
    for(let u=i?2:66;u<leg.length-2;u+=.5){
      const foot=alongDike(i,u,5),sea=alongDike(i,u,16)
      assert.equal(height(foot.x,foot.z),0)
      assert.equal(contact({...state,...foot},height,local(foot)),'Colisión')
      assert.equal(contact({...state,...sea,heading:0},height,local(sea)),'')
      positions++
    }
  }
  assert.equal(positions,981)
  assert.equal(contact({...state,...cangasHead},height,local(cangasHead)),'Colisión')
})
