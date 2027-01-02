import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import * as T from 'three/webgpu'
import {wheelEyes} from '../src/cameras.ts'
import {crewSolver,parseBody} from '../src/crew-body.ts'
import {articulate,parseFingers} from '../src/crew-fingers.ts'
import {rudePose} from '../src/crew-gesture.ts'
import {onFeet,parseHands} from '../src/crew-stand.ts'
import {wheelHands} from '../src/crew-wheel-hands.ts'
import {changeWheel} from '../src/hiking.ts'
import {start} from '../src/sim.ts'
import {crewOrder,skipperPose} from '../src/skipper.ts'
import {rimEase,rimHand} from '../src/steer-hand.ts'

function file(name){
  const raw=readFileSync(new URL('../public/tripulacion/'+name+'.bin',import.meta.url))
  return raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength)
}

test('El alcance por defecto conserva las cañas, el puño sin calibrar y el gesto del tráiler',()=>{
  const {header,geo}=parseBody(file('capitan')),f=parseFingers(file('capitan-dedos'))
  const solver=crewSolver(header)
  const wrist=k=>{
    const m=new T.Matrix4().fromArray(solver.matrices,16*header.bones.indexOf(k))
    return new T.Vector3(...header.joints[k]).applyMatrix4(m).toArray()
  }
  // Metres in the hull at 4d2e43b1. An optional hand fit must not change
  // either of the wrists on the default path, even after a change of boat.
  const previous=[
    [.5964397,1.1974378,1.9000224,.482225,.9045214,2.0992502],
    [.2524103,.5671372,.8434388,.3934732,.513563,.2776887],
    [.6092819,2.0062862,3.8735837,1.367906,2.0147636,3.8702085],
    [.6092819,2.0062862,3.8735837,1.5022029,2.5975917,3.9380513]
  ]
  const check=index=>[...wrist('hand.L'),...wrist('hand.R')].forEach((n,i)=>assert.ok(Math.abs(n-previous[index][i])<1e-5))
  for(const [i,boat] of ['j80','ilca','oceanis'].entries()){
    const s=Object.assign(start(boat),{post:1,time:27,heel:-8.7,boom:-39})
    const {frames,shafts}=skipperPose(s,.17)
    solver.solve(frames,shafts)
    check(i)
    if(boat==='oceanis'){
      const act=rudePose(frames,shafts,{t:.87,hand:1,bearing:72,heel:s.heel})
      const palms=[]
      palms[act.hand]={out:f.palm[act.hand],...act.palm}
      solver.solve(act.frames,act.shafts,false,palms)
      check(3)
    }
  }
  geo.dispose()
})

function fixture(id){
  const body=parseBody(file(id)),f=parseFingers(file(id+'-dedos'))
  const cloth=new T.MeshStandardMaterial({side:T.DoubleSide})
  const actor=onFeet(id,{...body,material:()=>cloth},parseHands(file(id+'-manos')),true)
  const {position,skinWeight,skinIndex,normal}=actor.geo.attributes
  const hand=articulate(actor.geo,f,true)
  const grip=wheelHands(id,body.header,actor,hand),bones=actor.mesh.skeleton.boneMatrices
  const pose=(post,angle,eyes=true,time=27,afoot)=>skipperPose({boat:'oceanis',time,post,afoot,heel:-post*12,boom:-post*39},angle/2.36,false,eyes)
  function set(post,angle,eyes,time,afoot){
    const p=pose(post,angle,eyes,time,afoot)
    grip.solve(p.frames,p.shafts,angle,p.stroll)
  }

  // Read the palette from the skinned mesh the renderer uses. The solver
  // bypasses the Three bone hierarchy and each visor shares these vertices.
  const point=new T.Vector3()
  function skinned(q){
    const x=position.getX(q),y=position.getY(q),z=position.getZ(q)
    let X=0,Y=0,Z=0
    for(let n=0;n<4;n++){
      const w=skinWeight.getComponent(q,n)
      if(!w)continue
      const o=16*skinIndex.getComponent(q,n)
      X+=w*(bones[o]*x+bones[o+4]*y+bones[o+8]*z+bones[o+12])
      Y+=w*(bones[o+1]*x+bones[o+5]*y+bones[o+9]*z+bones[o+13])
      Z+=w*(bones[o+2]*x+bones[o+6]*y+bones[o+10]*z+bones[o+14])
    }
    return point.set(X,Y,Z)
  }
  function contact(){
    const low=new Float64Array(10).fill(Infinity),near=[0,0]
    for(let i=0;i<f.vertices;i++){
      const {x,y,z}=skinned(f.index[i])
      // Signed distance in millimetres to the nearer of the two leather
      // tori, excluding the separate centre mark and the spokes.
      const d=1000*(Math.hypot(Math.hypot(Math.abs(x)-.99,y-1.70)-.435,z-3.82)-.014)
      const side=i<f.left?0:1,k=5*side+f.finger[f.bone[4*i]]-1
      low[k]=Math.min(low[k],d)
      if(Math.abs(d)<1)near[side]++
    }
    return {low,near}
  }
  function arm(side){
    const {joints,bones:names}=body.header,s=side?'.R':'.L'
    const local=key=>new T.Vector3(...joints[key+s])
    const bone=key=>new T.Matrix4().fromArray(bones,16*names.indexOf(key+s))
    const world=key=>local(key).applyMatrix4(bone(key))
    const at=world('hand'),elbow=world('fa1'),shoulder=world('ua1')
    const span=local('hand').distanceTo(local('fa1'))+local('fa1').distanceTo(local('ua1'))
    const rotation=key=>new T.Quaternion().setFromRotationMatrix(bone(key)).normalize()
    return {at,angle:rotation('hand'),sleeve:[rotation('ua2'),rotation('fa1'),rotation('fa2')],
      stretch:(shoulder.distanceTo(elbow)+elbow.distanceTo(at))/span}
  }
  function dispose(){actor.dispose();body.geo.dispose();cloth.dispose()}
  return {pose,set,contact,arm,actor,position,normal:normal.data,hand,grip,skinned,dispose}
}

