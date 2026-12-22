import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Scene,Matrix4,Box3} from 'three/webgpu'
import {coastField} from '../src/height-field.ts'
import {buildPort,portObstacles} from '../src/port.ts'
import {masonry,shutter,quayPad} from '../src/quay-finish.ts'
import {cangasSlopes,shed,marketPoint} from '../src/cangas.ts'
import {stands} from '../src/woodlots.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {height}=await coastField(await read('vigo'),await read('harbours'))

test('Cantil · juntas, desagües y sombra del portón sobreviven a la reducción',()=>{
  const stone=masonry(),pad=quayPad().map,door=shutter().map
  assert.deepEqual(stone.image.data,masonry().image.data)
  const pixel=(map,x,y)=>map.image.data[4*(map.image.width*y+x)]
  let joint=0,block=0
  for(let x=0;x<384;x++){
    joint+=pixel(stone,x,48)
    block+=pixel(stone,x,56)
  }
  assert.ok(joint<block*.65)
  assert.ok(pixel(door,64,127)<pixel(door,64,66)*.6)
  assert.ok(pixel(pad,0,64)<pixel(pad,15,64)*.6)
  assert.ok([stone,pad,door].every(map=>map.generateMipmaps))
})

function checkDistricts(batches){
  // Check the meshes received by Three, independently of the terrain
  // samples used to choose them. The 3.05 m district floors exclude the
  // separate front rows of Vigo and the 3.17 m promenade at Cangas.
  const feet=new Map(),matrix=new Matrix4()
  for(const mesh of batches('ashlar'))for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,matrix)
    const m=matrix.elements
    feet.set(m[12]+','+m[14],m[13]-m[5]*.5)
  }
  let districts=0,supported=0
  for(const kind of ['house','facade','gallery'])for(const mesh of batches(kind)){
    const grid=mesh.geometry.getAttribute('frontage')
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix)
      const m=matrix.elements
      if(Math.abs(m[5]-3.05*grid.getY(i))>.001)continue
      districts++
      const foot=feet.get(m[12]+','+m[14])
      if(foot!==undefined)supported++
      const bottom=foot??m[13]-m[5]*.5
      for(let j=0;j<=12;j++)for(let k=0;k<=12;k++){
        const u=j/12-.5,v=k/12-.5
        const ground=height(m[12]+u*m[0]+v*m[8],m[14]+u*m[2]+v*m[10])
        assert.ok(ground>1.2&&ground>=bottom-.01&&ground<m[13]+m[5]*.5-2.1)
      }
    }
  }
  assert.ok(districts>2000&&supported>350)
}

test('Vigo y Cangas · la marea cambia el material sin mover defensas ni contactos',()=>{
  const scene=new Scene()
  const harbour=buildPort(scene,height)
  const contacts=structuredClone(portObstacles)
  const batches=kind=>scene.getObjectsByProperty('name','Puerto · '+kind)
  const walls=batches('wall'),pads=batches('pad')
  checkDistricts(batches)
  assert.equal(walls.length,2)
  assert.ok(walls[0].material===walls[1].material)
  const stone=walls[0].material,levels=new Set()
  stone.roughnessNode.traverse(n=>{
    if(n.isUniformNode&&typeof n.value==='number')levels.add(n)
  })
  const fixed=[...walls,...pads,...batches('shutter')]
  assert.ok(fixed.length<=5&&fixed.reduce((sum,m)=>sum+m.count,0)<300)
  const matrices=fixed.map(m=>m.instanceMatrix.array.slice())
  for(const level of [0,.44,1.2,0]){
    harbour.update(-4540,-1370,true,level)
    assert.deepEqual([...levels].map(n=>n.value),[level])
    fixed.forEach((m,i)=>{
      assert.equal(m.position.y,0)
      assert.deepEqual(m.instanceMatrix.array,matrices[i])
    })
  }
  assert.deepEqual(portObstacles,contacts)

  const roofs=batches('gable').find(m=>m.boundingSphere.center.x< -4000)
  assert.equal(roofs.count,2)
  roofs.geometry.computeBoundingBox()
  const matrix=new Matrix4()
  for(const [i,centre] of [shed.rear,shed.centre].entries()){
    roofs.getMatrixAt(i,matrix)
    const b=new Box3().copy(roofs.geometry.boundingBox).applyMatrix4(matrix)
    const p=marketPoint(centre,0)
    assert.ok(Math.abs(b.min.y-shed.eaves)<.001&&Math.abs(b.max.y-shed.ridge)<.001)
    assert.ok(Math.abs(matrix.elements[12]-p.x)<.001&&Math.abs(matrix.elements[14]-p.z)<.001)
  }
})

test('Cangas y Rodeira · las dos franjas de arbolado caben en una única tesela',()=>{
  for(const rect of cangasSlopes){
    const trees=stands(rect,false,height,()=>0x323e31)
    assert.ok(trees.length>300&&trees.length<2000)
    for(const {x,z,y} of trees){
      assert.equal(Math.floor((x+22016)/4096),4)
      assert.equal(Math.floor((z+14848)/4096),2)
      assert.equal(y,height(x,z))
    }
  }
})
