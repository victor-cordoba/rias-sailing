import {boardRise} from './samil-bank.ts'
import * as T from 'three/webgpu'
import type {State} from './sim.ts'
import {inWater,letGo,plunge} from './capsize.ts'
import type {SwimPose} from './swimmer.ts'

const rad=Math.PI/180
const {lerp,smoothstep}=T.MathUtils
// The catamaran lies on its side. Both sailors stand on the low hull and
// lean back from the righting line, which runs over the hull in the air.
const low=1.02,keel=-.24
export function lineEnd(side:number){return new T.Vector3(-side*low,.36,-.55)}
function catSwim(s:State,boat:T.Group,surface:(x:number,z:number)=>number,mate:boolean):SwimPose{
  const r=s.capsize!,f=r.progress,side=r.side,h=s.heading*rad
  // Each one drops from where the capsize found them, sitting on the high
  // hull or out on the wire, down across the trampoline into the water.
  const fall=r.phase==='fall'?smoothstep(f,letGo,1):1
  const hung=T.MathUtils.clamp(s.wire-(mate?0:1),0,1)
  const reach=r.phase==='swim'?f:r.phase==='fall'?0:1
  const climb=r.phase==='board'?smoothstep(f,0,1):0
  const pull=r.phase==='right'?smoothstep(f,0,1):r.phase==='board'?1:0
  const along=mate?-1.02:-.28
  const perch=new T.Vector3((Math.sign(s.crewSide)||-side)*(.95+.9*hung),.65,along).applyQuaternion(boat.quaternion).add(boat.position)
  const away=smoothstep(fall,0,1),late=mate?Math.max(0,reach*1.18-.18):reach
  const foot=new T.Vector3(side*low,keel,along).applyQuaternion(boat.quaternion).add(boat.position)
  const top=lineEnd(side).setZ(along).applyQuaternion(boat.quaternion).add(boat.position)
  // Out from the trampoline, on the side the boat will come back to.
  const ox=-side*Math.cos(h),oz=-side*Math.sin(h)
  const lean=.34+.5*Math.sin(Math.min(1,pull*1.5)*Math.PI*.5)
  const settle=smoothstep(pull,.55,.95)
  const stand=new T.Vector3(lerp(foot.x+ox*lean,s.x-Math.sin(h)*-(2.75+.2*along)+ox*(mate?.45:-.45),settle),0,
    lerp(foot.z+oz*lean,s.z+Math.cos(h)*-(2.75+.2*along)+oz*(mate?.45:-.45),settle))
  const u=lerp(.5,1.75,smoothstep(fall,.12,.95))+(mate?.25:0)
  const v=lerp(mate?.2:1.1,mate?2.7:3.35,smoothstep(fall,.05,.98))
  // Round the transom, clear of both rudders, then along the lower hull.
  const a=Math.min(1,late/.45),b=smoothstep(late,.45,1)
  const lx=lerp(side*u,-side*.9,a),lz=lerp(v,3.3+(mate?.35:0),Math.min(1,a*2))
  const wx=s.x+lx*Math.cos(h)-lz*Math.sin(h),wz=s.z+lx*Math.sin(h)+lz*Math.cos(h)
  const x=lerp(perch.x,lerp(wx,stand.x,b),away),z=lerp(perch.z,lerp(wz,stand.z,b),away),water=surface(x,z)
  const near=smoothstep(late,.86,1)
  const falling=r.phase==='fall',wet=falling?undefined:Math.max(0,r.wet-(mate?.12:0))
  const y=water+.02+Math.max(0,perch.y-water-.02)*(1-smoothstep(fall,.2,1))+near*(1-settle)*.92+climb*.5+(wet===undefined?0:plunge(wet))
  const busy=r.held||r.stroke>0
  const chest=y+.32
  const span=Math.max(.05,top.y-foot.y),k=T.MathUtils.clamp((chest-foot.y)/span,.1,.95)
  const grip=foot.clone().lerp(top,k).add(new T.Vector3(ox*.28,0,oz*.28)).setY(chest)
  const rail=new T.Vector3(ox*(mate?.45:-.45)+s.x+Math.sin(h)*2.38,boat.position.y+.42,oz*(mate?.45:-.45)+s.z-Math.cos(h)*2.38)
  // They leave facing the boat, as they sat or hung, and turn as they fall.
  const facing=-(Math.sign(s.crewSide)||-side)*Math.PI*.5*(1-smoothstep(fall,.25,1))
  return {x,y,z,water,time:s.time+(mate?1.7:0),heading:near?h+lerp(side*Math.PI*.5,Math.PI,settle):h+facing,drop:falling?1-fall:undefined,wet,
    swimming:r.phase==='swim'&&busy&&late<1,effort:busy?Math.sin(Math.PI*f):.15,
    grip:late>=1?grip.lerp(rail,settle):undefined}
}
// On capsize the spar falls to leeward. Swim round the transom, then
// approach the exposed blade from windward. Positions remain in metres.
export function swimPose(s:State,boat:T.Group,surface:(x:number,z:number)=>number,mate=false):SwimPose|undefined{
  const r=s.capsize
  if(!r||!inWater(s))return
  if(s.boat==='cat16')return catSwim(s,boat,surface,mate)
  if(mate)return
  const f=r.progress,side=r.side,h=s.heading*rad
  // Let go of the high gunwale and drop astern of it, from the seat itself.
  const fall=r.phase==='fall'?smoothstep(f,letGo,1):1
  const seat=new T.Vector3((s.hiker?.side??-side)*.56,.62,.6).applyQuaternion(boat.quaternion).add(boat.position)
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
  // Out over the gunwale first, and only then down the bottom of the hull.
  const away=smoothstep(fall,0,.85)
  const x=lerp(seat.x,lerp(s.x-side*u*Math.cos(h)-v*Math.sin(h),grip.x-d*Math.sin(aim),near),away)
  const z=lerp(seat.z,lerp(s.z-side*u*Math.sin(h)+v*Math.cos(h),grip.z+d*Math.cos(aim),near),away)
  const water=surface(x,z)
  const falling=r.phase==='fall',wet=falling?undefined:r.wet
  const y=water+.02+Math.max(0,seat.y-water-.02)*(1-smoothstep(fall,.25,1))+.46*climb+.095*near+(wet===undefined?0:plunge(wet))
  const busy=r.held||r.stroke>0
  // The sailor leaves facing the boat, as on the gunwale, and turns falling.
  const facing=-(s.hiker?.side??-side)*Math.PI*.5*(1-smoothstep(fall,.25,1))
  return {x,y,z,water,time:s.time,heading:h+side*Math.PI*.5*near+facing,drop:falling?1-fall:undefined,wet,
    swimming:r.phase==='swim'&&busy,effort:busy?Math.sin(Math.PI*f):0,
    grip:reach===1?grip:undefined}
}

