import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fingers,pinchView,photoRect} from '../src/chart-view.ts'

test('PNOA 1-4 · la fila norte y el muelle coinciden a 2 m por píxel',()=>{
  const tile={x:-17920,z:1536,width:4096,depth:4096}
  const r=photoRect(tile,{x:-15136,z:1536},656,800,2)
  assert.deepEqual(r,{x:-1392,y:0,width:2048,height:2048})
  assert.equal(r.x+(-14106-tile.x)/2,515)
  assert.equal(r.y+(1900-tile.z)/2,182)
  assert.equal(photoRect(tile,{x:0,z:0},900,600,4),undefined)
})

test('Ampliación con dos dedos · conserva el punto bajo el centro móvil y limita la escala',()=>{
  const p=fingers({x:100,y:80},{x:180,y:80})
  const q=fingers({x:90,y:96},{x:250,y:96})
  const origin={x:-15600,z:1456}
  const view=pinchView(p,q,origin,4,3,400,300)
  assert.equal(view.zoom,4)
  assert.equal(view.center.x+(q.x-200)*2,origin.x+p.x*4)
  assert.equal(view.center.z+(q.y-150)*2,origin.z+p.y*4)
  assert.equal(pinchView(p,q,origin,4,5,400,300).zoom,5)
  assert.equal(pinchView(q,p,origin,4,-2,400,300).zoom,-2)
})
