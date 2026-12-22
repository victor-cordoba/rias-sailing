import test from 'node:test'
import assert from 'node:assert/strict'
import {Float32BufferAttribute} from 'three/webgpu'
import {trafficShade} from '../src/traffic-light.ts'

test('La sombra del tráfico sigue el casco y se retira en celdas demasiado grandes',()=>{
  const moving=[-8,0,8].map(z=>({x:-1777,z:z+721,radius:4.65}))
  const pos=new Float32BufferAttribute(new Float32Array(41*41*3),3)
  const tint=new Float32BufferAttribute(new Float32Array(41*41*3).fill(1),3)
  const step=new Float32Array(pos.count).fill(1)
  for(let k=0;k<pos.count;k++)pos.setXYZ(k,k%41-20,0,Math.floor(k/41)-20)
  const shade=trafficShade(moving,41,pos,tint,step,x=>Math.floor(20+x))
  const centre=20*41+20
  shade(-1777,721)
  assert.ok(tint.getX(centre)<.4)
  assert.ok(tint.getX(centre+10*41)<.8)
  assert.equal(tint.getX(centre+10),1)
  tint.array.fill(1)
  step.fill(24)
  shade(-1777,721)
  assert.ok(tint.array.every(x=>x===1))
  step.fill(1)
  for(const o of moving)o.x=1e6
  shade(-1777,721)
  assert.ok(tint.array.every(x=>x===1))
})
