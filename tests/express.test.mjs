import test from 'node:test'
import assert from 'node:assert/strict'
import {alertSide,freighterHull,raceClock,race,advance,gateX,goal,points,sequence,gates,pierX,canal,delivered,patrols,cutter,flight,followX,safeX} from '../src/express.ts'

import * as T from 'three/webgpu'
import {expressCraft,landingParty,deckCrane,patrolCraft} from '../src/express-craft.ts'
import {expressRia} from '../src/express-ria.ts'
import {inletFloor,landingBeach} from '../src/express-beach.ts'
import {nightWater,exhaust} from '../src/express-sea.ts'

test('La clave requiere pausa y caduca al interrumpirla',()=>{
  const hit=sequence()
  const keys=(pause,delay=150)=>Array.from('cccccbbc',(key,i)=>hit(key,pause,i*delay)).filter(Boolean)
  assert.equal(keys(false).length,0)
  assert.equal(keys(true,4000).length,0)
  assert.equal(keys(true).length,1)
})
test('El pasillo ficticio deja margen para las puertas y la playa',()=>{
  for(let i=1;i<=gates;i++){
    const p=canal(i*600)
    assert.ok(Math.abs(p.x-gateX(i))+13<p.half)
  }
  assert.ok(pierX+11<canal(goal).half)
})

for(const jet of [false,true])test('Entrega nocturna · '+(jet?'moto':'planeadora'),()=>{
  function play(aim,turbo){
    const s=race(jet)
    advance(s,1,0,true)
    assert.equal(s.time,0)
    s.phase='loading'
    let boom=false,jump=false,fire=false
    for(let i=0;i<6500&&s.phase!=='finish';i++){
      const target=s.gate>gates?pierX:gateX(s.gate)
      const input=aim?(target-s.x)*.12:0
      advance(s,1/60,input,turbo)
      if(s.phase==='countdown')assert.equal(s.cargo,3)
      if(s.shock>0)boom=true
      if(s.jump>1)jump=true
      if(s.lock!==null)fire=true
      if(s.cargo<0||s.cargo>6||!Number.isFinite(s.x+s.distance+s.hull))assert.fail('Estado inválido')
    }
    assert.equal(s.phase,'finish')
    assert.ok(boom&&jump&&fire)
    const score=points(s)
    advance(s,1/60,1,true)
    assert.equal(points(s),score)
    return s
  }
  const good=play(true,true),steady=play(true,false),bad=play(false,false)
  assert.equal(good.distance,goal)
  assert.ok(delivered(good)&&delivered(steady))
  assert.equal(good.loaded,gates)
  assert.ok(good.time<steady.time)
  assert.ok(bad.hits>0&&bad.hull<100)
  assert.ok(!delivered(bad)&&points(bad)===0)
})

test('Los disparos conservan el punto de impacto y una avería grave termina la partida',()=>{
  const s={...race(),phase:'run',x:canal(patrols[1]-310).x,cargo:3,time:6,speed:58,distance:patrols[1]-310,patrol:1,gate:3,hull:12}
  advance(s,1/60,0,false)
  assert.equal(s.lock,s.x)
  for(let i=0;i<40;i++)advance(s,1/60,0,false)
  assert.equal(s.phase,'finish')
  assert.equal(s.hull,0)
  assert.equal(s.cargo,2)
})

test('Los seis encuentros son continuos y el disparo nace en la posición de la patrullera',()=>{
  for(let i=0;i<patrols.length;i++){
    const d=patrols[i]-310
    for(let a=d-500;a<=d+100;a+=2){
      const p=cutter(i,a),next=cutter(i,a+2)
      assert.ok(Number.isFinite(p.x+p.yaw+p.distance))
      assert.ok(Math.hypot(next.x-p.x,next.distance-p.distance)<1)
      assert.ok(Math.abs(p.x-canal(p.distance).x)<canal(p.distance).half-3)
    }
    const s={...race(),phase:'run',time:11,distance:d,patrol:i,speed:76,gate:1+Math.floor(d/600)}
    s.x=canal(d).x
    advance(s,1/60,0,false)
    const p=cutter(i,s.distance)
    assert.equal(s.launchX,p.x)
    assert.equal(s.launchD,p.distance)
    const target=s.aimX
    for(let t=1/60;t<flight+.04;t+=1/60)advance(s,1/60,1,false)
    assert.equal(s.aimX,target)
    assert.equal(s.hits,0)
    assert.equal(s.patrol,i+1)
  }
})

