import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three/webgpu'
import {buildDinghy} from '../src/dinghy.ts'
import {coastField} from '../src/height-field.ts'
import {sandEdge} from '../src/samil-site.ts'
import {bankLimit,keelDraft,underKeel,rudderLift,sandContact,shallow} from '../src/samil-bank.ts'
import {departureProblem} from '../src/chart-travel.ts'
import {resolveContact,refloat} from '../src/contact-response.ts'
import {lightweight} from '../src/stranding.ts'
import {contact} from '../src/navigation.ts'
import {defaults,start,step} from '../src/sim.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {height}=await coastField(await read('vigo'),await read('alcabre'))
const z=3472,edge=sandEdge(z),dt=1/60
const at=(boat,d,board=1)=>({...start(boat),x:edge-d,z,board,heading:90})
function run(boat,level=0,board=1){
  const s=at(boat,73,board),input=defaults()
  for(let n=0;n<80*60;n++){
    const prev={x:s.x,z:s.z,heading:s.heading}
    step(s,input,dt,level)
    const hit=resolveContact(s,prev,height,[],undefined,level)
    if(hit){
      assert.equal(hit.reason,'Encallado')
      assert.ok(s.grounded)
      assert.equal(s.speed,0)
      assert.equal(s.sway,0)
      assert.equal(s.yaw,0)
      return {s,hit,d:sandEdge(s.z)-s.x}
    }
  }
  assert.fail('No se ha alcanzado la playa')
}

test('El pie de la quilla toca antes que el casco, sin abrir el límite de tierra',()=>{
  const cruiser=run('oceanis'),j=run('j80'),down=run('ilca'),up=run('ilca',0,0)
  assert.ok(cruiser.d>j.d&&j.d>down.d+10)
  assert.ok(up.d>5&&up.d<8)
  // The sand lifts the board, so it makes no difference to start with it down.
  assert.ok(Math.abs(down.d-up.d)<.6)
  assert.ok(down.s.board<.1&&down.s.kicked>.9)
  for(const {s,hit} of [j,cruiser,down,up]){
    assert.ok(hit.bank&&hit.normalX<-.95)
    if(lightweight(s.boat))assert.equal(hit.loss,0)
    else assert.ok(hit.loss>0&&hit.loss<12)
    assert.ok(underKeel(s,0)>=0&&underKeel(s,0)<.05)
    assert.equal(contact(s,height,[],0),'')
    assert.equal(contact({...s,x:s.x+.18},height,[],0),'Encallado')
    // She ploughs on a little, a metre or two, and stops for good.
    const touch={...s}
    for(let k=0;k<240;k++){
      const p={x:s.x,z:s.z,heading:s.heading}
      step(s,defaults(),dt)
      resolveContact(s,p,height,[])
    }
    const slid=Math.hypot(s.x-touch.x,s.z-touch.z)
    assert.ok(slid>.1&&slid<4,String(slid))
    const held={...s}
    for(let k=0;k<180;k++){
      step(s,defaults(),dt)
      assert.equal(resolveContact(s,held,height,[]),undefined)
      assert.equal(refloat(s,hit,height,[],0,dt),false)
    }
    assert.equal(s.damage,held.damage)
    assert.equal(s.x,held.x)
    assert.equal(s.z,held.z)
  }
  assert.ok(run('j80',1.2).d<j.d-18)
  const high=run('ilca',1.2,0)
  assert.equal(high.hit.bank.keel,false)
  assert.equal(high.hit.loss,0)
  assert.ok(high.d>1&&high.d<2)
  assert.equal(contact(at('ilca',-4,0),height,[],1.2),'Encallado')
})

test('Una orza más corta o un nivel mayor liberan sin desplazar ni reparar',()=>{
  for(const [id,level,down] of [['ilca',.4,0],['j80',.4,1],['oceanis',1.2,1]]){
    const {s,hit}=run(id)
    const {damage,x,z}=s
    s.board=down
    assert.ok(refloat(s,hit,height,[],level,0))
    assert.ok(!s.grounded)
    assert.equal(s.x,x)
    assert.equal(s.z,z)
    assert.equal(s.damage,damage)
    assert.equal(contact(s,height,[],level),'')
  }
})

test('La bajada de marea no cobra un impacto y la ayuda respeta un obstáculo',()=>{
  const s=at('oceanis',19)
  assert.equal(contact(s,height,[],1.2),'')
  const hit=resolveContact(s,{x:s.x,z:s.z,heading:s.heading},height,[],undefined,0)
  assert.equal(hit.reason,'Encallado')
  assert.equal(hit.loss,0)
  assert.equal(hit.closing,0)
  const {x,z}=s
  hit.bank.towing=true
  const other=[{x:x-7,z,radius:1,vx:0,vz:0}]
  for(let i=0;i<300&&hit.bank.towing;i++){
    assert.equal(refloat(s,hit,height,other,0,dt),false)
  }
  assert.ok(hit.bank.blocked&&!hit.bank.towing&&s.grounded)
  assert.ok(s.x<x&&s.x>x-3)
  hit.bank.towing=true
  hit.bank.blocked=false
  let steps=0
  while(s.grounded&&steps++<5000){
    const prev=s.x
    refloat(s,hit,height,[],0,dt,{from:270,wind:12})
    assert.ok(s.x<=prev&&prev-s.x<=1.5*dt+1e-8)
    assert.ok(Math.abs(s.z-z)<3)
  }
  assert.ok(steps>200&&steps<1500&&!s.grounded)
  // Bow out to sea and off the wind.
  assert.ok(Math.abs(Math.abs(s.heading-270)-62)<16)
  assert.equal(s.damage,0)
  assert.equal(contact(s,height,[],0),'')
  assert.ok(s.speed*Math.sin(s.heading*Math.PI/180)+s.sway*Math.cos(s.heading*Math.PI/180)<0)
})

