import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {start,step,defaults} from '../src/sim.ts'
import {inWater} from '../src/capsize.ts'
import {swimPose} from '../src/rescue-view.ts'
import {placeHull} from '../src/player-boat.ts'

test('ILCA · cazar la escota no es virar: el patrón no se agacha ni cambia de banda antes de volcar',()=>{
  const s=start('ilca'),c={...defaults(),wind:19,sheet:5}
  c.from=(s.heading+90)%360
  let low=0
  for(let i=0;i<600&&!s.capsize;i++){
    step(s,c,1/60)
    low=Math.max(low,s.hiker?.low??0)
    assert.equal(s.hiker?.side,1)
  }
  assert.ok(s.capsize)
  assert.ok(low<.05,'agachado '+low)
})

for(const boat of ['ilca','cat16'])test(boat+' · al volcar la tripulación sigue a bordo y cae al agua desde su sitio, sin saltos',()=>{
  const cat=boat==='cat16'
  const s=start(boat),c={...defaults(),wind:cat?25:19,sheet:cat?22:5}
  c.from=(s.heading+90)%360
  const hull=new T.Group(),flat=()=>0
  for(let i=0;i<2400&&!s.capsize;i++)step(s,c,1/60)
  assert.ok(s.capsize)
  let last,seen=false
  while(s.capsize.phase==='fall'){
    placeHull(hull,s,0,flat)
    const p=swimPose(s,hull,flat)
    assert.equal(!p,!inWater(s))
    if(p){
      // Leaves from the high side, above the water, and never jumps.
      if(!seen)assert.ok(p.y>.3,'sale desde arriba '+p.y)
      else assert.ok(Math.hypot(p.x-last.x,p.y-last.y,p.z-last.z)<.3,'salto '+s.capsize.progress.toFixed(2)+' '+[p.x-last.x,p.y-last.y,p.z-last.z].map(v=>v.toFixed(2)))
      seen=true
      last=p
    }
    step(s,c,1/60)
  }
  assert.ok(seen)
  assert.ok(last.y<.1)
})
