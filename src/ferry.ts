import * as T from 'three/webgpu'
import {wave} from './sim.ts'
import {harbourTraffic} from './harbour-traffic.ts'

import type {Obstacle} from './navigation.ts'

// Simulated service, not an actual shipping lane, timetable or bathymetric
// clearance. Local X east and Z south, centred on 42.244 N, 8.728 W.
function route(height:(x:number,z:number)=>number,obstacles:Obstacle[]){
  // Keep the two starts and practice area clear even with an empty harbour.
  const fixed=obstacles.concat([
    {x:0,z:0,radius:40},{x:-89,z:-45,radius:40},
    {x:150,z:-60,radius:40},{x:61,z:-105,radius:40}
  ])
  function safe(p:T.Vector3){
    for(const offset of [-18,0,18]){
      if(height(p.x+offset,p.z)!==0 || height(p.x,p.z+offset)!==0)return false
    }
    for(const o of fixed){
      const r=o.radius+19
      if(Math.abs(p.x-o.x)<r && (p.x-o.x)**2+(p.z-o.z)**2<r*r)return false
    }
    return true
  }
  // Try progressively more offshore turning points if a model of the port
  // or a new elevation grid places a quay inside our previous turnaround.
  for(const [x,z,offshore] of [[-4390,-1490,0],[-4160,-1350,0],[-3710,-1110,0],[-4160,-1350,1],[-3710,-1110,1],[-3710,-1110,2]]){
    const nodes=offshore===2?[
      [190,-280],[-120,-360],[-2000,-788],[-3300,-1040],[x,z],[x-45,z+60],
      [x+125,z+90],[-3100,-880],[-1400,-580],[150,-215],[246,-224],[248,-270]
    ]:offshore?[
      [285,17],[233,31],[87,18],[-130,-176],[-2000,-788],[-3300,-1040],
      [x,z],[x-47,z+51],[x+170,z+120],[-3100,-880],[-1400,-580],[-200,-250],
      [105,-260],[325,-295],[383,-228],[360,-35]
    ]:[
      [242,62],[190,68],[64,72],[-118,107],[-380,7],[-2010,-532],
      [-3260,-955],[x+140,z+52],[x,z],[x-48,z+14],[x-47,z+51],[x,z+70],
      [x+170,z+120],[-3240,-885],[-1890,-435],[-480,-61],[-156,21],
      [-39,79],[43,65],[137,29],[214,0],[261,3],[277,34]
    ]
    const curve=new T.CatmullRomCurve3(nodes.map(([e,s])=>new T.Vector3(e,0,s)),true)
    curve.arcLengthDivisions=1200
    const points=curve.getSpacedPoints(1800)
    if(!points.every(safe))continue
    const times=[0]
    for(let i=1;i<points.length;i++){
      const p=points[i]
      const near=Math.min(Math.hypot(p.x-nodes[0][0],p.z-nodes[0][1]),Math.hypot(p.x-x,p.z-z))
      const speed=2.5+5.5*T.MathUtils.smoothstep(near,80,630)
      times.push(times[i-1]+p.distanceTo(points[i-1])/speed)
    }
    const period=times[times.length-1]
    const sample=(t:number,target:T.Vector3)=>{
      const instant=((t%period)+period)%period
      let lo=0,hi=times.length-1
      while(hi-lo>1){
        const mid=(lo+hi)>>1
        if(times[mid]>instant)hi=mid
        else lo=mid
      }
      return target.lerpVectors(points[lo],points[hi],(instant-times[lo])/(times[hi]-times[lo]))
    }
    return {sample,period,points,safe}
  }
}

