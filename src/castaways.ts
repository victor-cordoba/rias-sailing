import * as T from 'three/webgpu'
import {bodyFor,bodyPending,dress,type Body,type BodyId} from './crew-body.ts'
import {atEase,handsFor} from './crew-stand.ts'
import {build,type Build} from './crew-greet.ts'
import {at,cross,dot,hinge,link,minus,plus,smooth,turn,unit,type Frame,type V} from './crew-frames.ts'
import {buildTender,tender} from './tender.ts'
import {moonlit} from './daylight.ts'
import {noise} from './noise.ts'
import {openWater} from './arroaces.ts'
import type {Obstacle,Sounding} from './navigation.ts'
import type {State} from './sim.ts'

// Three friends in a tender made for two, rowing hard and going nowhere.
// It happened. One rows and tries to steer, one paddles with her hands over
// the bow and one points the way from the stern; the boat turns on itself
// and the current takes it. Seen, never felt: it has no weight in sim.ts, and the boat eases it aside.
// Everything is a function of the clock, so a pause or a recording holds it.
export type Adrift={x:number,z:number,heading:number,start:number}
export type Seat='bow'|'oars'|'stern'
export const friends:readonly {id:BodyId,seat:Seat}[]=[{id:'sobrina',seat:'bow'},{id:'bubba',seat:'oars'},{id:'ventas',seat:'stern'}]

const {sin,cos,PI}=Math,rad=PI/180,tau=2*PI
const ease=(v:number)=>smooth(0,1,v)
const stretch=1.1 // seconds of one stroke of the hands at the bow
export const beat=2.3 // seconds of one stroke of the oars

/** Where the current and the oars have taken her, and which way she points. */
export function drifted(d:Adrift,time:number){
  const t=time-d.start,set=(d.heading+115)*rad
  // The starboard oar bites deeper: she turns to port, in jerks.
  const turned=-9.5*t-7*sin(tau*t/beat-.9)+4*sin(tau*t/7.3)
  const way=.24*t+.5*sin(t/5.1)
  return {x:d.x+way*sin(set)+.3*sin(t/3.7),z:d.z-way*cos(set)+.3*cos(t/4.3),heading:d.heading+turned}
}

/** Oar `i` (0 port, 1 starboard): unit vector from handle to blade and how far through the pull. */
export function stroke(t:number,i:number){
  // The two hands never pull together, and one stroke in three on the
  // port side skims the water without catching it.
  const turns=t/beat+(i?0:.27),p=turns-Math.floor(turns),pull=.42
  const missed=!i&&Math.floor(turns)%3===1
  const reach=p<pull?1-2*ease(p/pull):-1+2*ease((p-pull)/(1-pull))
  const wet=smooth(0,.1,p)*(1-smooth(pull-.07,pull+.02,p))
  const sweep=(reach>0?24:20)*reach*rad,dip=(-4+(missed?9:23.5)*wet+(missed?5*sin(p*40)*wet:0))*rad
  const k=i?1:-1
  return {d:[k*cos(sweep)*cos(dip),-sin(dip),-sin(sweep)*cos(dip)] as V,reach,wet:missed?0:wet}
}

// A rare sighting on a cruise, with its own clock: the first one some
// minutes out, the next ones a quarter of an hour apart or more. Called
// from the fixed-step loop, like the dolphins, and never while they visit.
export const sightRange=300,sightTime=240
export function lookout(land:Sounding,obstacles:Obstacle[],random=Math.random,preview=false){
  let next=-1,last=0,spot:Adrift|undefined
  const clear=(x:number,z:number)=>{
    for(let dz=-30;dz<=30;dz+=10)for(let dx=-30;dx<=30;dx+=10){
      const h=land(x+dx,z+dz)
      if(!Number.isFinite(h)||h>0)return false
    }
    return obstacles.every(o=>Math.hypot(o.x-x,o.z-z)>o.radius+40)
  }
  return (s:State,enabled:boolean,busy=false)=>{
    // A new game or a jump on the chart starts the wait again.
    if(s.time<last||s.time-last>5||!enabled){spot=undefined;next=-1}
    last=s.time
    if(!enabled)return undefined
    if(next<0)next=s.time+(preview?0:240+random()*360)
    if(spot){
      shove(spot,s)
      const at=drifted(spot,s.time)
      if(s.time-spot.start>sightTime||Math.hypot(at.x-s.x,at.z-s.z)>sightRange){
        spot=undefined
        next=s.time+600+random()*900
      }
    }else if(s.time>=next&&!busy){
      // Ahead and well to one side, so that she sails past them.
      const h=s.heading*rad,ahead=95+random()*40,side=(random()<.5?-1:1)*(30+random()*14)
      const x=s.x+ahead*sin(h)+side*cos(h),z=s.z-ahead*cos(h)+side*sin(h)
      if(openWater(s,land,obstacles)&&clear(x,z))spot={x,z,heading:random()*360,start:s.time}
      else next=s.time+9+random()*8
    }
    return spot
  }
}

