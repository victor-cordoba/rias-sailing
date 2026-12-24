import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {catFrame,catSkin,patin,rudderZ,fabric} from '../src/cat-lines.ts'
import {bar,strapX,tack,rake} from '../src/cat-rig.ts'
import {catPose} from '../src/cat-pose.ts'
import {buildCat} from '../src/cat16.ts'
import {catCrew} from '../src/cat-crew.ts'
import {crewFrames,skipperFigure} from '../src/skipper.ts'
import {catClearance,extension} from '../src/trapeze.ts'
import {start,step,defaults,knot} from '../src/sim.ts'
import {coach} from '../src/assistance.ts'
import {heelLift,catRightingArm} from '../src/displacement.ts'
import {fleet} from '../src/fleet.ts'
import {shapeOf,outlines} from '../src/hull-contact.ts'
import {findContact,contact} from '../src/navigation.ts'
import {resolveContact,refloat} from '../src/contact-response.ts'
import {occupied,footprints} from '../src/chart-travel.ts'
import {makeWake} from '../src/wake.ts'
import {placeHull} from '../src/player-boat.ts'
import {bankLimit,keelDraft,rudderLift,underKeel,sandContact} from '../src/samil-bank.ts'
import {vaoBeach} from '../src/beach-profile.ts'

const close=(a,b,d=1e-6)=>assert.ok(Math.abs(a-b)<d,a+' ≠ '+b)
const flat=()=>0
const cat=()=>({...start('cat16'),heading:0})
const mkTarget=hull=>({x:hull.x,z:hull.z,radius:6,vx:0,vz:0,hull})
function advance(s,c,seconds,auto=true){
  for(let i=0;i<60*seconds;i++){
    if(auto)c.sheet=coach(s,c).sheet
    step(s,c,1/60)
  }
  return s
}

test('Cat 16 · volumen conjunto, casco asimétrico y curva de estabilidad',()=>{
  let kg=0
  for(let j=0;j<90;j++){
    const f=catFrame(((j+.5)/90-.5)*5.05)
    assert.ok(f.edge>f.bottom&&f.w>0&&f.w<=.205)
    assert.ok(catSkin(f,-.56)>catSkin(f,.56))
    for(let i=0;i<64;i++)kg+=2*1025*5.05/90*f.w/32*Math.max(0,-catSkin(f,(i+.5)/32-1))
  }
  close(kg,295,3)
  for(let i=0;i<=30;i++){
    close(heelLift('cat16',i),heelLift('cat16',-i))
    close(catRightingArm(i),-catRightingArm(-i))
    close(catClearance(i),catClearance(-i))
    if(i>0)assert.ok(catRightingArm(i)>0)
  }
  assert.equal(catClearance(5),0)
  // The V keel sits 3 cm deeper, so the hull leaves the water a degree later.
  assert.ok(catClearance(16)>.18)
  assert.ok(catRightingArm(10)>.95&&catRightingArm(24)<catRightingArm(10))
})

test('Cat 16 · presión, extensión, par adrizante y pérdida de potencia al amollar',()=>{
  for(const sign of [-1,1]){
    const byMode=trapeze=>advance({...cat(),trapeze,boom:-sign*33},{...defaults(),wind:20,from:90*sign},40)
    const a=byMode('deck'),b=byMode('one'),c=byMode('both'),d=byMode('auto')
    assert.ok(-sign*a.heel>-sign*b.heel&&-sign*b.heel>-sign*c.heel)
    assert.ok(c.speed/knot>10&&c.speed<=19*knot&&c.crewSide===sign)
    assert.equal(extension(b,false),1)
    assert.equal(extension(b,true),0)
    for(const helm of [false,true])assert.equal(extension(d,helm),1)
    assert.ok(catClearance(d.heel)>.12)
    advance(c,{...defaults(),from:90*sign,wind:20,sheet:88},3,false)
    assert.ok(Math.abs(c.heel)<3)
    assert.equal(catClearance(c.heel),0)
  }
})

test('Cat 16 · virada con paso por el centro y sin cambio instantáneo de banda',()=>{
  const c={...defaults(),from:90,wind:21}
  const s=advance(cat(),c,25)
  c.from=270
  let center=false
  for(let i=0;i<1200;i++){
    const prev=s.crewSide
    c.sheet=coach(s,c).sheet
    step(s,c,1/60)
    assert.ok(Math.abs(s.crewSide-prev)<.03&&Math.abs(s.heel)<=30)
    if(Math.abs(s.crewSide)<.18){
      center=true
      assert.equal(extension(s,false)+extension(s,true),0)
    }
  }
  assert.ok(center&&s.heel>0&&s.crewSide===-1&&s.wire>1.95)
  advance(s,{...defaults(),wind:0},10)
  assert.ok(Math.abs(s.heel)<.05&&s.wire===0)
})

