import {markInView} from '../src/wind-dial.ts'
import {fitView} from '../src/chart-view.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import {alpha,course,lineUp,markGate,pins,signals,startBoat} from '../src/regatta.ts'
import {regattaFrame,regattaFocus,drawRegattaMap} from '../src/regatta-map.ts'

const sizes=[[148,103],[129,89],[134,70],[134,52]]
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)

test('Regata · norte arriba, extremos separados y la flota de salida dentro del widget',()=>{
  const race=lineUp(),s=startBoat()
  for(const [w,h] of sizes){
    const f=regattaFrame(race,s,w,h)
    const a=f.at(pins[0]),b=f.at(pins[1])
    assert.ok(gap(a,b)>34&&Math.abs(gap(a,b)-72*f.scale)<1e-8)
    for(const p of [...f.gate,s,...race.rivals.map(r=>r.s)])assert.equal(f.rim(p,5).out,false)
    const north=f.at({x:s.x,z:s.z-30}),east=f.at({x:s.x+30,z:s.z})
    assert.ok(north.x===f.boat.x&&north.y<f.boat.y)
    assert.ok(east.y===f.boat.y&&east.x>f.boat.x)
    assert.ok(Math.abs(gap(north,f.boat)-gap(east,f.boat))<1e-8)
    const heading=regattaFrame(race,{...s,heading:65},w,h)
    assert.deepEqual(heading.at(pins[1]),b)
  }
})

test('Regata · la indicación de borde conserva la tangente y sigue el rodeo ya puntuado',()=>{
  const race=lineUp(),s=startBoat()
  race.player.leg=1
  // On the starboard layline, with the first mark straight ahead.
  Object.assign(s,{x:930,z:-480,heading:325})
  for(const [w,h] of sizes){
    const far=regattaFrame(race,s,w,h)
    const target=far.at(signals(race,s).target)
    const x=target.x-far.boat.x,y=target.y-far.boat.y
    const dx=far.aim.x-far.boat.x,dy=far.aim.y-far.boat.y
    assert.ok(far.aim.out&&Math.abs(x*dy-y*dx)<1e-8&&x*dx+y*dy>0)
    const near=regattaFrame(race,{...s,x:alpha.x+24,z:alpha.z+2},w,h)
    assert.ok(!near.aim.out&&near.scale>far.scale)
  }
  Object.assign(race.player,{leg:2,rounding:1})
  Object.assign(s,{x:alpha.x-9,z:alpha.z-13,heading:260})
  const f=regattaFrame(race,s,148,103)
  assert.equal(f.leg,1)
  assert.deepEqual(f.gate,[markGate(1,4),markGate(1,45)])
  assert.ok(gap(f.aim,f.at(course[1]))>4)
  race.player.rounding=0
  const next=regattaFrame(race,s,148,103)
  assert.equal(next.leg,2)
  race.rivals[0].s.x+=5000
  assert.equal(regattaFrame(race,s,148,103).scale,next.scale)
})

test('Regata · en ceñida la flecha marca el rumbo de la amura y no la boya',()=>{
  const race=lineUp(),s=startBoat()
  race.player.leg=1
  s.time=20
  const flag=signals(race,s)
  assert.ok(flag.beating&&flag.hint.endsWith('Ceñida'))
  assert.ok(Math.hypot(flag.target.x-s.x,flag.target.z-s.z)<61)
  assert.equal(regattaFrame(race,s,148,103).aim.out,false)
})

test('Regata · llamada, meta y vuelta a dibujar sin deformar el contexto de la carta',()=>{
  const race=lineUp(),s=startBoat()
  let depth=0,pose
  const ctx={
    canvas:{width:400,height:296,clientWidth:134,clientHeight:52},
    save(){depth++},restore(){depth--},
    setTransform(...args){pose=args}
  }
  for(const op of ['fillRect','beginPath','moveTo','lineTo','closePath','fill','stroke',
    'setLineDash','fillText','arc','translate','rotate']){
    ctx[op]=(...args)=>assert.ok(args.every(n=>typeof n!=='number'||Number.isFinite(n)))
  }
  race.player.recall=true
  const f=regattaFrame(race,s,134,52)
  assert.deepEqual(f.flag.target,signals(race,s).target)
  assert.ok(gap(f.at(course[0]),f.aim)>5)
  assert.match(drawRegattaMap(ctx,race,s,false,()=>0),/Abrir carta de regata/)
  assert.deepEqual(pose,[400/134,0,0,296/52,0,0])
  Object.assign(race.player,{leg:4,finish:302,recall:false})
  assert.match(drawRegattaMap(ctx,race,s,true,()=>1),/Meta/)
  assert.equal(depth,0)
})

test('Regata · la carta ampliada muestra la misma zona que la tarjeta, más de cerca',()=>{
  const race=lineUp(),s=startBoat()
  race.player.leg=2
  Object.assign(s,{x:650,z:-615,heading:233})
  race.rivals[0].s.x+=5000
  const focus=regattaFocus(race,s)
  assert.ok(focus.includes(s)&&focus.includes(course[2])&&!focus.includes(race.rivals[0].s))
  const [w,h]=[353,560],card=regattaFrame(race,s,131,91)
  const {zoom}=fitView(focus,w,h,7)
  assert.ok(Math.min(w,h)*2**zoom/18520>2*card.scale)
  race.player.leg=4
  for(const p of pins)assert.ok(regattaFocus(race,s).includes(p))
})

test('Regata · la flecha señala la boya en la imagen y no la virada de la ceñida',()=>{
  const race=lineUp(),s=startBoat()
  race.player.leg=1
  s.time=20
  const flag=signals(race,s)
  assert.ok(flag.beating)
  assert.deepEqual(flag.mark,course[1])
  assert.equal(markInView(90,90),0)
  assert.equal(markInView(10,350),20)
  assert.equal(markInView(270,0),-90)
  race.player.missed=true
  const back=signals(race,s)
  assert.deepEqual(back.mark,back.target)
})
