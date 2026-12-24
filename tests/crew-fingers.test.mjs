import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {parseBody} from '../src/crew-body.ts'
import {articulate,parseFingers} from '../src/crew-fingers.ts'
import {peineta,rudeFor,rudePose,rudeTime} from '../src/crew-gesture.ts'
import {skipperPose} from '../src/skipper.ts'
import {start} from '../src/sim.ts'

const load=name=>{
  const file=readFileSync(new URL('../public/tripulacion/'+name,import.meta.url))
  return file.buffer.slice(file.byteOffset,file.byteOffset+file.length)
}

test('Dedos · el puño del archivo vuelve a su sitio y solo el corazón sale en la peineta',()=>{
  for(const id of ['gabi','infiesta','patoso','pirata','capitan','nemo']){
    const body=parseBody(load(id+'.bin')),f=parseFingers(load(id+'-dedos.bin'))
    assert.equal(f.body,body.header.vertices,id)
    assert.equal(f.bones.length,38,id)
    const p=body.geo.getAttribute('position'),before=p.array.slice(),hands=articulate(body.geo,f)
    assert.ok(hands,id)
    // Tip of a finger: the vertex of its last bone furthest from the wrist.
    const far=(side,finger)=>{
      const bone=f.bones.indexOf(`finger${finger}-3.${side?'R':'L'}`),wrist=body.header.joints[side?'hand.R':'hand.L']
      let most=0
      for(let i=0;i<f.vertices;i++)for(let k=0;k<4;k++)if(f.bone[4*i+k]===bone&&f.weight[4*i+k]>200){
        const q=f.index[i]
        most=Math.max(most,Math.hypot(p.getX(q)-wrist[0],p.getY(q)-wrist[1],p.getZ(q)-wrist[2]))
      }
      return most
    }
    for(const side of [0,1]){
      hands.reset()
      hands.shape(side,'puño','cerrada',[0,0,0,0,0])
      let off=0
      for(let i=0;i<p.array.length;i++)off=Math.max(off,Math.abs(p.array[i]-before[i]))
      assert.ok(off<.0002,id+' puño '+off)
      hands.shape(side,'cerrada','peineta',[1,1,1,1,1])
      assert.ok(p.array.every(Number.isFinite),id)
      const reach=[2,3,4,5].map(n=>far(side,n))
      assert.ok(reach[1]>.15&&reach[1]<.22,id+' corazón '+reach[1])
      for(const n of [0,2,3])assert.ok(reach[n]<.115,id+' dedo '+(n+2)+' '+reach[n])
      // Half way the last bone is as long as at the ends: it turns, it does not shrink.
      const tip=f.bones.indexOf(`finger3-3.${side?'R':'L'}`),own=[]
      for(let i=0;i<f.vertices;i++)if(f.bone[4*i]===tip&&f.weight[4*i]>250)own.push(f.index[i])
      const span=()=>{
        let most=0
        for(const q of own)most=Math.max(most,Math.hypot(p.getX(q)-p.getX(own[0]),p.getY(q)-p.getY(own[0]),p.getZ(q)-p.getZ(own[0])))
        return most
      }
      const whole=span()
      hands.shape(side,'cerrada','peineta',[.5,.5,.5,.5,.5])
      assert.ok(own.length>20&&whole>.012&&Math.abs(span()-whole)<.0002,id+' falange '+span()+' '+whole)
    }
    hands.reset()
    assert.deepEqual(p.array,before,id)
  }
})

test('Peineta · sin encargo nadie cambia de postura, y con él sube un solo brazo',()=>{
  assert.equal(rudeFor('infiesta'),undefined)
  const s=start('j80')
  s.post=1
  const pose=skipperPose(s,0)
  peineta('infiesta',{t:1,bearing:90})
  const wish=rudeFor('infiesta')
  assert.ok(wish)
  const act=rudePose(pose.frames,pose.shafts,wish,true)
  const free=pose.shafts[0]?1:0,f=free?8:2,busy=free?2:8
  assert.equal(act.fist.side,free)
  assert.ok(act.frames[f+2].p[1]>pose.frames[f+2].p[1]+.3,'la mano libre sube')
  assert.deepEqual(act.frames[busy+2],pose.frames[busy+2],'la otra sigue en la caña')
  assert.deepEqual(act.shafts[1-free],pose.shafts[1-free])
  assert.equal(act.fist.to,'peineta')
  assert.equal(act.hand,free)
  assert.ok(act.palm&&act.palm[0]<-.9,'la palma mira hacia él y el dorso al otro barco')
  for(const frame of act.frames)assert.ok([...frame.p,...frame.x,...frame.y,...frame.z].every(Number.isFinite))
  peineta('infiesta',{t:rudeTime()+.01,bearing:90})
  assert.equal(rudeFor('infiesta'),undefined)
  peineta('infiesta')
  assert.equal(rudeFor('infiesta'),undefined)
})
