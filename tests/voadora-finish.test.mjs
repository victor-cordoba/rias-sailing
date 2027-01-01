import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three/webgpu'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {consoleFinish,separateConsole} from '../src/launch-finish.ts'
import {sprayFilm,dropletMap} from '../src/launch-finish-wet.ts'
import {launchFittings} from '../src/launch-finish-fittings.ts'
import {launchHelm} from '../src/launch-helm.ts'
import {launchPanel} from '../src/launch-panel.ts'
import {launched} from '../src/launch.ts'
import {start} from '../src/sim.ts'

const bytes=readFileSync(new URL('../public/modelos/planeadora.glb',import.meta.url))
const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
const dry={speed:0,sea:0,rain:0,sun:1,air:0,impact:0,sinceImpact:8}

function hull(){
  const parent=new T.Group(),copy=scene.clone()
  copy.rotation.y=Math.PI
  parent.add(copy)
  let boat
  parent.traverse(o=>{if(o.material?.name==='Carbon_Fiber')boat=o})
  return {parent,boat}
}
test('El pupitre se separa a escala de metro sin mover una cara ni cortar el casco del arcade',()=>{
  const {parent,boat}=hull()
  parent.position.set(3442,1.43,-4731)
  parent.rotation.set(.15,1.19,-.37)
  const other=hull(),g=boat.geometry
  assert.equal(other.boat.geometry,g)
  const index=g.index.array.slice()
  parent.updateMatrixWorld()
  const pose=parent.matrixWorld.clone().invert().multiply(boat.matrixWorld)
  const point=new T.Vector3()
  const original=new Set()
  for(let i=0;i<g.attributes.position.count;i++){
    point.fromBufferAttribute(g.attributes.position,i).applyMatrix4(pose)
    original.add(point.toArray().map(a=>Math.round(10000*a)).join('/'))
  }
  assert.ok(launchPanel(parent))
  const shell=consoleFinish(parent),m=shell.mesh
  assert.equal(m.parent,parent)
  assert.equal(m.geometry.index.count,247*3)
  assert.equal(m.geometry.attributes.position.count,135)
  assert.equal(m.geometry.index.count+boat.geometry.index.count,index.length)
  assert.equal(other.boat.geometry,g)
  assert.deepEqual(g.index.array,index)
  assert.equal(boat.geometry.attributes.position,g.attributes.position)
  assert.equal(boat.geometry.attributes.normal,g.attributes.normal)
  for(let i=0;i<m.geometry.attributes.position.count;i++){
    point.fromBufferAttribute(m.geometry.attributes.position,i)
    assert.ok(original.has(point.toArray().map(a=>Math.round(a*10000)).join('/')))
    assert.ok(Math.abs(point.fromBufferAttribute(m.geometry.attributes.normal,i).length()-1)<1e-5)
  }
  assert.equal(m.material.isMeshPhysicalNodeMaterial,true)
  assert.ok(m.material.clearcoatNode&&m.material.normalNode&&m.material.roughnessNode)
  const s={...start(),launch:launched()}
  shell.update(s,1,1)
  assert.ok(shell.film.water>0)
  shell.update(start(),0,0)
  assert.equal(shell.film.water,0)
  assert.equal(separateConsole(parent),undefined,'El segundo recorte queda desactivado')
})
test('Una geometría ajena o una unión con la obra viva no pierde triángulos',()=>{
  const {parent,boat}=hull()
  boat.geometry=boat.geometry.clone()
  const initial=boat.geometry
  const {position}=initial.attributes
  for(let i=0;i<position.count;i++)position.setZ(i,0)
  assert.equal(consoleFinish(parent),undefined)
  assert.equal(initial,boat.geometry)
  assert.equal(consoleFinish(new T.Group()),undefined)
})
test('Lluvia, lavado y secado se miden en tiempo de juego y conservan su valor en pausa',()=>{
  const run=fps=>{
    const film=sprayFilm()
    const advance=(seconds,details)=>{for(let i=0;i<seconds*fps;i++)film.step(1/fps,{...dry,...details})}
    advance(12,{speed:14,sea:1})
    const spray=film.water,salt=film.salt
    assert.ok(spray>.19&&salt>.08)
    advance(12,{rain:1,sun:0})
    assert.ok(film.water>.88&&film.salt<salt/5)
    const water=film.water,trail=film.slide
    film.step(0,dry)
    assert.equal(film.water,water)
    assert.equal(film.slide,trail)
    assert.ok(trail>0&&trail<1)
    advance(180,{speed:18})
    assert.ok(film.water<.03)
    const dryAgain=film.water
    film.step(-.2,dry)
    assert.equal(film.water,0)
    assert.equal(film.salt,0)
    return [spray,salt,water,trail,dryAgain]
  }
  const coarse=run(30),fine=run(120)
  for(let i=0;i<fine.length;i++)assert.ok(Math.abs(coarse[i]-fine[i])<.0001)
})
test('El golpe de mar moja una vez. La ola quieta y el vuelo no proyectan agua sobre el puesto',()=>{
  const wet=[]
  for(const fps of [20,60,120]){
    const film=sprayFilm()
    film.step(1,{...dry,sea:1.8})
    film.step(1,{...dry,air:1,speed:28,sea:1.8})
    assert.equal(film.water,0)
    for(let i=1;i<=fps;i++)film.step(1/fps,{...dry,impact:.9,sinceImpact:i/fps})
    wet.push(film.water)
    assert.ok(film.salt>.09)
  }
  assert.ok(wet[0]>.36&&Math.max(...wet)-Math.min(...wet)<.0001)
})
test('Gotas filtradas y periódicas compartidas entre lanchas',()=>{
  const map=dropletMap()
  assert.equal(map,dropletMap())
  assert.ok(map.generateMipmaps&&map.wrapT===T.RepeatWrapping&&map.wrapS===T.RepeatWrapping)
  const {data}=map.image
  assert.equal(data.length,256*256*4)
  let heads=0,tails=0,dx=0,dy=0
  for(let i=0;i<data.length;i+=4){
    if(data[i+2]>15)heads++
    if(data[i+3]>8)tails++
    dx+=data[i]-128
    dy+=data[i+1]-128
  }
  assert.ok(heads>1600&&heads<8500&&tails>300&&tails<5000)
  assert.ok(Math.abs(dx)<130&&Math.abs(dy)<130)
})

