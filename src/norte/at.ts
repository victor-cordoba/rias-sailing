// Shared by the zone files. Kept apart so that none of them has to load the
// rest of the game.
const metres=111195
export const at=(lat:number,lon:number)=>({x:(lon+8.728)*metres*Math.cos(42.244*Math.PI/180),z:(42.244-lat)*metres})
type Rhythm=readonly (readonly [on:number,off:number])[]
/** `count` flashes of half a second, two seconds apart, every `period` seconds. */
export const flashes=(count:number,period:number,on=.5,off=1.5):Rhythm=>
  Array.from({length:count},(_,i)=>[on,i<count-1?off:period-count*on-(count-1)*off] as const)
/** Groups in a row, such as the 3+1 of Sálvora: `gap` after each but the last. */
export const groups=(counts:readonly number[],period:number,gap:number,on=.4,off=1.6):Rhythm=>{
  const out=counts.flatMap(n=>Array.from({length:n},(_,i)=>[on,i<n-1?off:gap] as [number,number]))
  out[out.length-1][1]=period-out.reduce((s,[a,b],i)=>s+a+(i<out.length-1?b:0),0)
  return out
}
export const quick:Rhythm=[[.3,.7]]