const reach=5.6,room=2.5 // half the length of the biggest hull plus the tender, and half its beam plus the tender
/** The boat never runs them down: her bow wave eases the tender aside and it slides along the hull. */
export function shove(d:Adrift,s:{x:number,z:number,heading:number,time:number}){
  const at=drifted(d,s.time),h=s.heading*rad,dx=at.x-s.x,dz=at.z-s.z
  const ahead=dx*sin(h)-dz*cos(h),across=dx*cos(h)+dz*sin(h)
  // A wedge at each end, so that the push grows as the hull arrives.
  const wide=room*smooth(0,1,(reach-Math.abs(ahead))/3.2),push=wide-Math.abs(across)
  if(push<=0)return
  const k=across<0?-push:push
  d.x+=k*cos(h);d.z+=k*sin(h)
}

type Stance={hip:V,yaw:number,bow:number,roll?:number,look:V,hands:[V,V],poles:[V,V],feet:[V,V],knees:[V,V],sole?:number,toes?:number}
// The 14 frames of the rig: trunk, head, then arm, forearm, fist, thigh,
// shin and foot, her left side first. Poles are in her own axes.
function figure(b:Build,s:Stance):Frame[]{
  const body=turn(s.hip,s.yaw,s.bow,s.roll??0)
  const own=(v:V):V=>plus(plus([body.x[0]*v[0],body.x[1]*v[0],body.x[2]*v[0]],body.y,v[1]),body.z,v[2])
  const frames=[body,turn(at(body,0,.546,0),s.yaw+s.look[0],s.bow*.45+s.look[1],s.look[2])]
  for(const i of [0,1]){
    const k=i?1:-1,hand=s.hands[i],ankle=s.feet[i]
    const shoulder=at(body,k*b.shoulder[0],b.shoulder[1],b.shoulder[2]),root=at(body,k*.1,0,0)
    const [px,py,pz]=s.poles[i],[kx,ky,kz]=s.knees[i]
    const elbow=hinge(shoulder,hand,own([k*px,py,pz]),b.arm*.44,b.arm*.56)
    const knee=hinge(root,ankle,own([k*kx,ky,kz]),b.thigh,b.shin)
    frames.push(link(shoulder,elbow),link(elbow,hand),turn(hand,s.yaw),link(root,knee),link(knee,ankle),
      turn(ankle,s.yaw+k*(s.toes??.2),s.sole??0))
  }
  return frames
}

// An open hand lies along its forearm: palm down when the arm is out,
// towards the thigh when it hangs. Without this the solver takes the hand
// for a fist on a bar across the boat, and rolls it over when the arm swings.
const flat=(frames:Frame[]):(V|undefined)[]=>[0,1].map(i=>
  unit(cross(minus(frames[4+6*i].p,frames[3+6*i].p),plus(frames[0].y,frames[0].x,i?.35:-.35))))

// Rises between a and b, holds, and falls between c and d.
const hold=(t:number,a:number,b:number,c:number,d:number)=>smooth(a,b,t)*(1-smooth(c,d,t))
const blend=(a:V,b:V,t:number):V=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
const floor=tender.floor+.02

