import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {PerspectiveCamera,Vector3} from 'three/webgpu'
import {coastField} from '../src/height-field.ts'
import {homesGeometry,readHomes,terrace} from '../src/homes.ts'
import {readRocks} from '../src/martino-stone.ts'
import {shoreStones} from '../src/coast-rocks.ts'
import {insideSalgueiron,peirao} from '../src/cangas-salgueiron-site.ts'
import {buildSalgueiron,salgueironTone} from '../src/cangas-salgueiron.ts'
import {vistas} from '../scripts/qa/cangas-salgueiron.mjs'

const source=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const bin=async name=>{
  const b=await readFile(new URL('../public/geodata/'+name+'.bin',import.meta.url))
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
}
const {height}=await coastField(await source('vigo'),await source('harbours'))
const frame=(x,z,a)=>(u,v)=>({x:x+u*Math.cos(a)+v*Math.sin(a),z:z-u*Math.sin(a)+v*Math.cos(a)})
const at=frame(peirao.x,peirao.z,peirao.angle)
const parts=[]
buildSalgueiron((x,z,a)=>{
  const point=frame(x,z,a)
  return {at:point,put(colour,u,y,v,w,h,d,kind='box'){
    parts.push({point,colour,u,y,v,w,h,d,kind})
  },beam(colour,b,e,w,kind){
    assert.ok([...b,...e,w].every(Number.isFinite)&&w>0)
    parts.push({kind,colour})
  }}
})

test('Salgueirón · el muro, su pie y el paso de servicio permanecen en tierra firme',()=>{
  const shoreline=parts.filter(p=>p.kind==='wall'||p.kind==='box'&&p.y<5)
  assert.ok(shoreline.length>10)
  for(const {point,u,v,w,d} of shoreline){
    for(let i=0;i<=12;i++)for(let j=0;j<=124;j++){
      const q=point(u+w*(i/12-.5),v+d*(j/124-.5))
      assert.ok(height(q.x,q.z)>.2,'Muro en el agua '+JSON.stringify(q))
    }
  }
  for(let v=peirao.north;v<=peirao.south;v+=.125){
    const q=at(peirao.face,v)
    assert.ok(height(q.x,q.z)<peirao.floor-.15,'La ladera tapa un portal')
  }
  assert.ok(parts.length<360)
  assert.equal(parts.filter(p=>p.kind==='shutter').length,6)
  assert.deepEqual(Array.from({length:34},(_,i)=>i).filter(i=>salgueironTone(i)),[29,30,31,32,33])
})

test('Salgueirón · los dos portales altos pertenecen a la misma manzana del vuelo de la Xunta',async()=>{
  const data=await bin('casas-4-3')
  assert.equal(createHash('sha256').update(new Uint8Array(data)).digest('hex'),
    'd2cf3cf7e907f273f74bbdb8e376008bec65ca4a0f24aa1edb52527dea7a475b','Revisar el vuelo y volver a identificar los dos portales')
  const homes=readHomes(data,'4-3'),block=homes[1487]
  assert.deepEqual([block.x,block.z,block.w,block.d,block.a,block.h],[-4856.3,-1513.2,60.5,52.5,3*Math.PI/4,23.25])
  const all=homes.flatMap(terrace)
  assert.equal(all.length,1932)
  assert.deepEqual(all.filter(p=>p.facade).map(p=>[+p.x.toFixed(2),+p.z.toFixed(2),p.h,p.facade.colour]),
    [[-4835.62,-1524.6,23.25,0xa84c50],[-4844.9,-1533.88,23.25,0x9c4348]])
  assert.ok(terrace(block).filter(p=>!p.facade).every(p=>p.h<18))
  assert.ok(terrace({...block,x:block.x+.1}).every(p=>!p.facade))
  for(const p of all.filter(p=>p.facade)){
    const {geometry}=homesGeometry([p],height)
    const {tint,uv,front}=geometry.attributes
    assert.ok(tint.getX(0)>3*tint.getY(0),'El tono granate se pierde en la malla')
    assert.equal(front.array[0],8)
    assert.equal(uv.getX(0),128*p.facade.pattern)
    geometry.dispose()
  }
})

test('Salgueirón · las rocas de la tesela no atraviesan la galería ni las naves',async()=>{
  const pieces=readRocks(await bin('martino-rocas'))
  const kept=shoreStones(await bin('rocas-4-3'),'4-3',height,pieces)
  assert.equal(kept.length,1164)
  assert.ok(kept.every(p=>!insideSalgueiron(p.x,p.z)))
  for(const [u,v,inside] of [[0,-18,true],[0,0,true],[4.1,22,true],[8,0,false],[3,-38,false],[2,62,false]]){
    const q=at(u,v)
    assert.equal(insideSalgueiron(q.x,q.z),inside)
  }
})

test('Salgueirón · el teleobjetivo conserva en cuadro la puerta azul y ambos lados de la casa',()=>{
  const {ojo,mira,fov}=vistas.peirao
  const lens=new PerspectiveCamera(fov,1.5,.1,1000)
  lens.position.set(...ojo)
  lens.lookAt(...mira)
  lens.updateMatrixWorld()
  // Abscisas de la foto de 1882 px. Margen por el punto de toma
  // estimado, el relieve de 8 m y el desplazamiento de la fachada.
  for(const [v,pixel] of [[31.09,675],[peirao.half,1321],[-peirao.half,1580]]){
    const q=at(peirao.face,v)
    const p=new Vector3(q.x,peirao.floor,q.z).project(lens)
    assert.ok(Math.abs((p.x+1)*941-pixel)<90)
    assert.ok(Math.abs(p.y)<1&&p.z<1)
  }
})
