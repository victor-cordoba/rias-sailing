import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Group,Matrix4,Raycaster,Vector3} from 'three/webgpu'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {parseBody} from '../src/crew-body.ts'
import {parseFingers} from '../src/crew-fingers.ts'
import {instruments} from '../src/dashboard.ts'
import {afloat} from '../src/express-craft.ts'
import {pilotPose,pilotScale} from '../src/express-crew.ts'
import {gears,launched} from '../src/launch.ts'
import {launchHands,launchHelm} from '../src/launch-helm.ts'
import {launchPanel} from '../src/launch-panel.ts'
import {defaults,knot,start} from '../src/sim.ts'

function bytes(path){
  const b=readFileSync(new URL('../public/'+path,import.meta.url))
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
}
const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes('modelos/planeadora.glb'),'')
const normal=new Vector3(0,.432,.902).normalize(),deck=new Matrix4().makeRotationX(-Math.atan2(.432,.902))
const size=pilotScale(false),name='Instrumentos · A Voadora'
function boat(){
  const hull=new Group(),model=scene.clone()
  model.rotation.y=Math.PI
  hull.add(model)
  let metal,shell
  hull.traverse(o=>{
    if(o.material?.name==='Shiny_Black_Metal')metal=o
    if(o.material?.name==='Carbon_Fiber')shell=o
  })
  return {hull,metal,shell}
}

test('El panel de la lancha solo retira los doce cubos. No cambia la caché del GLB ni el giro del volante',()=>{
  const farina=boat(),{hull,metal}=boat()
  const src=farina.metal.geometry,copy=src.index.array.slice()
  hull.position.set(273,.21,-2300)
  hull.rotation.set(.18,-1.98,.07)
  const update=launchPanel(hull)
  assert.equal(typeof update,'function')
  assert.equal(src.index.count-metal.geometry.index.count,12*12*3)
  assert.equal(metal.geometry.attributes.position,src.attributes.position)
  const panel=hull.getObjectByName(name)
  assert.ok(panel.castShadow&&panel.receiveShadow)
  assert.ok(!Array.isArray(panel.material))
  assert.ok(panel.geometry.attributes.position.count<3900&&panel.geometry.index.count/3<4800)
  const fixed=panel.matrix.clone()
  launchHelm(hull,1,size)
  panel.updateMatrix()
  assert.deepEqual(panel.matrix,fixed)
  assert.equal(hull.getObjectByName('Volante · A Voadora').rotation.z,-.42)
  assert.deepEqual(src.index.array,copy)
  assert.equal(farina.metal.geometry,src)
  assert.equal(farina.hull.getObjectByName(name),undefined)
  farina.metal.position.x-=2
  assert.equal(launchPanel(farina.hull),undefined)
  assert.equal(farina.metal.geometry,src)
})

test('Las guardas sobresalen de la fibra y las placas quedan apoyadas en los doce centros',()=>{
  const {hull,shell}=boat()
  launchPanel(hull)
  hull.updateMatrixWorld(true)
  const panel=hull.getObjectByName(name),ray=new Raycaster()
  for(const y of [960,869,756]){
    const xs=y===960?[-422.3,-322.3,-222.4,-122.4]:[-.3,138.9,277.5,416.6]
    for(const x of xs){
      const start=new Vector3(x,y,1660).multiplyScalar(.001).applyMatrix4(deck)
      ray.set(start,normal.clone().negate())
      const base=ray.intersectObject(shell,false)[0].distance
      const hits=ray.intersectObject(panel,false).map(h=>base-h.distance)
      assert.ok(hits[0]>.014&&hits[0]<.023)
      assert.ok(hits.some(value=>value>.002&&value<.008))
    }
  }
})

// Coordenadas de lectura del atlas, ya escritas por el instrumento.
function display(panel){
  const {uv}=panel.geometry.attributes
  const digits=Array.from({length:10},(_,i)=>{
    const slot=uv.count-40+4*i,x=uv.getX(slot)*512,y=uv.getY(slot)*512
    if(i===9)return gears[x/168].label
    return y===3?' ':String(x/50)
  })
  return [digits.slice(0,3).join('').trim(),digits.slice(3,6).join('').trim(),digits.slice(6,9).join(''),digits[9]]
}

test('El cristal sigue nudos, km/h, tope y rumbo. Dos estados con la misma lectura no suben datos',()=>{
  const {hull}=boat(),update=launchPanel(hull),panel=hull.getObjectByName(name)
  const {uv,position}=panel.geometry.attributes
  const s=start()
  update(s)
  assert.equal(uv.version,0)
  for(const [v,heading,gear,expected] of [
    [0,359.8,0,['0','0','000','30']],
    [12.2,7.3,0,['12','23','007','30']],
    [12.1,7.3,0,['12','22','007','30']],
    [64.8,285.2,1,['65','120','285','70']],
    [382.7,359.6,2,['383','709','000','∞']],
    [-8,-1,1,['8','15','359','70']],
    [-8,-1,0,['8','15','359','30']]
  ]){
    Object.assign(s,{speed:v*knot,heading,launch:launched(gear)})
    const original=structuredClone(s)
    update(s)
    assert.deepEqual(s,original)
    assert.deepEqual(display(panel),expected)
    const hud=instruments(s,defaults())
    assert.equal(display(panel)[0],String(Math.round(hud.speed)))
    assert.equal(display(panel)[2],hud.course)
    assert.equal(position.version,0)
    assert.equal(uv.updateRanges.length,1)
    assert.equal(uv.updateRanges[0].count,80)
    const current=uv.version
    s.time+=1/60
    s.launch.steer=.75
    update(s)
    assert.equal(uv.version,current)
  }
})

test('Con los seis patrones las falanges pasan libres de la consola a las dos bandas',t=>{
  const live=afloat[0]
  t.after(()=>{afloat[0]=live})
  afloat[0]=true
  const {hull}=boat()
  launchPanel(hull)
  const surface=hull.getObjectByName(name).geometry.attributes.position,p=new Vector3()
  let edge=-Infinity
  for(let i=0;i<surface.count;i++)edge=Math.max(edge,normal.dot(p.fromBufferAttribute(surface,i)))
  for(const id of ['capitan','gabi','infiesta','patoso','pirata','nemo']){
    const body=parseBody(bytes('tripulacion/'+id+'.bin'))
    const f=parseFingers(bytes('tripulacion/'+id+'-dedos.bin'))
    const hands=launchHands(id,body,f),a=hands.geo.attributes
    let gap=Infinity
    for(const speed of [0,110])for(const steer of [-1,-.5,0,.5,1]){
      const pose=pilotPose({jet:false,steer,speed,landing:0,phase:'run'},.4)
      launchHelm(hull,steer,size,pose,id)
      hands.hold(steer)
      const matrices=hands.solve(pose.frames,pose.shafts)
      for(const side of [0,1]){
        const bone=body.header.bones.indexOf(side?'hand.R':'hand.L')
        const hand=new Matrix4().fromArray(matrices,16*bone)
        for(let i=side?f.left:0;i<(side?f.vertices:f.left);i++){
          const v=f.index[i]
          if(a.skinIndex.getX(v)!==bone||a.skinWeight.getX(v)<.98)continue
          gap=Math.min(gap,p.fromBufferAttribute(a.position,v).applyMatrix4(hand).dot(normal)*size-edge)
        }
      }
    }
    assert.ok(gap>.05&&gap<.07,id+' sin espacio para las manos')
    if(process.env.MEDIR_PANEL)console.log(id,(1000*gap).toFixed(2),'mm')
  }
})
