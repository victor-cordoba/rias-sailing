import test from 'node:test'
import assert from 'node:assert/strict'
import {fleet} from '../src/fleet.ts'
import {start} from '../src/sim.ts'
import {findContact} from '../src/navigation.ts'
import {impactHistory} from '../src/contact-response.ts'
import {resolveRig,rigContact,rigPoints,spars} from '../src/rig-contact.ts'

const water=()=>0
// Muelle al este del barco, con el cantil en x=edge, y tablero que cruza el rumbo norte.
const quay=edge=>{
  const hull={x:edge+10,z:0,dx:0,dz:-1,reach:60,sections:[[-50,10,0],[50,10,0]]}
  return {x:edge+10,z:0,radius:10,hull}
}
const span=(z,clear)=>({x:0,z,radius:3,clear,hull:{x:0,z,dx:1,dz:0,reach:40,sections:[[-40,3,0],[40,3,0]]}})
const sailing=(id,more={})=>({...start(id),x:0,z:0,heading:0,speed:2,boom:56,heel:0,...more})

test('La botavara abierta toca el muelle aunque el casco pase libre',()=>{
  for(const id of Object.keys(fleet)){
    const s=sailing(id),end=rigPoints(s)[0]
    assert.equal(end.part,'boom')
    // El cantil queda a medio camino entre el costado y el penol de la botavara.
    const reach=end.x,side=fleet[id].beam/2+(id==='cat16'?.4:0)
    assert.ok(reach>side+.5,id+': la botavara sobresale')
    const wall=[quay((reach+side)/2+.2)]
    assert.equal(findContact(s,water,wall),undefined,id+': el casco no toca')
    const t=rigContact(s,water,wall)
    assert.equal(t.part,'boom')
    const before={...s},hit=resolveRig(s,before,water,wall,0,impactHistory())
    assert.equal(hit.rig,'boom')
    assert.ok(!hit.held)
    assert.ok(s.boom>=0&&s.boom<before.boom,id+': la botavara entra')
    assert.ok(s.speed<before.speed,id+': frena')
    assert.ok(s.yaw>0,id+': el roce la lleva hacia el muelle')
    assert.equal(s.x,before.x)
    assert.equal(rigContact(s,water,wall),undefined,id+': queda libre')
  }
})

test('Con la botavara a la otra banda no hay toque',()=>{
  for(const id of Object.keys(fleet)){
    const s=sailing(id),reach=rigPoints(s)[0].x
    const wall=[quay(reach-.3)]
    s.boom=-56
    assert.equal(rigContact(s,water,wall),undefined)
    assert.equal(resolveRig(s,{...s},water,wall),undefined)
  }
})

test('El palo choca con un tablero bajo y pasa bajo uno alto',()=>{
  for(const id of Object.keys(fleet)){
    const {head,step}=spars[id]
    const low=[span(-20,head-1)],high=[span(-20,head+1)]
    const s=sailing(id,{boom:5}),previous={...s,z:-16.9-step}
    // El palo entra 5 cm bajo el tablero, cuyo borde está en z=-17.
    s.z=-17.05-step
    assert.equal(findContact(s,water,low),undefined,id+': el casco pasa por debajo')
    assert.equal(rigContact(s,water,high),undefined,id+': cabe bajo el alto')
    assert.equal(rigContact(s,water,low).part,'mast')
    const hit=resolveRig(s,previous,water,low,0,impactHistory())
    assert.equal(hit.rig,'mast')
    assert.ok(hit.held&&hit.loss>0)
    assert.ok(Math.abs(hit.closing-2)<1e-6)
    assert.equal(s.z,previous.z)
    assert.ok(s.speed<0&&s.speed>-.5,id+': rebota poco')
    assert.equal(rigContact(s,water,low),undefined)
    // Con la marea alta deja de caber bajo el tablero alto.
    assert.equal(rigContact({...s,z:-17.05-step},water,high,1.5).part,'mast')
  }
})

test('Escorado, el tope del palo alcanza un pilar que el casco no toca',()=>{
  const s=sailing('j80',{boom:5,heel:25})
  const top=rigPoints(s).find(p=>p.part==='mast')
  assert.ok(Math.abs(top.x-10*Math.sin(25*Math.PI/180))<1e-9)
  const pile=[{x:top.x+.4,z:top.z,radius:.5,top:30}]
  assert.equal(findContact(s,water,pile),undefined)
  const hit=resolveRig(s,{...s},water,pile)
  assert.equal(hit.rig,'mast')
  assert.equal(rigContact(s,water,pile),undefined,'queda separado')
  assert.equal(rigContact({...s,heel:0},water,pile),undefined,'adrizado no llega')
})

test('Boyas bajas, pantalanes con defensas y barcos en marcha no enganchan la botavara',()=>{
  const s=sailing('j80'),end=rigPoints(s)[0]
  assert.equal(rigContact(s,water,[{x:end.x,z:end.z,radius:.65}]),undefined)
  assert.equal(rigContact(sailing('ilca'),water,[{...rigPoints(sailing('ilca'))[0],radius:.65}])?.part,'boom')
  const wall=quay(end.x-.5)
  assert.equal(rigContact(s,water,[{...wall,soft:true}]),undefined)
  assert.equal(rigContact(s,water,[{...wall,vx:0,vz:0}]),undefined)
  // Un muelle bajo la botavara del crucero, con la marea alta.
  const o=sailing('oceanis'),far=quay(rigPoints(o)[0].x-.5)
  assert.equal(rigContact(o,water,[far]).part,'boom')
  assert.equal(rigContact(o,water,[far],.5),undefined)
})

test('La botavara toca una pared de roca y la vela sigue cazada mientras roza',()=>{
  const s=sailing('j80'),reach=rigPoints(s)[0].x
  const cliff=x=>x>reach-.4?12:-5
  assert.equal(findContact(s,cliff,[]),undefined)
  const impacts=impactHistory(),first=resolveRig(s,{...s},cliff,[],0,impacts)
  assert.equal(first.rig,'boom')
  assert.ok(first.normalX<0,'la normal sale de la pared')
  const damage=s.damage
  // Se abre de nuevo y vuelve a rozar: el mismo toque no cobra dos veces.
  for(let i=0;i<30;i++){
    s.time+=1/60
    s.boom+=1
    resolveRig(s,{...s},cliff,[],0,impacts)
  }
  assert.equal(s.damage,damage)
  assert.equal(rigContact(s,cliff,[]),undefined)
})

test('Volcado o varado, el aparejo no cuenta',()=>{
  const s=sailing('ilca'),wall=[quay(rigPoints(s)[0].x-.5)]
  assert.equal(resolveRig({...s,grounded:true},{...s},water,wall),undefined)
  assert.equal(resolveRig({...s,capsize:{}},{...s},water,wall),undefined)
})
