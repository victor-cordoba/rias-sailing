import test from 'node:test'
import assert from 'node:assert/strict'
import {reliefShade} from '../src/relief.ts'

const w=65,k=32*w+32
function shade(height){
  const land=Float32Array.from({length:w*w},(_,k)=>height(k%w-32,Math.floor(k/w)-32))
  return reliefShade({land,width:w,rows:w,step:32})
}

test('MDT · no oscurece el agua, las playas, el borde ni la llanura',()=>{
  for(const z of [0,5,51,380])assert.ok(shade(()=>z).every(v=>v===255))
  const valleys=shade((x,y)=>5+19*Math.hypot(x,y))
  for(const i of [0,64,13*w+31,k,w*w-1])assert.equal(valleys[i],255)
  assert.ok(valleys[k+6]<255)
})

test('MDT · la misma vaguada tiene igual sombra al girarla y la cresta recibe más cielo',()=>{
  const gully=shade(x=>350+9*Math.abs(x))
  const ridge=shade(x=>350-9*Math.abs(x))
  const slope=shade(x=>350+9*x)
  assert.ok(gully[k]<slope[k]&&slope[k]<ridge[k])
  assert.equal(gully[k],shade((_x,y)=>350+9*Math.abs(y))[k])
  assert.equal(slope[k],shade(x=>350-9*x)[k])
})
