import {fleet,type BoatId} from './fleet.ts'

// How a hull answers the sea it is drawn on. It used to copy the slope of
// the water. A boat has weight: it lags behind the wave, overshoots, drops
// its bow into the next one and stops short. Three damped springs follow
// the water averaged over the whole hull. Seen, never felt by sim.ts: speed,
// course and heel stay the same with or without it.
export type Impact={time:number,x:number,z:number,dx:number,dz:number,speed:number,strength:number,side:number}
export type Ride={
  // Pose over the water. Pitch lifts the bow, roll lowers the port side.
  y:number,pitch:number,roll:number,yaw:number,
  // Metres of water over its usual line at the stem, and how fast it rises.
  dip:number,plunge:number,
  impacts:Impact[]
}
type Body={ride:Ride,time:number,boat:BoatId,x:number,z:number,
  vy:number,vp:number,vr:number,last:Load,peak:number,quiet:number}
type Load={y:number,pitch:number,roll:number}
type Sea=(x:number,z:number)=>number
export type Rider={boat:BoatId,time:number,x:number,z:number,speed:number,heel:number,heading:number}

const tau=2*Math.PI
// Seconds of natural heave, pitch and roll. Shares of critical damping.
// Estimates by size and weight, not measurements.
const nature:Record<BoatId,{heave:number,pitch:number,roll:number}>={
  j80:{heave:1.65,pitch:1.75,roll:2.5},oceanis:{heave:2.2,pitch:2.3,roll:3.3},
  ilca:{heave:1.1,pitch:1.15,roll:1.5},cat16:{heave:1.05,pitch:1.5,roll:1.1}
}
const damping={heave:.34,pitch:.3,roll:.5}
const stations=[-.46,-.31,-.155,0,.155,.31,.46],spread=stations.reduce((s,q)=>s+q*q,0)
const memory=6

function load(s:Rider,dx:number,dz:number,sea:Sea):Load{
  const {length,beam}=fleet[s.boat],half=beam*.4
  let y=0,tilt=0
  for(const q of stations){
    const h=sea(s.x+q*length*dx,s.z+q*length*dz)
    y+=h;tilt+=q*h
  }
  // Sails and keel hold her: she follows only part of the side slope.
  let roll=0
  for(const q of [-.2,.2])roll+=sea(s.x+q*length*dx-half*dz,s.z+q*length*dz+half*dx)-
    sea(s.x+q*length*dx+half*dz,s.z+q*length*dz-half*dx)
  return {y:y/stations.length,pitch:Math.atan(tilt/spread/length),roll:.6*Math.atan(roll/4/half)}
}

const bodies=new WeakMap<object,Body>()
export const rideOf=(key:object)=>bodies.get(key)?.ride

// Uneven air, felt as a slow leaning over and coming back.
const puff=(s:Rider)=>{
  const t=s.time
  return .55*Math.sin(.61*t+.013*s.x+1.3*Math.sin(.17*t))+.45*Math.sin(1.07*t-.017*s.z+.9*Math.sin(.29*t+1))
}

export function takeSea(key:object,s:Rider,sea:Sea):Ride{
  const h=s.heading*Math.PI/180,dx=Math.sin(h),dz=-Math.cos(h)
  const now=load(s,dx,dz,sea),was=bodies.get(key),{length}=fleet[s.boat]
  const dt=was?s.time-was.time:-1
  // A new game, a jump on the chart or a replay starts at rest on the water.
  // So does a level that no wave could reach in that time: the tide slider.
  if(!was||Math.abs(now.y-was.last.y)>.12+5*dt||was.boat!==s.boat||dt<0||dt>1||Math.hypot(s.x-was.x,s.z-was.z)>4+12*dt){
    const ride={...now,yaw:0,dip:0,plunge:0,impacts:[]}
    bodies.set(key,{ride,time:s.time,boat:s.boat,x:s.x,z:s.z,vy:0,vp:0,vr:0,last:now,peak:0,quiet:9})
    return ride
  }
  const b=was,r=b.ride,own=nature[s.boat]
  if(dt===0){
    // Paused. Only the tide can still move.
    r.y+=now.y-b.last.y;r.pitch+=now.pitch-b.last.pitch;r.roll+=now.roll-b.last.roll
    b.last=now
    return r
  }
  const n=Math.max(1,Math.ceil(dt*60)),step=dt/n,way=Math.min(1,s.speed/2.6)
  const wh=tau/own.heave,wp=tau/own.pitch,wr=tau/own.roll,scale=length/8
  const rate={y:(now.y-b.last.y)/dt,pitch:(now.pitch-b.last.pitch)/dt,roll:(now.roll-b.last.roll)/dt}
  const stem=.46*length
  const front=sea(s.x+stem*dx,s.z+stem*dz)
  for(let i=1;i<=n;i++){
    const f=i/n,ty=b.last.y+f*(now.y-b.last.y),tp=b.last.pitch+f*(now.pitch-b.last.pitch)
    const tr=b.last.roll+f*(now.roll-b.last.roll)+puff(s)*s.heel*.0021
    b.vy+=(wh*wh*(ty-r.y)-2*damping.heave*wh*(b.vy-rate.y))*step
    b.vp+=(wp*wp*(tp-r.pitch)-2*damping.pitch*wp*(b.vp-rate.pitch))*step
    b.vr+=(wr*wr*(tr-r.roll)-2*damping.roll*wr*(b.vr-rate.roll))*step
    r.y+=b.vy*step;r.pitch+=b.vp*step;r.roll+=b.vr*step
  }
  // Never out of the water, nor under it.
  const reach=.3*scale
  r.y=Math.max(now.y-reach,Math.min(now.y+reach,r.y))
  r.pitch=Math.max(-.24,Math.min(.24,r.pitch))
  r.yaw+=(way*(.16*r.roll-.05*b.vr)-r.yaw)*Math.min(1,dt*2.2)
  // The stem against the water it meets.
  const dip=front-(r.y+Math.sin(r.pitch)*stem),plunge=(dip-r.dip)/dt
  r.dip=dip
  r.plunge+=(plunge-r.plunge)*Math.min(1,dt*22)
  b.quiet+=dt
  b.peak=Math.max(b.peak,r.plunge)
  // The bow goes in: the blow comes as the fall is being stopped.
  const root=Math.sqrt(scale)
  if(b.peak>.62*root&&r.plunge<b.peak*.86&&b.quiet>.55){
    const strength=Math.min(1,(b.peak/root-.55)/1.45)*Math.min(1,s.speed/2.4)
    if(strength>.05){
      r.impacts.unshift({time:s.time,x:s.x+stem*dx,z:s.z+stem*dz,dx,dz,speed:s.speed,strength,side:r.roll-s.heel*Math.PI/180})
      // Buoyancy of the flared bow checks the fall and shakes the hull.
      b.vp+=.16*strength/scale
      b.vr+=(s.heel<0?1:-1)*.05*strength
      b.quiet=0
    }
    b.peak=0
  }else if(r.plunge<0)b.peak=0
  while(r.impacts.length&&(r.impacts.length>6||s.time-r.impacts[r.impacts.length-1].time>memory))r.impacts.pop()
  b.last=now;b.time=s.time;b.x=s.x;b.z=s.z
  return r
}
