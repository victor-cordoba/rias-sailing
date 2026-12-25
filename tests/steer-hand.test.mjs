import test from 'node:test'
import assert from 'node:assert/strict'
import {skipperPose} from '../src/skipper.ts'
import {catPose} from '../src/cat-pose.ts'
import {rimHand} from '../src/steer-hand.ts'
import {start,step,defaults} from '../src/sim.ts'
import {setTo} from '../src/reef.ts'

const apart=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
const limbs={cat16:[.316,.327],j80:[.318,.34],ilca:[.31,.346],oceanis:[.318,.34]}
function pose(boat,side,helm,wire=0){
  const s=Object.assign(start(boat),{crewSide:side,settle:0,wire,boom:-34*side,heel:-10*side,time:2,post:side})
  if(boat==='ilca')s.hiker={side,hold:side,goal:side,brace:0}
  return boat==='cat16'?catPose(s,helm,true):skipperPose(s,helm)
}

test('Timonel · la mano, el codo y el hombro acompañan la caña en los tres barcos de caña',()=>{
  for(const [boat,wire] of [['cat16',0],['cat16',2],['j80',0],['ilca',0]])for(const side of [-1,1]){
    let before
    for(let i=-50;i<=50;i++){
      const now=pose(boat,side,i/50,wire),{frames,base,grip}=now
      const hand=[4,10].find(k=>apart(frames[k].p,grip)<1e-6)
      assert.ok(hand)
      const [upper,fore]=limbs[boat],arm=[frames[hand-2],frames[hand-1]]
      assert.ok(Math.abs(Math.hypot(...arm[0].y)-upper)<1e-6,boat+' '+i)
      assert.ok(Math.abs(Math.hypot(...arm[1].y)-fore)<1e-6,boat+' '+i)
      if(before){
        // Goes the way of the tiller, and never jumps ahead of it. Hard
        // over in the dinghy the fist slides back a little along the tube.
        const moved=grip[0]-before.grip[0],led=base[0]-before.base[0]
        // Con la caña hacia él, el prolongador largo del J/80 gira por delante
        // de las costillas y el puño vuelve un poco hacia dentro, algo más
        // desde que el tubo deja un palmo de aire con el costado.
        assert.ok(moved*Math.sign(led)>(boat==='ilca'&&Math.abs(i)>31?-.045:boat==='j80'?-.03:-.012),[boat,side,i,moved].join(' '))
        assert.ok(apart(grip,before.grip)<.075,[boat,side,i,apart(grip,before.grip)].join(' '))
        assert.ok(apart(arm[1].p,before.elbow)<.12,[boat,side,i,'codo',apart(arm[1].p,before.elbow)].join(' '))
      }
      before={grip,base,elbow:arm[1].p}
    }
    const [a,b]=[-.35,.35].map(h=>pose(boat,side,h,wire))
    // El prolongador largo del J/80 corre de popa a proa: la mano acompaña
    // a la caña sobre todo hacia delante y hacia atrás.
    const travel=boat==='j80'?apart(b.grip,a.grip):Math.abs(b.grip[0]-a.grip[0])
    assert.ok(travel>.45*Math.abs(b.base[0]-a.base[0]),boat+' '+side)
  }
})

test('Oceanis · las palmas giran con la rueda y nunca la sueltan las dos a la vez',()=>{
  const d=1e-4
  for(let w=-2.36;w<=2.36;w+=.01){
    const rates=[-1,1].map(k=>(rimHand(w+d,k)-rimHand(w,k))/d)
    assert.ok(rates.some(r=>Math.abs(r-1)<.02),w+' '+rates)
  }
})

test('Oceanis · con las velas abajo se gobierna desde una rueda, y se cambia al virar',()=>{
  const s=Object.assign(start('oceanis'),{boom:0,rig:setTo('down')})
  assert.ok(Math.abs(skipperPose(s,0).frames[0].p[0])>.9)
  const c={...defaults(),wind:7}
  for(let i=0;i<240;i++){
    step(s,c,1/60)
    assert.ok(Math.abs(skipperPose(s,.3).frames[0].p[0])>.9)
  }
  // The post crosses over in one go and stays there.
  s.rig=setTo('full')
  s.post=1
  s.boom=0
  let last=s.post
  for(let i=0;i<120;i++){
    step(s,c,1/60)
    assert.ok(Math.abs(s.post-last)<.03)
    last=s.post
  }
  assert.equal(Math.abs(s.post),1)
})