test('Sin el tercer fardo la playa no da puntos y agotar el tiempo no permite continuar',()=>{
  const s={...race(),phase:'run',cargo:2,distance:goal-.08,speed:6,x:pierX,patrol:6,gate:7}
  advance(s,1/60,0,false)
  assert.equal(s.phase,'finish')
  assert.equal(points(s),0)
  const late={...race(true),phase:'run',time:89.995,distance:4000,cargo:5,patrol:6,gate:7}
  advance(late,1/60,1,true)
  const x=late.x
  advance(late,1/60,1,true)
  assert.equal(x,late.x)
  assert.equal(late.phase,'finish')
  assert.equal(points(late),0)
})

test('Cascos distintos en dos lotes por vehículo y geometría válida de carga y entrega',()=>{
  for(const make of [g=>expressCraft(g,false),g=>expressCraft(g,true),g=>patrolCraft(g,false),g=>patrolCraft(g,true),landingParty,deckCrane]){
    const g=new T.Group()
    make(g)
    assert.ok(g.children.length>=1&&g.children.length<=2)
    for(const mesh of g.children){
      const geo=mesh.geometry
      for(const attr of Object.values(geo.attributes))assert.ok(attr.array.every(Number.isFinite))
      assert.ok(geo.index.array.every(i=>i<geo.attributes.position.count))
      assert.ok(geo.index.count<220000)
      geo.dispose()
      mesh.material.dispose()
    }
  }
  for(let z=0;z<goal;z+=7)assert.ok(Math.abs(nightWater(11,-z,15))<=.27)
})


test('La cámara sigue dentro de la calle de agua al rozar los dos muelles',()=>{
  for(const arm of [7.28,10.4,14,19.5,22.3])for(const side of [-1,1]){
    for(let d=960;d<3800;d+=1.3){
      const hull=safeX(110*side,d,arm<12?1.85:3.53)
      const eye=followX(hull,d,arm)
      for(const offset of [0,arm*.25,arm*.5,arm*.75,arm]){
        const near=992+16*Math.round((d-offset-992)/16)
        const block=canal(near)
        const x=hull+(eye-hull)*offset/arm
        assert.ok(Math.abs(x-block.x)<block.half-1,'La línea de visión corta el paseo en '+d)
      }
    }
  }
})

test('La meta en la arena y el humo de avería se pueden montar y liberar en cada carrera',()=>{
  const scene=new T.Scene()
  for(let i=0;i<2;i++){
    const coast=landingBeach(scene),smoke=exhaust(scene)
    const haze=scene.children.at(-1)
    const s=race()
    coast.draw(0,0)
    smoke.draw(s)
    assert.equal(scene.children[0].visible,false)
    assert.equal(haze.visible,false)
    s.hull=34;s.distance=goal
    coast.draw(s.distance,73)
    smoke.draw(s)
    assert.ok(scene.children[0].visible&&haze.visible)
    assert.equal(haze.material.depthWrite,false)
    assert.ok(haze.material.transparent)
    assert.ok(haze.instanceMatrix.array.every(Number.isFinite))
    for(const sign of [-1,1]){
      for(const d of [17.44,20.56])assert.equal(inletFloor(sign*4,d),1)
      assert.ok(inletFloor(sign*11,0)<0)
    }
    coast.dispose()
    smoke.dispose()
    assert.equal(scene.children.length,0)
  }
})

test('Un fotograma largo no concede metros después de los 90 segundos',()=>{
  const s={...race(),phase:'run',distance:goal-12,x:pierX,cargo:6,speed:285,time:89.999,gate:7,patrol:6}
  advance(s,.1,0,true)
  assert.equal(s.time,90)
  assert.equal(s.phase,'finish')
  assert.ok(s.distance<goal)
  assert.equal(delivered(s),false)
})

