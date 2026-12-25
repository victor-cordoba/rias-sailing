import * as T from 'three/webgpu'
import {crewFrames,skipperFigure,type SkipperId} from './skipper.ts'
import {batch} from './deck.ts'

export type SwimPose={
  x:number,y:number,z:number,heading:number,time:number,
  swimming:boolean,effort:number,grip?:T.Vector3,water?:number,
  /** Falling off the boat: 1 as the sailor lets go, 0 at the water. */
  drop?:number,
  /** Seconds since going in, once in the water. */
  wet?:number
}

type V=[number,number,number]
const {turn,at,link,hinge}=crewFrames
const {sin,cos,PI}=Math
const cycle=PI*1.46

// Rig the selected skipper in chest-local metres. The root follows the
// sampled surface and the heading. Time always belongs to the simulation.
export function swimmerFrames(s:SwimPose){
  const {time:t,grip}=s,stroke=s.swimming&&!grip
  const effort=grip?T.MathUtils.clamp(s.effort,0,1):0
  const fall=grip||stroke?0:T.MathUtils.smoothstep(s.y-(s.water??s.y),.08,.36)
  const a=cycle*t,breath=sin(2.76*t),pull=effort*(.85+.15*sin(5.3*t))
  // Off the rail still sitting, knees up. Then over backwards with arms and
  // legs flung wide, and upright again to go in feet first.
  const drop=grip||stroke?0:T.MathUtils.clamp(s.drop??0,0,1),flung=sin(PI*drop)
  const sat=T.MathUtils.smoothstep(drop,.45,1)
  const lean=grip?.55-.82*pull:stroke?1.31+.046*cos(2*a):.27+.06*breath-.44*fall*(1-sat)-.62*flung
  const roll=stroke?-.27*sin(a):.042*breath
  const body=turn([0,0,0],0,lean,roll)
  body.p=at(body,0,-.32,0)
  body.p[1]+=.018*breath+.12*pull
  // Transform the actual board edge into the same basis as the shoulders.
  const dx=grip?grip.x-s.x:0,dz=grip?grip.z-s.z:0
  const u=cos(s.heading),v=sin(s.heading)
  const edge:V=[u*dx+v*dz,grip?grip.y-s.y:0,-v*dx+u*dz]
  if(grip){
    // Follow the blade as it dips, then the gunwale as it rises. Allow
    // the shoulders to reach forward before the elbows lock straight.
    const shoulders=at(body,0,.473,0)
    const reach:V=[edge[0]-shoulders[0],edge[1]+.022-shoulders[1],edge[2]+.012-shoulders[2]]
    const length=Math.hypot(...reach)
    if(length>.63)body.p=crewFrames.plus(body.p,reach,1-.63/length)
  }
  const head=turn(at(body,0,.55,0),stroke?.41*sin(a):.08*breath,
    grip?.09+.26*pull:stroke?.09+.066*sin(2*a):-.1,roll*.47)
  const frames=[body,head]
  for(const k of [-1,1]){
    const phase=a+(k<0?PI:0),recovery=Math.max(0,-sin(phase))
    const shoulder=at(body,k*.195,.473,0)
    let palm:V
    if(grip){
      // Hook both gloves over the narrow end of the board. As the
      // sailor leans back it is the elbow that opens, never the grip.
      palm=[edge[0]+k*.085,edge[1]+.022,edge[2]+.012]
    }else if(stroke){
      palm=[k*(.28-.058*cos(phase)+.121*recovery),-.04-.276*sin(phase),
        shoulder[2]-.12-.468*cos(phase)]
    }else{
      // Spread the arms on the way off the rail, then scull at rest.
      palm=[k*(.506+.102*cos(a)+.115*fall+.1*flung),-.055+.062*sin(a)+.39*fall*(1-sat)+.22*flung*(1+.5*k),-.26+.129*sin(a)+.16*fall-.2*sat+.17*k*flung]
    }
    const elbow=hinge(shoulder,palm,[k*.69,stroke?.09+.61*recovery:-.64,.55],.318,.34)
    const hand=turn(palm,grip?0:k*.23,grip?.52:stroke?.36+.61*sin(phase):.19)
    const hip=at(body,k*.103,.01,0)
    // A flutter kick while swimming, a bent knee to tread water, then a
    // leg drive under the hull to load the board with the sailor's weight.
    const thigh=grip?-.83+.57*pull:stroke?1.34+.21*k*sin(3*a):-.43+.36*k*sin(a)*(1-drop)-.41*fall*(1-sat)-.95*sat+.28*k*flung
    const shin=thigh+(grip?1.13-.48*pull:stroke?.26+.24*k*cos(3*a):1.09+.35*sat-.4*flung)
    const knee=at(turn(hip,0,thigh),k*.038,-.437,0)
    const foot=at(turn(knee,0,shin),k*.024,-.424,0)
    frames.push(link(shoulder,elbow),link(elbow,palm),hand,link(hip,knee),
      link(knee,foot),turn(foot,-k*.14,stroke?2.83+.21*k*cos(3*a):.35))
  }
  // Gaspar propels himself with his tail. His deck accessories and the
  // tiller have no place in the water, so fold the prop frame into the torso.
  const tail=at(body,0,-.46,.031+(stroke?.155:.04)*sin(2*a))
  const hidden=turn(body.p)
  for(const axis of [hidden.x,hidden.y,hidden.z])for(let i=0;i<3;i++)axis[i]*=.001
  frames.push(body,link(tail,body.p),turn(tail,0,lean+.24*cos(2*a)),hidden)
  return frames
}

