// Positive side = sailor on the starboard gunwale. Keep seat and tiller
// hand separate so the aft hand can stay on the extension during a tack.
// All progress uses the fixed simulation tick, never frame or wall time.
export type Hiker={side:number,hold:number,goal:number,brace:number}
function move(x:number,target:number,amount:number){
  return x+Math.max(-amount,Math.min(amount,target-x))
}
export function crossDinghy(h:Hiker|undefined,before:number,boom:number,dt:number){
  const side=before>0?-1:1
  // Duck before the spar passes. A permanently close-hauled boom
  // should not leave a seated sailor bent over the centreboard.
  const passing=Math.abs(boom)<23&&Math.abs(boom-before)>5*dt
  const brace=passing?1:move(h?.brace??0,0,dt*2)
  if(h&&brace===h.brace&&h.side===h.goal&&h.hold===h.goal&&(Math.abs(boom)<=2.2||boom*h.goal<0))return h
  h=h?{...h,brace}:{side,hold:side,goal:side,brace}
  // Flapping around the centre is not a new tack every frame.
  if(Math.abs(boom)>2.2)h.goal=-Math.sign(boom)
  h.side=move(h.side,h.goal,1.84*dt)
  if(h.goal*h.side>.16)h.hold=move(h.hold,h.goal,3.6*dt)
  else if(h.hold*h.goal<0)h.hold=move(h.hold,-h.goal,3.45*dt)
  return h
}
