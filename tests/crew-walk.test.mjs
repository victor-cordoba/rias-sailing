import assert from 'node:assert/strict'
import test from 'node:test'
import {changeWheel} from '../src/hiking.ts'
import {skipperPose} from '../src/skipper.ts'
import {build,greeting} from '../src/crew-greet.ts'
import {idleSeconds} from '../src/crew-idle-data.ts'

const gap=(a,b)=>Math.hypot(...a.map((n,i)=>n-b[i]))
function crossing(towards){
  const s={boat:'oceanis',time:27,post:-towards,afoot:undefined,boom:-towards*30,heel:0}
  const poses=[skipperPose(s,0)]
  while(poses.length<400){
    changeWheel(s,1,1/60)
    s.time+=1/60
    poses.push(skipperPose(s,0))
    if(s.post===towards)break
  }
  return {s,poses}
}

test('El patrón del Oceanis cruza andando: cada pie que apoya se queda en su sitio y nada salta',()=>{
  for(const towards of [1,-1]){
    const {s,poses}=crossing(towards)
    assert.equal(s.post,towards)
    assert.equal(s.afoot,undefined)
    assert.ok(poses.length>140&&poses.length<190)
    let faced=0,planted=0
    for(let i=1;i<poses.length;i++){
      const a=poses[i-1].frames,b=poses[i].frames
      for(const j of [0,1])assert.ok(gap(a[j].p,b[j].p)<.04,'salto del tronco en '+i)
      const feet=[7,13].map(j=>gap(a[j].p,b[j].p))
      // One foot always carries him. Its ankle only moves as the sole rolls.
      if(Math.min(...feet)<.004)planted++
      assert.ok(Math.min(...feet)<.016,'los dos pies resbalan en '+i+': '+feet)
      assert.ok(Math.max(...feet)<.09)
      faced=Math.max(faced,-b[0].z[0]*towards)
    }
    assert.ok(faced>.85,'no se gira hacia donde va')
    assert.ok(planted/poses.length>.8,'apoyado '+planted+' de '+poses.length)
  }
})

test('Una racha que devuelve la botavara no le hace dar la vuelta a medio camino',()=>{
  const s={post:-1,boom:-30}
  for(let i=0;i<60;i++)changeWheel(s,1,1/60)
  const half=s.post
  s.boom=30
  changeWheel(s,1,1/60)
  assert.ok(s.post>half)
  for(let i=0;i<400;i++)changeWheel(s,1,1/60)
  assert.equal(s.post,-1)
  // Without sails he stays at his wheel, and a new boat starts at one.
  const calm={boom:0}
  changeWheel(calm,0,1/60)
  assert.deepEqual([calm.post,calm.afoot],[1,undefined])
})

test('El reposo de pie cierra el bucle sin tirón y no separa las manos del cuerpo',()=>{
  const b=build({pelvis:[0,1,0],head:[0,1.62,0],'ua1.R':[.19,1.47,0],'fa1.R':[.19,1.18,0],'hand.R':[.19,.93,0],'grip.R':[.19,.85,0],
    'th1.R':[.1,.95,0],'shin.R':[.1,.52,0],'foot.R':[.1,.09,0]},0)
  let last
  for(let t=0;t<idleSeconds*2.1;t+=1/60){
    const {frames}=greeting('gabi',b,-1,t)
    if(last)for(const j of [0,1,4,10])assert.ok(gap(last[j].p,frames[j].p)<.006)
    last=frames
  }
})