function jacket(){
  const group=new T.Group(),work=batch(group,.03,.49)
  const navy=0x152d3c,foam=0xf76020,reflector=0xf5f6d4
  function ring(y:number,w:number,d:number):V[]{
    return Array.from({length:24},(_,j)=>[w*cos(j*PI/12),y,d*sin(j*PI/12)])
  }
  // The rear panel is visible above the surface during the crawl. The
  // webbing, reflective tabs, buckle and grab loop stay on the same frame.
  work.loft([ring(.12,.15,.128),ring(.139,.201,.183),ring(.315,.231,.204),
    ring(.43,.225,.2),ring(.5,.17,.143),ring(.51,.111,.098)],foam)
  work.loft([ring(.173,.212,.193),ring(.213,.22,.199)],navy)
  work.box(0,.192,-.201,.086,.049,.022,0x526267)
  work.box(0,.192,-.215,.05,.028,.011,0xc2c9b7)
  for(const k of [-1,1]){
    work.rod([k*.115,.206,.163],[k*.117,.409,.167],.017,navy)
    work.rod([k*.117,.405,.168],[k*.119,.501,.086],.021,navy)
    work.rod([k*.119,.501,.086],[k*.117,.504,-.112],.023,navy)
    for(const side of [-1,1]){
      work.rod([k*.106,.359,side*.18],[k*.106,.429,side*.176],.023,reflector)
    }
    work.rod([k*.052,.448,.16],[0,.5,.19],.009,navy)
    work.rod([k*.023,.23,-.204],[k*.023,.431,-.2],.006,navy)
  }
  work.box(0,.304,.205,.107,.031,.009,reflector)
  work.finish()
  group.name='ILCA · chaleco de flotación'
  group.matrixAutoUpdate=false
  return group
}