test('La mano que vuelve por el aro afloja las yemas mientras la otra lleva la rueda',()=>{
  const h=1e-6
  for(let angle=-2.36;angle<=2.36;angle+=.002){
    assert.equal(Math.min(rimEase(angle,-1),rimEase(angle,1)),0)
    for(const k of [-1,1]){
      const ease=rimEase(angle,k)
      assert.ok(ease>=0&&ease<=1+1e-12)
      if(ease===0&&rimEase(angle+h,k)===0)assert.ok(Math.abs((rimHand(angle+h,k)-rimHand(angle,k))/h-1)<.01)
    }
  }
  assert.equal(rimEase(0,1),0)
  assert.ok(rimEase(.32,1)>.999)
  assert.ok(rimEase(-.32,-1)>.999)
})

// At a third of a radian the old hero leaned so far over the rim that
// the camera looked into the collar. Check the same cut as the static
// wheel test, this time after solving both arms on the moving leather.
for(const id of crewOrder.filter(i=>i!=='gaspar'))test(id+' · el cuello queda fuera de la zona de gobierno al recoger el aro',t=>{
  const a=fixture(id),camera=new T.PerspectiveCamera(),v=new T.Vector3(),rad=Math.PI/180
  t.after(a.dispose)
  a.actor.firstPerson(true)
  const kept=new Set(a.actor.group.getObjectByName('A la rueda').geometry.index.array)
  const index=a.actor.mesh.geometry.index.array,edge=new Set()
  for(let i=0;i<index.length;i+=3){
    if(kept.has(index[i])&&kept.has(index[i+1])&&kept.has(index[i+2]))continue
    for(let j=0;j<3;j++)if(kept.has(index[i+j]))edge.add(index[i+j])
  }
  assert.ok(edge.size)
  let count=0,visible=0,bottom=0,ahead=0
  for(const post of [1,-1])for(const helm of [-1,-.815,-.6,-.32,-.32/2.36,0,.32/2.36,.32,.6,.815,1]){
    const s={boat:'oceanis',post,time:27,heel:-post*8.7,boom:-post*39}
    const {frames,shafts}=skipperPose(s,helm,false,true)
    const lean=a.grip.solve(frames,shafts,helm*2.36)
    const neck=frames[1].p.map((n,i)=>n+lean[i])
    const seam=[...edge].map(i=>a.skinned(i).clone())
    for(const aspect of [.462,4/3,16/9])for(const height of [1.51,1.61,1.76]){
      for(const yaw of [0,66,-56,180,90,-90])for(const tilt of [0,-20*rad,-32*rad,-.83,1.46]){
        const lens=wheelEyes(neck,aspect,yaw*rad,tilt,height)
        camera.position.set(...lens.eye)
        camera.aspect=aspect
        camera.fov=lens.fov
        camera.near=lens.near
        camera.rotation.set(0,0,s.heel*rad*.5,'ZXY')
        camera.rotateY(-yaw*rad)
        camera.rotateX(T.MathUtils.clamp(lens.pitch+tilt,-1.45,1.45))
        camera.updateProjectionMatrix()
        camera.updateMatrixWorld()
        let top=-1
        for(const point of seam){
          v.copy(point).project(camera)
          if(Math.abs(v.z)<=1&&Math.abs(v.x)<=1&&Math.abs(v.y)<=1)top=Math.max(top,v.y)
        }
        count++
        if(top>=-.85)visible++
        else if(top>-1)bottom++
        if(top>-1&&!yaw)ahead++
        if(!helm&&!yaw&&!tilt)for(const i of [4,10]){
          v.set(...frames[i].p).project(camera)
          assert.ok(Math.abs(v.x)<.96&&Math.abs(v.y)<.96&&Math.abs(v.z)<1)
        }
      }
    }
  }
  t.diagnostic(JSON.stringify({id,count,visible,bottom,ahead}))
  assert.equal(visible,0)
  assert.equal(bottom,0)
  assert.equal(ahead,0)
})

