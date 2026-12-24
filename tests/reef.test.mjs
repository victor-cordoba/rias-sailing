import test from 'node:test'
import assert from 'node:assert/strict'
import {start,step,defaults,knot} from '../src/sim.ts'
import {coach} from '../src/assistance.ts'
import {area,canHoist,hoisted,planOf,reefedMain,rolledJib,rigWords,setTo,workRig} from '../src/reef.ts'
import {pack,unpack,boardAgain} from '../src/saved.ts'
import {logbook} from '../src/logbook.ts'

function sail(boat,plan,wind,twa,seconds=60){
  const s=start(boat),c={...defaults(),wind},course=s.heading
  c.from=(course+twa)%360
  s.rig=setTo(plan)
  for(let i=0;i<seconds*60;i++){
    c.sheet=coach(s,c).sheet
    const off=((s.heading-course+540)%360)-180
    c.tiller=Math.max(-1,Math.min(1,off*.07))
    step(s,c,1/60)
  }
  return {knots:s.speed/knot,heel:Math.abs(s.heel)}
}
test('rizar endereza el barco; con poco viento frena y con mucho ayuda en ceñida',()=>{
  for(const boat of ['j80','oceanis']){
    const calm=['full','one','two','down'].map(p=>sail(boat,p,10,50))
    for(let i=1;i<4;i++)assert.ok(calm[i].knots<calm[i-1].knots-.25&&calm[i].heel<calm[i-1].heel,boat+i)
    assert.ok(calm[3].knots<.5&&calm[3].heel<.5,'sin velas no anda ni escora')
    const full=sail(boat,'full',25,48),one=sail(boat,'one',25,48)
    assert.ok(one.knots>full.knots+.5,boat+' '+one.knots+' '+full.knots)
    assert.ok(sail(boat,'two',25,48).heel<full.heel-8)
  }
})
test('la mayor solo sube cerca del viento y baja en cualquier rumbo',()=>{
  const r=setTo('down')
  r.plan='full'
  for(let i=0;i<1200;i++)workRig(r,120,12,1/60)
  assert.ok(r.main===0&&r.jib===1)
  assert.equal(rigWords(r,120,12,0,28),'Aproa al viento para izar')
  for(let i=0;i<1200;i++)workRig(r,30,12,1/60)
  assert.deepEqual([r.main,r.jib],[1,1])
  r.plan='down'
  for(let i=0;i<1200;i++)workRig(r,150,20,1/60)
  assert.equal(area(r),0)
  assert.ok(canHoist(150,2)&&Math.abs(area(hoisted())-1)<1e-9)
})
test('el paño rizado conserva la baluma y el foque enrollado su grátil',()=>{
  const cut=[1,-1,8,3.5],k=.8,c=reefedMain(cut,k)
  const chord=(q,v)=>q[3]*(1-v)*(1+(q[6]??.215)*v)
  for(const v of [0,.3,.7])assert.ok(Math.abs(chord(c,v)-chord(cut,1-k+k*v))<1e-9)
  const jib=[.85,-3.84,7.35,2.6,3.19,.43],half=rolledJib(jib,.5)
  assert.deepEqual([half[2],half[4],half[3]],[7.35,3.19,1.3])
  assert.ok(half[5]>jib[5])
})
test('las velas se guardan con la travesía y salen en la repetición',()=>{
  const s=start('oceanis'),c=defaults()
  s.rig=setTo('two')
  const extras={place:0,tide:'',light:'',assist:'',damage:0}
  const text=JSON.stringify(pack(s,c,extras))
  assert.deepEqual(boardAgain(unpack(text)).rig,setTo('two'))
  const old=JSON.parse(text)
  old.sails='otra'
  assert.equal(boardAgain(unpack(JSON.stringify(old))).rig.plan,'full')
  assert.equal(planOf('constructor'),'full')
  const log=logbook(),seen=start('oceanis')
  for(let i=0;i<120;i++){step(s,c,1/60);log.write(s,c)}
  log.read(1,seen,{...c})
  assert.ok(Math.abs(seen.rig.main-.62)<1e-6&&Math.abs(seen.rig.jib-.5)<1e-6)
})
