import test from 'node:test'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {start,defaults,step,rad} from '../src/sim.ts'
import {starts} from '../src/navigation.ts'
import {leap,watches} from '../src/arroaces.ts'
import {frameBow,bowMount,steadyEye} from '../src/cameras.ts'
import {manualTide} from '../src/tide.ts'
import {waterGrid} from '../src/water-grid.ts'
import {shipWaves} from '../src/ship-waves.ts'
import {shipFinder} from '../src/ship-finder.ts'
import {placeHull,cuts} from '../src/player-boat.ts'
import {rideOf} from '../src/seaway.ts'
import {gasparRig,parseGaspar} from '../src/gaspar-model.ts'

const boats=['ilca','cat16','j80','oceanis']
// En el punto de railStudy no llega el mar de fondo ni hay tráfico cercano.
const land=()=>0
const binary=readFileSync(new URL('../public/gaspar/gaspar.bin',import.meta.url))
const model=parseGaspar(binary.buffer.slice(binary.byteOffset,binary.byteOffset+binary.byteLength))
const rig=gasparRig(model),p=rig.shape.getAttribute('position'),traits=rig.shape.getAttribute('feature')
const vertices=[...new Set(rig.shape.index.array.slice(0,model.header.body))]
const tide=manualTide(land),water=waterGrid(),wave=tide.grid(water.lines),ships=shipWaves(),find=shipFinder([])
const vec=(...a)=>new T.Vector3(...a)

function railStudy(id){
  const {x,z}=starts[5],s={...start(id),x,z},wind=defaults()
  const pod=watches(land,[],()=>.37)
  pod.reset('gaspar')
  let visit
  for(let i=0;i<=Math.round(60*8.43);i++){
    step(s,wind,1/60);visit=pod.update(s,true)
  }
  assert.equal(visit.kind,'gaspar')
  assert.equal(tide.exposure(s.x,s.z),0)
  const hull=new T.Group(),cx=Math.round(s.x*2)*.5,cz=Math.round(s.z*2)*.5
  tide.set(id==='oceanis'?0:.8);tide.setWind(s.chopFrom)
  const nearby=find(s)
  ships.update(nearby,cx,cz)
  const {free}=placeHull(hull,s,tide.level,(x,z,t,c)=>tide.surface(x,z,t,c)+ships.height(x,z,nearby[0]))
  const ride=rideOf(hull),sway=steadyEye()(ride,s.time,s.chop)
  const steady=new T.Quaternion().setFromEuler(new T.Euler(hull.rotation.x+free*sway.pitch,hull.rotation.y+free*sway.yaw,hull.rotation.z+free*sway.roll,'YXZ'))
  wave(water.pos.array,s.time,s.chop,cx,cz)
  water.raiseWakes(cx,cz,ships.height)
  const v=leap(s,visit,0)
  const y=water.surfaceY(v.x-cx,v.z-cz),centre=vec(v.x,y+v.depth,v.z)
  return {s,visit,v,boat:hull,steady,level:tide.level,centre}
}

// Proyección de la malla que dibuja gaspar-model, incluida la flexión de la
// cola y el cierre de la mandíbula. El altavoz queda fuera del dibujo del cuerpo.
function bodyAt(v,centre){
  rig.flex(v.phase,v.depth<.1?1:.45)
  rig.gesture(0,v.depth>0?.5+.2*Math.sin(3*v.phase):.12)
  const body=new T.Matrix4().makeRotationFromEuler(new T.Euler(v.pitch,v.yaw,v.roll,'YXZ')).setPosition(centre)
  const {sway,fluke,shut}=rig.pose,[hy,hz]=model.header.hinge
  const out=[],point=vec()
  for(const i of vertices){
    point.fromBufferAttribute(p,i)
    const {y,z}=point
    if(z<=.024&&traits.getY(i)){
      const a=shut.value*traits.getY(i),s=Math.sin(a),c=Math.cos(a)
      point.y=(y-hy)*c-(z-hz)*s+hy
      point.z=(y-hy)*s+(z-hz)*c+hz
    }
    else if(z>.024)point.y+=(T.MathUtils.smoothstep(z,.024,1.42)*sway.value+T.MathUtils.smoothstep(z,1.14,1.32)*fluke.value*(z-1.21))*(1-traits.getW(i))
    out.push(point.clone().applyMatrix4(body))
  }
  return out
}

function view(frame,{aspect=16/9,camera,calm=false,orbit=Math.PI}={}){
  const {s}=frame,h=s.heading*rad,fov=Math.max(66,2*Math.atan(Math.tan(20*rad)/aspect)/rad)
  camera??=new T.PerspectiveCamera(fov,aspect,s.boat==='j80'?.16:.07,58000)
  frameBow({...frame,camera,calm,dx:Math.sin(h),dz:-Math.cos(h),orbit},vec(),vec(),vec())
  camera.updateMatrixWorld()
  return camera
}

function extremes(camera,points){
  let distance=Infinity,near=Infinity,width=0,height=0
  const p=vec()
  for(const q of points){
    distance=Math.min(distance,q.distanceTo(camera.position))
    p.copy(q).applyMatrix4(camera.matrixWorldInverse)
    near=Math.min(near,-p.z)
    p.applyMatrix4(camera.projectionMatrix)
    width=Math.max(width,Math.abs(p.x))
    height=Math.max(height,Math.abs(p.y))
  }
  return {distance,near,width,height}
}

