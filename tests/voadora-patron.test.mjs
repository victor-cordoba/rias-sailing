import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three/webgpu'
import {pilotField,pilotView,pilotVisor} from '../src/launch-pilot.ts'
import {afloat} from '../src/express-craft.ts'
import {pilotPose,pilotScale} from '../src/express-crew.ts'
import {crewShadowLayer} from '../src/crew-visor.ts'
import {parseBody,dress} from '../src/crew-body.ts'
import {parseFingers} from '../src/crew-fingers.ts'
import {launchHands} from '../src/launch-helm.ts'

const data=name=>{
  const raw=readFileSync(new URL('../public/tripulacion/'+name+'.bin',import.meta.url))
  return raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength)
}
const widths=[[320,568],[390,844],[844,390],[1194,834],[834,1194],[1440,900],[2560,1080]]
const head=(steer,speed)=>{
  const pose=pilotPose({jet:false,steer,speed,landing:0,phase:'run'},.4)
  return new T.Vector3(...pose.frames[1].p).multiplyScalar(pilotScale(false))
}
const prior=afloat[0]
test.before(()=>{afloat[0]=true})
test.after(()=>{afloat[0]=prior})

test('El área de gobierno sigue el buje en el mar y queda centrada en el eje del navegante',()=>{
  const view=pilotView(),boat=new T.Group(),craft=new T.Group(),wheel=new T.Group()
  boat.add(craft);craft.add(wheel)
  wheel.position.set(-.27007,1.46828,1.23201)
  boat.position.set(5558,1.12,-4933)
  let count=0
  for(const [width,height] of widths){
    const aspect=width/height,camera=new T.PerspectiveCamera(pilotField(aspect),aspect,.075,58000)
    for(const [speed,trim] of [[0,.02],[10,.145],[48,.055]])for(const steer of [0,-1,1])for(const yaw of [0,.76,3.08,5.9]){
      boat.rotation.set(.03*steer,yaw,-.06*steer,'YXZ')
      craft.rotation.x=trim
      craft.position.y=.05-Math.sin(trim)*1.4
      boat.updateMatrixWorld()
      const eye=head(steer,speed)
      view.place(camera,boat,craft,eye,0,0)
      camera.updateMatrixWorld()
      const target=view.hit(camera,wheel)
      assert.ok(target)
      const p=wheel.getWorldPosition(new T.Vector3()).project(camera)
      assert.ok(Math.abs(target.x-(p.x+1)/2)<1e-8)
      assert.ok(Math.abs(target.y-(1-p.y)/2)<1e-8)
      assert.ok(Math.abs(target.x-.5)*width<.2,JSON.stringify(target))
      assert.ok(target.y>.6&&target.y<.9&&target.diameter*height>82)
      view.place(camera,boat,craft,eye,Math.PI/2,0)
      camera.updateMatrixWorld()
      assert.equal(view.hit(camera,wheel),undefined,'Al mirar al costado se recupera el volante centrado')
      count++
    }
  }
  assert.equal(count,252)
})

test('La sombra conserva la cabeza y ambos puños usan los huesos y dedos del piloto activo',()=>{
  const craft=new T.Group(),visor=pilotVisor(craft),normal=new T.Layers(),shadow=new T.Layers()
  shadow.enable(crewShadowLayer)
  for(const name of ['capitan','gabi','nemo','pirata','patoso','infiesta']){
    const body=parseBody(data(name)),person={...dress({...body,material:()=>new T.MeshStandardMaterial()}),header:body.header}
    const {mesh}=person
    mesh.castShadow=true
    mesh.scale.setScalar(pilotScale(false))
    craft.add(mesh)
    visor(person)
    const first=craft.children.find(o=>o.name==='Patrón · A Voadora'&&o.visible)
    const hands=launchHands(name,body,parseFingers(data(name+'-dedos')))
    mesh.geometry=hands.geo
    visor(person)
    const shirt=craft.children.find(o=>o.name==='Patrón · A Voadora'&&o.visible)
    assert.ok(shirt&&first&&!first.parent&&shirt!==first)
    assert.equal(shirt.layers.test(normal),true,'Las manos deben estar en la capa que ve el patrón')
    assert.equal(shirt.skeleton,mesh.skeleton)
    assert.equal(shirt.geometry.attributes.position,hands.geo.attributes.position)
    assert.equal(shirt.material,mesh.material)
    assert.ok(shirt.geometry.index.count>600&&shirt.geometry.index.count<mesh.geometry.index.count)
    assert.equal(mesh.layers.test(normal),false)
    assert.ok(mesh.layers.test(shadow)&&mesh.castShadow&&!shirt.castShadow)
    const kept=new Set(shirt.geometry.index.array),{skinIndex,skinWeight}=hands.geo.attributes
    for(const id of ['hand.R','hand.L']){
      const joint=body.header.bones.indexOf(id)
      let fingers=0
      for(const n of kept)if(skinIndex.getX(n)===joint&&skinWeight.getX(n)>.98)fingers++
      assert.ok(fingers>50,name+' '+id)
    }
    assert.ok(mesh.scale.equals(shirt.scale))
    visor()
    assert.ok(mesh.layers.test(normal)&&!shirt.visible)
    visor(person)
    assert.ok(shirt.visible,'Se reutiliza la misma geometría al volver')
    visor()
  }
  const gaspar={mesh:new T.Object3D()}
  visor(gaspar)
  assert.ok(gaspar.mesh.layers.test(shadow)&&!gaspar.mesh.layers.test(normal))
  assert.equal(craft.children.filter(o=>o.name==='Patrón · A Voadora'&&o.visible).length,0)
  visor()
  assert.ok(gaspar.mesh.layers.test(normal))
})

test('Patrón · mantener el rumbo no vuelve a enviar las manos y un giro solo cambia su franja',()=>{
  for(const id of ['capitan','nemo','gabi','infiesta','patoso','pirata']){
    const body=parseBody(data(id))
    const {geo,hold}=launchHands(id,body,parseFingers(data(id+'-dedos')))
    const {position:p,normal,weft}=geo.attributes,n=normal.data
    assert.notEqual(p,body.geo.attributes.position)
    assert.notEqual(n,body.geo.attributes.normal.data)
    assert.equal(n,weft.data)
    hold(0)
    const pv=p.version,nv=n.version
    for(const a of [p,n]){
      assert.equal(a.usage,T.StaticDrawUsage)
      a.clearUpdateRanges()
    }
    for(const t of [0,.001,-.002,0])hold(t)
    assert.equal(p.version,pv)
    assert.equal(n.version,nv)
    assert.equal(p.updateRanges.length+n.updateRanges.length,0)
    hold(.86)
    assert.ok(p.version>pv&&n.version>nv)
    for(const a of [p,n]){
      assert.equal(a.updateRanges.length,1)
      const {start,count}=a.updateRanges[0]
      assert.ok(count>0&&count<a.array.length/4&&start+count<=a.array.length,id)
    }
    assert.equal(p.updateRanges[0].start/3,n.updateRanges[0].start/n.stride)
    assert.equal(p.updateRanges[0].count/3,n.updateRanges[0].count/n.stride)
  }
})
