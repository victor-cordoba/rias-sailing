import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {buildDinghy} from '../src/dinghy.ts'
import {buildCruiser} from '../src/cruiser.ts'

const boats=[
  {name:'ILCA 7',build:buildDinghy,pivot:[0,.90,-1.22],length:4.23,beam:1.37,draft:.787},
  {name:'Oceanis 34.1',build:buildCruiser,pivot:[0,2.62,-1.10],length:9.96,beam:3.57,draft:2}
]

function assemble({build,pivot}){
  const boat=new T.Group(),helm=new T.Group(),boom=new T.Group()
  boat.add(helm,boom)
  boom.position.set(...pivot)
  const update=build(boat,helm,boom)
  update(0,0)
  boat.updateMatrixWorld(true)
  return {boat,helm,boom,update}
}

for(const model of boats){
  test(model.name+' · mallas, índices y escala de la embarcación',()=>{
    const {boat}=assemble(model)
    const box=new T.Box3()
    boat.traverse(obj=>{
      if(!obj.isMesh)return
      const geo=obj.geometry
      const {position,normal}=geo.attributes
      assert.ok(position.count>=3)
      assert.equal(normal.count,position.count)
      for(const attr of Object.values(geo.attributes)){
        assert.ok(attr.array.every(Number.isFinite),'atributo geométrico no finito')
      }
      if(geo.index){
        assert.ok(geo.index.count>=3)
        assert.equal(geo.index.count%3,0)
        assert.ok(geo.index.array.every(i=>Number.isInteger(i)&&i>=0&&i<position.count))
      }else assert.equal(position.count%3,0)
      // Bounds in boat coordinates. Sheet cylinders have their own instance transforms.
      if(!obj.isInstancedMesh){
        geo.computeBoundingBox()
        box.union(geo.boundingBox.clone().applyMatrix4(obj.matrixWorld))
      }
    })
    assert.ok(!box.isEmpty())
    const extent=box.getSize(new T.Vector3())
    assert.ok(extent.z>=model.length-.01&&extent.z<model.length+1.5)
    assert.ok(Math.abs(extent.x-model.beam)<.12)
    assert.ok(Math.abs(box.min.y+model.draft)<.025)
  })

  test(model.name+' · gobierno y escota responden a mandos independientes',()=>{
    const {boat,helm,boom,update}=assemble(model)
    const sheet=[]
    boat.traverse(obj=>{
      if(obj.isInstancedMesh&&obj.instanceMatrix.usage===T.DynamicDrawUsage)sheet.push(obj)
    })
    assert.ok(sheet.length>0)
    function rig(heading,load){
      const matrices=[]
      boom.rotation.y=heading
      update(0,load)
      for(const rope of sheet){
        assert.ok(rope.count>0)
        for(let i=0;i<rope.count;i++){
          const m=new T.Matrix4()
          rope.getMatrixAt(i,m)
          assert.ok(m.elements.every(Number.isFinite))
          assert.ok(Math.abs(m.determinant())>0,'tramo de cabo colapsado')
          matrices.push(...m.elements)
        }
      }
      return matrices
    }
    const slack=rig(.53,0)
    const taut=rig(.53,1)
    assert.notDeepEqual(taut,slack)
    assert.notDeepEqual(rig(-.53,1),taut)
    assert.deepEqual(rig(.53,0),slack)
    function steering(input){
      update(input,.5)
      helm.updateMatrixWorld(true)
      const pose=[]
      helm.traverse(obj=>{
        if(obj.isMesh)pose.push(...obj.matrixWorld.elements)
      })
      assert.ok(pose.length&&pose.every(Number.isFinite))
      return pose
    }
    const center=steering(0)
    assert.notDeepEqual(steering(-1),steering(1))
    assert.deepEqual(steering(0),center)
  })
}

test('ILCA · la orza sube por su caja sin invadir la botavara',()=>{
  const {boat,update}=assemble(boats[0])
  const board=boat.getObjectByName('Orza')
  for(const down of [1,.5,0,1]){
    update(0,0,down)
    const box=new T.Box3().setFromObject(board)
    assert.ok(Math.abs(box.min.y+.787-.44*(1-down))<.001)
    assert.ok(box.max.y<.84)
  }
})