test('Asideros y visera comparten humedad sin tocar el giro, los números ni los motores',()=>{
  const {parent}=hull()
  let black
  parent.traverse(m=>{if(m.material?.name==='Shiny_Black_Metal')black=m})
  const source=black.geometry,mat=black.material
  assert.equal(launchFittings(parent),undefined)
  const panel=launchPanel(parent)
  assert.equal(launchFittings(parent),undefined)
  launchHelm(parent,0,1)
  const wheel=parent.getObjectByName('Volante · A Voadora')
  const controls=parent.getObjectByName('Instrumentos · A Voadora')
  const ink=controls.material.emissiveNode,uv=controls.geometry.attributes.uv
  const fixed=black.geometry,positions=fixed.attributes.position
  const {liquid}=consoleFinish(parent)
  const count=()=>{let n=0;parent.traverse(m=>{if(m.isMesh)n++});return n}
  const n=count()
  parent.position.set(5592,1.72,-5112)
  parent.rotation.set(.073,-.61,-.31)
  const mask=launchFittings(parent,liquid)
  assert.equal(launchFittings(parent,liquid),undefined)
  assert.equal(mask.array.byteLength,48796)
  assert.equal(black.geometry,fixed)
  assert.equal(black.geometry.attributes.position,positions)
  assert.equal(black.material.color.getHex(),mat.color.getHex())
  assert.equal(source.index.count,18168*3)
  assert.equal(source.hasAttribute('launchCast'),false)
  let handles=0
  const groups=[0,0,0,0]
  for(let i=0;i<mask.count;i++)if(mask.getY(i)>0){
    assert.equal(mask.getX(i),1)
    handles++
  }
  for(let i=0;i<fixed.index.count;i+=3){
    const v=fixed.index.getX(i)
    groups[mask.getX(v)+2*mask.getZ(v)+3*mask.getW(v)]++
  }
  assert.deepEqual(groups,[15795,1303,36,218])
  assert.equal(handles,205)
  assert.equal(count(),n)
  for(let steer=-100;steer<=100;steer++){
    liquid.value=Math.abs(steer/100)
    launchHelm(parent,steer/100,1)
    panel({speed:Math.abs(steer)/2,heading:150+steer,launch:{gear:Math.abs(steer)%3}})
    assert.ok(Math.abs(wheel.rotation.z+.42*steer/100)<1e-8)
    assert.equal(controls.material.emissiveNode,ink)
    assert.equal(controls.geometry.attributes.uv,uv)
  }
})
