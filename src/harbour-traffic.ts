import * as T from 'three/webgpu'
import {propellerWash,ferryLines} from './catamaran.ts'
import {batch} from './deck.ts'
import type {Obstacle as Contact} from './navigation.ts'
import {trafficRig,trafficTrim,type TrafficWind} from './traffic-rig.ts'
import {trafficCrew} from './race-crew.ts'

type Kind='aduanas'|'guardia'|'sloop'|'cutter'
type Sail={trim:ReturnType<typeof trafficRig>,pilot:ReturnType<typeof trafficCrew>}

// Metres, local +Z aft. Share the deck-edge outline with contact detection.
const sailStations=[[-3.7,.025,1.06],[-3.15,.54,.94],[-2,1.04,.82],
  [0,1.32,.72],[1.5,1.26,.71],[3.18,.88,.74],[3.2,.01,.48]] as const
// Stern, centre, bow. The chart and shading expect one ordered triplet.
const patrolStations=sailStations.map(([z,w,y]):[number,number,number]=>[z,z===3.18?1.18:w,y])
const sailFootprint=[[-1.95,1.25],[0,1.32],[2.51,1.19]] as const

// Scenic traffic only. These are original silhouettes, not live AIS returns.
// Local -Z is forward. Keep all fixed parts in a single draw.
export function smallCraft(kind:Kind){return model(kind).boat}

function model(kind:Kind){
  const boat=new T.Group()
  const sail=kind==='sloop'||kind==='cutter'
  const cream=0xf0ede1,ink=0x173449,steel=0xb4b9b2
  const stripe={guardia:0x176455,aduanas:0xcf993d,sloop:0x923f33,cutter:0x366575}[kind]
  const paint=kind==='aduanas'||kind==='cutter'?ink:cream
  boat.name={guardia:'Guardia Civil',aduanas:'Aduanas',sloop:'Velero rojo',cutter:'Velero azul'}[kind]+' · tráfico simulado'
  const {loft,rod,box,finish}=batch(boat,.07,.52)
  // Clockwise cross sections from the bow. Taper and close the transom.
  const stations=sail?sailStations:patrolStations
  loft(stations.map(([z,w,y]):[number,number,number][]=>[
    [-w,y,z],[w,y,z],[w*.95,.28,z],[w*.65,-.24,z],
    [0,-.58,z],[-w*.65,-.24,z],[-w*.95,.28,z]
  ]),paint)
  for(const side of [-1,1]){
    for(let i=1;i<stations.length-1;i++){
      const [z,w,y]=stations[i-1],[v,b,h]=stations[i]
      rod([side*w,y-.12,z],[side*b,h-.12,v],sail ? .045 : .095,stripe)
      rod([side*w,y+.32,z],[side*b,h+.32,v],.017,steel)
      rod([side*b,h,v],[side*b,h+.32,v],.017,steel)
    }
  }
  if(sail){
    box(0,.86,-.49,1.76,.48,2.58,cream)
    box(0,1,-.59,1.79,.13,1.87,ink)
    rod([0,1,-.8],[0,9.35,-.8],.062,steel)
    for(const side of [-1,1])rod([0,9,-.8],[1.19*side,.73,-.12],.008,steel)
    rod([0,9,-.8],[0,.77,3.04],.008,steel)
    rod([0,8.08,-.8],[0,1,-3.59],.008,steel)
  }else{
    box(0,1.19,-.2,1.97,1.02,2.89,cream)
    box(0,1.18,-.2,2.02,.33,2.94,stripe)
    box(0,1.98,-.42,1.84,.73,2.1,0x233d47)
    box(0,2.4,-.42,2.07,.17,2.48,cream)
    box(0,2.59,-1,.91,.18,.23,0x285ec4)
    rod([0,2.4,.12],[0,3.97,.4],.048,steel)
    box(0,3.29,.29,1.28,.09,.18,cream)
    for(const side of [-1,1]){
      box(side*.87,2,-1.45,.097,.78,.12,cream)
      box(side*.93,2,-.41,.078,.78,.1,cream)
      box(side*.48,.48,3.4,.7,1.21,.69,0x202d34)
      box(side*.48,.85,3.4,.72,.1,.72,steel)
      rod([side*.78,2.41,.53],[side*.9,3.83,.94],.02,steel)
    }
  }
  finish()
  return {boat,rig:sail?{trim:trafficRig(boat,stripe),pilot:trafficCrew(boat,stripe)}:undefined}
}

type Sampler=(t:number,p:T.Vector3)=>T.Vector3
type Circuit={sample:Sampler,period:number,safe:(p:T.Vector3)=>boolean,points:T.Vector3[]}

