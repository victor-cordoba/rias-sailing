import test from 'node:test'
import assert from 'node:assert/strict'
import {bridgeExposure} from '../src/rande-espejo.ts'
import {bridgeLight} from '../src/bridge-light.ts'
import {rande} from '../src/navigation.ts'
import {vistas} from '../scripts/qa/rande-espejo.mjs'

test('El reflejo por facetas solo sustituye a la imagen plana en calidad estándar y cerca de Rande',()=>{
  const sample=(m,quality,fog=0,chop=0)=>bridgeExposure(rande.x+m,rande.z,quality,fog,chop)
  for(const q of [0,1,2.01,3,4])assert.equal(sample(0,q),0)
  for(const q of [1.25,1.5,2]){
    assert.ok(sample(0,q)>.8)
    assert.equal(sample(1550,q),sample(0,q))
    assert.ok(sample(1750,q)>0&&sample(1750,q)<sample(1550,q))
    assert.equal(sample(2000,q),0)
    assert.equal(sample(-3100,q),0)
    assert.ok(sample(1200,q,.002)<sample(1200,q,.0001)*.01)
    assert.ok(sample(250,q,0,1.3)<sample(250,q,0,.2))
    let last=1
    for(let i=0;i<=2010;i++){
      const value=sample(i,q,.0004,.86)
      assert.ok(value>=0&&value<=last)
      if(i)assert.ok(last-value<.004)
      last=value
    }
  }
})

test('El sombreado de los vértices conserva solo el Sol al reflejar la estructura por píxel',()=>{
  const up={x:0,y:1,z:0},dark=bridgeLight(up,1)
  const {x,z}=rande
  assert.equal(dark(x,z),.51)
  assert.ok(dark(x,z,up,.95)<.28)
  assert.equal(dark(x,z,up,0),dark(x,z))
  assert.equal(bridgeLight({x:0,y:-1,z:0},1)(x,z),1)
  for(const level of [-1.8,0,2.3]){
    const shade=bridgeLight({x:.51,y:.73,z:-.46},.63,level)
    for(let i=-320;i<=320;i++){
      const east=x+i*.5,south=z+i*.27
      assert.equal(shade(east,south),shade(east,south,up,0))
    }
  }
})

test('La toma longitudinal usa el eje real de la carretera y conserva el ojo a 2,42 metros',()=>{
  const {ojo,mira}=vistas.eje,a=rande.bearing*Math.PI/180
  const transverse=([x,,z])=>(x-rande.x)*Math.cos(a)+(z-rande.z)*Math.sin(a)
  assert.ok(Math.abs(transverse(ojo))<1e-9&&Math.abs(transverse(mira))<1e-9)
  assert.equal(ojo[1],2.42)
  assert.deepEqual(ojo,vistas.pierna.ojo)
  assert.deepEqual(vistas.pila.ojo,vistas.revuelto.ojo)
  assert.notEqual(vistas.pila.mar,vistas.revuelto.mar)
  assert.equal(vistas.timon.puesto,'rueda')
})
