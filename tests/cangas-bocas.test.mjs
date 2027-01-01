import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three/webgpu'
import {buildSalgueiron,salgueironMouths} from '../src/cangas-salgueiron.ts'
import {salgueironWater} from '../src/cangas-desagues.ts'

const frames=salgueironMouths().map(q=>({...q,pieces:[]}))
buildSalgueiron((x,z,a)=>{
  const c=Math.cos(a),s=Math.sin(a)
  const frame=frames.find(p=>p.x===x&&p.z===z&&p.angle===a)
  return {
    at:(u,v)=>({x:x+u*c+v*s,z:z-u*s+v*c}),beam(){},slope(){},
    put(tone,u,y,v,w,h,d,kind){
      frame?.pieces.push({kind,tone,front:u+w/2,low:y-h/2,high:y+h/2,left:v-d/2,right:v+d/2})
    }
  }
})

function opening({pieces,y}){
  const wall=pieces.filter(p=>p.kind==='wall')
  const left=wall.find(p=>p.right<0),right=wall.find(p=>p.left>0)
  const sill=wall.find(p=>p.low<y&&p.left<0&&p.right>0)
  const lintel=wall.find(p=>p.low>y&&p.left<0&&p.right>0)
  const recess=pieces.find(p=>p.kind==='balcony')
  assert.ok(left&&right&&sill&&lintel&&recess)
  return {left,right,sill,lintel,recess}
}

test('Salgueirón · dos cercos de piedra, con las jambas a ras del umbral y bajo el dintel',()=>{
  assert.equal(frames.length,2)
  for(const frame of frames){
    const {left,right,sill,lintel,recess}=opening(frame)
    assert.equal(frame.pieces.length,5)
    assert.equal(sill.high,frame.y)
    assert.equal(sill.front,frame.lip)
    assert.ok(Math.abs(right.left-left.right-.77)<1e-7)
    assert.ok(Math.abs(lintel.low-sill.high-.63)<1e-7)
    assert.ok(recess.left<=left.right&&recess.right>=right.left)
    assert.ok(recess.low<=sill.high&&recess.high>=lintel.low)
    for(const side of [left,right]){
      assert.ok(Math.abs(side.low-sill.low)<1e-7&&side.high>=lintel.low)
      assert.ok(side.left>=lintel.left&&side.right<=lintel.right)
      assert.ok(recess.front<side.front&&side.front<lintel.front&&lintel.front<sill.front)
    }
  }
})

test('Salgueirón · el granito del norte es más claro, con el mismo umbral y fondo',()=>{
  const [north,south]=frames.map(opening)
  for(const part of ['left','right','lintel'])for(const shift of [0,8,16]){
    const channel=p=>p.tone>>shift&255
    assert.ok(channel(north[part])>channel(south[part]))
  }
  assert.equal(north.sill.tone,south.sill.tone)
  assert.equal(north.recess.tone,south.recess.tone)
})

test('Salgueirón · las dos láminas de agua pasan entre las jambas incluso con lluvia',()=>{
  // Mar plano para aislar el arranque. cangas-desagues comprueba la
  // llegada de los chorros sobre el talud de 8 m y la malla de agua.
  const scene=new Scene(),draw=salgueironWater(scene,()=>-.4)
  const active=new Set()
  for(const rain of [false,true])for(const t of [0,11,27,35,58,90]){
    draw(-4758,-1554,t,()=>0,rain)
    const {index,attributes,drawRange}=scene.children[0].geometry
    const p=attributes.position,indices=new Set(index.array.subarray(0,drawRange.count))
    for(const frame of frames){
      const {left,right,sill,lintel,recess}=opening(frame)
      const c=Math.cos(frame.angle),s=Math.sin(frame.angle)
      for(const i of indices){
        const dx=p.getX(i)-frame.x,dz=p.getZ(i)-frame.z
        const u=dx*c-dz*s,v=dx*s+dz*c,y=p.getY(i)
        if(Math.abs(v)>1||u>sill.front+.001)continue
        assert.ok(u>recess.front&&y>sill.high&&y<lintel.low)
        assert.ok(v>left.right&&v<right.left)
        active.add([rain,frame.x].join('/'))
      }
    }
  }
  assert.equal(active.size,4)
  const [mesh]=scene.children
  mesh.material.map.dispose()
  mesh.material.dispose()
  mesh.geometry.dispose()
})