// Original 26 m commuter catamaran. Two instanced draws for the vessel.
function catamaran(){
  const ferry=new T.Group()
  ferry.name='Vigo–Cangas · tráfico simulado'
  const paint=0xf1ede1,navy=0x184057,window=0x25424a,safety=0xe47332
  const shape=new T.SphereGeometry(1,24,12)
  const p=shape.attributes.position
  for(let i=0;i<p.count;i++){
    const z=p.getZ(i)
    p.setXYZ(i,p.getX(i)*(1.34+.46*z),Math.min(.7,p.getY(i))*1.9+.52,z*13)
  }
  shape.computeVertexNormals()
  const hulls=new T.InstancedMesh(shape,new T.MeshStandardMaterial({color:navy,roughness:.4}),2)
  for(let i=0;i<2;i++)hulls.setMatrixAt(i,new T.Matrix4().makeTranslation(i?3.1:-3.1,0,0))
  ferry.add(hulls)
  const parts:Array<{matrix:T.Matrix4,color:number}>=[]
  function box(color:number,x:number,y:number,z:number,w:number,h:number,d:number,tilt=0){
    const m=new T.Matrix4().makeRotationX(tilt)
    m.scale(new T.Vector3(w,h,d))
    m.setPosition(x,y,z)
    parts.push({matrix:m,color})
  }
  box(paint,0,1.74,.42,8.48,.74,21.9)
  box(paint,0,3.44,.55,7.43,2.91,18.72)
  box(window,0,3.81,.55,7.53,1.42,18.84)
  box(paint,0,5.04,.5,8.32,.38,20.14)
  box(paint,0,6.11,-4.48,6.35,2.24,6.26)
  box(window,0,6.62,-4.48,6.46,1.12,6.42)
  box(paint,0,7.35,-4.48,7,.35,7)
  box(navy,0,5.88,2.8,4.85,1.35,5.18)
  box(paint,0,8.7,-3.94,.22,3.1,.22)
  box(paint,0,9.61,-3.94,2.19,.27,.56)
  box(0xe1ddd3,0,7.79,-6,1.1,.59,1.3)
  for(const side of [-1,1]){
    box(safety,side*2.82,6.17,4.45,.96,2.26,1.52,-.24)
    box(navy,side*2.82,7.38,4.13,1,.34,1.58,-.24)
    box(navy,side*3.75,2.73,.56,.12,.32,18.73)
    box(paint,side*3.98,6,1.56,.09,.11,15.61)
    for(let j=0;j<11;j++){
      box(paint,side*3.8,3.79,-8.6+j*1.83,.17,1.61,.21)
      box(paint,side*3.98,5.58,-6+j*1.55,.07,.86,.07)
    }
    for(let j=0;j<4;j++)box(paint,side*3.84,3.39,-8+j*5.8,.19,3,.2)
    box(side<0?0xc73429:0x199a68,side*3.31,7.64,-4,.28,.25,.41)
  }
  for(let i=-2;i<=2;i++)box(paint,i*1.49,6.59,-7.73,.14,1.23,.14)
  const cabins=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.65}),parts.length)
  const tint=new T.Color()
  parts.forEach((part,i)=>{
    cabins.setMatrixAt(i,part.matrix)
    cabins.setColorAt(i,tint.setHex(part.color))
  })
  ferry.add(cabins)
  return ferry
}

export function buildFerry(scene:T.Scene,height:(x:number,z:number)=>number,
  obstacles:Obstacle[],surface:typeof wave=wave,extras=false):(time:number,visual?:boolean,chop?:number,free?:boolean)=>void{
  const circuit=route(height,obstacles)
  // Fail closed if the chart is incomplete or no candidate corridor is clear.
  if(!circuit)return ()=>{}
  const {sample}=circuit
  const ferry=catamaran()
  const move=extras?harbourTraffic(scene,circuit,obstacles,()=>ferry.clone()):undefined
  scene.add(ferry)
  const collision:Obstacle[]=Array.from({length:3},()=>({x:0,z:0,radius:4.65}))
  obstacles.push(...collision)
  const centre=new T.Vector3(),forward=new T.Vector3(),previous=new T.Vector3()
  const trail=new T.BufferGeometry()
  const foam=new T.BufferAttribute(new Float32Array(25*4*3),3)
  trail.setAttribute('position',foam)
  const indices:number[]=[]
  for(let i=0;i<24;i++)for(const j of [0,2]){
    const k=4*i+j
    indices.push(k,k+1,k+4,k+4,k+1,k+5)
  }
  trail.setIndex(indices)
  const wake=new T.Mesh(trail,new T.MeshBasicMaterial({
    color:0xd6ebe5,transparent:true,opacity:.35,depthWrite:false,side:T.DoubleSide
  }))
  wake.frustumCulled=false
  scene.add(wake)

  // Absolute time, including at reset. The same positions drive the two
  // propeller trails and collisions independently of drawing cadence.
  function update(time:number,visual=true,chop=1,free?:boolean){
    move?.(time,visual,chop,surface,free)
    const active=time>=0
    ferry.visible=wake.visible=active
    if(!active){
      for(const o of collision)o.x=o.z=1e6
      return
    }
    sample(time,centre)
    sample(time+.6,forward).sub(sample(time-.6,previous))
    const vx=forward.x/1.2,vz=forward.z/1.2
    forward.normalize()
    const dx=forward.x,dz=forward.z
    collision.forEach((o,i)=>{
      o.x=centre.x+8*(i-1)*dx
      o.z=centre.z+8*(i-1)*dz
      o.vx=vx
      o.vz=vz
    })
    // Hundreds of physics ticks can share one rendered wake at high speed.
    if(!visual)return
    const bow=surface(centre.x+10*dx,centre.z+10*dz,time,chop)
    const stern=surface(centre.x-10*dx,centre.z-10*dz,time,chop)
    ferry.position.set(centre.x,(bow+stern)*.5,centre.z)
    ferry.rotation.set(Math.atan2(bow-stern,20),Math.atan2(-dx,-dz),0,'YXZ')
    for(let i=0;i<=24;i++){
      const t=time-i*.36
      sample(t,centre)
      sample(t+.5,forward).sub(sample(t-.5,previous)).normalize()
      const tailX=centre.x-forward.x*10,tailZ=centre.z-forward.z*10
      for(let j=0;j<4;j++){
        const width=(1-i/24)*(1+.3*Math.sin(t*6))
        const spread=(j<2?-1:1)*(3.1+i*.32)+(j%2?width:-width)
        const x=tailX-forward.z*spread,z=tailZ+forward.x*spread
        foam.setXYZ(4*i+j,x,surface(x,z,time,chop)+.055,z)
      }
    }
    foam.needsUpdate=true
  }
  update(0)
  return update
}
