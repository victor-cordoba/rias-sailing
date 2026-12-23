import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import test from 'node:test'
import {coastField} from '../src/height-field.ts'
import {bay,inRegion,martinoField,martinoShelter,region} from '../src/martino-field.ts'
import {house,martinoPlants} from '../src/martino-woods.ts'
import {martinoLand} from '../src/martino-land.ts'
import {jetty,martinoBuildings,martinoRocks,readRocks,rockField} from '../src/martino-stone.ts'
import {starts} from '../src/navigation.ts'
import * as T from 'three/webgpu'

const read=n=>readFile(new URL('../src/'+n+'.b64',import.meta.url),'utf8')
const {height,patches}=await coastField(await read('vigo'),await read('cies'))
const patch=patches.find(p=>p.contains(-14560,4684)),field=martinoField(height)

test('la malla de San Martiño cierra con el relieve de 8 m',()=>{
  const mesh=martinoLand(patch,new T.Texture()),p=mesh.geometry.attributes.position
  let border=0
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=p.getY(i)
    assert.ok(Number.isFinite(y))
    if(x===region.x0||x===region.east||z===region.z0||z===region.south){
      border++
      assert.ok(Math.abs(y-patch.sample(x,z))<1e-3)
    }
  }
  assert.ok(border>400)
  assert.ok(p.count<95000&&mesh.geometry.index.count/3<130000,p.count+' '+mesh.geometry.index.count/3)
})

test('la orilla dibujada sigue el contacto del casco y el agua gana fondo mar adentro',()=>{
  let worst=0
  for(let t=-130;t<=175;t+=5){
    let shore,hull
    for(let d=70;d>-90;d-=.5){
      const x=-14560+(t+d)*Math.SQRT1_2,z=4684+(t-d)*Math.SQRT1_2
      if(shore===undefined&&field.offshore(x,z)<=0)shore=d
      if(hull===undefined&&height(x,z)>.4)hull=d
    }
    worst=Math.max(worst,Math.abs(shore-hull))
    const depth=d=>field.seabed(-14560+(t+shore+d)*Math.SQRT1_2,4684+(t-shore-d)*Math.SQRT1_2)
    assert.ok(depth(10)<1.6&&depth(100)>5)
  }
  assert.ok(worst<9,'orilla a '+worst+' m')
  assert.equal(martinoShelter(height)(bay.x0-1,bay.z0),1)
  const site=starts.find(s=>s.name.startsWith('San Martiño'))
  assert.ok(martinoShelter(height)(site.x,site.z)>.99)
})

test('plantas, rocas y casa quedan en tierra y dentro del presupuesto',async()=>{
  const plants=martinoPlants(field)
  assert.ok(plants.length>1500&&plants.length<9000,plants.length)
  for(const p of plants){
    assert.ok(inRegion(p.x,p.z)&&field.offshore(p.x,p.z)<0&&field.sand(p.x,p.z)<=.4)
    if(p.cell<6)assert.ok(Math.hypot(p.x-house.x,p.z-house.z)>8)
  }
  const file=await readFile(new URL('../public/geodata/martino-rocas.bin',import.meta.url))
  const pieces=readRocks(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength))
  assert.equal(pieces.length,10)
  for(const g of pieces){
    const p=g.attributes.position
    for(const i of g.index.array)assert.ok(i<p.count)
    for(const u of g.attributes.uv.array)assert.ok(u>=0&&u<=1)
    g.computeBoundingSphere();assert.ok(g.boundingSphere.radius<2.2)
  }
  const stones=martinoRocks(field,pieces),group=rockField(pieces,stones,new T.MeshBasicMaterial())
  const faces=group.children.reduce((n,m)=>n+m.count*m.geometry.index.count/3,0)
  assert.ok(faces<120000,faces)
  const built=martinoBuildings(field)
  built.update(-14330,4500,3,.4,()=>undefined)
  assert.ok(built.group.children.length>=5)
  assert.ok(field.offshore(jetty.x,jetty.z)<25)
  console.log(plants.length+' plantas, '+stones.length+' rocas, '+Math.round(faces)+' caras')
})