for(const id of crewOrder.filter(i=>i!=='gaspar'))test(id+' · mide los dedos en ambas ruedas y en la virada',t=>{
  const a=fixture(id)
  t.after(a.dispose)
  const still=a.position.array.slice(),n=a.normal.array.slice()
  let old=0,held=0,moving=0,gap=0,turn=0,speed=0,stretch=0,sleeve=0
  const start=a.pose(1,0)
  a.actor.solve(start.frames,start.shafts)
  old=Math.min(...a.contact().low)
  assert.ok(old< -10)
  // Adjacent settings from the real wheel slider. At full reach the
  // wrist travelled smoothly even as the elbow and sleeve flipped.
  for(const post of [-1,1]){
    let last
    for(let i=-100;i<=100;i++){
      a.set(post,i*2.36/100)
      const now=[...a.arm(0).sleeve,...a.arm(1).sleeve]
      if(last)for(let j=0;j<now.length;j++)sleeve=Math.max(sleeve,now[j].angleTo(last[j]))
      last=now
    }
  }
  for(const eyes of [true,false]){
    a.actor.firstPerson(eyes)
    for(const post of [-1,1]){
      for(const angle of [-2.36,-1.416,-.59,-.32,0,.32,.59,1.416,2.36]){
        a.set(post,angle,eyes)
        const {low,near}=a.contact()
        held=Math.min(held,...low)
        for(const side of [0,1]){
          assert.ok(near[side],id+' sin contacto '+[post,angle,side])
          stretch=Math.max(stretch,a.arm(side).stretch)
          if(!rimEase(angle,side?1:-1))gap=Math.max(gap,...low.slice(side*5,side*5+5))
        }
      }
    }
  }
  for(const sign of [-1,1]){
    let last=[],post=sign
    const walker={post,afoot:undefined,boom:sign*30}
    for(let frame=0;frame<190;frame++){
      a.set(post,sign<0?-1.416:.32,sign>0,27+frame/60,walker.afoot)
      const now=[a.arm(0),a.arm(1)]
      for(const side of [0,1]){
        stretch=Math.max(stretch,now[side].stretch)
        if(!frame)continue
        turn=Math.max(turn,last[side].angle.angleTo(now[side].angle))
        speed=Math.max(speed,60*last[side].at.distanceTo(now[side].at))
      }
      if(Math.abs(post)>.25)moving=Math.min(moving,...a.contact().low)
      last=now
      changeWheel(walker,1,1/60)
      post=walker.post
    }
    assert.equal(post,-sign)
  }
  t.diagnostic(JSON.stringify({id,old,held,moving,gap,turn,speed,stretch,sleeve}))
  assert.ok(sleeve<.35)
  assert.ok(held> -1.5&&gap<1.6)
  assert.ok(moving> -3)
  assert.ok(turn<.2&&speed<4&&stretch<1.06)

  // No geometry upload while holding, even as the wheel and arms move.
  a.set(1,0)
  const version=a.position.version,both=a.position.array.slice()
  a.set(1,.10)
  assert.equal(a.position.version,version)
  a.set(1,.32)
  assert.notEqual(a.position.version,version)
  assert.notDeepEqual(a.position.array,both)
  assert.equal(a.position.updateRanges.length,1)
  assert.ok(a.position.updateRanges[0].count<a.position.array.length/3)
  // Give the original hands back to the trailer and repeat the hold.
  a.grip.rest()
  assert.deepEqual(a.position.array,still)
  assert.deepEqual(a.normal.array,n)
  a.hand.shape(1,'cerrada','peineta',[1,1,1,1,1])
  assert.notDeepEqual(a.position.array,still)
  a.hand.reset()
  a.set(1,0)
  assert.deepEqual(a.position.array,both)
})
