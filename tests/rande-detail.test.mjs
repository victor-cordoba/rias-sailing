import assert from 'node:assert/strict'
import test from 'node:test'
import {readFile} from 'node:fs/promises'
import * as T from 'three/webgpu'
import {approach} from '../src/approach.ts'
import {contact,nearbyObstacles,rande} from '../src/navigation.ts'
import {start} from '../src/sim.ts'
import {coastField} from '../src/height-field.ts'
import {buildPort,portObstacles} from '../src/port.ts'
import {randeRafts} from '../src/rafts.ts'
import {buildRande} from '../src/rande.ts'
import {roadTraffic,roadY,trafficX} from '../src/rande-traffic.ts'

function setup(){
  const scene=new T.Scene(),discs=[],tick=buildRande(scene,discs)
  const bridge=tick.structure
  assert.equal(bridge.parent,scene)
  scene.updateMatrixWorld()
  return {bridge,discs,tick}
}
const close=(actual,expected,tolerance=.002)=>assert.ok(
  Math.abs(actual-expected)<tolerance,`${actual} frente a ${expected}`)

test('Rande conserva los 48 discos de la 0.41 y el vano de navegación',()=>{
  const {bridge,discs}=setup()
  assert.equal(discs.length,52)
  assert.equal(discs.filter(d=>!d.hull).length,48)
  close(bridge.position.x,rande.x)
  close(bridge.position.z,rande.z)
  close(bridge.rotation.y,(90-rande.bearing)*Math.PI/180)
  const remains=discs.filter(d=>!d.hull)
  function expect(x,z,radius){
    const p=approach(x,z),centre=bridge.localToWorld(new T.Vector3(p.x,0,p.z))
    const index=remains.findIndex(d=>d.radius===radius&&Math.hypot(centre.x-d.x,centre.z-d.z)<.001)
    assert.ok(index>=0,`Falta apoyo ${x},${z}`)
    remains.splice(index,1)
  }
  for(const side of [-1,1])for(const sign of [-1,1]){
    expect(side*200,sign*7,13)
    for(const u of [-9,9])expect(side*200+u,sign*15,3.5)
    for(let i=0;i<=8;i++)expect(side*(347+54*i),sign*8.6,5)
  }
  assert.equal(remains.length,0)
})

test('El intradós tiene cuatro almas, huecos, triangulación y cajones en las curvas',()=>{
  const {bridge}=setup()
  function hit(x,z){
    const p=approach(x,z)
    const origin=bridge.localToWorld(new T.Vector3(p.x,0,p.z))
    const ray=new T.Raycaster(origin,new T.Vector3(0,1,0))
    const first=ray.intersectObject(bridge)[0]
    return first&&first.point.y-p.rise
  }
  // Contactos geométricos del dibujo del juego, sin interpretar el gálibo.
  close(hit(0,0),roadY-.85)
  for(const s of [-1,1]){
    for(const z of [4.62,10.24])close(hit(0,z*s),roadY-3.66)
    close(hit(0,8.1*s),roadY-.85)
    assert.equal(hit(0,13*s),undefined)
    assert.ok(hit(2.5,13*s)<roadY-2)
    close(hit(0,18*s),roadY-2.08)
    assert.equal(hit(0,22*s),undefined)
    for(const x of [-710,-375,375,710]){
      close(hit(x,4.5*s),roadY-3.64)
      close(hit(x,0),roadY-.85)
    }
  }
})

test('Las celosías se instancian, se aligeran de lejos y vuelven con prismáticos',()=>{
  const {bridge}=setup(),eye=new T.PerspectiveCamera()
  const level=bridge.children.find(o=>o.isLOD)
  const frames=level.levels[0].object
  assert.ok(frames.isInstancedMesh)
  assert.equal(frames.count,134)
  function count(zoom){
    eye.position.copy(bridge.position).z+=2200
    eye.zoom=zoom
    eye.updateMatrixWorld()
    level.update(eye)
    let n=0,calls=0
    bridge.traverseVisible(o=>{
      if(!o.isMesh)return
      n+=(o.geometry.index?.count??o.geometry.attributes.position.count)*(o.isInstancedMesh?o.count:1)/3
      calls++
    })
    assert.ok(calls<=10)
    return n
  }
  const far=count(1)
  assert.equal(frames.visible,false)
  const near=count(6)
  assert.equal(frames.visible,true)
  assert.ok(far<42000&&near<62000&&near-far>15000)
})

test('Los carriles, la escucha y el dibujo comparten el mismo reloj incluso en pausa',()=>{
  const {bridge,tick}=setup()
  const cars=bridge.children.find(m=>m.instanceMatrix?.usage===T.DynamicDrawUsage)
  assert.equal(cars.count,roadTraffic.length*2)
  const matrix=new T.Matrix4(),pos=new T.Vector3()
  for(const time of [17.25,72,0]){
    tick(time)
    const version=cars.instanceMatrix.version
    tick(time)
    assert.equal(cars.instanceMatrix.version,version)
    roadTraffic.forEach(({start,z,speed,truck},i)=>{
      const p=approach(trafficX(start,speed,time),z)
      cars.getMatrixAt(i*2,matrix)
      pos.setFromMatrixPosition(matrix)
      close(pos.x,p.x)
      close(pos.z,p.z)
      close(pos.y,roadY+p.rise+(truck ? .85 : .56))
    })
  }
})

test('El Oceanis cruza en ambas direcciones sobre la malla de 8 m y encuentra bases y bateas',async()=>{
  const files=['vigo','harbours'].map(name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8'))
  const [area,details]=await Promise.all(files)
  const {height,patches}=await coastField(area,details)
  const {bridge,discs}=setup()
  buildPort(new T.Scene(),height)
  const all=[...portObstacles,...discs],near=nearbyObstacles(all,all.length)
  const boat=start('oceanis')
  const reason=({x,z},heading=95)=>contact({...boat,x,z,heading},height,near({x,z}))
  const sample=(x,z)=>bridge.localToWorld(new T.Vector3(x,0,z))
  for(const spot of randeRafts)assert.equal(reason(spot),'Colisión')
  for(const x of [-200,200])assert.equal(reason(sample(x,0)),'Colisión')
  const gap=sample(-175,-30)
  assert.equal(height(gap.x,gap.z),0)
  for(const heading of [95,275])assert.equal(reason(gap,heading),'')
  for(let u=-150;u<=175;u+=2.5)for(let v=-30;v<=30;v+=2.5){
    const p=sample(u,v)
    assert.ok(patches.some(tile=>tile.step===8&&tile.contains(p.x,p.z)))
    assert.equal(height(p.x,p.z),0)
    assert.equal(reason(p,95),'')
    assert.equal(reason(p,275),'')
  }
})
