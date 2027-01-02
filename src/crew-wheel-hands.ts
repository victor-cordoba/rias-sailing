import {basis,crewSolver,turned,type Body} from './crew-body.ts'
import type {Lively,Blend,Little} from './crew-fingers.ts'
import {cross,dot,length,minus,mix,plus,smooth,unit,type Frame,type V} from './crew-frames.ts'
import type {Role} from './crew-greet.ts'
import type {Standing} from './crew-stand.ts'
import {restingHand,rimEase,rimHand} from './steer-hand.ts'

// The two rigs in tripulacion/rig.py use different grip axes. Fit the
// centre and tangent of the 28 mm leather tube in each bound palm. The
// first pair is in metres towards the wrist and out of the palm. The
// second pair gives the two slopes across the knuckles. Each curl goes
// from the file's fist (0) to the relaxed finger (1), thumb first.
function fit(id:Role):{centre:[number,number],slope:[number,number],hold:Blend,slide:Blend,little?:Little}{
  const short:Blend=[.03,.1,.16,.2,.2]
  // A negative first blend here bends the short finger by 73° or 64°.
  if(id==='capitan')return {centre:[.0015,.02685],slope:[-.33,.0016],hold:[.968,.884,.418,.358,0],slide:short,little:[-.5,.8,.8]}
  if(id==='nemo')return {centre:[-.00198,.02684],slope:[-.33,-.004],hold:[.9,.998,.42,.407,0],slide:short,little:[-.2,.8,.4]}
  return {centre:[.0043,.0129],slope:[-.062,-.119],
    hold:[id==='gabi'?.985:.95,.375,.329,.407,id==='gabi'?.36:.348],slide:[.05,.12,.17,.14,.018]}
}

/** Where the free hands swing on the way, and how far along it he is from the nearer wheel. */
export type Stroll={rests:V[],gone:number}

const rimKnuckles=(axis:V):V=>[axis[1]*.58,-axis[0]*.58,-Math.sqrt(1-.58*.58)]
// Hanging at his side the knuckles point down and the thumb leads, so the
// palm looks at his thigh.
const hanging=({x,z}:Frame,k:number)=>basis(mix([0,0,0],plus(z,x,.3*k),k),[0,-1,0])

