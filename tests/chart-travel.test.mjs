import {test} from 'node:test'
import assert from 'node:assert/strict'
import {departureProblem,footprints,occupied,travelDistance} from '../src/chart-travel.ts'

const sea=()=>0
const origin={x:0,z:0}

test('Salida · distancia desde el barco en metros o millas náuticas',()=>{
  assert.equal(travelDistance(origin,origin),'0 m')
  assert.equal(travelDistance({x:10,z:20},{x:-50,z:100}),'100 m')
  assert.equal(travelDistance(origin,{x:-185.2,z:0}),'0,10 M')
  assert.equal(travelDistance(origin,{x:0,z:1852}),'1,00 M')
  assert.equal(travelDistance(origin,{x:5556,z:-7408}),'5,00 M')
})

test('Salida · el centro y los bordes necesitan datos y agua libre en cualquier marea',()=>{
  for(const id of ['ilca','j80','oceanis']){
    const check=h=>departureProblem(origin,id,h,1.2,[])
    assert.equal(check(sea),'')
    assert.match(check(()=>NaN),/sin datos/)
    assert.match(check(()=>.4),/inundada/)
    assert.match(check(()=>3),/agua/)
    assert.match(check((x,z)=>z<=-2?NaN:0),/límite/)
    assert.match(check(x=>x>=2 ? .2:0),/costa/)
    assert.match(check((x,z)=>x>1&&z>1?5:0),/costa/)
    assert.ok(departureProblem({x:NaN,z:0},id,sea,0,[]))
  }
})

test('Salida · eslora, boyas y contacto de regata independiente de la marca',()=>{
  const buoy={x:6.5,z:0,radius:1}
  assert.equal(occupied(origin,[buoy]),false)
  assert.equal(departureProblem(origin,'j80',sea,0,[buoy]),'')
  assert.match(departureProblem(origin,'oceanis',sea,0,[buoy]),/Obstáculo/)
  assert.match(departureProblem(origin,'oceanis',sea,0,[],[buoy]),/Obstáculo/)
  assert.equal(departureProblem(origin,'ilca',sea,0,[buoy]),'')
})

test('Carta · un muelle largo se dibuja una vez y sin círculos de exclusión ficticios',()=>{
  const hull={...origin,dx:0,dz:-1,sections:[[-20,1,2],[20,1,2]]}
  const docks=[{x:0,z:19,radius:4,hull},{x:0,z:-19,radius:4,hull}]
  assert.equal([...footprints(docks)].length,1)
  assert.equal(occupied(origin,docks),true)
  assert.equal(occupied({x:1,z:20},docks),true)
  assert.equal(occupied({x:2,z:-19},docks),false)
  assert.match(departureProblem({x:4,z:12},'j80',sea,0,docks),/Obstáculo/)
  assert.equal(departureProblem({x:7,z:12},'j80',sea,0,docks),'')
})

test('Carta · la distancia al canto de una batea coincide con su planta en cualquier orientación',()=>{
  const hull={x:24,z:-17,dx:0,dz:-1,sections:[[-6,4,1],[6,4,1]]}
  const raft=[{...origin,radius:10,hull}]
  for(let i=0;i<36;i++){
    hull.dx=Math.sin(i*Math.PI/18);hull.dz=-Math.cos(i*Math.PI/18)
    for(const a of [-8,-6,0,6,8])for(const b of [-6,-4,0,4,6]){
      const p={x:24+a*hull.dx-b*hull.dz,z:-17+a*hull.dz+b*hull.dx}
      const d=Math.hypot(Math.max(0,Math.abs(a)-6),Math.max(0,Math.abs(b)-4))
      for(const clearance of [0,2,2.9])assert.equal(occupied(p,raft,clearance),d<=clearance)
    }
  }
})

test('Salida · la validación vuelve a consultar la posición, rumbo y escora del tráfico al confirmar',()=>{
  const hull={x:20,z:0,dx:0,dz:-1,sections:[[-8,1,2],[8,1,2]]}
  const traffic=[{x:20,z:0,radius:1,hull}]
  const check=()=>departureProblem(origin,'j80',sea,0,traffic)
  assert.equal(check(),'')
  hull.x=6.5
  assert.equal(check(),'')
  hull.heel=-.6
  assert.match(check(),/Obstáculo/)
  hull.heel=0
  assert.equal(check(),'')
  hull.dx=1;hull.dz=0
  assert.match(check(),/Obstáculo/)
  hull.x=-30
  assert.equal(check(),'')
})
