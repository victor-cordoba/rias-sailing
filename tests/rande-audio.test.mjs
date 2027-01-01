import assert from 'node:assert/strict'
import test from 'node:test'
import {rande} from '../src/navigation.ts'
import {approach} from '../src/approach.ts'
import {randeField} from '../src/rande-audio.ts'
import {roadLength,roadTraffic,roadY,trafficX} from '../src/rande-traffic.ts'
import {sound} from '../src/storm.ts'

const a=rande.bearing*Math.PI/180,heading=rande.bearing-90
const at=(u,v,y=2.05)=>({
  x:rande.x+u*Math.sin(a)+v*Math.cos(a),z:rande.z-u*Math.cos(a)+v*Math.sin(a),y
})
const centre=at(0,0)
const near=(x,y,epsilon=1e-7)=>assert.ok(Math.abs(x-y)<epsilon,x+' ≈ '+y)

test('Los 50 vehículos de Rande conservan su carril y su vuelta en ambos sentidos',()=>{
  assert.equal(roadTraffic.length,50)
  assert.equal(roadTraffic.filter(v=>v.truck).length,10)
  assert.deepEqual([...new Set(roadTraffic.map(v=>v.speed))],[-25,-21,-18,25,21,18])
  for(const {start,speed,z} of roadTraffic){
    assert.equal(Math.sign(z),Math.sign(speed))
    for(const time of [-.25,0,27,7200]){
      const x=trafficX(start,speed,time)
      assert.ok(x>=-roadLength/2&&x<roadLength/2)
      near(trafficX(start,speed,time+roadLength/Math.abs(speed)),x)
    }
  }
})

test('El sonido de los dos camiones cruza a la derecha después de su paso visual',()=>{
  for(const [car,lane,when] of [[34,4,26.75579],[44,5,27.49012]]){
    const {start,speed,z,truck}=roadTraffic[car]
    assert.ok(truck)
    near(trafficX(start,speed,when),0,.001)
    const heard=when+Math.hypot(z,roadY-centre.y)/sound
    const voice=t=>randeField(t,heading,centre).voices[lane]
    assert.ok(voice(when).pan<-.03)
    assert.ok(voice(heard).truck>.9)
    near(voice(heard).pan,0,.02)
    assert.ok(voice(heard-2).pan<-.3&&voice(heard-2).doppler>1)
    assert.ok(voice(heard+2).pan>.3&&voice(heard+2).doppler<1)
  }
})

test('Al girar la cabeza se invierten los canales sin alterar el volumen ni el Doppler',()=>{
  const p=at(9,22)
  const f=randeField(28,heading,p),b=randeField(28,heading+180,p)
  f.voices.forEach(({level,pan,doppler},i)=>{
    near(pan,-b.voices[i].pan)
    near(level,b.voices[i].level)
    near(doppler,b.voices[i].doppler)
  })
})

test('La reflexión sigue la altura de los ojos, la marea, las alas y los accesos',()=>{
  const field=p=>randeField(27,heading,p)
  const mid=field(centre),high=field(at(0,0,4.05))
  near(mid.delay,2*(roadY-.85-centre.y)/sound)
  near(mid.water,2*(roadY-.85)/sound)
  near(mid.water-field({...centre,waterLevel:1.5}).water,3/sound)
  near(field(at(465,5)).delay,2*(roadY+approach(465,5).rise-3.64-centre.y)/sound)
  near(mid.delay-high.delay,4/sound)
  assert.equal(mid.cover,1)
  for(const side of [-1,1]){
    near(field(at(0,18*side)).delay,2*(roadY-2-centre.y)/sound)
    near(field(at(0,28*side)).cover,.5)
    assert.equal(field(at(0,55*side)).cover,0)
  }
  const road=approach(-654,0)
  assert.equal(field(at(road.x,road.z)).cover,1)
  assert.equal(field(at(0,0,54)).cover,0)
})

test('El tráfico se amortigua en el interior y bajo el agua, y desaparece fuera de la zona',()=>{
  const level=ear=>randeField(27,heading,ear)?.voices.reduce((n,v)=>n+v.level,0)
  assert.ok(level(centre)>level(at(0,140)))
  near(level({...centre,interior:true})/level(centre),.48)
  near(level({...centre,submerged:true})/level(centre),.1)
  for(const ear of [undefined,at(0,400),at(1120,0),{x:0,z:0},at(0,0,NaN)])
    assert.equal(level(ear),undefined)
})
