import test from 'node:test'
import assert from 'node:assert/strict'
import {stands} from '../src/woodlots.ts'
import {roadDistance} from '../src/approach.ts'
import {rande} from '../src/navigation.ts'

const sector=[-14600,2000,-14400,2300]
const dark=()=>0x344435
const hill=()=>27

test('PNOA · playas, agua y huecos sin datos quedan libres',()=>{
  for(const y of [0,2,NaN])assert.deepEqual(stands(sector,true,()=>y,dark),[])
  for(const fill of [0xdacab2,0x2e4178,0xd37841])assert.deepEqual(stands(sector,true,hill,()=>fill),[])
})

test('Rodas · se respeta la pendiente del MDT y la semilla de la distribución',()=>{
  const relief=(x,z)=>.06*(x+14600)+.04*(z-2000)
  const p=stands(sector,true,relief,dark)
  assert.ok(p.length>120)
  assert.deepEqual(p,stands(sector,true,relief,dark))
  for(const t of p){
    assert.equal(t.y,relief(t.x,t.z))
    assert.ok(t.y>5&&t.w>0&&t.h>0)
  }
})

test('Rande · franja despejada con la orientación del tablero',()=>{
  const {x,z,bearing}=rande
  const p=stands([x-175,z-500,x+175,z+500],false,hill,dark)
  assert.ok(p.length>180)
  const yaw=bearing*Math.PI/180
  for(const t of p){
    const u=(t.x-x)*Math.sin(yaw)-(t.z-z)*Math.cos(yaw)
    const v=(t.x-x)*Math.cos(yaw)+(t.z-z)*Math.sin(yaw)
    assert.ok(roadDistance(u,v)>=37)
    if(Math.abs(u)<=347)assert.ok(Math.abs(v)>=37)
  }
})