// On the thwart with her back to the bow, an oar in each hand. Every few
// strokes she looks over a shoulder to see where they are going.
function rower(b:Build,t:number,pins:V[]){
  const oars=[stroke(t,0),stroke(t,1)],reach=(oars[0].reach+oars[1].reach)/2
  const hip:V=[0,tender.thwart.y+.1,tender.thwart.z]
  const glance=t/(beat*2.5),side=Math.floor(glance)%2?1:-1,over=hold(glance-Math.floor(glance),.55,.68,.86,.97)
  // Her left hand has the starboard oar.
  const grip=(i:number)=>plus(pins[i],oars[i].d,-(tender.oar.inboard-.075))
  const frames=figure(b,{hip,yaw:PI,bow:.10+.21*reach,roll:.05*(oars[1].reach-oars[0].reach),
    look:[side*1.05*over,-.12+.22*over,side*.1*over],
    hands:[grip(1),grip(0)],poles:[[.55,-1,.25],[.55,-1,.25]],
    feet:[[-.09,floor+b.ankle,.42],[-.23,floor+b.ankle,.39]],knees:[[.55,1,-.3],[.5,1,-.3]],toes:.25})
  return {frames,shafts:[oars[1].d,oars[0].d] as (V|undefined)[],oars}
}

// On her knees in the bow, flat over the tube, paddling with both hands
// in turn as fast as she can.
/** Hand `i` (0 her left) of the one at the bow: in at the front, pulled aft under water, out and round again. */
export function paddle(t:number,i:number):V{
  const k=i?1:-1,turns=t/stretch+i*.5,q=turns-Math.floor(turns)
  const z=q<.5?-1.07+.30*ease(q/.5):-.77-.30*ease((q-.5)/.5)
  const y=q<.5?tender.draught-.04+.03*sin(q*tau):tender.draught-.04+.30*sin(PI*(q-.5)/.5)**.8
  return [k*(.33+.25*smooth(-1.07,-.8,z)),y,z]
}
function paddler(b:Build,t:number){
  const hand=(i:number)=>paddle(t,i)
  const sway=sin(tau*t/stretch)
  const frames=figure(b,{hip:[0,floor+.33,-.42],yaw:.07*sway,bow:1.08+.04*sin(tau*t/stretch*2),roll:.09*sway,
    look:[.25*sin(t*.8),.04,0],hands:[hand(0),hand(1)],poles:[[.9,.1,.5],[.9,.1,.5]],
    feet:[[-.11,floor+.055,-.27],[.11,floor+.055,-.27]],knees:[[.25,-.5,-1],[.25,-.5,-1]],sole:2.95,toes:-.1})
  return {frames,shafts:flat(frames)}
}

// Sitting on the starboard tube by the transom, sure of the way: first
// one arm at the horizon, then the other one somewhere else.
function pilot(b:Build,t:number){
  const sit=.93,hip:V=[.43,tender.tube*2+.085,.46]
  const turns=t/5.4,q=turns-Math.floor(turns)
  // An arm takes most of a second to go up and to come down.
  const a=hold(q,.03,.2,.38,.54),c=hold(q,.52,.69,.9,1.04)+(q<.04?1-smooth(-.1,.04,q):0)
  const ahead:V=[-.3,.42,-1],astern:V=[.75,.16,.6]
  // Nobody points behind her own back: the waist turns after the arm as far
  // as a waist does, and the arm stops where the shoulder does.
  const yaw=sit+.5*c-.3*a,body=turn(hip,yaw,.06)
  const emphasis=.03*sin(t*3)
  const legs={feet:[[.2,floor+b.ankle,.51],[.17,floor+b.ankle,.3]] as [V,V],knees:[[.2,1,-.5],[.2,1,-.5]] as [V,V]}
  // Idle, each hand lies on its own thigh, and goes wherever the waist takes it.
  const sat=figure(b,{hip,yaw,bow:.06,look:[0,0,0],hands:[hip,hip],poles:[[.5,-1,.3],[.5,-1,.3]],...legs})
  const aim=(i:number,d:V,on:number):V=>{
    const k=i?1:-1,shoulder=at(body,k*b.shoulder[0],b.shoulder[1],b.shoulder[2])
    const rest=plus(blend(sat[5+6*i].p,sat[6+6*i].p,.62),body.y,.075)
    const u=unit(d),flat=Math.hypot(dot(u,body.x),dot(u,body.z))
    // Measured from straight ahead, outwards on the side of the arm.
    let out=Math.atan2(k*dot(u,body.x),-dot(u,body.z))
    if(out<-PI/2)out+=2*PI
    out=Math.max(-.5,Math.min(1.3,out))
    const far=plus(plus(plus([0,0,0],body.x,k*sin(out)*flat),body.z,-cos(out)*flat),body.y,dot(u,body.y))
    // The hand leaves the tube on a curve round the shoulder, closer to
    // the body on the way, and the elbow never locks.
    const low=minus(rest,shoulder),way=smooth(0,1,on)
    const near=Math.hypot(...low),span=near+(b.arm*(1+emphasis)-near)*way-.22*b.arm*sin(PI*way)
    return plus(shoulder,unit(blend(unit(low),unit(far),way)),span)
  }
  // With the hand on the thigh the elbow lies out and back; raised, down and out.
  const elbow=(on:number)=>blend([.6,-.6,.6],[.5,-1,.3],smooth(0,.6,on))
  const d=blend(blend([-.8,0,-.6],ahead,a),astern,c)
  let look=Math.atan2(-d[0],-d[2])-yaw
  look=Math.atan2(sin(look),cos(look))
  // Looking astern she turns her head over the shoulder that points.
  if(look<-PI/2&&c>.01)look+=2*PI
  const frames=figure(b,{hip,yaw,bow:.06+.1*a,roll:-.08*c,look:[Math.max(-1.1,Math.min(1.1,look)),.05,0],
    hands:[aim(0,astern,c),aim(1,ahead,a)],poles:[elbow(c),elbow(a)],
    ...legs})
  return {frames,shafts:flat(frames)}
}

