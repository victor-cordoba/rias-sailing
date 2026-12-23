import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {build,greeting,greetTime} from '../src/crew-greet.ts'
import {parseBody,crewSolver} from '../src/crew-body.ts'
import {parseHands} from '../src/crew-stand.ts'

// Infiesta waits outside the site, and still has to greet well.
const file=name=>new URL((name.startsWith('infiesta')?'../art/tripulacion/infiesta/':'../public/tripulacion/')+name,import.meta.url)
const read=name=>{
  const b=readFileSync(file(name))
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)
}
for(const id of Object.keys(greetTime))test(id+' saluda de pie, sin saltos, y vuelve al reposo',()=>{
  const {header,geo}=parseBody(read(id+'.bin')),hands=parseHands(read(id+'-manos.bin'))
  const {normal,weft}=geo.attributes
  assert.equal(weft.data,normal.data)
  assert.equal(weft.offset,0)
  assert.equal(weft.itemSize,4)
  assert.equal(weft.normalized,true)
  for(let i=0;i<header.vertices;i+=127){
    assert.ok(Math.abs(weft.getW(i)-Math.max(-1,normal.array[4*i+3]/127))<1e-6)
  }
  const b=build(header.joints,header.box[0][1]),{solve,matrices}=crewSolver(header)
  let before,most=0
  for(let t=-1;t<greetTime[id]+.5;t+=1/60){
    const {frames,shafts,open}=greeting(id,b,t,t+1)
    assert.equal(frames.length,14)
    assert(open>=0&&open<=1)
    for(const f of frames)for(const v of [f.p,f.x,f.y,f.z])assert(v.every(Number.isFinite),'t='+t)
    most=Math.max(most,open)
    solve(frames,shafts,true)
    assert(matrices.every(Number.isFinite))
    // An arm never folds up against its shoulder, and no elbow goes above it.
    for(const i of [2,8]){
      const root=frames[i].p,hand=frames[i+2].p,elbow=frames[i+1].p
      assert(Math.hypot(...root.map((v,k)=>v-hand[k]))>b.arm*.3,id+' brazo encogido t='+t.toFixed(2))
      assert(elbow[1]<root[1]+.02,id+' codo alto t='+t.toFixed(2))
    }
    // Heels on the boards.
    assert(frames[7].p[1]>b.ankle-.01&&frames[13].p[1]>b.ankle-.01)
    if(before)for(const i of [0,1,4,10])for(let k=0;k<3;k++)
      assert(Math.abs(frames[i].p[k]-before[i][k])<.09,id+' '+i+' t='+t.toFixed(2))
    before=frames.map(f=>[...f.p])
  }
  assert(most>.95)
  const calm=greeting(id,b,-1,9),done=greeting(id,b,greetTime[id]+.01,9)
  calm.frames.forEach((f,i)=>f.p.forEach((v,k)=>assert(Math.abs(v-done.frames[i].p[k])<.02)))
  // The finger file belongs to this very model.
  const count=geo.getAttribute('position').count
  assert(hands.index.length>3000&&hands.index.every(i=>i<count))
  assert(hands.lap.length&&hands.lap.every(i=>i<count))
  assert.equal(hands.greetNormal.length,4*hands.index.length)
  assert(existsSync(file(id+'-cara.webp')))
})
