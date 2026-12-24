import test from 'node:test'
import assert from 'node:assert/strict'
import {start,step,defaults,signed,apparent,knot,backSail,waterSpeed,rad} from '../src/sim.ts'
import {coach} from '../src/assistance.ts'
import {instruments} from '../src/dashboard.ts'
import {contact} from '../src/navigation.ts'
import {resolveContact,pushOff} from '../src/contact-response.ts'
import {minutesTo} from '../src/route.ts'

const dt=1/60,sea=()=>0
for(const id of ['j80','oceanis','ilca']){
  test(id+' · arrancada atrás y timón invertido en ambas amuras',()=>{
    for(const side of [-1,1]){
      const s={...start(id),speed:0,heading:15},c={...defaults(),tiller:side}
      for(let i=0;i<120;i++)step(s,c,dt)
      assert.ok(s.speed<0&&side*s.yaw>0)
      assert.ok(apparent(s,c).speed<12*knot)
      assert.equal(instruments(s,c).speed,Math.abs(s.speed)/knot)
      for(let i=0;i<1800&&side*signed(s.heading-15)<39;i++)step(s,c,dt)
      assert.ok(side*signed(s.heading-15)>=39)
      c.tiller=0
      for(let i=0;i<1000;i++){c.sheet=coach(s,c).sheet;step(s,c,dt)}
      assert.ok(s.speed>.3)
      assert.equal(c.from,15)
    }
  })
  test(id+' · salida de la zona muerta con ayuda de la tripulación',()=>{
    for(const side of [-1,1]){
      const s={...start(id),speed:0,heading:15},c=defaults()
      assert.ok(backSail(s,c,side))
      assert.equal(s.speed,0)
      assert.equal(s.heading,15)
      for(let i=0;i<1200;i++)step(s,c,dt)
      assert.ok(side*signed(s.heading-15)>48)
      assert.equal(s.aback,0)
      assert.ok(s.speed>.7)
      assert.deepEqual(c,defaults())
    }
  })
}

test('Sin viento y sin arrancada ni la ayuda ni la caña mueven el velero',()=>{
  const s={...start(),speed:0,heading:15},c={...defaults(),wind:0,tiller:1}
  assert.equal(backSail(s,c),false)
  for(let i=0;i<600;i++)step(s,c,dt)
  assert.equal(waterSpeed(s),0)
  assert.equal(s.heading,15)
})

test('El rozamiento conserva la tangente, el impacto de través produce guiñada',()=>{
  function collide(offset){
    const s={...start(),speed:3,heading:0}
    const obj={x:offset,z:-2.6-Math.sqrt(2.35**2-offset**2)+.01,radius:1}
    const hit=resolveContact(s,{...s,z:.03},sea,[obj])
    assert.equal(hit.reason,'Colisión')
    assert.equal(contact(s,sea,[obj]),'')
    return s
  }
  const square=collide(0),port=collide(-2.24),starboard=collide(2.24)
  assert.ok(square.damage>port.damage)
  assert.ok(port.speed>2.5&&port.yaw>0&&starboard.yaw<0)
  assert.ok(port.sway>0&&starboard.sway<0)
  assert.ok(Math.abs(port.speed-starboard.speed)<1e-8)
  assert.ok(Math.abs(port.rollHit+starboard.rollHit)<1e-8)
  assert.ok(waterSpeed(port)<=3)
})

test('Varada y límite mantienen el reloj y permiten separarse sin recolocar el casco',()=>{
  for(const dry of [1,NaN]){
    const land=(x,z)=>z< -2.59?dry:0
    const s={...start(),heading:0,speed:3,time:5}
    const hit=resolveContact(s,{...s,z:.04},land,[])
    assert.equal(hit.reason,dry?'Encallado':'Límite de la zona')
    assert.equal(contact(s,land,[]),'')
    assert.equal(s.damage>0,!!dry)
    const {x,z}=s
    pushOff(s,hit)
    assert.equal(s.x,x)
    assert.equal(s.z,z)
    assert.ok(s.speed<0)
    for(let i=0;i<120;i++)step(s,{...defaults(),wind:0},dt)
    assert.ok(s.time>6.9&&s.z>z+.6)
    assert.ok(Math.abs(s.pitchHit)<.001)
  }
})

test('La velocidad de cierre incluye al ferri y respeta el límite de daño',()=>{
  function strike(vz,damage=0){
    const s={...start(),heading:0,speed:0,damage}
    const o={x:0,z:-4.94,radius:1,vx:0,vz}
    const hit=resolveContact(s,same(s),sea,[o])
    assert.ok(hit.traffic)
    return {s,hit}
  }
  function same(s){return {...s}}
  const inbound=strike(7,93),outbound=strike(-7)
  assert.equal(inbound.s.damage,100)
  assert.equal(inbound.hit.loss,7)
  assert.ok(inbound.s.speed>=-2.2)
  assert.equal(outbound.hit.closing,0)
  assert.equal(outbound.s.damage,0)
})

test('Deriva de impacto, ETA, viento aparente y VMG usan la misma velocidad lateral',()=>{
  const s={...start(),speed:0,sway:1,heading:0},c={...defaults(),from:90}
  assert.equal(waterSpeed(s),1)
  assert.equal(minutesTo(s,{x:120,z:0}),2)
  assert.equal(minutesTo(s,{x:-120,z:0}),null)
  assert.ok(Math.abs(apparent(s,c).speed-(12*knot+1))<1e-8)
  assert.ok(Math.abs(coach(s,c).vmg-1/knot)<1e-8)
  const right=Math.cos(s.heading*rad)
  step(s,c,dt)
  assert.ok(s.x>0&&s.x<=right*dt)
})

test('Varada persistente hasta desencallar, incluso con viento, escora y timón a fondo',()=>{
  for(const [boat,arm] of [['j80',2.6],['ilca',1.39],['oceanis',3.14]]){
    const land=(x,z)=>z< -arm+.01?1:0
    const s={...start(boat),heading:0,speed:3,heel:8,yaw:2,sway:.4}
    const hit=resolveContact(s,{...s,z:.04},land,[])
    assert.equal(hit.reason,'Encallado')
    assert.ok(s.grounded)
    const {x,z,heading,damage}=s
    for(let i=0;i<600;i++){
      step(s,{...defaults(),wind:22,from:130,tiller:1},dt)
      assert.equal(resolveContact(s,{x,z,heading},land,[]),undefined)
    }
    assert.deepEqual([s.x,s.z,s.heading,s.damage,waterSpeed(s)],[x,z,heading,damage,0])
    // The sheets are let go, so she comes upright.
    assert.ok(Math.abs(s.heel)<.1)
    assert.ok(s.time>9.99&&s.chop>1)
    pushOff(s,hit)
    assert.equal(s.grounded,false)
    assert.equal(s.z,z)
    step(s,defaults(),dt)
    assert.ok(s.z>z)
  }
})