/** The pose of each seat at a moment, for the tests that watch their joints. */
export const stances={oars:rower,bow:(b:Build,t:number,_pins:V[])=>paddler(b,t),stern:(b:Build,t:number,_pins:V[])=>pilot(b,t)}

function sailor(id:BodyId,seat:Seat,parent:T.Object3D){
  let made:{solve:ReturnType<typeof dress>['solve'],b:Build}|undefined
  const open=seat!=='oars'
  return {
    waiting:()=>!made&&(bodyPending(id)||!!bodyFor(id)&&open&&!handsFor(id as never)),
    get(){
      if(made)return made
      const body=bodyFor(id),hands=open?handsFor(id as never):undefined
      if(!body||open&&!hands)return
      let fit:Body=body
      if(hands)for(const bone of ['hand.L','hand.R'])fit=atEase(fit,hands,bone)??fit
      const {mesh,solve}=dress(fit)
      mesh.name='A la deriva · '+id
      mesh.castShadow=true
      parent.add(mesh)
      made={solve,b:build(body.header.joints,body.header.box[0][1])}
      return made
    }
  }
}

// Where water is thrown up: the blades as they go in and come out, a
// skimmed stroke, and the hands at the bow. Each is a moment of the cycle,
// so the same clock that moves them says when and where it happened.
type Burst={period:number,shift:number,at:number,force:number,where:(t:number)=>V,skip?:(turn:number)=>boolean}
const blade=(i:number)=>(t:number,pins:V[])=>plus(pins[i],stroke(t,i).d,tender.oar.length-tender.oar.inboard-.2)
function bursts(pins:V[]):Burst[]{
  const list:Burst[]=[]
  for(const i of [0,1]){
    const shift=i?0:.27,missed=(turn:number)=>!i&&turn%3===1
    const where=(t:number)=>blade(i)(t,pins)
    list.push({period:beat,shift,at:.06,force:1,where,skip:missed},{period:beat,shift,at:.4,force:.8,where,skip:missed},
      {period:beat,shift,at:.2,force:.5,where,skip:turn=>!missed(turn)})
    const hand=(t:number)=>paddle(t,i)
    list.push({period:stretch,shift:i*.5,at:.03,force:.5,where:hand},{period:stretch,shift:i*.5,at:.5,force:.4,where:hand})
  }
  return list
}
const drops=9,life=.75,ring=1.5
function spray(scene:T.Object3D,pins:V[]){
  const root=new T.Group()
  root.name='Salpicaduras de la auxiliar'
  scene.add(root)
  const list=bursts(pins)
  const beads=new T.InstancedMesh(new T.IcosahedronGeometry(.5,1),
    moonlit(new T.MeshBasicMaterial({color:0xe2f1f2,transparent:true,opacity:.8,depthWrite:false})),list.length*2*drops)
  beads.frustumCulled=false
  // A torn patch of froth for the water left behind.
  const n=64,bytes=new Uint8Array(4*n*n)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=2*i/(n-1)-1,y=2*j/(n-1)-1,r=Math.hypot(x,y)
    const froth=Math.max(0,(.6*noise(i*.11,j*.11)+.4*noise(40+i*.37,j*.37)-.36)*2.6)
    bytes.set([255,255,255,255*Math.min(1,froth)*Math.max(0,1-r)**1.3],4*(j*n+i))
  }
  const map=new T.DataTexture(bytes,n,n)
  map.magFilter=map.minFilter=T.LinearFilter
  map.needsUpdate=true
  const flat=new T.PlaneGeometry(1,1).rotateX(-PI/2)
  const froth=list.flatMap(()=>[0,1].map(()=>{
    const m=new T.Mesh(flat,moonlit(new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity:0})))
    m.frustumCulled=false
    m.renderOrder=3
    root.add(m)
    return m
  }))
  root.add(beads)
  const dummy=new T.Object3D()
  const hash=(a:number,b:number)=>noise(a*12.9898+.37,b*78.233+.11)
  return (spot:Adrift|undefined,time:number,sea:(x:number,z:number)=>number)=>{
    root.visible=!!spot
    if(!spot)return
    const t=time-spot.start
    let count=0
    list.forEach((b,e)=>{
      const turns=t/b.period+b.shift,turn=Math.floor(turns)
      for(const back of [0,1]){
        const cycle=turn-back+(turns-turn<b.at?-1:0),born=(cycle+b.at-b.shift)*b.period,age=t-born
        const patch=froth[2*e+back]
        patch.visible=false
        if(born<0||age<0||age>ring||b.skip?.(cycle))continue
        const [lx,ly,lz]=b.where(born),o=drifted(spot,spot.start+born),h=o.heading*rad
        const x=o.x+lx*cos(h)-lz*sin(h),z=o.z+lx*sin(h)+lz*cos(h),level=sea(x,z)
        void ly
        patch.visible=true
        patch.position.set(x,level+.012,z)
        patch.rotation.y=cycle*2.1+e
        patch.scale.setScalar((.3+.45*age/ring)*(.6+.6*b.force))
        ;(patch.material as T.MeshBasicMaterial).opacity=.6*b.force**.5*smooth(0,.08,age)*(1-smooth(.3,ring,age))
        if(age>life)continue
        for(let j=0;j<drops;j++){
          const u=hash(cycle+e*17,j),v=hash(cycle+e*31,j+40),w=hash(cycle+e*53,j+80)
          const a=tau*u,out=(.25+.9*v)*b.force,up=(1.1+1.6*w)*b.force**.5
          const y=level+.02+up*age-4.9*age*age
          if(y<level)continue
          dummy.position.set(x+out*age*cos(a),y,z+out*age*sin(a))
          dummy.scale.setScalar((.012+.022*w)*(1-.5*age/life))
          dummy.updateMatrix()
          beads.setMatrixAt(count++,dummy.matrix)
        }
      }
    })
    beads.count=count
    beads.instanceMatrix.needsUpdate=true
  }
}

