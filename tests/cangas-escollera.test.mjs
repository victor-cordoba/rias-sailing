import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Matrix4,Scene,Vector3} from 'three/webgpu'
import {coastField} from '../src/height-field.ts'
import {buildPort} from '../src/port.ts'
import {abutment} from '../src/cangas-front.ts'
import {dikeCangas,cangasHead} from '../src/cangas.ts'
import {outcrop,fractureMap} from '../src/granite.ts'
import {landTile} from '../src/land-cover.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {height}=await coastField(await read('vigo'),await read('harbours'))
const scene=new Scene(),harbour=buildPort(scene,height)
const groups=[],remote=[]
scene.traverse(o=>{
  if(!o.isInstancedMesh||!['Puerto · rock','Puerto · rubble'].includes(o.name))return
  const {x,z}=o.boundingSphere.center
  if(Math.hypot(x+4544,z+1700)<500)groups.push(o)
  else remote.push(o)
})
const rock=groups.find(o=>o.name==='Puerto · rock'),chips=groups.find(o=>o.name==='Puerto · rubble')

test('Escollera · dos lotes de 32 triángulos por pieza, sin sustituir el granito de Cíes',()=>{
  assert.equal(groups.length,2)
  assert.equal(rock.material,chips.material)
  assert.equal(rock.count,1748)
  for(const mesh of groups){
    assert.equal(mesh.geometry.index.count,32*3)
    assert.equal(mesh.geometry.attributes.position.count,18)
    for(const attr of Object.values(mesh.geometry.attributes))assert.equal(attr.itemSize*attr.array.BYTES_PER_ELEMENT%4,0)
  }
  const original=outcrop().attributes.position.array
  assert.ok(remote.some(o=>o.boundingSphere.center.x< -13000))
  for(const other of remote){
    assert.notEqual(other.material,rock.material)
    assert.deepEqual(other.geometry.attributes.position.array,original)
  }
})

test('Escollera · el granito queda bajo el paseo y dentro del contorno de contacto',()=>{
  const matrix=new Matrix4(),p=new Vector3(),axis=new Vector3(),sum=new Vector3()
  const ends=dikeCangas.map(leg=>Math.ceil(leg.length/1.96)*6)
  const arms=ends[0]+ends[1]
  assert.equal(rock.count-arms,26)
  for(const mesh of groups){
    const pos=mesh.geometry.attributes.position
    // El talud seco de arranque tiene sus propias cotas y su prueba de apoyo.
    const count=mesh===rock?mesh.count:mesh.count-abutment(height).length
    for(let i=0;i<count;i++){
      mesh.getMatrixAt(i,matrix)
      if(mesh===rock&&i<arms)sum.add(axis.set(0,1,0).transformDirection(matrix))
      for(let j=0;j<pos.count;j++){
        p.fromBufferAttribute(pos,j).applyMatrix4(matrix)
        assert.ok(p.y<3.32)
        if(mesh===rock&&i>=arms){
          assert.ok(Math.abs(p.x-cangasHead.x)<2.99&&Math.abs(p.z-cangasHead.z)<2.99)
        }else{
          assert.ok(dikeCangas.some(({a,c,s,length})=>{
            const x=p.x-a.x,z=p.z-a.z,u=c*x+s*z
            return u>=-.001&&u<=length+.001&&Math.abs(c*z-s*x)<6.85
          }))
        }
      }
    }
  }
  assert.ok(Math.hypot(sum.x,sum.z)/arms<.05,'Vuelven a inclinarse todas hacia el mismo lado')
})

test('Escollera · la marea mueve la franja húmeda y mantiene fijos los bloques',()=>{
  const {material:m}=rock,levels=new Set(),tiles=new Set()
  for(const node of [m.colorNode,m.roughnessNode,m.normalNode]){
    node.traverse(n=>{
      if(n.isUniformNode&&n.value===0)levels.add(n)
      if(n.isTextureNode)tiles.add(n.value)
    })
  }
  assert.equal(tiles.size,2)
  assert.ok(tiles.has(landTile('roca'))&&tiles.has(fractureMap()))
  const before=groups.map(o=>o.instanceMatrix.array.slice())
  harbour.update(-40000,38000,false,1.2)
  assert.ok([...levels].some(n=>n.value===1.2))
  for(const [i,mesh] of groups.entries()){
    assert.equal(mesh.position.y,0)
    assert.deepEqual(mesh.instanceMatrix.array,before[i])
  }
})
