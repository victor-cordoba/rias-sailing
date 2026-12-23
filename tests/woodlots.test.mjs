import test from 'node:test'
import assert from 'node:assert/strict'
import {groves,stands} from '../src/woodlots.ts'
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

test('Montes · arboledas en ladera oscura, lejos del agua, los tejados y las zonas ya plantadas',()=>{
  const tile=[0,0,4096,4096],free=()=>false
  const relief=(x,z)=>30+.05*x+.02*z
  const p=groves(tile,relief,dark,free)
  assert.ok(p.length>800&&p.length<10486,String(p.length))
  assert.deepEqual(p,groves(tile,relief,dark,free))
  for(const t of p)assert.ok(t.y>8&&t.y<=relief(t.x,t.z)&&t.h>=13&&t.w>0)
  // The first half, drawn from afar, still covers the four quarters.
  const half=p.slice(0,Math.ceil(p.length/2))
  for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]]){
    const inside=list=>list.filter(t=>(t.x>=2048)===!!a&&(t.z>=2048)===!!b).length
    assert.ok(Math.abs(inside(half)/inside(p)-.5)<.1)
  }
  for(const y of [0,20,500,NaN])assert.deepEqual(groves(tile,()=>y,dark,free),[])
  for(const fill of [0xdacab2,0x9b5139,0x707070,0x2e4178])assert.deepEqual(groves(tile,relief,()=>fill,free),[])
  assert.deepEqual(groves(tile,relief,dark,()=>true),[])
})
