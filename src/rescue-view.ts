import {boardRise} from './samil-bank.ts'
import * as T from 'three/webgpu'
import type {State} from './sim.ts'
import type {SwimPose} from './swimmer.ts'

const rad=Math.PI/180
const {lerp,smoothstep}=T.MathUtils
// On capsize the spar falls to leeward. Swim round the transom, then
// approach the exposed blade from windward. Positions remain in metres.
export function swimPose(s:State,boat:T.Group,surface:(x:number,z:number)=>number):SwimPose|undefined{
  const r=s.capsize
  if(!r)return
  const f=r.progress,side=r.side,h=s.heading*rad
  const fall=r.phase==='fall'?f:1
  const reach=r.phase==='swim'?f:r.phase==='fall'?0:1
  const climb=r.phase==='board'?smoothstep(f,0,1):0
  const pull=r.phase==='right'?smoothstep(f,0,1):r.phase==='board'?1:0
  // Follow the blade as it turns under the boat, handing over to the
  // gunwale before the board sinks. Grow the lever as the blade extends.
  const blade=new T.Vector3(0,-.735+boardRise(s.board),-.34)
  const rim=new T.Vector3(-side*.636,.185,-.34)
  const grip=blade.lerp(rim,smoothstep(pull,.28,.68)).applyQuaternion(boat.quaternion).add(boat.position)
  const aim=h+side*Math.PI*.5
  const d=.49+.06*Math.sin(pull*Math.PI)-.51*climb
  const u=lerp(.52,1.47,smoothstep(fall,.12,.95))
  const v=lerp(1.29,2.53,smoothstep(fall,.05,.98))-2.87*reach
  const near=smoothstep(reach,.75,1)
  const x=lerp(s.x-side*u*Math.cos(h)-v*Math.sin(h),grip.x-d*Math.sin(aim),near)
  const z=lerp(s.z-side*u*Math.sin(h)+v*Math.cos(h),grip.z+d*Math.cos(aim),near)
  const water=surface(x,z)
  const y=water+.02+.37*(1-fall)+.46*climb+.095*near
  const busy=r.held||r.stroke>0
  return {x,y,z,water,time:s.time,heading:h+side*Math.PI*.5*near,
    swimming:r.phase==='swim'&&busy,effort:busy?Math.sin(Math.PI*f):0,
    grip:reach===1?grip:undefined}
}