test('Cat 16 · cables en los ganchos, botas en el larguero y miembros de longitud estable',()=>{
  for(const side of [-1,1])for(const steering of [false,true])for(const helm of [-1,0,1]){
    const s={...cat(),time:4,wire:2,crewSide:side,heel:-side*15,boom:-23*side}
    const {frames,base,hook,grip}=catPose(s,helm,steering)
    assert.deepEqual(base,bar(helm))
    assert.deepEqual(hook,crewFrames.at(frames[0],0,.115,-.2))
    assert.ok(frames[1].p[0]*side>2&&hook[0]*side>1.5)
    assert.ok([frames[4],frames[10]].some(f=>f.p===grip))
    for(const i of [2,8]){
      close(Math.hypot(...frames[i].y),.316)
      close(Math.hypot(...frames[i+1].y),.327)
      close(Math.hypot(...frames[i+3].y),.442)
      close(Math.hypot(...frames[i+4].y),.43)
      close(frames[i+5].p[0],side*strapX)
    }
  }
})

test('Cat 16 · la cabeza libra la botavara al virar y al trasluchar',()=>{
  const mast=new T.Vector3(0,1,rake).normalize()
  const pin=new T.Vector3(...tack)
  const end=new T.Vector3(),p=new T.Vector3(),nearest=new T.Vector3()
  const spar=new T.Line3(pin,end),s=cat()
  for(let a=-58;a<=58;a+=2){
    s.boom=a
    end.set(0,0,2.752).applyAxisAngle(mast,a*Math.PI/180).add(pin)
    for(let i=-20;i<=20;i++){
      s.crewSide=i/20
      s.time=Math.abs(i*.31)
      s.heel=-i
      for(s.wire of [0,1,2])for(const helm of [true,false]){
        const {head,frames}=catPose(s,.27,helm)
        for(const j of [2,8]){
          for(const offset of [1,2,4,5]){
            const [x,y,z]=frames[j+offset].p
            assert.ok(y>=fabric(x,z)+.07)
          }
        }
        // Two overlapping spheres cover the face and the hat.
        for(const y of [.115,.206]){
          p.fromArray(crewFrames.at(head,0,y,0))
          spar.closestPointToPoint(p,true,nearest)
          assert.ok(nearest.distanceTo(p)>.18)
        }
      }
    }
  }
})

test('Cat 16 · espacio entre proas y golpe sobre un solo patín en carta y simulación',()=>{
  const s=cat(),h=shapeOf(s),o=mkTarget(h)
  assert.equal(outlines(h).length,2)
  assert.equal([...footprints([o,o,o])].length,2)
  assert.equal(occupied({x:0,z:-1.5},[o]),false)
  for(const side of [-1,1]){
    assert.ok(occupied({x:side*patin,z:-1.6},[o]))
    assert.equal(contact(s,flat,[{x:0,z:-.8,radius:.28}]),'')
    assert.equal(contact(s,flat,[{x:side*patin,z:-.8,radius:.1}]),'Colisión')
    const small=shapeOf({...start('ilca'),heading:0,z:-(fleet.ilca.length+5.05)/2+.02})
    assert.equal(findContact(s,flat,[mkTarget(small)]),undefined)
    small.x=side
    const hit=findContact(s,flat,[mkTarget(small)])
    close(hit.overlap.offset,side)
    const moving={...s}
    resolveContact(moving,{...s,z:.03},flat,[mkTarget(small)])
    assert.ok(side*moving.yaw>0)
  }
  const old=[...footprints([o])][0]
  h.heel=.3
  assert.notEqual([...footprints([o])][0],old)
})

test('Cat 16 · dos proas simultáneas, un solo impulso sin giro espurio',()=>{
  for(const id of ['cat16','oceanis']){
    const lead=shapeOf({...start(id),heading:0,z:-(fleet[id].length+5.05)/2-.001})
    const prev=cat(),s={...prev,z:-.021,speed:2},targets=[mkTarget(lead)]
    const hit=findContact(s,flat,targets)
    close(hit.overlap.depth,.02)
    close(hit.arm,2.525)
    close(hit.overlap.offset,0)
    const blow=resolveContact(s,prev,flat,targets)
    close(blow.closing,2)
    close(s.yaw,0)
    close(s.z,.001)
    assert.equal(contact(s,flat,targets),'')
  }
})

test('Cat 16 · las palas se levantan y tocan los patines en O Vao, con reflote por marea',()=>{
  for(const sign of [-1,1]){
    const x=-5360
    // The blades alone would reach the sand here. They kick up and she goes on.
    const free={...cat(),x,z:bankLimit(x,fleet.cat16.draft,0,vaoBeach)-rudderZ+.5,heading:0}
    assert.ok(underKeel(free,0)>0&&rudderLift(free,0)>.1)
    const z=bankLimit(x,keelDraft('cat16'),0,vaoBeach)-1.1
    const s={...cat(),x,z,heel:sign*12,speed:-1}
    assert.ok(underKeel(s,0)<0)
    const t=sandContact(s,0)
    assert.ok(sign*t.offset>.6)
    close(t.arm,-1.2)
    const hit=resolveContact(s,{...s,z:z-3},flat,[],undefined,0)
    assert.ok(hit.bank&&s.grounded)
    assert.ok(refloat(s,hit,flat,[],1,1/60))
    assert.equal(s.grounded,false)
  }
})

