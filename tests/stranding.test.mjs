import test from 'node:test'
import assert from 'node:assert/strict'
import {chartArea,depthAt,dredge,sandAt,useSounder} from '../src/shoals.ts'
import {boardKick,keelDraft,rudderLift,underKeel,waterOver} from '../src/samil-bank.ts'
import {refloat,resolveContact,wayOut} from '../src/contact-response.ts'
import {hold,jolt} from '../src/stranding.ts'
import {coach} from '../src/assistance.ts'
import {shapeOf} from '../src/hull-contact.ts'
import {fleet} from '../src/fleet.ts'
import {defaults,signed,start,step} from '../src/sim.ts'

// A straight shore at x = x0, land to the west, like Rodas. 4.5 cm a metre.
const x0=-14300,z=2450,dt=1/60
const land=x=>x<x0?1:0
function coast(slope=.045,sand=255){
  useSounder((column,row,side)=>{
    const out=new Uint8Array(side*side*2)
    for(let j=0;j<side;j++)for(let i=0;i<side;i++){
      const d=Math.max(0,chartArea.x+(column+i+.5)*chartArea.cell-x0)
      out[2*(j*side+i)]=Math.min(255,Math.round(255*Math.sqrt(d*slope/40)))
      out[2*(j*side+i)+1]=sand
    }
    return out
  })
}
function run(boat,from=90,wind=14,far=120){
  const s={...start(boat),x:x0+far,z,heading:270},c={...defaults(),from,wind}
  const tick=()=>{
    const p={x:s.x,z:s.z,heading:s.heading}
    c.sheet=coach(s,c).sheet
    step(s,c,dt,0)
    return resolveContact(s,p,land,[])
  }
  for(let i=0;i<60*200;i++){
    c.tiller=Math.max(-1,Math.min(1,-signed(270-s.heading)/15))
    const hit=tick()
    if(hit){c.tiller=0;return {s,c,hit,tick,d:s.x-x0,board:s.board}}
  }
  assert.fail('No llega a la playa')
}

test('Fondo · sin mapa hay mar abierto, con mapa crece desde la orilla y junto a un muelle está dragado',()=>{
  useSounder()
  assert.equal(depthAt(x0+30,z),Infinity)
  assert.equal(underKeel(start('oceanis'),0),Infinity)
  coast()
  let last=0
  for(let d=20;d<200;d+=5){
    const depth=depthAt(x0+d,z)
    assert.ok(depth>last&&Math.abs(depth-.045*d)<.25)
    last=depth
  }
  assert.ok(sandAt(x0+30,z)>.99)
  assert.equal(waterOver(x0+60,z,1),depthAt(x0+60,z)+1)
  const quay=shapeOf({...start('oceanis'),x:x0+20,z})
  dredge([{hull:quay}])
  assert.ok(depthAt(x0+20,z)>3.3)
  assert.ok(depthAt(x0+20,z+90)<1.2)
  dredge([])
})

test('Cada barco toca donde manda su calado: el Oceanis lejos, el J/80 después y los ligeros en la orilla',()=>{
  coast()
  const [oceanis,j80,ilca,cat]=['oceanis','j80','ilca','cat16'].map(id=>run(id))
  assert.ok(oceanis.d>42&&j80.d>31&&oceanis.d>j80.d+8)
  assert.ok(ilca.d<11&&cat.d<9)
  for(const {s,hit} of [oceanis,j80,ilca,cat]){
    assert.ok(hit.bank.sand&&hit.bank.keel&&s.grounded&&hit.normalX>.99)
  }
  assert.ok(oceanis.hit.loss>0&&j80.hit.loss>0)
  assert.equal(ilca.hit.loss+cat.hit.loss,0)
  coast(.045,0)
  assert.ok(run('j80').hit.loss>2*j80.hit.loss,'La roca castiga más que la arena')
  assert.ok(run('cat16').hit.loss>0)
})

test('ILCA · la orza sube sola al tocar y vuelve a bajar en agua profunda',()=>{
  coast()
  const s={...start('ilca'),x:x0+40,z,heading:270}
  const at=d=>{s.x=x0+d;step(s,{...defaults(),wind:0},dt,0);return s.board}
  assert.equal(at(40),1)
  const half=at(15),shallow=at(11)
  assert.ok(half<1&&half>.2&&shallow<half)
  assert.ok(underKeel(s,0)>0)
  assert.ok(rudderLift(s,0)>0)
  assert.equal(at(60),1)
  assert.equal(s.kicked,0)
  // What the sailor chose is kept.
  s.board=.5
  at(11)
  assert.ok(s.board<.5)
  assert.ok(Math.abs(at(60)-.5)<1e-9)
  assert.equal(boardKick({...s,boat:'j80'},1,0),0)
})