test('Las dos puntas del Oceanis, la carta, el cambio de barco y el traslado respetan el banco',()=>{
  const x=bankLimit(z,keelDraft('oceanis'),0)
  assert.equal(shallow({x:x-.01,z},2,0),false)
  assert.equal(shallow({x:x+.01,z},2,0),true)
  for(const [heading,arm] of [[90,.662],[270,-.815]]){
    const s={...at('oceanis',0),x:x-.5,heading}
    assert.equal(sandContact(s,0).arm,arm)
    assert.equal(contact(s,height,[],0),'Encallado')
    assert.equal(contact(s,height,[],1.2),'')
  }
  const p=at('ilca',11)
  assert.match(departureProblem(p,'ilca',height,0,[]),/calado/)
  assert.equal(departureProblem(p,'ilca',height,0,[],[],0),'')
  assert.equal(departureProblem(p,'j80',height,1.2,[]),'')
  assert.match(departureProblem(p,'oceanis',height,1.2,[]),/calado/)
  assert.match(departureProblem(at('ilca',-4),'ilca',height,1.2,[]),/Paso cerrado/)
  for(const v of [3120,3216,4336,4510])assert.equal(bankLimit(v,2,0),undefined)
  assert.equal(underKeel(start('j80'),0),Infinity)
})

test('ILCA · la pala bascula sobre el perno de popa y reduce el gobierno antes de tocar con la orza',()=>{
  const boat=new T.Group(),helm=new T.Group(),boom=new T.Group()
  boat.add(helm,boom)
  boom.position.set(0,.9,-1.22)
  const update=buildDinghy(boat,helm,boom)
  const blade=helm.getObjectByName('Pala abatible')
  const board=boat.getObjectByName('Orza')
  const s={...at('ilca',7.8,0),heading:270}
  const lift=rudderLift(s,0)
  assert.ok(lift>.5&&lift<1.2)
  assert.equal(rudderLift(s,.8),0)
  assert.equal(rudderLift({...s,boat:'j80'},0),0)
  const extent=(down,angle)=>{
    update(.25,.7,down,angle)
    boat.updateMatrixWorld(true)
    const bounds=new T.Box3().setFromObject(blade,true)
    const orza=new T.Box3().setFromObject(board,true)
    return {pin:blade.getWorldPosition(new T.Vector3()),depth:-bounds.min.y,tail:bounds.max.z,draft:-orza.min.y}
  }
  const lowered=extent(1,0),raised=extent(0,lift)
  assert.ok(lowered.pin.distanceTo(raised.pin)<1e-8)
  assert.ok(Math.abs(lowered.depth-.505)<.001)
  assert.ok(raised.depth<.31&&raised.tail>lowered.tail+.12)
  assert.ok(Math.abs(raised.draft-keelDraft('ilca',0))<.005)
  assert.ok(Math.abs(lowered.draft-raised.draft-.44)<1e-5)
  const high={...s},input={...defaults(),tiller:.7}
  step(s,input,dt,0)
  step(high,input,dt,1.2)
  assert.ok(Math.abs(s.yaw)<Math.abs(high.yaw)*.7)
  assert.ok(s.speed<high.speed)
})

test('ILCA · la retenida roja gira con la caña, sigue la pala y salva la cubierta hasta su mordaza',()=>{
  const boat=new T.Group(),helm=new T.Group(),boom=new T.Group()
  boat.add(helm,boom)
  boom.position.set(0,.9,-1.22)
  const update=buildDinghy(boat,helm,boom)
  const blade=helm.getObjectByName('Pala abatible')
  const line=boat.children.find(m=>m.isInstancedMesh)
  const mat=new T.Matrix4()
  for(const angle of [-1,-.5,0,.5,1])for(const lift of [0,.48,.85,1.29]){
    helm.rotation.y=-angle*.76
    update(angle,.45,0,lift)
    boat.updateMatrixWorld(true)
    let prev=new T.Vector3(-.035,-.144,-.036).applyMatrix4(blade.matrixWorld)
    const end=new T.Vector3(-.026,.008,-.344).applyMatrix4(helm.matrixWorld)
    for(let i=36;i<54;i++){
      line.getMatrixAt(i,mat)
      const a=new T.Vector3(0,-.5,0).applyMatrix4(mat)
      const b=new T.Vector3(0,.5,0).applyMatrix4(mat)
      assert.ok(a.distanceTo(prev)<(i===36 ? .00051 : .00101))
      for(const p of [a,b]){
        if(p.z<=2.115)assert.ok(p.y>=.236,`La retenida atraviesa el espejo a ${p.z}, altura ${p.y}`)
      }
      prev=b
    }
    assert.ok(prev.distanceTo(end)<.00051)
  }
})
