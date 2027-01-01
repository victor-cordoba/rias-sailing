import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {buildRande} from '../src/rande.ts'
import {footingLevel,shaftHeight,pylonTop,portalTop,sidePostTop,warningLight} from '../src/rande-elevacion.ts'
import {roadY} from '../src/rande-traffic.ts'
import {bridgeLight} from '../src/bridge-light.ts'
import {rande,halfSpan} from '../src/navigation.ts'
import {townLamps} from '../src/night-lights.ts'

const close=(a,b,eps=.001)=>assert.ok(Math.abs(a-b)<eps,a+' ≠ '+b)
const bridge=buildRande(new T.Scene(),[]).structure
function matrices(mesh){
  return Array.from({length:mesh.count},(_,i)=>{
    const m=new T.Matrix4()
    mesh.getMatrixAt(i,m)
    return m
  })
}

test('Rande · el fuste se mide desde la zapata y el tablero sigue en la rasante del juego',()=>{
  assert.equal(footingLevel,9.5)
  assert.equal(shaftHeight,118.6)
  close(pylonTop,128.1)
  assert.equal(roadY,48.4)
  const cap=bridge.children.find(m=>m.name==='Rande · pórticos de ampliación')
  for(const m of matrices(cap))close(m.elements[13],portalTop)
  assert.equal(cap.count,2)
})

test('Rande · los cuatro montantes tocan el intradós curvo, incluidos ambos cantos',()=>{
  const mesh=bridge.children.find(o=>o.geometry?.type==='BoxGeometry'&&o.count>1000)
  const members=matrices(mesh).filter(m=>Math.abs(m.elements[13]-(roadY+sidePostTop)/2)<.001)
  assert.equal(members.length,8)
  for(const m of members){
    const e=m.elements
    const height=Math.hypot(e[4],e[5],e[6])
    close(e[13]-height/2,roadY)
    const high=e[13]+height/2
    for(const end of [-.5,.5]){
      const z=e[14]+end*e[10],u=(16.37+z)/32.74
      // The outboard corner may touch the side of the extrusion.
      const soffit=portalTop-6.84+2*8.22*u*(1-u)
      assert.ok(high>soffit&&high<portalTop)
    }
  }
})

test('Rande · los 160 tirantes alcanzan la nueva cabeza sin elevar los anclajes del tablero',()=>{
  const rods=bridge.children.filter(m=>m.geometry?.type==='CylinderGeometry').flatMap(matrices)
  const stays=rods.filter(m=>Math.abs(m.elements[5])>5)
  assert.equal(stays.length,160)
  assert.equal(rods.length-stays.length,80) // ferrules of the widening
  for(const m of stays){
    const e=m.elements,y=e[13],dy=Math.abs(e[5])/2
    const lo=y-dy,hi=y+dy
    close(lo,roadY)
    assert.ok(hi>=pylonTop-24&&hi<=pylonTop-2.99)
  }
})

test('Rande · la sombra sigue la cabeza del pilono con dos niveles de marea',()=>{
  const h=rande.bearing*Math.PI/180,c=Math.cos(h),s=Math.sin(h)
  for(const level of [0,1.2])for(const side of [-1,1])for(const sign of [-1,1]){
    const x=sign*halfSpan,z=side*(11.8+130)
    const check=y=>{
      const d=Math.hypot(130,y-level)
      const sun={x:-side*c*130/d,y:(y-level)/d,z:-side*s*130/d}
      return bridgeLight(sun,1,level)(rande.x+s*x+c*z,rande.z-c*x+s*z,sun,0)
    }
    close(check(125),.51)
    close(check(portalTop+1),1)
  }
})
test('Rande · las cuatro luces rojas quedan sobre las coronaciones, sin afectar a los pretiles',t=>{
  const before=globalThis.document
  t.after(()=>{if(before)globalThis.document=before;else delete globalThis.document})
  globalThis.document={createElement:()=>({getContext:()=>({drawImage(){},getImageData:()=>({data:[0,0,0,255]})})})}
  const lamps=townLamps([{x:0,z:0,width:64,depth:64,image:{}}],[],()=>0)
  const beacons=lamps.filter(l=>l.y>110)
  assert.equal(beacons.length,4)
  for(const lamp of beacons){
    close(lamp.y,warningLight)
    assert.ok(lamp.y>portalTop&&lamp.r>lamp.g*10)
  }
  // Los halos pertenecen a los báculos. La cota de las ópticas bajas
  // se comprueba directamente sobre su vidrio en rande-calzada.test.mjs.
  assert.equal(lamps.filter(l=>Math.abs(l.y-roadY-11.23)<.001).length,30)
})