// A single translucent batch of disturbed water and airborne beads.
// Each droplet follows a short gravity arc after a hand breaks the surface.
function splashes(){
  const capacity=72,crown=56
  const drops=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
    new T.MeshLambertMaterial({color:0xe6fcff,transparent:true,depthWrite:false,opacity:.76}),capacity+crown)
  drops.name='ILCA · espuma de la brazada'
  drops.frustumCulled=false
  const part=new T.Object3D()
  function draw(s:SwimPose){
    const moving=s.swimming&&!s.grip,energy=moving?1:s.grip?.22+.46*s.effort:.22
    const speed=moving?1.22:.36
    let count=0
    for(let i=0;i<capacity;i++){
      const side=i%2?1:-1,a=2.39996*i
      const q=(s.time*speed+i*.618034)%1
      const size=(1-q)*(.016+.012*(1+sin(i*8.41)))*energy
      if(i<44){
        part.position.set(side*(.184+.19*q+.06*sin(a)),.014+.013*cos(a+q*6),-.17+q*(moving?1.62:.46))
        part.scale.set(size,.32*size,1.8*size)
      }else{
        if(!moving)break
        const phase=s.time*cycle+(side<0?PI:0)
        const age=((phase+.33+sin(a)*.29)%(2*PI))/cycle
        const height=age*(energy*(1.72+.48*cos(a))-4.905*age)
        if(height<=0)continue
        part.position.set(side*(.23+age*(.32+.32*cos(a))),height,-.7+age*(.74+.37*sin(a)))
        part.scale.setScalar(size*.52)
      }
      part.updateMatrix()
      drops.setMatrixAt(count++,part.matrix)
    }
    // Going in throws up a crown of beads and leaves a ring of foam that
    // spreads and dies away.
    const w=s.wet
    if(w!==undefined&&w<1.5)for(let i=0;i<crown;i++){
      const a=2.39996*i,vary=.5+.5*sin(i*8.41)
      if(i<36){
        const up=2.1+1.9*vary,height=w*(up-4.905*w)
        if(height<=0)continue
        const r=.16+w*(.55+.8*(.5+.5*cos(i*3.7)))
        part.position.set(r*cos(a),height,r*sin(a))
        part.scale.setScalar((.022+.02*vary)*(1-.45*w/1.5))
      }else{
        const r=.22+.75*Math.sqrt(w)*(.8+.4*vary),size=(.05+.035*vary)*Math.max(0,1-w/1.5)
        part.position.set(r*cos(a),.008,r*sin(a))
        part.scale.set(1.5*size,.1*size,size)
      }
      part.updateMatrix()
      drops.setMatrixAt(count++,part.matrix)
    }
    drops.count=count
    drops.instanceMatrix.needsUpdate=true
  }
  return {drops,draw}
}

export function swimmer(scene:T.Scene){
  const root=new T.Group()
  let vest:T.Group|undefined,spray:ReturnType<typeof splashes>|undefined
  root.name='ILCA · tripulante al agua'
  root.visible=false
  scene.add(root)
  const cache=new Map<SkipperId,ReturnType<typeof skipperFigure>>()
  let current:ReturnType<typeof skipperFigure>|undefined
  return (pose:SwimPose|undefined,crew:SkipperId)=>{
    root.visible=!!pose
    if(!pose)return
    if(!vest||!spray){
      vest=jacket();spray=splashes()
      root.add(vest,spray.drops)
    }
    if(current)current.mesh.visible=false
    current=cache.get(crew)
    if(!current){
      current=skipperFigure(crew)
      current.mesh.material.roughness=.49
      current.mesh.geometry.boundingSphere=new T.Sphere(new T.Vector3(),1.93)
      root.add(current.mesh)
      cache.set(crew,current)
    }
    root.position.set(pose.x,pose.y,pose.z)
    root.rotation.y=-pose.heading
    const frames=swimmerFrames(pose)
    current.apply(frames,false,undefined,1.4*cycle*pose.time)
    current.mesh.visible=true
    vest.visible=crew!=='gaspar'
    const {p,x,y,z}=frames[0]
    vest.matrix.set(x[0],y[0],z[0],p[0],x[1],y[1],z[1],p[1],x[2],y[2],z[2],p[2],0,0,0,1)
    vest.matrixWorldNeedsUpdate=true
    spray.drops.position.y=(pose.water??pose.y)-pose.y
    spray.drops.visible=spray.drops.position.y>-.27
    if(spray.drops.visible)spray.draw(pose)
  }
}
