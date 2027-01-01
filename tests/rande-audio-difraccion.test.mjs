import assert from 'node:assert/strict'
import test from 'node:test'
import {rande} from '../src/navigation.ts'
import {randeField} from '../src/rande-audio.ts'
import {roadTraffic,roadY} from '../src/rande-traffic.ts'

const a=rande.bearing*Math.PI/180,heading=rande.bearing-90
const lanes=[...new Set(roadTraffic.map(v=>v.z))]
function listen(off,y=2.7,sight=heading){
  return randeField(26,sight,{x:rande.x+off*Math.cos(a),z:rande.z+off*Math.sin(a),y})
}
const tyre=(off,z)=>listen(off).voices[lanes.indexOf(z)].occlusion

test('El canto de cada calzada tapa la rodadura antes de que el casco reciba su eco',()=>{
  const outside=listen(45)
  assert.equal(outside.cover,0)
  assert.ok(tyre(45,6.55)>.5)
  assert.ok(tyre(45,18)>.5)
  // A través de la ranura se proyecta el carril de la otra ala.
  assert.ok(tyre(45,-18)<.1)
  assert.ok(tyre(85,18)<.1)
  assert.ok(tyre(-45,18)<.1)
  for(const {occlusion} of listen(0).voices)assert.equal(occlusion,1)
  for(const {occlusion} of listen(0,roadY+10).voices)assert.equal(occlusion,0)
})

test('Las seis sombras acústicas son continuas y no cambian al mirar a popa',()=>{
  let previous
  for(let i=-400;i<=400;i++){
    const off=i/2,front=listen(off).voices,back=listen(off,2.7,heading+180).voices
    for(const [lane,{occlusion}] of front.entries()){
      assert.ok(occlusion>=0&&occlusion<=1)
      assert.equal(occlusion,back[lane].occlusion)
      if(previous)assert.ok(Math.abs(occlusion-previous[lane].occlusion)<.04)
    }
    previous=front
  }
})
