import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three/webgpu'
import {beats,clearSide,covered,film,landed,shot} from '../src/title.ts'
import {firstStart,starts} from '../src/navigation.ts'

test('Inicio · la primera salida y las guardadas conservan su número',()=>{
  assert.equal(starts[0].name,'Vigo · Náutico')
  assert.equal(starts[firstStart].name,'Ante las Cíes')
  // Las del norte van detrás: un viaje guardado recuerda el número de su salida.
  assert.equal(firstStart,25)
})

test('Inicio · tres planos y después un rodeo sin saltos hasta el corte',()=>{
  assert.notEqual(Math.sign(shot(.2).bearing),Math.sign(shot(.8).bearing))
  let last=shot(beats.name)
  for(let t=beats.name;t<beats.loop;t+=1/60){
    const now=shot(t)
    assert.ok(Math.abs(now.bearing-last.bearing)<.35&&Math.abs(now.reach-last.reach)<.1,'Salto en '+t)
    last=now
  }
  for(let t=0;t<200;t+=.25){
    const {bearing,reach}=shot(t)
    assert.ok(reach>=10&&reach<=31)
    if(t>beats.name)assert.ok(bearing>=58&&bearing<=98,'Fuera del arco despejado: '+bearing)
  }
})

test('Inicio · la cámara no se mete en tierra',()=>{
  assert.equal(clearSide({x:0,z:0},()=>-5),0)
  // Costa al este del barco: hay que filmar desde el otro lado.
  const turn=clearSide({x:0,z:0},x=>x>4?20:-5)
  assert.ok(Math.abs(turn)>=120,String(turn))
})

test('Inicio · al zarpar la cámara acaba exactamente en la de juego',()=>{
  const camera=new T.PerspectiveCamera(76,390/844),home=new T.Vector3(9,7,-12)
  const roll=(t,out,calm=false)=>{
    camera.position.copy(home)
    camera.lookAt(0,4,0)
    const facing=camera.quaternion.clone()
    film(camera,{x:0,z:0},0,t,out,0,calm)
    return {gap:camera.position.distanceTo(home),turn:camera.quaternion.angleTo(facing)}
  }
  assert.ok(roll(3,-1).gap>10)
  const end=roll(3,landed)
  assert.ok(end.gap<1e-6&&end.turn<1e-3)
  assert.ok(roll(3,landed-.02).gap<.1)
  assert.ok(roll(3,0,true).gap<1e-6,'Con movimiento reducido no hay vuelo')
  assert.ok(covered<landed)
})

test('Inicio · rótulos con contornos propios y sin depender de la letra',async()=>{
  for(const name of ['o','capitan','do','carallo']){
    const svg=await readFile(new URL('../public/regata-'+name+'.svg',import.meta.url),'utf8')
    assert.match(svg,/<path id="a" d="M/)
    assert.doesNotMatch(svg,/<text|href="http/)
    assert.ok(svg.length<4096)
  }
})