// Every vessel is shorter than 26 m and travels at most 8 m/s. Check
// phase differences on the whole loop with 8 m extra for sampling at 1 Hz.
export function clearLags(sample:Sampler,period:number){
  const a=new T.Vector3(),b=new T.Vector3()
  const safe=(dt:number)=>{
    for(let t=0;t<=period+1;t++){
      if(sample(t,a).distanceToSquared(sample(t+dt,b))<35**2)return false
    }
    return true
  }
  // For four evenly spaced vessels only two distinct separations exist.
  for(const n of [4,5,6,7,8,13,35]){
    const d=period/n
    if(safe(d)&&safe(2*d)&&(n===4||safe(3*d)))return [d,2*d,3*d]
  }
  return []
}

export function harbourTraffic(scene:T.Scene,circuit:Circuit,obstacles:Contact[],twin:()=>T.Group){
  const {sample,period,points,safe}=circuit
  const craft:{boat:T.Group,position:Sampler,lag:number,arm:number,discs:Contact[],
    rig?:Sail,wash?:ReturnType<typeof propellerWash>}[]=[]
  function add({boat,rig}:{boat:T.Group,rig?:Sail},position:Sampler,lag:number,large=false){
    const sections=large?ferryLines:rig?sailStations:patrolStations
    const hull={x:1e6,z:1e6,dx:0,dz:-1,sections}
    const discs:Contact[]=large?Array.from({length:3},()=>({x:1e6,z:1e6,radius:4.65,hull})):
      sailFootprint.map(([,radius])=>({x:1e6,z:1e6,radius,hull}))
    boat.visible=false
    scene.add(boat)
    craft.push({boat,rig,position,lag,arm:large?8:2.08,discs,wash:large?propellerWash(scene,position):undefined})
    obstacles.push(...discs)
  }
  const lags=clearLags(sample,period)
  if(lags.length){
    add(model('guardia'),sample,lags[0])
    const passenger=twin()
    passenger.name='Cangas–Vigo · tráfico simulado'
    add({boat:passenger},sample,lags[1],true)
    add(model('aduanas'),sample,lags[2])
  }

  // A separate 6-knot reach north of Vigo, outside the ferry corridor.
  // Sample at <5 m spacing on both courses. Suppress unverified traffic.
  const reach=new T.CatmullRomCurve3([
    [-108,-641],[-394,-771],[-1190,-935],[-1260,-841],[-465,-610],[-176,-564]
  ].map(([x,z])=>new T.Vector3(x,0,z)),true)
  reach.arcLengthDivisions=1600
  const lane=reach.getSpacedPoints(640)
  if(lane.every(p=>safe(p)&&!points.some(q=>Math.abs(q.x-p.x)<45&&q.distanceToSquared(p)<45**2))){
    const lap=reach.getLength()/3.08
    const underSail:Sampler=(t,p)=>{
      const phase=(((t%lap)+lap)%lap)/lap
      const u=phase*(lane.length-1),i=Math.min(lane.length-2,Math.floor(u))
      return p.lerpVectors(lane[i],lane[i+1],u-i)
    }
    add(model('sloop'),underSail,0)
    add(model('cutter'),underSail,lap/2)
  }

  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  let enabled=false
  return (time:number,visual:boolean,chop:number,surface:(x:number,z:number,t:number,h:number)=>number,free=enabled,wind?:TrafficWind)=>{
    enabled=time>=0&&free
    for(const {boat,rig,position,lag,arm,discs,wash} of craft){
      boat.visible=enabled
      if(wash)wash.wake.visible=enabled
      const hull=discs[1].hull!
      if(!enabled){
        hull.x=hull.z=1e6
        for(const o of discs)o.x=o.z=1e6
        continue
      }
      const t=time+lag
      position(t,a)
      position(t+.4,b).sub(position(t-.4,c))
      const vx=b.x/.8,vz=b.z/.8
      b.normalize()
      const trim=rig?trafficTrim(b.x,b.z,vx,vz,wind):undefined
      hull.x=a.x
      hull.z=a.z
      hull.dx=b.x
      hull.dz=b.z
      hull.heel=trim?-trim.roll:0
      for(let i=0;i<3;i++){
        const offset=wash?arm*(i-1):sailFootprint[i][0]
        discs[i].x=a.x+offset*b.x
        discs[i].z=a.z+offset*b.z
        discs[i].vx=vx
        discs[i].vz=vz
      }
      if(!visual)continue
      wash?.update(time,chop,surface,lag)
      const l=arm*1.25
      const bow=surface(a.x+l*b.x,a.z+l*b.z,time,chop)
      const stern=surface(a.x-l*b.x,a.z-l*b.z,time,chop)
      if(rig&&trim){
        rig.trim(trim.angle,trim.draft)
        rig.pilot(t,trim.angle,trim.roll,position)
      }
      const roll=trim?.roll??0
      boat.position.set(a.x,(bow+stern)*.5,a.z)
      boat.rotation.set(Math.atan2(bow-stern,2*l),Math.atan2(-b.x,-b.z),roll,'YXZ')
    }
  }
}