test('Al encallar, la quilla clava la proa y el barco acaba apoyado y quieto',()=>{
  coast()
  const peak=id=>{
    const {s,hit,tick}=run(id)
    const from=s.x
    let nose=0,shake=0
    for(let i=0;i<480;i++){
      tick()
      nose=Math.min(nose,s.aground.pitch)
      shake=Math.max(shake,Math.abs(jolt(s.aground)))
    }
    const rest={...s},still={...s.aground}
    for(let i=0;i<120;i++)tick()
    assert.deepEqual([s.x,s.z,s.heading],[rest.x,rest.z,rest.heading])
    assert.ok(Math.abs(s.aground.pitch-still.pitch)<.002)
    assert.equal(hold(s.aground),1)
    assert.ok(from-s.x>.1&&from-s.x<5)
    return {nose:-nose*180/Math.PI,shake,closing:hit.closing}
  }
  const j=peak('j80'),o=peak('oceanis'),cat=peak('cat16')
  assert.ok(j.nose>3&&j.nose<14&&o.nose>2.5,JSON.stringify({j,o,cat}))
  assert.ok(cat.nose<j.nose*.6)
  assert.ok(j.shake>.02)
})

test('Desencallar saca a los cuatro barcos con cualquier viento y las velas no los devuelven a la arena',()=>{
  coast()
  for(const boat of Object.keys(fleet))for(const from of [90,0,180,50,130]){
    const {s,c,hit,tick}=run(boat,from)
    for(let i=0;i<180;i++)tick()
    const {damage}=s
    hit.bank.towing=true
    let time=0
    for(;s.grounded&&time<15;time+=dt){
      step(s,c,dt,0)
      refloat(s,hit,land,[],0,dt,c)
      assert.equal(resolveContact(s,s,land,[]),undefined)
    }
    assert.ok(!s.grounded,`${boat} sigue varado con viento ${from}`)
    assert.ok(time>2&&time<13,String(time))
    assert.ok(underKeel(s,0)>.3)
    assert.ok(Math.abs(signed(s.heading-from))>45,'Sale con viento en las velas')
    const {x}=s
    for(let i=0;i<60*45;i++)assert.equal(tick(),undefined,`${boat} vuelve a varar con viento ${from}`)
    assert.ok(s.x>x+15)
    assert.equal(s.damage,damage)
    assert.equal(s.aground,undefined)
  }
})

test('Un barco que cruza por detrás detiene la maniobra y una boya fija se rodea',()=>{
  coast()
  const {s,c,hit,tick}=run('j80')
  for(let i=0;i<180;i++)tick()
  const kept={...s,aground:{...s.aground}},bank={...hit.bank}
  hit.bank.towing=true
  const ferry=[{x:s.x+8,z:s.z,radius:2,vx:0,vz:0}]
  for(let i=0;i<900&&hit.bank.towing;i++)refloat(s,hit,land,ferry,0,dt,c)
  assert.ok(hit.bank.blocked&&s.grounded&&s.x<kept.x+8)
  Object.assign(s,kept)
  Object.assign(hit.bank,bank,{towing:true})
  const pile=[{x:s.x+8,z:s.z+.3,radius:.4}]
  for(let i=0;i<1500&&s.grounded;i++)refloat(s,hit,land,pile,0,dt,c)
  assert.ok(!s.grounded,JSON.stringify([s.x-kept.x,s.z-kept.z,s.heading,hit.bank]))
})

test('El rumbo de salida se abre del viento y sin viento va recto al mar',()=>{
  coast()
  const p={x:x0+30,z},out={x:1,z:0}
  assert.equal(wayOut(p,out,{from:90,wind:0}),90)
  assert.equal(wayOut(p,out,{from:270,wind:12}),90)
  for(const from of [70,90,110])assert.ok(Math.abs(Math.abs(signed(wayOut(p,out,{from,wind:12})-from))-62)<1e-9)
  assert.ok(keelDraft('cat16')<keelDraft('ilca',0)&&keelDraft('ilca')<keelDraft('j80'))
  useSounder()
})
