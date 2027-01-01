import assert from 'node:assert/strict'
import test from 'node:test'
import {Color,Scene} from 'three/webgpu'
import {homes,homesGeometry,readHomes} from '../src/homes.ts'
import {shoreOrder,vigoCrossing} from '../src/rias-horizonte.ts'
import {tileCorner} from '../src/sheets.ts'

const cell=(x,z,n=30,h=12)=>({x,z,list:Array.from({length:n},()=>({x,z,w:10,d:8,h}))})
const large=p=>p.h>9.5||p.w*p.d>420
const order=(height=()=>0)=>shoreOrder(height,large,1024)

test('Ría de Vigo · la prioridad de la orilla opuesta queda acotada a las dos travesías',()=>{
  for(const [x,z] of [[150,-60],[-4544,-1450],[5558,-4933],[7296,-6912]])assert.ok(vigoCrossing(x,z))
  const pick=order(()=>assert.fail('Petición de relieve fuera de la ría'))
  for(const [x,z] of [[-9568,12812],[-14016,2368],[-1000,-26000],[-18000,-51000]]){
    assert.equal(vigoCrossing(x,z),false)
    for(let i=0;i<24;i++)assert.equal(pick([cell(x,z),cell(x+4500,z)],x,z,3717,6500),0)
  }
})

test('Caserío · reserva tres construcciones de cada cuatro para el primer plano',()=>{
  let calls=0
  const pick=order(()=>{calls++;return 0})
  const cells=[cell(100,0),...Array.from({length:14},(_,i)=>cell(3800+i*100,0))]
  const turns=[]
  for(let i=1;i<=16;i++){
    const k=pick(cells,0,0,3717,6500)
    if(k){turns.push(i);cells.splice(k,1)}
  }
  assert.deepEqual(turns,[4,8,12,16])
  const saved=calls
  for(let i=0;i<100;i++)assert.equal(pick(cells,0,0,3717,6500),0)
  assert.equal(calls,saved)
  // Salir de la ría y volver al mismo punto permite otra carga.
  pick(cells,-14016,2368,3717,6500)
  for(let i=1;i<=4;i++)assert.equal(Boolean(pick(cells,0,0,3717,6500)),i===4)
})

test('Caserío · descarta tierra, casas bajas y celdas fuera de alcance o demasiado densas',()=>{
  const pick=order((x,z)=>z<0?15:0)
  const cells=[cell(500,0),cell(3800,0,30,5),cell(0,-4000),cell(4250,0,23),cell(4660,0,961),
    cell(4750,0,120),cell(7000,0,120),{...cell(4000,0),mesh:{}}]
  let winners=0
  for(let i=1;i<=16;i++){
    const k=pick(cells,0,0,3717,6500)
    if(k){assert.equal(k,5);winners++}
  }
  assert.equal(winners,1)
  const zoom=order()
  for(let i=0;i<8;i++)assert.equal(zoom(cells,0,0,6717,6800),0)
})

test('Caserío · la segunda línea de costa reparte el detalle entre dos rumbos',()=>{
  const pick=order(),cells=[cell(250,0),cell(3900,0,100),cell(4100,0,95),cell(0,4300,75),cell(4400,0,65)]
  for(let i=1;i<=8;i++){
    const k=pick(cells,0,0,3717,6500)
    if(i===4||i===8){
      assert.equal(cells[k].z,i===4?0:4300)
      cells.splice(k,1)
    }else assert.equal(k,0)
  }
})

test('Caserío · una malla por turno, misma geometría al estabilizar y regreso sin duplicados',async()=>{
  const key='4-3',base=tileCorner(key)
  const plots=[[-2048,0],[-2048,1024],[-2048,-1024],[-2048,-2048],[-4096,-1024]]
  const data=new ArrayBuffer(8+plots.length*24*10),v=new DataView(data)
  v.setUint32(0,0x43415331);v.setUint32(4,plots.length*24,true)
  for(const [i,[x,z]] of plots.entries())for(let j=0;j<24;j++){
    const a=8+10*(24*i+j)
    v.setUint16(a,(x-base.x+j%6*12)*10,true)
    v.setUint16(a+2,(z-base.z+Math.floor(j/6)*12)*10,true)
    v.setUint8(a+4,16);v.setUint8(a+5,16);v.setUint8(a+7,48)
  }
  const height=(x,z)=>plots.some(([u,w])=>Math.hypot(u-x,w-z)<110)?8:0
  const scene=new Scene(),update=homes(scene,height,new Color(),[key],[])
  const native=globalThis.fetch
  try{
    globalThis.fetch=async()=>new Response(data)
    update(0,0,false)
    await new Promise(done=>setImmediate(done))
  }finally{globalThis.fetch=native}
  const list=readHomes(data,key)
  for(let trip=0;trip<2;trip++){
    for(let i=1;i<=6;i++){
      update(0,0,false)
      assert.equal(scene.children.length,Math.min(i,5))
    }
    const firstX=scene.children.map(m=>m.geometry.attributes.position.getX(0))
    assert.equal(firstX.findIndex(x=>x< -3500),3)
    for(const [i,[x,z]] of plots.entries()){
      const candidates=scene.children.filter(m=>{
        const pos=m.geometry.attributes.position
        return Math.hypot(pos.getX(0)-x,pos.getZ(0)-z)<100
      })
      assert.equal(candidates.length,1)
      const {geometry}=homesGeometry(list.slice(24*i,24*i+24),height)
      const g=candidates[0].geometry
      for(const attr in g.attributes)assert.deepEqual(g.attributes[attr].array,geometry.attributes[attr].array)
      assert.deepEqual(g.index.array,geometry.index.array)
      assert.equal(g.drawRange.count,g.index.count)
    }
    update(-18000,2368,false)
    assert.equal(scene.children.length,0)
  }
})