// One length per sailor, from the hull in the air to the gloves and a tail.
export function rightingLine(scene:T.Scene){
  const rope=new T.InstancedMesh(new T.CylinderGeometry(.007,.007,1,7,1,true),new T.MeshStandardMaterial({color:0xd8632f,roughness:.8}),4)
  rope.name='Cat 16 · cabos de adrizar'
  rope.frustumCulled=false
  scene.add(rope)
  const pose=new T.Object3D(),up=new T.Vector3(0,1,0),dir=new T.Vector3()
  return (s:State,boat:T.Group,crew:(SwimPose|undefined)[])=>{
    let count=0
    const show=s.boat==='cat16'&&s.capsize?.phase==='right'&&s.capsize.progress<.72
    if(show)crew.forEach((c,i)=>{
      if(!c?.grip)return
      const top=lineEnd(s.capsize!.side).setZ(i?-1.02:-.28).applyQuaternion(boat.quaternion).add(boat.position)
      const tail=c.grip.clone().add(new T.Vector3(0,-.75,0))
      for(const [a,b] of [[top,c.grip],[c.grip,tail]]){
        dir.subVectors(b,a)
        pose.position.lerpVectors(a,b,.5)
        pose.scale.set(1,dir.length(),1)
        pose.quaternion.setFromUnitVectors(up,dir.normalize())
        pose.updateMatrix()
        rope.setMatrixAt(count++,pose.matrix)
      }
    })
    rope.visible=count>0
    rope.count=count
    rope.instanceMatrix.needsUpdate=true
  }
}