test('Cat 16 · la espuma y el rocío salen solo del patín mojado y se reanudan al adrizar',()=>{
  const boat=new T.Group(),scene=new T.Scene(),draw=makeWake(scene)
  const s={...cat(),speed:6.5}
  for(const heel of [0,-16,16,0]){
    s.heel=heel
    for(let i=0;i<16;i++){
      s.z-=.65
      s.time+=.1
      placeHull(boat,s,0,flat)
      draw(s,0,s.z,flat,0,boat)
    }
    assert.equal(scene.children.length,2)
    for(const [i,m] of scene.children.entries()){
      const a=m.geometry.attributes.color
      const wet=heel===0||(i?1:-1)*heel>0
      assert.equal(Array.from({length:68},(_,j)=>a.getW(j)).some(v=>v>.2),wet)
      assert.equal(m.children[0].visible,wet)
    }
  }
  draw(start(),0,0,flat)
  assert.equal(scene.children[1].visible,false)
})

test('Cat 16 · dos timones solidarios, dos personas y aparejo ligados al mismo modelo',()=>{
  const group=new T.Group(),tiller=new T.Group(),boom=new T.Group(),jib=new T.Group()
  group.add(tiller,boom,jib)
  const drive=buildCat(group,tiller,boom)
  const watch=catCrew(group),head=new T.Mesh(new T.PlaneGeometry(1,2))
  const s={...cat(),crewSide:1,wire:2}
  assert.equal(tiller.children.length,3)
  for(const helm of [-1,0,1]){
    drive(helm)
    close(tiller.children[0].rotation.y,tiller.children[1].rotation.y)
    close(tiller.children[2].position.x,bar(helm)[0])
    const eye=watch(s,'nemo',helm,boom,jib,head,true,true)
    assert.ok(eye.p[0]>2)
    assert.ok(group.getObjectByName('O Capitán do Carallo').visible)
    assert.ok(group.getObjectByName('Capitán Nemo').visible)
    const gear=group.getObjectByName('Cat 16 · Trapecios')
    assert.ok(gear.count>=20&&gear.count<=48)
  }
  watch(s,'gaspar',0,boom,jib,head,false,true)
  assert.equal(group.getObjectByName('Capitán Nemo').visible,false)
  assert.equal(group.getObjectByName('O Capitán do Carallo').visible,true)
  group.traverse(o=>{
    if(!o.isMesh)return
    for(const a of Object.values(o.geometry.attributes))assert.ok(a.array.every(Number.isFinite))
  })
})

test('Rostros · textura local, relieve y coordenadas fijadas a la ropa y la piel',()=>{
  for(const id of ['gabi','nemo','infiesta']){
    const actor=skipperFigure(id)
    const {geometry:g,material:m}=actor.mesh
    assert.equal(m.map.colorSpace,T.SRGBColorSpace)
    assert.equal(m.map.image.width,512)
    assert.ok(m.bumpMap.image.data.some(v=>v!==128))
    assert.equal(g.attributes.uv.count,g.attributes.position.count)
    assert.ok(g.attributes.uv.array.every(x=>x>=0&&x<=1))
  }
})

test('Cat 16 · los dos cruzan a su ritmo, agachados solo bajo la botavara',()=>{
  const c={...defaults(),from:90,wind:12}
  const s=advance(cat(),c,25)
  assert.ok(s.crew.helm>.9&&s.crew.mate>.9&&s.crew.helmLow===0&&s.crew.mateLow===0)
  c.from=270
  let low=0,first=0,kneeling=false
  for(let i=0;i<600;i++){
    const before=s.crew
    c.sheet=coach(s,c).sheet
    step(s,c,1/60)
    // Nadie cruza más deprisa de lo que se gatea por una lona.
    assert.ok(Math.abs(s.crew.helm-before.helm)<=1.15/60+1e-9)
    assert.ok(Math.abs(s.crew.mate-before.mate)<=1.45/60+1e-9)
    low=Math.max(low,s.crew.helmLow)
    if(!first&&s.crew.mate<-.9)first=s.crew.helm
    const {frames}=catPose(s,0,true)
    // Fuera de la sombra de la botavara va de rodillas, con el tronco levantado.
    if(Math.abs(s.crew.helm)<.6&&s.crew.helmLow<.05&&frames[1].p[1]>frames[0].p[1]+.3)kneeling=true
  }
  assert.equal(low,1)
  assert.ok(first>-.9,'el proel llega antes que el patrón')
  assert.ok(kneeling)
  assert.ok(s.crew.helm<-.9&&s.crew.mate<-.9&&s.crew.helmLow===0)
})
