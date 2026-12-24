import assert from 'node:assert/strict'
import test from 'node:test'
import {bowMount,helmMount,nextShot,shotName,shots,shoulder,steadied,steadyEye,wideField} from '../src/cameras.ts'
import {defaults,signed,start,step,wave} from '../src/sim.ts'
import {takeSea} from '../src/seaway.ts'
import {skipperPose} from '../src/skipper.ts'

const boats=['j80','ilca','cat16','oceanis']
test('el botón recorre todas las cámaras y vuelve al exterior',()=>{
  let shot='chase'
  const seen=shots.map(()=>shot=nextShot(shot))
  assert.equal(new Set(seen).size,shots.length)
  assert.equal(shot,'chase')
  for(const boat of boats)assert.equal(new Set(shots.map(id=>shotName(id,boat))).size,shots.length)
})
test('la cámara de amura va siempre por barlovento y rodea el estay al virar',()=>{
  for(const boat of boats){
    for(const boom of [-60,-24,-12,12,24,60])assert.ok(bowMount(boat,boom).eye[0]*boom<0,boat+' '+boom)
    const crossing=bowMount(boat,0).eye,settled=bowMount(boat,24).eye
    assert.ok(Math.abs(crossing[0])<1e-9&&crossing[2]<settled[2]-.9,boat)
    // No jumps: the camera glides while the boom swings across.
    for(let boom=-30;boom<30;boom+=.5){
      const a=bowMount(boat,boom).eye,b=bowMount(boat,boom+.5).eye
      assert.ok(Math.hypot(...a.map((v,i)=>v-b[i]))<.45,boat+' '+boom)
    }
  }
})
test('a bordo se mira por encima del hombro, con la persona delante',()=>{
  for(const boat of ['j80','ilca','oceanis'])for(const boom of [-24,24]){
    const head=skipperPose({boat,heel:0,time:0,boom},0).frames[1].p,eye=shoulder(head)
    assert.ok(eye[2]-head[2]>1.3&&eye[1]>head[1]&&Math.abs(eye[0])<Math.abs(head[0]))
  }
})
test('la caña lleva gran angular en móvil y en apaisado',()=>{
  for(const aspect of [.46,.75,1.33,2.16]){
    const field=wideField(aspect)
    assert.ok(field>=68&&field<=100)
    for(const boat of boats){
      const {pitch}=helmMount(boat,20)
      assert.ok(pitch*180/Math.PI+field/2>10,'Se ve el horizonte y la vela')
    }
  }
})

// Degrees a second that the horizon turns in the views tied to the hull.
function rocking(boat,wind,angle){
  const s=start(boat),c=defaults(),key={},eye=steadyEye(),hull=[],seen=[]
  Object.assign(c,{wind,sheet:angle<70?12:45})
  s.heading=c.from+angle
  let was,apart=0
  for(let i=0;i<70*60;i++){
    c.tiller=Math.max(-1,Math.min(1,signed(c.from+angle-s.heading)*.06))
    step(s,c,1/60)
    const r=takeSea(key,s,(x,z)=>wave(x,z,s.time,s.chop)),e=eye(r,s.time,s.chop)
    const now=[r.pitch,r.roll,r.pitch+e.pitch,r.roll+e.roll]
    if(i>20*60){
      hull.push(Math.hypot(now[0]-was[0],now[1]-was[1])*60);seen.push(Math.hypot(now[2]-was[2],now[3]-was[3])*60)
      apart=Math.max(apart,Math.hypot(e.pitch,e.roll))
    }
    was=now
  }
  const rms=a=>Math.sqrt(a.reduce((t,v)=>t+v*v,0)/a.length)*180/Math.PI
  return {hull:rms(hull),seen:rms(seen),apart:apart*180/Math.PI}
}
test('con 12 nudos la cámara va con el casco y con 20 o más se mece como con 12',()=>{
  assert.equal(steadied(1),0)
  assert.equal(steadied(13/12),0)
  assert.ok(steadied(20/12)>.35&&steadied(25/12)<=.5)
  for(const boat of boats)for(const angle of [50,110]){
    const calm=rocking(boat,12,angle)
    assert.equal(calm.seen,calm.hull,boat)
    for(const wind of [20,25]){
      const hard=rocking(boat,wind,angle)
      assert.ok(hard.seen<hard.hull*.8,`${boat} ${wind}: ${hard.seen} de ${hard.hull}`)
      assert.ok(hard.seen<calm.seen*1.25,`${boat} ${wind}: ${hard.seen} frente a ${calm.seen}`)
      // The eye never leaves the deck far behind: the cockpit stays in frame.
      assert.ok(hard.apart<11,`${boat} ${wind}: ${hard.apart}`)
    }
  }
})
test('la cámara no se queda atrás tras un salto, una pausa o sin barco',()=>{
  const eye=steadyEye(),still={pitch:0,roll:0,yaw:0}
  assert.deepEqual(eye(undefined,0,2),still)
  eye({pitch:0,roll:0,yaw:0},10,2)
  const moved=eye({pitch:.1,roll:-.1,yaw:.05},10.1,2)
  assert.ok(moved.pitch<0&&moved.roll>0&&moved.yaw<0)
  // Paused: nothing drifts.
  assert.deepEqual(eye({pitch:.1,roll:-.1,yaw:.05},10.1,2),moved)
  // A jump on the chart or a replay.
  for(const now of [40,3])assert.deepEqual(eye({pitch:.2,roll:.1,yaw:0},now,2).pitch,0)
})
