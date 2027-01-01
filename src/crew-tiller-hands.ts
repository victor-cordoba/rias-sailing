import {crewSolver,type Body} from './crew-body.ts'
import type {Lively,Blend} from './crew-fingers.ts'
import {takeTiller} from './crew-tiller-path.ts'
import type {Role} from './crew-greet.ts'
import {cross,dot,minus,mix,plus,smooth,unit,type Frame,type V} from './crew-frames.ts'

// Measured on the bound palms, around the J/80's straight 32 mm foam.
// Two offsets in mm, two slopes along the knuckles, then the five curls
// between fist (0) and relaxed (1). A thumb may spread a little further.
const fit:Record<Role,[number,number,number,number,Blend]>={
  capitan:[-7.17,31.17,.025,-.132,[1.16,.884,.603,.735,.267]],
  nemo:[-5.86,32.63,.025,-.16,[1.16,.884,.579,.705,.394]],
  gabi:[5.36,14.85,-.06,-.102,[1.038,.366,.374,.504,.357]],
  infiesta:[5.62,15.39,-.06,-.102,[1.024,.372,.390,.504,.36]],
  patoso:[5.69,15.46,-.058,-.101,[1.027,.37,.409,.503,.358]],
  pirata:[5.50,15.24,-.056,-.103,[1.032,.366,.38,.505,.355]]
}

export function tillerHands(id:Role,header:Body['header'],palette:Float32Array,hands:Lively){
  const [y,z,a,b,curls]=fit[id],joints={...header.joints}
  for(const name of ['.L','.R']){
    const grip=joints['grip'+name],axis=unit(joints['thumb'+name])
    const wrist=minus(joints['hand'+name],grip)
    const along=unit(plus(wrist,axis,-dot(wrist,axis)))
    const out=name==='.L'?cross(axis,along):cross(along,axis)
    joints['grip'+name]=plus(plus(grip,along,y/1000),out,z/1000)
    joints['thumb'+name]=unit(plus(plus(axis,along,a),out,b))
  }
  // The inner hand slides onto the 20 mm aluminium tube as the two
  // grips meet. Keep the little finger ready to let go.
  const tube:Blend=id==='capitan'?[.965,.612,.516,.641,curls[4]]:
    id==='nemo'?[.965,.561,.497,.626,curls[4]]:
    id==='gabi'?[.835,.094,.208,0,curls[4]]:[.829,.12,.227,.04,curls[4]]
  const roll=[0,0],last=[-1,-1],metal=[-1,-1]
  const solver=crewSolver({joints,bones:header.bones},{
    protraction:.086,
    // In the boat's frame, not the rotating chest. The elbow hangs
    // just outboard and aft as the hand reaches behind the hip.
    elbow:side=>[.27*side,-1,.32],
    // Rotate the palm with the tube, never choosing a new thumb end
    // merely because a different sign has become slightly nearer.
    align:axis=>{
      const k=axis[1]<0?-1:1,x=axis[0]*k,y=axis[1]*k,z=axis[2]*k
      const angle=roll[k<0?1:0],c=Math.cos(angle),s=Math.sin(angle)*k
      return [c*x*z/(1+y)+s*(1-x*x/(1+y)),c*z-s*x,-c*(1-z*z/(1+y))-s*x*z/(1+y)]
    }
  })
  function solve(frames:Frame[]){
    let targets=frames
    const post=frames[0].p[0]/.723
    const stick=unit(frames[14].y),axes:V[]=[]
    for(const side of [0,1] as const){
      const k=side?-1:1,taking=takeTiller(k*post)
      const pressure=smooth(.48,1,taking)
      // Turn the forearm with the tiller when seated. Unroll over
      // the thigh, then pass the stick behind the body.
      const shift=1-post*post,seated=-1.83+.75*k*stick[0]
      const angle=seated+(.14-2.44*smooth(.12,.78,shift)-seated)*smooth(0,.25,shift)
      roll[side]=1.2*(1-taking)+taking*angle
      axes[side]=unit(mix([.86,k*.64,.19],plus([0,0,0],stick,k),taking))
      // The broadest thumb is 82 mm ahead of the centre of the fist.
      // Slide in on the straight foam before it rounds off at the end.
      const index=side?10:4,hand=frames[index]
      const distance=dot(minus(hand.p,frames[14].p),stick),over=distance-.915
      if(over>0&&taking>.85){
        if(targets===frames)targets=frames.slice()
        targets[index]={...hand,p:plus(hand.p,stick,-over*smooth(.85,1,taking))}
      }
      const bare=pressure*(1-smooth(.41,.475,distance))
      if(Math.abs(pressure-last[side])<.003&&Math.abs(bare-metal[side])<.003)continue
      metal[side]=bare
      last[side]=pressure
      const flex=(i:number)=>1+pressure*(curls[i]-1)+bare*(tube[i]-curls[i])
      hands.shape(side,'puño','suelta',[flex(0),flex(1),flex(2),flex(3),flex(4)])
    }
    solver.solve(targets,axes)
    palette.set(solver.matrices)
  }
  function rest(){
    if(last[0]<0)return
    last.fill(-1)
    hands.reset()
  }
  return {solve,rest}
}
