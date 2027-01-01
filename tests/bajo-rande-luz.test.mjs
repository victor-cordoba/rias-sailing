import test from 'node:test'
import assert from 'node:assert/strict'
import {rande} from '../src/navigation.ts'
import {bridgeLight} from '../src/bridge-light.ts'
import {randeLighting,skyUnderRoad} from '../src/bajo-rande-luz.ts'

const a=(rande.bearing-90)*Math.PI/180,east=Math.sin(a),south=-Math.cos(a)
const at=(metres,u=0)=>[rande.x+east*metres-south*u,rande.z+south*metres+east*u]
const up={x:0,y:1,z:0},down={x:0,y:-1,z:0}
const west=degrees=>({x:-east*Math.cos(degrees*Math.PI/180),y:Math.sin(degrees*Math.PI/180),z:-south*Math.cos(degrees*Math.PI/180)})
const light=(m,sun=west(14),tide=0)=>randeLighting(...at(m),tide,sun)

test('Bajo el tablero disminuye el cielo visible sin apagar el sol rasante a popa',()=>{
  const cover=skyUnderRoad(0,46)
  assert.ok(cover>.35&&cover<.40)
  assert.equal(skyUnderRoad(30,46),skyUnderRoad(-30,46))
  assert.ok(cover>skyUnderRoad(30,46))
  assert.ok(light(0).ambient<.72)
  assert.ok(light(0,up,1.2).ambient<light(0,up,-1.2).ambient)
  assert.equal(light(0).beam,1)
  assert.ok(light(0,up).beam<.6)
  assert.equal(light(300).ambient,1)
  assert.deepEqual(randeLighting(150,-60,0,up),{ambient:1,beam:1,reach:40})
})

test('La sombra de tarde se separa del paso y se desplaza con la altura del sol y la marea',()=>{
  for(const altitude of [12,14,30,65]){
    const key=west(altitude)
    for(const tide of [-1.2,0,1.2]){
      const slope=1/Math.tan(altitude*Math.PI/180)
      const sole=(48.4-1.7-tide)*slope,sea=(48-tide)*slope
      const shadow=bridgeLight(key,1,tide)
      assert.ok(light(sole,key,tide).beam<.58)
      assert.ok(light(sole,key,tide).reach*key.y>48.4)
      assert.ok(shadow(...at(sea),down,0)<.58)
      for(const side of [-1,1]){
        assert.equal(light(sole+side*32,key,tide).beam,1)
        assert.equal(shadow(...at(sea+side*32),down,0),1)
      }
    }
  }
})

test('Por las dos ranuras entre calzadas entra luz cenital, también en el reflejo',()=>{
  const shade=bridgeLight(up,1)
  for(const k of [-1,1]){
    const open=at(13.1*k)
    assert.equal(shade(...open,down,0),1)
    assert.ok(shade(...at(18*k),down,0)<.55)
    assert.ok(shade(...at(9*k),down,0)<.55)
    assert.equal(shade(...open,up,.9),1)
    assert.ok(shade(...at(18*k),up,.9)<.3)
  }
})

test('La luz es continua en el borde y no prolonga la cámara de sombras lejos del puente',()=>{
  let prev=light(-300)
  for(let m=-300;m<=300;m+=.25){
    const next=light(m)
    assert.ok(Math.abs(next.beam-prev.beam)<.013)
    assert.ok(Math.abs(next.ambient-prev.ambient)<.005)
    prev=next
  }
  assert.equal(light(-900).reach,40)
  assert.equal(light(600,down).reach,40)
})
