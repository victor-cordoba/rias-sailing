import * as T from 'three/webgpu'
import {ferryLines,catamaran,propellerWash} from './catamaran.ts'
import {wave} from './sim.ts'
import {harbourTraffic} from './harbour-traffic.ts'

import type {Obstacle} from './navigation.ts'
import type {TrafficWind} from './traffic-rig.ts'

// The main circuit clears the dolphins in front of Trasatlánticos, rounds
// the head of the Cangas breakwater and turns beside the passenger apron.
// Keep both outer legs away from the two small sailing craft to the north.
const passengerRoute=[
  [132,65],[47,84],[-89,47],[-294,-73],[-620,-203],[-2020,-659],
  [-3360,-1174],[-3920,-1501],[-4185,-1820],[-4265,-1909],
  [-4371,-1913],[-4446,-1871],[-4447,-1817],[-4418,-1798],
  [-4382,-1823],[-4323,-1861],[-4271,-1829],[-4163,-1587],
  [-3840,-1260],[-3340,-985],[-1990,-509],[-490,-70],[-284,19],
  [-106,118],[22,142],[116,108],[145,81]
]

// Simulated service, not an actual shipping lane, timetable or bathymetric
// clearance. Local X east and Z south, centred on 42.244 N, 8.728 W.
function route(height:(x:number,z:number)=>number,obstacles:Obstacle[]){
  // Keep the two starts and practice area clear even with an empty harbour.
  const fixed=obstacles.concat([
    {x:0,z:0,radius:40},{x:-89,z:-45,radius:40},
    {x:150,z:-60,radius:40},{x:61,z:-105,radius:40}
  ])
  // Thousands of stones line these quays. Each point of the route only asks
  // those filed in its own square of 64 m.
  const side=64,squares=new Map<number,Obstacle[]>()
  const square=(i:number,j:number)=>(j+4096)*8192+i+4096
  for(const o of fixed){
    const r=o.radius+19
    for(let j=Math.floor((o.z-r)/side);j<=Math.floor((o.z+r)/side);j++)for(let i=Math.floor((o.x-r)/side);i<=Math.floor((o.x+r)/side);i++){
      const key=square(i,j),list=squares.get(key)
      if(list)list.push(o)
      else squares.set(key,[o])
    }
  }
  function safe(p:T.Vector3){
    for(const offset of [-18,0,18]){
      if(height(p.x+offset,p.z)!==0 || height(p.x,p.z+offset)!==0)return false
    }
    for(const o of squares.get(square(Math.floor(p.x/side),Math.floor(p.z/side)))??[]){
      const r=o.radius+19
      if(Math.abs(p.x-o.x)<r && (p.x-o.x)**2+(p.z-o.z)**2<r*r)return false
    }
    return true
  }
  // Try progressively more offshore turning points if a model of the port
  // or a new elevation grid places a quay inside our previous turnaround.
  for(const [x,z,offshore] of [[-4447,-1817,-1],[-4390,-1490,0],[-4160,-1350,0],[-3710,-1110,0],[-4160,-1350,1],[-3710,-1110,1],[-3710,-1110,2]]){
    const nodes=offshore===-1?passengerRoute:offshore===2?[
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
    curve.arcLengthDivisions=2100
    const points=curve.getSpacedPoints(offshore===-1?2400:1800)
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

export function buildFerry(scene:T.Scene,height:(x:number,z:number)=>number,
  obstacles:Obstacle[],surface:typeof wave=wave,extras=false):(time:number,visual?:boolean,chop?:number,free?:boolean,wind?:TrafficWind)=>void{
  const circuit=route(height,obstacles)
  // Fail closed if the chart is incomplete or no candidate corridor is clear.
  if(!circuit)return ()=>{}
  const {sample}=circuit
  const ferry=catamaran()
  const move=extras?harbourTraffic(scene,circuit,obstacles,()=>ferry.clone()):undefined
  scene.add(ferry)
  const hull={x:0,z:0,dx:0,dz:-1,sections:ferryLines}
  const collision:Obstacle[]=Array.from({length:3},()=>({x:0,z:0,radius:4.65,hull}))
  obstacles.push(...collision)
  const centre=new T.Vector3(),forward=new T.Vector3(),previous=new T.Vector3()
  const wash=propellerWash(scene,sample)

  // Absolute time, including at reset. The same positions drive the two
  // propeller trails and collisions independently of drawing cadence.
  function update(time:number,visual=true,chop=1,free?:boolean,wind?:TrafficWind){
    move?.(time,visual,chop,surface,free,wind)
    const active=time>=0
    ferry.visible=wash.wake.visible=active
    if(!active){
      hull.x=hull.z=1e6
      for(const o of collision)o.x=o.z=1e6
      return
    }
    sample(time,centre)
    sample(time+.6,forward).sub(sample(time-.6,previous))
    const vx=forward.x/1.2,vz=forward.z/1.2
    forward.normalize()
    const dx=forward.x,dz=forward.z
    hull.x=centre.x
    hull.z=centre.z
    hull.dx=dx
    hull.dz=dz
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
    wash.update(time,chop,surface)
  }
  update(0)
  return update
}
