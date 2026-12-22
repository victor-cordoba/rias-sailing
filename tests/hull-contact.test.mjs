import test from 'node:test'
import assert from 'node:assert/strict'
import {fleet} from '../src/fleet.ts'
import {lines,shapeOf,outlines} from '../src/hull-contact.ts'
import {start} from '../src/sim.ts'
import {findContact} from '../src/navigation.ts'
import {resolveContact,impactHistory} from '../src/contact-response.ts'

const water=()=>0
const target=(hull)=>({x:hull.x,z:hull.z,vx:0,vz:0,radius:9,hull})
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' ≠ '+b)

test('La proa alcanza el espejo, sin el margen de los marcadores de tráfico',()=>{
  const monohulls=Object.keys(fleet).filter(id=>id!=='cat16')
  for(const id of monohulls)for(const other of monohulls){
    const gap=(fleet[id].length+fleet[other].length)*.5
    const s={...start(id),heading:0,speed:2}
    const hull=shapeOf({...start(other),heading:0,z:-gap-.001})
    const traffic=[target(hull)]
    assert.equal(findContact(s,water,traffic),undefined)
    const previous={...s}
    s.z=-.021
    const t=findContact(s,water,traffic)
    close(t.overlap.depth,.02)
    close(t.arm,fleet[id].length*.5)
    close(t.overlap.offset,0)
    const hit=resolveContact(s,previous,water,traffic)
    close(hit.closing,2)
    close(s.z,.001)
    close(s.yaw,0)
    assert.equal(findContact(s,water,traffic),undefined)
    assert.ok(hit.traffic&&hit.loss>0)
  }
})

test('Costado a costado, distintas escoras, ángulos y sentido de marcha',()=>{
  for(const id of Object.keys(fleet))for(const heel of [-19,0,19]){
    const s={...start(id),x:128,z:-957,heading:211,heel,sway:.7}
    const a=shapeOf(s)
    let half=0,z=0
    for(const data of outlines(a))for(let j=0;j<data.length;j+=2){
      const u=data[j]-s.x,v=data[j+1]-s.z
      const side=-a.dz*u+a.dx*v
      if(side>half){half=side;z=a.dx*u+a.dz*v}
    }
    assert.ok(half>.5)
    const box={x:s.x-a.dz*(half+1.01),z:s.z+a.dx*(half+1.01),dx:a.dx,dz:a.dz,sections:[[-6,1,1],[6,1,1]]}
    const contacts=[target(box)]
    assert.equal(findContact(s,water,contacts),undefined)
    s.x-=a.dz*.02
    s.z+=a.dx*.02
    const t=findContact(s,water,contacts)
    close(t.overlap.depth,.01)
    assert.ok(Math.abs(t.arm-z)<.5)
    const hit=resolveContact(s,{...s,x:128,z:-957},water,contacts)
    close(hit.closing,.7)
    assert.ok(Number.isFinite(s.yaw))
    assert.equal(findContact(s,water,contacts),undefined)
  }
  assert.equal(lines.j80.length,25)
})

test('Cada impacto suma, un apoyo continuo no repite daño y cada casco conserva el suyo',()=>{
  const history=impactHistory(),s={...start(),heading:0}
  const post={x:0,z:-4.94,radius:1}
  function tap(speed,ticks=1){
    Object.assign(s,{time:s.time+ticks/60,x:0,z:0,speed,sway:0,yaw:0})
    return resolveContact(s,{...s,z:.02},water,[post],history).loss
  }
  assert.equal(tap(.6),1)
  for(let i=0;i<130;i++)assert.equal(tap(.6),0)
  assert.equal(tap(.6,4),1)
  assert.equal(tap(.6,4),1)
  assert.equal(tap(-.2),0)
  assert.equal(tap(.6),1)
  assert.equal(s.damage,4)
  history.select(s,'oceanis')
  assert.equal(s.damage,0)
  assert.equal(s.pitchHit,0)
  s.damage=73
  history.select(s,'j80')
  assert.equal(s.damage,4)
  history.select(s,'oceanis')
  assert.equal(s.damage,73)
  history.reset()
  const fresh=start('ilca')
  history.select(fresh,'j80')
  assert.equal(fresh.damage,0)
})