test('Oceanis · las seis drizas llegan desde sus poleas altas hasta la base del mástil',()=>{
  const {boat}=assemble(boats[1])
  const p=boat.getObjectByName('Cabos de labor').geometry.getAttribute('position')
  for(const side of [-1,1])for(let i=0;i<3;i++){
    for(const [x,y,z] of [[side*.092,13.7-i*.49,-1.1+i*.017],[side*.125,1.804,-1.1+i*.066]]){
      let closest=Infinity
      for(let index=0;index<p.count;index++){
        closest=Math.min(closest,Math.hypot(p.getX(index)-x,p.getY(index)-y,p.getZ(index)-z))
      }
      assert.ok(closest<.012,'driza interrumpida a '+y+' m')
    }
  }
})

import {hullGeometry} from '../src/hull.ts'
import {gripTexture} from '../src/deck-grip.ts'

test('Antideslizante de los tres veleros · contorno separado del gelcoat y relieve compartido',()=>{
  const map=gripTexture()
  assert.equal(gripTexture(),map)
  assert.equal(map.wrapS,T.RepeatWrapping)
  assert.equal(map.wrapT,T.RepeatWrapping)
  assert.equal(map.minFilter,T.LinearMipmapLinearFilter)
  assert.equal(map.generateMipmaps,true)
  assert.equal(map.colorSpace,T.NoColorSpace)
  const pixels=map.image.data
  let mean=0
  for(let k=0;k<pixels.length;k+=4){
    mean+=pixels[k]-128
    const next=(k+8*map.image.width*4)%pixels.length
    assert.equal(pixels[k+2],pixels[next+2])
  }
  assert.ok(Math.abs(mean)<100)
  const fixed=[hullGeometry(),...boats.map(model=>assemble(model).boat.children.find(m=>m.geometry?.hasAttribute('deckGrip')).geometry)]
  for(const geometry of fixed){
    const {deckGrip,position}=geometry.attributes
    assert.equal(deckGrip.count,position.count)
    let smooth=0,rough=0
    for(let i=0;i<deckGrip.count;i++){
      if(!deckGrip.getX(i)){smooth++;continue}
      assert.equal(deckGrip.getX(i),1)
      assert.ok(position.getY(i)>0)
      rough++
    }
    assert.ok(rough>=100&&smooth>rough)
  }
})

import {grainTexture} from '../src/teak.ts'

test('Oceanis · 30 tablas con veta longitudinal, juntas y extremos en metros',()=>{
  const {boat}=assemble(boats[1])
  const batches=boat.children.filter(m=>m.geometry?.hasAttribute('plank'))
  assert.equal(batches.length,1)
  const {plank,position,normal}=batches[0].geometry.attributes
  assert.equal(plank.count,position.count)
  const boards=[]
  let count=0
  for(let i=0;i<plank.count;i++){
    if(!plank.getW(i)){
      assert.equal(plank.getZ(i),0)
      continue
    }
    assert.equal(normal.getY(i),1)
    const x=plank.getX(i),z=plank.getY(i)
    assert.equal(Math.abs(x),plank.getZ(i))
    assert.equal(Math.abs(z),plank.getW(i))
    assert.ok(Math.abs(x)>.03&&Math.abs(x)<.045&&Math.abs(z)>.32)
    const centre=new T.Vector3(position.getX(i)-x,position.getY(i),position.getZ(i)-z)
    if(!boards.some(p=>p.distanceTo(centre)<.00001))boards.push(centre)
    count++
  }
  assert.equal(boards.length,30)
  assert.equal(count,30*4)
  const map=grainTexture(),{width,height,data}=map.image
  assert.equal(map,grainTexture())
  assert.ok(map.generateMipmaps&&map.wrapT===T.RepeatWrapping&&map.wrapS===T.RepeatWrapping)
  let across=0,along=0
  for(let i=0;i<data.length;i+=4){
    across+=Math.abs(data[i]-data[(i+4)%data.length])
    along+=Math.abs(data[i]-data[(i+4*width)%data.length])
  }
  assert.equal(data.length,width*height*4)
  assert.ok(across>along*2&&along>0)
})
