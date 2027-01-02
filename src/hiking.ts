import {walkPace} from './crew-walk.ts'
// Positive side = sailor on the starboard gunwale. Keep seat and tiller
// hand separate so the aft hand can stay on the extension during a tack.
// All progress uses the fixed simulation tick, never frame or wall time.
// `low` is how far the sailor is folded under the boom, at a human pace:
// down before the spar arrives, up again once it has gone past.
export type Hiker={side:number,hold:number,goal:number,brace:number,low?:number}
// Where the sailor of the dinghy sits, and the gooseneck, in hull metres.
const hip=.55,thwart=.75,gooseneck=-1.22
/** Metres from the sailor across to the boom, positive to starboard. */
export function boomOff(side:number,boom:number){
  const a=boom*Math.PI/180
  return (thwart-gooseneck)*Math.sin(a)-hip*side*Math.cos(a)
}
// Where the sailor puts the weight. Automatic is the trim already built into
// the heel and speed of the dinghy, so the other three only add a difference.
export const weights=['auto','in','seat','out'] as const
export type Weight=typeof weights[number]
const shift={in:0,seat:.42,out:1}
const lever=11
const ramp=(v:number)=>v<=0?0:v>=1?1:v*v*(3-2*v)
export const steadyHike=(heel:number)=>ramp((Math.abs(heel)-1)/17)
export const hikeGoal=(mode:Weight,heel:number)=>mode==='auto'?steadyHike(heel):shift[mode]
/** Heel after moving the weight, positive to starboard like the heel itself. */
export const ballasted=(heel:number,side:number,hike:number)=>heel+side*lever*(hike-steadyHike(heel))
/** Share of the speed left when the hull sails at another heel than its own. */
const clean=(heel:number)=>1/(1+(heel/45)**4)
export const heelDrag=(heel:number,steady:number)=>clean(heel)/clean(steady)
function move(x:number,target:number,amount:number){
  return x+Math.max(-amount,Math.min(amount,target-x))
}
export function crossDinghy(h:Hiker|undefined,before:number,boom:number,dt:number,aim?:number){
  const side=before>0?-1:1
  // Duck before the spar passes. A permanently close-hauled boom
  // should not leave a seated sailor bent over the centreboard. Nor does
  // hauling the sheet in: `aim` is where the boom is going, and it only
  // comes over the sailor when that is on the other side of the boat.
  const over=aim===undefined||aim*before<0||boom*before<0
  const passing=over&&Math.abs(boom)<23&&Math.abs(boom-before)>5*dt
  const brace=passing?1:move(h?.brace??0,0,dt*2)
  if(h&&!brace&&!h.brace&&!h.low&&h.side===h.goal&&h.hold===h.goal&&(Math.abs(boom)<=2.2||boom*h.goal<0))return h
  const fresh=!h
  h=h?{...h,brace}:{side,hold:side,goal:side,brace,low:0}
  // Flapping around the centre is not a new tack every frame.
  if(Math.abs(boom)>2.2)h.goal=-Math.sign(boom)
  h.side=move(h.side,h.goal,1.84*dt)
  // Fold as the spar starts to come, stay down while it is overhead and
  // straighten up, more slowly, as soon as it has gone by.
  const off=boomOff(h.side,boom)
  const near=1-ramp((Math.abs(off)-.36)/.2)
  const coming=off*Math.sign(boom-before)<.42?brace*(1-ramp((Math.abs(boom)-5)/17)):0
  const want=Math.max(near,coming)
  h.low=fresh?want:move(h.low??0,want,dt*(want>(h.low??0)?6:2.6))
  if(h.goal*h.side>.16)h.hold=move(h.hold,h.goal,3.6*dt)
  else if(h.hold*h.goal<0)h.hold=move(h.hold,-h.goal,3.45*dt)
  return h
}

/**
 * Which of the two wheels the helmsman of the cruiser stands at, from -1 to 1,
 * or which bench the one at the tiller of the keelboat sits on. To windward
 * under sail. The pace is how much of that he covers in a second: he walks
 * or steps across in his own time, however long the boom takes to come over. With the sails down, or while the boom hangs in the
 * middle, nobody has a reason to change and the post is kept.
 */
export function crossCockpit(post:number|undefined,boom:number,sails:number,dt:number,pace=1.3){
  const under=sails>.05&&Math.abs(boom)>4
  const goal=under?-Math.sign(boom):post===undefined?1:Math.sign(post)||1
  return post===undefined?goal:move(post,goal,pace*dt)
}

// From one wheel of the cruiser to the other he walks, facing the way he goes:
// once he has set off he gets there before he thinks of coming back.
export function changeWheel(s:{post?:number,afoot?:1|-1,boom:number},sails:number,dt:number){
  const aboard=sails>.05&&Math.abs(s.boom)>4?-s.boom:s.post??1,wanted=aboard<0?-1:1
  s.post??=wanted
  if(s.post!==wanted)s.afoot??=wanted
  if(!s.afoot)return
  s.post=move(s.post,s.afoot,walkPace*dt)
  if(s.post===s.afoot)s.afoot=undefined
}
