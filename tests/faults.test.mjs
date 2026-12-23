import test from 'node:test'
import assert from 'node:assert/strict'
import {start,step,defaults,knot,apparent} from '../src/sim.ts'
import {coach} from '../src/assistance.ts'
import {breakRudder,canMend,faultOf,mend,workHalyard} from '../src/faults.ts'
import {setTo} from '../src/reef.ts'
import {boardAgain,pack,unpack} from '../src/saved.ts'

test('solo un golpe fuerte a popa o una varada dura averían el timón',()=>{
  const s=start('j80')
  assert.ok(!breakRudder(s,{loss:3,arm:-3,reason:'Colisión'})&&!breakRudder(s,{loss:20,arm:3,reason:'Colisión'}))
  assert.ok(breakRudder(s,{loss:7,arm:-3,reason:'Colisión'})&&s.fault==='rudder')
  const g=start('ilca')
  assert.ok(breakRudder(g,{loss:9,arm:1,reason:'Encallado'}))
  const turn=fault=>{
    const b={...start('j80'),speed:3,fault},c={...defaults(),tiller:.5}
    for(let i=0;i<120;i++)step(b,c,1/60)
    return Math.abs(((b.heading-285+540)%360)-180)
  }
  assert.ok(turn('rudder')<turn(undefined)*.45&&turn('rudder')>1)
})
function gale(plan,wind,seconds=300){
  const s=start('oceanis'),c={...defaults(),wind,from:(285+60)%360}
  s.rig=setTo(plan)
  let warned=0
  for(let i=0;i<60*seconds&&!s.fault;i++){
    c.sheet=coach(s,c).sheet
    const off=((s.heading-285+540)%360)-180
    c.tiller=Math.max(-1,Math.min(1,off*.07))
    step(s,c,1/60)
    workHalyard(s,apparent(s,c).speed,1/60)
    if(s.strain>.35)warned+=1/60
  }
  return {s,c,warned}
}
test('la driza rompe con todo el trapo y temporal, con aviso, y no con un rizo',()=>{
  const {s,c,warned}=gale('full',27)
  assert.equal(s.fault,'halyard')
  assert.ok(warned>15,'aviso '+warned)
  for(let i=0;i<180;i++)step(s,c,1/60)
  assert.equal(s.rig.main,0)
  assert.equal(gale('one',27).s.fault,undefined)
  assert.equal(gale('full',16).s.strain,0)
})
test('se repara parado: primero la avería y luego el casco',()=>{
  const s={...start('j80'),speed:3,fault:'rudder',damage:12}
  assert.ok(!canMend(s)&&!mend(s,1/60))
  s.speed=.2
  let t=0
  while(mend(s,1/60)&&t<9000)t++
  assert.ok(!s.fault&&s.damage===0)
  assert.ok(t/60>25&&t/60<40,String(t/60))
  s.speed=.3*knot
  assert.ok(!canMend(s),'sin nada que reparar')
})
test('la avería se guarda con la travesía',()=>{
  const s={...start('j80'),fault:'halyard'}
  const text=JSON.stringify(pack(s,defaults(),{place:0,tide:'',light:'',assist:''}))
  assert.equal(boardAgain(unpack(text)).fault,'halyard')
  assert.equal(faultOf('mastil'),undefined)
})
