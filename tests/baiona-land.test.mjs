import {paseoEdge,paseoWalk} from '../src/paseo-site.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Scene} from 'three/webgpu'
import {coastField} from '../src/height-field.ts'
import {monteferro,baionaWoods,buildBaionaLand} from '../src/baiona-land.ts'
import {monterrealSand} from '../src/monterreal.ts'
import {stands} from '../src/woodlots.ts'
import {starts} from '../src/navigation.ts'
import {landmarks,sightline,behindLand} from '../src/landmarks.ts'
import {buildPort,portObstacles} from '../src/port.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {height}=await coastField(await read('vigo'),await read('harbours')+' '+await read('cies')+' '+await read('alcabre')+' '+await read('baiona'))

test('Prismáticos · la cima se ve desde la salida de Monteferro',()=>{
  const eye={...starts.find(p=>p.name==='Monteferro'),y:2.1}
  const target=landmarks.find(p=>p.name==='Monteferro')
  assert.equal(height(target.x,target.z),target.y)
  assert.ok(Math.abs(sightline(eye,target).bearing-13.38)<.1)
  assert.equal(behindLand(eye,target,height),false)
})

test('Monteferro · el arbolado sigue la malla y deja claros los píxeles de roca clara',()=>{
  const lots=stands(monteferro,false,height,()=>0x324831)
  assert.ok(lots.length>1000&&lots.length<3500)
  assert.ok(lots.some(p=>p.y>135))
  assert.ok(lots.some(p=>p.z>10500))
  for(const {x,y,z} of lots)assert.ok(y===height(x,z)&&y>7)
  for(const bounds of baionaWoods)assert.deepEqual(stands(bounds,false,height,()=>0xdacdb8),[])
})

const paseoWalkway=(x,z)=>{const d=paseoEdge(x,z,paseoWalk).inland;return z>13600&&d>4&&d<16.4}

test('Baiona · el matorral queda en seco a +1,20 m',()=>{
  let scrub=0,total=0
  buildBaionaLand((x,z,angle)=>{
    const c=Math.cos(angle),s=Math.sin(angle)
    return {put(colour,u,y,v,w,h,d,kind){
      total++
      const px=x+c*u+s*v,pz=z-s*u+c*v
      assert.ok([px,y,pz,colour,w,h,d].every(Number.isFinite)&&w>0&&d>0&&h>0)
      // The walk of Baiona is built over the edge, on its own paving.
      if(paseoWalkway(px,pz))return
      const ground=height(px,pz)
      assert.ok(ground>1.2)
      if(kind==='rock'||kind==='tree'){
        assert.equal(monterrealSand(px,pz,ground),0)
        for(let j=0;j<24;j++){
          const a=j*Math.PI/12
          assert.ok(height(px+.6*w*Math.cos(a),pz+.6*w*Math.sin(a))>1.2)
        }
        if(kind==='tree'&&pz<11000)scrub++
        assert.notEqual(kind,'rock')
      }
    }}
  },height)
  // The bare rock comes from the scans, checked in coast-rocks.test.mjs.
  assert.ok(scrub>100&&total<4000)
})

test('Puerto · carga diferida al sur sin alterar colisiones ni dibujos en Vigo',()=>{
  const scene=new Scene()
  const harbour=buildPort(scene,height)
  const meshes=()=>{
    const list=[]
    scene.traverse(m=>{if(m.isInstancedMesh)list.push(m)})
    return list
  }
  const initial=new Set(meshes()),contacts=structuredClone(portObstacles)
  const originals=[...initial].filter(m=>m.geometry.hasAttribute('frontage'))
  // The rows modelled by hand keep their own grids of windows.
  assert.ok(originals.length>=3,String(originals.length))
  assert.equal(new Set(originals.map(m=>m.geometry)).size,originals.length)
  harbour.update(150,-60,false)
  assert.equal(new Set(originals.map(m=>m.material)).size,3)
  const layouts=originals.map(m=>{
    const grid=m.geometry.getAttribute('frontage')
    assert.ok(grid.isInstancedBufferAttribute&&grid.itemSize===4&&grid.count===m.count)
    return grid.array.slice()
  })
  assert.equal(meshes().length,initial.size)
  // Through the binoculars only the small harbours across the ría arrive.
  harbour.update(150,-60,true)
  for(const m of meshes())if(!initial.has(m)){
    assert.match(m.name,/Moaña|Punta Lagoa/)
    initial.add(m)
  }
  harbour.update(-9562,13668,true,1.2)
  const added=meshes().filter(m=>!initial.has(m))
  assert.ok(added.length>0&&added.length<=15)
  originals.forEach((m,i)=>assert.deepEqual(m.geometry.getAttribute('frontage').array,layouts[i]))
  assert.ok(added.every(m=>m.position.y===0))
  assert.ok(added.reduce((sum,m)=>sum+m.count*(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0)<65000)
  harbour.update(150,-60,true)
  assert.ok(added.every(m=>!m.visible))
  harbour.update(-9880,11360,false)
  assert.ok(added.some(m=>m.visible&&m.name==='Puerto · tree'&&m.boundingSphere.center.z<11000))
  assert.equal(meshes().length,initial.size+added.length)
  assert.deepEqual(portObstacles,contacts)
})
