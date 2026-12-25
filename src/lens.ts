// Binocular power. Limits, button steps and the pinch live here.
// 7× is the usual marine glass. Past it a hand on a boat cannot hold the view.
export const powers={min:2,max:12,start:3,steps:[2,3,5,7,10,12]}
let power=powers.start
const watchers=new Set<(power:number)=>void>()
function set(value:number){
  const next=Math.min(powers.max,Math.max(powers.min,value))
  if(!Number.isFinite(next)||next===power)return
  power=next
  for(const tell of watchers)tell(power)
}
export const lens={
  get power(){return power},
  set,
  /** A pinch or the mouse wheel. The ratio multiplies the current power. */
  scale(ratio:number){set(power*ratio)},
  /** The next mark on the ring, up or down. */
  step(way:1|-1){
    const {steps}=powers
    set(way>0?steps.find(x=>x>power+.05)??powers.max:[...steps].reverse().find(x=>x<power-.05)??powers.min)
  },
  label(){
    const shown=Math.round(power*10)/10
    return (shown>=10||Number.isInteger(shown)?String(Math.round(shown)):shown.toFixed(1).replace('.',','))+'×'
  },
  watch(tell:(power:number)=>void){watchers.add(tell)}
}
/** Wider apart magnifies. Small jitters of two resting fingers do nothing. */
export function pinchRatio(before:number,now:number){
  return before>24&&now>24?now/before:1
}
