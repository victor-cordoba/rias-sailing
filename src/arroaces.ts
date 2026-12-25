import {fleet} from './fleet.ts'
import {rad,type State} from './sim.ts'
import type {Obstacle,Sounding} from './navigation.ts'

// Game encounters, never a wildlife survey, prediction or tracking feed.
export type VisitKind='arroaces'|'gaspar'|'orcas'
/** `rough` orcas go for the rudder. The calm ones swim abeam and breach. */
export type Visit={kind:VisitKind,start:number,count:number,side:number,play:boolean,rough?:boolean}
export type Preview='arroaces'|'gaspar'|'orcas'|'orcas-ataque'
export const previewVisit=(name:string|null):Preview|undefined=>
  name==='gaspar'||name==='arroaces'||name==='orcas'||name==='orcas-ataque'?name:undefined
export const duration=26
/** Orcas stay longer than the dolphins: they are in no hurry. */
export const orcaStay=40
export const stay=(visit:Visit)=>visit.kind==='orcas'?orcaStay:duration

// Scan the entire bow formation, including its safety margin. The hull
// collision cache is too small for animals swimming several metres ahead.
export function openWater(s:State,land:Sounding,obstacles:Obstacle[]){
  if(s.speed<1.15||s.chop>1.52||Math.abs(s.yaw)>6||s.aback)return false
  return searoom(s,land,obstacles)
}
/** Room alone. Orcas at the rudder stop and spin the boat themselves. */
export function searoom(s:State,land:Sounding,obstacles:Obstacle[]){
  for(const o of obstacles){
    const dx=o.x-s.x,dz=o.z-s.z,r=o.radius+34
    if(Math.abs(dx)<r&&dx*dx+dz*dz<r*r)return false
  }
  for(let dz=-24;dz<=24;dz+=4)for(let dx=-24;dx<=24;dx+=4){
    const h=land(s.x+dx,s.z+dz)
    if(!Number.isFinite(h)||h>0)return false
  }
  return true
}

export function watches(land:Sounding,obstacles:Obstacle[],random=Math.random){
  let next=0,check=0,preview:Preview|undefined,current:Visit|undefined
  function reset(request?:Preview){
    current=undefined
    preview=request
    next=request?0:37+random()*59
    check=0
  }
  reset()
  // Called from the fixed-step physics loop. No per-frame lottery, no
  // extra rolls when the player is paused or turning the camera.
  // `orcas` is false wherever a jammed rudder would spoil an exercise.
  function update(s:State,enabled:boolean,orcas=true){
    if(!enabled){
      if(current||preview)reset()
      return undefined
    }
    if(current){
      if(s.time>=current.start+stay(current))current=undefined
      else if(s.time>=check){
        check=s.time+.33
        if(!(current.kind==='orcas'?searoom:openWater)(s,land,obstacles))current=undefined
      }
    }else if(s.time>=next){
      if(openWater(s,land,obstacles)){
        // One roll: Gaspar at the low end, orcas at the high end, seldom.
        const roll=preview?0:random()
        const pick:VisitKind=roll<.14?'gaspar':roll>=.86&&orcas&&!s.fault&&!s.damage?'orcas':'arroaces'
        const kind:VisitKind=preview?preview==='orcas-ataque'?'orcas':preview:pick
        current=kind==='orcas'?{kind,start:s.time,count:3,side:preview||random()<.5?1:-1,play:false,
          rough:preview?preview==='orcas-ataque':random()<.5}:
          {kind,start:s.time,count:kind==='gaspar'?1:preview?3:random()<.42?2:3,
          side:preview||random()<.5?1:-1,play:kind==='gaspar'&&(!!preview||random()<.46)}
        preview=undefined
        next=s.time+185+random()*260
        check=s.time+.33
      }else next=s.time+7+random()*9
    }
    return current
  }
  return {update,reset}
}

const clamp=(v:number)=>Math.max(0,Math.min(1,v))
const smooth=(v:number)=>clamp(v)**2*(3-2*clamp(v))

// Follow two bow waves with staggered broaching. Times are simulation
// seconds. Motion in the air follows a parabola with terrestrial gravity.
export function leap(s:State,visit:Visit,i:number){
  const t=s.time-visit.start
  const solo=visit.kind==='gaspar'
  const period=solo?5.62:4.36+i*.41
  const beat=Math.round((t-3.03-i*.78)/period)
  const apexTime=3.03+i*.78+beat*period
  const tau=t-apexTime
  const active=beat>=0&&apexTime<duration-2.45
  const cross=visit.play&&beat===1
  const vault=s.boat==='j80'?2.67:s.boat==='oceanis'?3.35:2.04
  const apex=cross?vault:solo?1.46:beat%3===2?.28:.84+.39*Math.sin(beat*7.1+i*1.4+.5)
  const y=apex-4.905*tau*tau
  const rise=Math.sqrt(apex/4.905)
  const sink=2*(smooth((1.1-t)/.8)+smooth((t-duration+2.45)/1.4))
  const depth=active?Math.max(-1.77,y)-sink:-1.77
  const half=fleet[s.boat].length/2
  const direction=visit.side*(i===1?-1:1)
  const flank=visit.play&&beat>1?-direction:direction
  let f=[8,11.5,12][i]+.71*Math.sin(.65*t+i)+1.35*Math.tanh(tau)
  let side=flank*([2.34,4.4,2.05][i]+.31*Math.cos(1.23*t+i))
  // Turn in to the crest, then peel away on the next surfacing.
  const drift=flank*(beat%2===0?-1:1)
  side+=drift*1.26*Math.tanh(1.82*tau)
  let yaw=drift*Math.atan2(2.29/Math.cosh(1.82*tau)**2,s.speed+1.35)
  if(cross){
    // Gaspar's fictional vault passes over the stem, forward of the
    // forestay. No force or damage is ever applied to the boat.
    side=-direction*4.62*Math.max(-1.13,Math.min(1.13,tau))
    f=half-.085+.42*tau*tau
    yaw=-direction*Math.atan2(4.62,s.speed+.84*tau)
  }
  const h=s.heading*rad,sn=Math.sin(h),cs=Math.cos(h)
  return {x:s.x+f*sn+side*cs,z:s.z-f*cs+side*sn,depth,side,f,
    pitch:Math.atan2(-9.81*tau,cross?Math.hypot(4.62,s.speed+.84*tau):s.speed+2.7),
    yaw:-h-yaw,roll:cross?direction*.59*Math.cos(tau*2.13):flank*.18*Math.sin(t*3.25),
    scale:solo?1:i===2?.75:i?.94:.88,phase:t*8.14+i,
    up:active?tau+rise:-1,down:active?tau-rise:-1,cross}
}