test('Gaspar deja de atravesar la cámara y cabe completo, con cielo y espacio de caída',()=>{
  for(const id of boats){
    const frame=railStudy(id),{s,visit,v,centre}=frame,body=bodyAt(v,centre)
    const before=structuredClone({s,visit})
    assert.ok(v.cross&&Math.abs(s.time-8.45)<1e-8)
    if(id==='ilca'){
      const old=extremes(view({...frame,visit:undefined}),body)
      assert.ok(old.distance<.2&&old.near<0)
    }
    for(const aspect of [16/9,9/16])for(const calm of [true,false]){
      const camera=view(frame,{aspect,calm}),box=extremes(camera,body)
      assert.ok(box.distance>2.5&&box.near>2&&box.width<.96&&box.height<.8,id+' '+aspect)
      assert.ok(Math.asin(camera.getWorldDirection(vec()).y)/rad+camera.fov/2>3,id)
    }
    assert.deepEqual({s,visit},before)
  }
})

function stage(id='ilca'){
  const boat=new T.Group(),s={...start(id),x:0,z:0,time:8.43,boom:-33,heel:0,heading:0}
  const visit={start:0,count:1,kind:'gaspar',play:true,side:1}
  return {boat,s,visit,steady:boat.quaternion,level:0}
}

test('la virada cruza por delante del estay y mantiene la cámara a barlovento',()=>{
  for(const id of boats)for(const aspect of [16/9,9/16]){
    const frame=stage(id),{s,visit,boat}=frame,{jib,main}=cuts[id]
    s.heel=-15
    boat.rotation.z=-s.heel*rad
    for(const side of [-1,1]){
      visit.side=side
      const v=leap(s,visit,0),body=bodyAt(v,vec(v.x,v.depth,v.z))
      let last
      for(s.boom=-36;s.boom<=36;s.boom+=.5){
        const camera=view(frame,{aspect}),eye=camera.position
        if(last){
          assert.ok(eye.distanceTo(last.position)<.4,id+' '+s.boom)
          assert.ok(camera.quaternion.angleTo(last.quaternion)<6*rad,id+' '+s.boom)
        }
        last=camera
        if(s.boom)assert.ok(eye.x*s.boom<0,id+' '+s.boom)
        else{
          const luff=jib?jib[1]+jib[4]*Math.min(1,(eye.y-jib[0])/jib[2]):main[1]
          assert.ok(Math.abs(eye.x)<1e-8&&eye.z<luff-.2,id)
          const {width,height,near}=extremes(camera,body)
          assert.ok(near>2&&width<1&&height<1,id+' '+aspect)
        }
      }
    }
  }
})

test('sin saltos de amura en la entrada, la salida, la pausa o al desactivar la fauna',()=>{
  for(const id of boats){
    const frame=stage(id),{s,visit}=frame,rest=vec(...bowMount(id,s.boom).eye)
    const camera=view({...frame,visit:undefined}),last=camera.clone()
    for(let i=0;i<=360;i++){
      s.time=5.65+i/60
      view(frame,{camera})
      assert.ok(camera.position.distanceTo(last.position)<.12,id+' '+s.time)
      assert.ok(camera.quaternion.angleTo(last.quaternion)<2*rad,id+' '+s.time)
      if(i===0||i===360)assert.deepEqual(camera.position,rest)
      last.copy(camera)
    }
    s.time=8.43
    const apex=view(frame,{camera}).clone()
    assert.deepEqual(view(frame,{camera}).matrixWorld,apex.matrixWorld)
    assert.deepEqual(view({...frame,visit:undefined},{camera}).matrixWorld,apex.matrixWorld)
    const plain={...frame,visit:undefined}
    assert.deepEqual(view(plain).position,rest)
    let dist=apex.position.distanceTo(rest)
    for(let i=1;i<=90;i++){
      s.time=8.43+i/60
      const next=view(plain,{camera}).position.distanceTo(rest)
      assert.ok(next<=dist&&dist-next<.14,id)
      dist=next
    }
    assert.equal(dist,0)
    s.time=8.43
    for(const change of [{play:false},{kind:'orcas'},{kind:'arroaces'},{start:5.4}]){
      assert.deepEqual(view({...frame,visit:{...visit,...change}}).position,rest)
    }
  }
})

test('arrastrar gira la mirada y el movimiento reducido mantiene el apoyo fijo durante el cruce',()=>{
  const frame=stage(),camera=view(frame),turned=view(frame,{orbit:Math.PI+.41})
  assert.deepEqual(camera.position,turned.position)
  const expected=camera.getWorldDirection(vec()).applyAxisAngle(camera.up,-.41)
  assert.ok(turned.getWorldDirection(vec()).distanceTo(expected)<1e-8)
  const calm=view(frame,{calm:true})
  frame.s.time=8.96
  assert.deepEqual(view(frame,{calm:true}).matrixWorld,calm.matrixWorld)
})