export function castaways(scene:T.Object3D,crew=friends){
  const {group,pins,swing}=buildTender()
  scene.add(group)
  const people=crew.map(({id,seat})=>({seat,...sailor(id,seat,group)}))
  const wet=spray(scene,pins)
  /** Draws them where `spot` says, on the sea given as a height. No spot hides them. */
  function draw(spot:Adrift|undefined,time:number,sea:(x:number,z:number)=>number){
    group.visible=!!spot
    wet(spot,time,sea)
    if(!spot)return
    const t=time-spot.start,{x,z,heading}=drifted(spot,time),h=heading*rad,dx=sin(h),dz=-cos(h)
    // So light that she copies the water under her, corner by corner.
    const stem=sea(x+.8*dx,z+.8*dz),stern=sea(x-.8*dx,z-.8*dz),port=sea(x+.5*dz,z-.5*dx),star=sea(x-.5*dz,z+.5*dx)
    const oars=[stroke(t,0),stroke(t,1)]
    group.position.set(x,(stem+stern+port+star)/4-tender.draught+.012*sin(tau*t/stretch),z)
    group.rotation.set(Math.atan((stem-stern)/1.6)*.92-.035,-h,Math.atan((star-port))*.92+.03*(oars[1].wet-oars[0].wet),'YXZ')
    oars.forEach(({d},i)=>swing(i,d))
    for(const p of people){
      const body=p.get()
      if(!body)continue
      const pose=p.seat==='oars'?rower(body.b,t,pins):p.seat==='bow'?paddler(body.b,t):pilot(body.b,t)
      body.solve(pose.frames,pose.shafts)
    }
  }
  return {draw,group,ready:()=>people.every(p=>!p.waiting())}
}
