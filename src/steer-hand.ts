import {plus,minus,unit,length,smooth,type V} from './crew-frames.ts'

const {tanh}=Math

/**
 * Hand on a tiller extension. Amidships it rests where the pose put it. As
 * the tiller swings the stick keeps its length and carries the hand along,
 * out to the reach of the arm and in as far as the ribs. Only past that does
 * the fist slide down the tube or the stick pivot in it.
 */
export function steerHand(rest:V,base:V,centre:V,shoulder:V,torso:V,reach=.62,least=0):V{
  const long=length(minus(rest,centre)),swing=minus(base,centre)
  const inwards=unit([torso[0]-rest[0],0,torso[2]-rest[2]])
  // Room between the fist and the vest. Closer than that it rises instead.
  const push=swing[0]*inwards[0]+swing[2]*inwards[2],room=.15
  const kept=push>0?room*tanh(push/room):push
  let hand=plus(plus(rest,swing),inwards,kept-push)
  hand[1]+=.42*Math.max(0,push-kept)
  for(let i=0;i<4;i++){
    const stick=minus(hand,base),tube=length(stick)
    hand=plus(base,unit(stick),Math.max(least,.6*long,Math.min(long,tube)))
    const arm=minus(hand,shoulder),d=length(arm)
    if(d>reach)hand=plus(shoulder,unit(arm),reach)
  }
  return hand
}

/**
 * Two hands turning a wheel, each as an angle round the rim from the middle
 * of its own stretch. A palm holds the rim and goes with it, then slides back
 * for a new grip while the other one is still holding.
 */
const hold=.64,back=.3,period=hold+back
export function rimHand(wheel:number,k:number){
  const start=.32*k-.5*back
  const u=wheel-start-period*Math.floor((wheel-start)/period)
  return u<back?hold*(.5-smooth(0,back,u)):u-back-.5*hold
}
