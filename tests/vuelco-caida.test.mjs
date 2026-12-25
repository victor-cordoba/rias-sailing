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

test('Al entrar en el agua el tripulante se hunde un momento, sale a flote y se queda quieto',async()=>{
  const {plunge}=await import('../src/capsize.ts')
  assert.ok(Math.abs(plunge(0))<1e-9)
  let deepest=0
  for(let t=0;t<.65;t+=1/60)deepest=Math.min(deepest,plunge(t))
  assert.ok(deepest<-.2&&deepest>-.45,'se hunde '+deepest)
  assert.ok(plunge(.9)>0)
  assert.ok(Math.abs(plunge(3))<.002)
  // The pose carries the fall while in the air and the seconds in the water afterwards.
  const s=start('ilca'),c={...defaults(),wind:19,sheet:5}
  c.from=(s.heading+90)%360
  const hull=new T.Group(),flat=()=>0
  for(let i=0;i<600&&!s.capsize;i++)step(s,c,1/60)
  let first
  while(s.capsize.phase==='fall'){
    placeHull(hull,s,0,flat)
    const p=swimPose(s,hull,flat)
    if(p){
      first??=p
      assert.equal(p.wet,undefined)
      assert.ok(p.drop>=0&&p.drop<=1)
    }
    step(s,c,1/60)
  }
  assert.ok(first.drop>.95)
  for(let i=0;i<20;i++)step(s,c,1/60)
  placeHull(hull,s,0,flat)
  const p=swimPose(s,hull,flat)
  assert.equal(p.drop,undefined)
  assert.ok(p.wet>.3&&p.y<p.water-.1)
})