test('El reloj arcade da la misma carrera con diferentes cadencias y los avisos respetan cada orilla',()=>{
  const sample=hz=>{
    const s={...race(),phase:'run',cargo:3},tick=raceClock()
    for(let i=0;i<hz*12;i++)tick(s,1/hz,i<hz?1:0,i>=hz*7)
    return s
  }
  const reference=sample(60)
  for(const hz of [12,24,30,90,120])assert.deepEqual(sample(hz),reference)
  for(let d=700;d<3950;d+=41)for(const k of [-1,1]){
    const x=safeX(120*k,d,3.53)
    const s={...race(),x,lock:x,aimX:x,aimD:d}
    assert.equal(alertSide(s),-k)
    s.x-=9*k
    assert.equal(alertSide(s),0)
  }
})

test('El canal limita el dibujo de casas, luces y grúas al tramo de la carrera visible',()=>{
  const scene=new T.Scene(),channel=expressRia(scene)
  const blocks=scene.children[0].children.filter(child=>child.isGroup)
  assert.ok(blocks.length>2)
  for(let d=0;d<=goal;d+=10){
    channel.draw(d)
    const visible=blocks.filter(block=>block.visible)
    assert.ok(visible.length>=1&&visible.length<=4)
    for(const block of visible)for(const mesh of block.children){
      assert.ok(mesh.count<=mesh.instanceMatrix.count)
      assert.equal(mesh.visible,mesh.count>0)
    }
    if(d===0)assert.ok(blocks[0].visible&&!blocks.at(-1).visible)
    if(d===goal)assert.ok(!blocks[0].visible&&blocks.at(-1).visible)
  }
  channel.dispose()
  assert.equal(scene.children.length,0)
})

test('El carguero no atraviesa la lancha ni la cámara si se sale girando a babor',()=>{
  const side=freighterHull.x+freighterHull.halfBeam
  const tip=freighterHull.distance+freighterHull.halfLength
  for(const jet of [false,true])for(const aspect of [390/844,874/402]){
    const arm=(jet?.52:1)*(14+Math.max(0,1/aspect-1)*4)
    const s={...race(jet),phase:'countdown'}
    const tick=raceClock()
    tick(s,3,-1,false)
    let contact=false
    while(s.distance<tip+arm+12&&s.time<4){
      tick(s,1/60,-1,false)
      if(s.bump&&s.distance<tip){
        contact=true
        assert.ok(s.message.includes('cargueiro'))
      }
      if(s.distance<=tip+7)assert.ok(s.x>=side+(jet?1.85:3.53)-1e-6)
      const eye=followX(s.x,s.distance,arm)
      for(let i=0;i<=20;i++){
        if(s.distance-arm*i/20<=tip)assert.ok(s.x+(eye-s.x)*i/20>side)
      }
    }
    assert.ok(contact)
  }
})

test('La recogida en turbo se decide en el cruce exacto de la puerta',()=>{
  for(const side of [-1,1])for(const inside of [true,false]){
    const steer=inside?side:-side
    const s={...race(),phase:'run',x:gateX(1)+(inside?12.67:13.33)*side,steer,distance:599.94,speed:396}
    advance(s,1/60,steer,true)
    assert.equal(s.gate,2)
    assert.equal(s.loaded,inside?1:0)
    assert.equal(Math.abs(s.x-gateX(1))>13,inside)
  }
})

test('El eje longitudinal de las patrulleras coincide con la marcha en ambas orillas',()=>{
  for(let i=0;i<patrols.length;i++)for(let d=patrols[i]-740;d<patrols[i]-120;d+=4){
    const a=cutter(i,d),b=cutter(i,d+1)
    const dx=b.x-a.x,dz=a.distance-b.distance
    const agreement=(-Math.sin(a.yaw)*dx-Math.cos(a.yaw)*dz)/Math.hypot(dx,dz)
    assert.ok(agreement>.994)
  }
})
