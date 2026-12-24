import test from 'node:test'
import assert from 'node:assert/strict'
import {sunNet} from '../src/sun-net.ts'

test('Luz rebotada del mar · la red reparte toda la luz y repite sin costura',()=>{
  const size=128,nets=sunNet(size,256)
  const spread=net=>Math.sqrt(net.reduce((n,v)=>n+(v-1)**2,0)/net.length)
  for(const net of nets){
    assert.ok(Math.abs(net.reduce((n,v)=>n+v,0)/net.length-1)<1e-4)
    assert.ok(net.every(v=>Number.isFinite(v)&&v>=0))
    // The step across the border is like any other step.
    const step=i=>{
      let sum=0
      for(let j=0;j<size;j++)sum+=Math.abs(net[j*size+i]-net[j*size+(i+1)%size])
      return sum/size
    }
    const inner=Array.from({length:size-1},(_,i)=>step(i))
    assert.ok(step(size-1)<=Math.max(...inner)*1.05)
  }
  // Threads come to a focus farther up.
  assert.ok(spread(nets[1])>1.5*spread(nets[0]))
})