// Measure along the bound hand, not a camera axis. A different view uses
// the same bones, geometry, shadows and skin weights.
export function wheelHands(id:Role,header:Body['header'],standing:Standing,fingers:Lively){
  const {centre,slope,hold,slide,little}=fit(id),joints={...header.joints}
  // Shorter arms need more room above the collar at the bottom of a pull.
  const elbow=joints['fa1.L']
  const arm=length(minus(elbow,joints['ua1.L']))+length(minus(elbow,joints['hand.L']))
  const extra=1-smooth(.477,.52,arm)
  for(const key of ['.L','.R']){
    const grip=joints['grip'+key],thumb=unit(joints['thumb'+key])
    const wrist=minus(joints['hand'+key],grip)
    const along=unit(plus(wrist,thumb,-dot(wrist,thumb)))
    const normal=key==='.L'?cross(thumb,along):cross(along,thumb)
    joints['grip'+key]=plus(plus(grip,along,centre[0]),normal,centre[1])
    joints['thumb'+key]=unit(plus(plus(thumb,along,slope[0]),normal,slope[1]))
  }
  // A separate solver leaves the original wrist and thumb limits in
  // charge of the trailer. Only one solver runs per frame.
  // With a grip across a circular rim, the knuckles point forwards and
  // inwards, about 35° towards its hub. Keep this normal continuous on
  // the return stroke, where the forearm briefly runs along the tangent.
  const knuckles:(V|undefined)[]=[undefined,undefined]
  const grip=crewSolver({bones:header.bones,joints},{
    align:(axis,side)=>knuckles[side]??rimKnuckles(axis),
    protraction:little?.098:.084
  })
  const palette=standing.mesh.skeleton.boneMatrices!
  const slip=[-1,-1],lift=[-1,-1],spread=[-1,-1]
  function solve(frames:Frame[],shafts:(V|undefined)[],wheel:number,walk?:Stroll){
    const targets=frames.slice(),axes=shafts.slice()
    const post=frames[0].p[0]/.99
    for(const side of [0,1] as const){
      const k=side?1:-1,hand=side?10:4
      const travel=rimEase(wheel,k)
      const band=Math.sign(post)
      const start=.965+.02*k*band
      // Walking he lets go and takes hold by the clock: near a wheel the hips
      // hardly move and then run away with the hand.
      const step=Math.max(0,walk?(walk.gone-.05+.02*k*band)/.32:(start-Math.abs(post))/(start-.25))
      let away=1,thumb=0
      knuckles[side]=undefined
      if(step===0)away=0
      else if(step<1){
        // Lift the thumb before the palm, then reach aft over the
        // leather. The direct line from the rim to the hip cuts it.
        thumb=smooth(0,.055,step)*(1-smooth(.18,.29,step))
        const rise=.087*smooth(.03,.20,step)
        away=smooth(0,little?.014:.046,rise)
        const a=Math.PI/2-k*.60+rimHand(wheel,k),outward:V=[Math.cos(a),Math.sin(a),0]
        const above=plus([.99*band,1.7,3.82],outward,.435+rise)
        const draw=.18*smooth(.16,.38,step)
        above[2]+=draw-Math.min(.022,.0031*thumb+rise*(.89-13*Math.min(.041,rise)))
        const lower=smooth(.30,1,step)
        const park=walk?.rests[side]??restingHand(frames[0],post,k)
        const p=mix(above,park,lower)
        targets[hand]={...frames[hand],p}
        const held:V=[outward[1],-outward[0],0]
        if(walk)[knuckles[side],axes[side]]=turned(basis(held,rimKnuckles(held)),hanging(frames[0],k),lower)
        else axes[side]=mix(held,frames[hand].x,lower)
      }else if(walk){
        [knuckles[side],axes[side]]=hanging(frames[0],k)
      }
      if(Math.abs(slip[side]-travel)<.003&&Math.abs(lift[side]-away)<.003&&Math.abs(spread[side]-thumb)<.003)continue
      slip[side]=travel
      lift[side]=away
      spread[side]=thumb
      const open=(i:number,value=hold[i])=>Math.min(1,value+slide[i]*travel)*(1-away)+away
      // Extend past the relaxed thumb by at most 26° at the base, only
      // while lifting the palm through the gap between thumb and index.
      const thumbTurn=open(0)+(little?.40:.67)*thumb
      const tip:Little|undefined=little?[open(4,little[0]),open(4,little[1]),open(4,little[2])]:undefined
      fingers.shape(side,'puño','suelta',[thumbTurn,open(1),open(2),open(3),open(4)],tip)
    }
    grip.solve(targets,axes)
    palette.set(grip.matrices)
    // The lower palm travels from 2.092 m down to 1.964 m on the leather.
    // Brace as the lower hand descends, before the elbows reach their
    // limit. Following the exact knee correction jolts the eyes in one
    // click of the helm. Pose alone keeps a paused shot repeatable.
    const low=Math.min(frames[4].p[1],frames[10].p[1])
    const planted=smooth(.60,.93,Math.abs(post))
    const bend=planted*smooth(0,.126,2.09-low)
    // Lean towards the hub near full reach, easing into the pull sooner
    // on the shorter rigs. Keep a small part of the solved collar motion.
    const lean=frames[1].p[0]-frames[0].p[0]+.06*frames[0].z[0]
    const span=.04+.045*extra
    const pull=extra*planted*smooth(0,span,1.964+span-low)
    const eye:V=[-.038*pull*Math.tanh(lean/.065),-(.020+.043*extra)*bend,-.028*pull]
    const [x,y,z]=grip.offset
    return mix(eye,[x*.5,y,z*.30],.04)
  }
  function rest(){
    if(slip[0]<0)return
    slip.fill(-1)
    fingers.reset()
  }
  return {solve,rest}
}
