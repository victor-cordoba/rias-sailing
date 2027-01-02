import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import * as T from 'three/webgpu'
import {placeHull} from '../src/player-boat.ts'
import {start} from '../src/sim.ts'
import {buildSkipper} from '../src/skipper.ts'
import {makeWake} from '../src/wake.ts'

test('Estela proyectada · omite el dibujo vacío sin perder los rociones ni el arranque',()=>{
  const scene=new T.Scene(),grid=new T.PlaneGeometry(36,36,36,36).rotateX(-Math.PI/2)
  const wake=makeWake(scene,grid),ribbon=scene.children[0]
  const s={...start('oceanis'),heading:0,x:0,z:0,speed:0}
  const check=expected=>{
    assert.ok(ribbon.visible)
    assert.equal(ribbon.geometry.drawRange.count>0,expected)
    assert.equal(ribbon.material.visible,expected)
  }
  check(false)
  const advance=(dt,speed,cx=0)=>{
    s.speed=speed
    s.time+=dt
    s.z-=speed*dt
    wake(s,cx,s.z,()=>0)
  }
  advance(1,0)
  check(false)
  for(let i=0;i<12;i++)advance(.15,3.5)
  check(true)
  // Recortar la estela al borde de la malla no debe apagar los rociones.
  advance(.15,3.5,80)
  check(false)
  const drawn=[]
  scene.traverseVisible(o=>{if(o.isMesh&&o.material.visible)drawn.push(o.name)})
  assert.ok(drawn.includes('Rociones · proa'))
  advance(.15,3.5)
  check(true)
  advance(.15,0)
  check(true) // Persiste el rastro al parar.
  advance(9,0)
  check(false)
  advance(.15,3.5)
  check(true)
})

test('Cat 16 · cada patín proyecta la espuma por separado y vuelve tras el vuelco',()=>{
  const scene=new T.Scene(),boat=new T.Group(),flat=()=>0
  const wake=makeWake(scene,new T.PlaneGeometry(36,36,36,36).rotateX(-Math.PI/2))
  const s={...start('cat16'),x:0,z:0,heading:0,speed:6.5}
  const draw=()=>{
    wake(s,0,0,flat,0,boat)
    return scene.children.map(m=>m.visible&&m.material.visible)
  }
  for(const heel of [-16,16,0]){
    s.heel=heel
    s.time+=9 // Deja extinguirse el rastro anterior.
    placeHull(boat,s,0,flat)
    assert.deepEqual(draw(),[heel<=0,heel>=0])
  }
  s.capsize={phase:'swim'}
  assert.deepEqual(draw(),[false,false])
  s.capsize=undefined
  assert.deepEqual(draw(),[true,true])
})

test('Del Oceanis al J/80 y vuelta · manos, sombra y prolongador al cambiar de patrón',async t=>{
  // Se cargan los cuerpos, manos y dedos del juego sin decodificar las fotos.
  const doc=globalThis.document
  t.after(()=>{if(doc===undefined)delete globalThis.document;else globalThis.document=doc})
  globalThis.document={}
  t.mock.method(T.TextureLoader.prototype,'loadAsync',async()=>new T.Texture())
  t.mock.method(globalThis,'fetch',async url=>new Response(readFileSync(new URL('../public/'+url,import.meta.url))))
  const boat=new T.Group(),crew=buildSkipper(boat),tiller=new T.Group()
  t.after(()=>crew.dispose())
  async function helm(id,hull){
    const state={...start(hull),post:1,heel:-8.7,boom:-39,time:27}
    const update=()=>crew.update(state,.17,tiller,true,id,undefined,hull==='oceanis')
    // El modelo de pie pide las manos y el bajo de la chaqueta tras cargar el cuerpo.
    for(let i=0;i<2;i++){update();await new Promise(setImmediate)}
    update()
    const active=boat.children.filter(o=>o.visible)
    assert.equal(active.length,1)
    const [root]=active,parts=[]
    root.traverseVisible(o=>{if(o.isSkinnedMesh&&o.material.visible)parts.push(o)})
    const stick=hull==='j80'
    assert.equal(root.geometry.drawRange.count>0,stick)
    assert.equal(root.material.visible,stick)
    assert.ok(parts.some(o=>o.material.name==='Tripulante'))
    assert.equal(parts.some(o=>o.name==='A la rueda'),!stick)
    if(!stick)assert.ok(parts.some(o=>o.name==='De pie · '+id&&o.castShadow))
    return root
  }
  const captain=await helm('capitan','oceanis'),gabi=await helm('gabi','oceanis')
  assert.equal(captain.visible,false)
  assert.equal(await helm('gabi','j80'),gabi)
  assert.equal(await helm('gabi','oceanis'),gabi)
  assert.equal(await helm('capitan','oceanis'),captain)
  assert.equal(gabi.visible,false)
})

test('Sin modelo cargado, el cuerpo de reserva sigue a la rueda',()=>{
  const boat=new T.Group(),crew=buildSkipper(boat)
  crew.update(start('oceanis'),.17,new T.Group(),true,'nemo')
  const [root]=boat.children
  assert.ok(root.visible&&root.material.visible)
  assert.ok(root.geometry.drawRange.count>0)
  crew.dispose()
})
