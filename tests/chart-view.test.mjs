import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fingers,fitView,pinchView,photoRect,roundLength} from '../src/chart-view.ts'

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

test('Encuadre · todos los puntos caben sin tapar la brújula ni la escala, y no amplía de más',()=>{
  const points=[{x:640,z:-600},{x:535,z:-558},{x:560,z:-620}]
  for(const [w,h] of [[353,560],[320,380],[980,620],[700,220]]){
    const {zoom,center}=fitView(points,w,h,7)
    const mpp=18520/(Math.min(w,h)*2**zoom)
    for(const p of points){
      const x=w/2+(p.x-center.x)/mpp,y=h/2+(p.z-center.z)/mpp
      assert.ok(x>43.9&&x<w-43.9&&y>63.9&&y<h-49.9)
    }
    assert.ok(mpp*Math.min(w,h)>89.9)
  }
  assert.ok(fitView([{x:0,z:0}],353,560,7).zoom<=7)
  assert.equal(fitView([{x:0,z:0},{x:9e5,z:0}],353,560,7).zoom,-2)
})

test('Escala · longitudes redondas',()=>{
  assert.deepEqual([14.5,18,41,74,116,231].map(roundLength),[10,20,50,50,100,200])
})
