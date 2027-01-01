import {rad,wrap} from './sim.ts'

// What the land does to the wind over the water. A rule of thumb with the
// relief of the game: a hill takes wind from a strip some twenty times as long
// as it is high, and a gap between two shores squeezes the air and speeds it
// up. An illustration, not a forecast or a wind model.
type Land=(x:number,z:number)=>number
const smooth=(v:number)=>{const t=Math.min(1,Math.max(0,v));return t*t*(3-2*t)}
const reach=[25,50,85,130,190,270,370,500,660,860,1110,1420,1800,2300,2900,3600]
const canopy=6

/** Steepest rise of the land along a bearing, height over distance. */
export function rise(land:Land,x:number,z:number,bearing:number,limit=3600){
  const east=Math.sin(bearing*rad),north=Math.cos(bearing*rad)
  let steep=0
  for(const d of reach){
    if(d>limit)break
    const h=land(x+east*d,z-north*d)
    // Woods and houses add a little to the bare ground.
    if(h>1.5)steep=Math.max(steep,(h+canopy)/(d+30))
  }
  return steep
}
const fan=[[-16,.12],[-8,.22],[0,.32],[8,.22],[16,.12]] as const
/** Share of the wind that the land to windward takes, 0 to 0.62. */
export function shelter(land:Land,x:number,z:number,from:number){
  let sum=0
  for(const [turn,weight] of fan)sum+=weight*smooth((rise(land,x,z,from+turn)-.03)/.13)
  return .62*sum
}
/** Extra wind in a gap: high land close on both sides and none in the way. */
export function funnel(land:Land,x:number,z:number,from:number){
  const side=Math.min(...[-90,90].map(turn=>Math.max(rise(land,x,z,from+turn,1420),rise(land,x,z,from+turn*.75,1420),rise(land,x,z,from+turn*1.25,1420))))
  return .22*smooth((side-.03)/.13)
}
export type Lee={shelter:number,funnel:number,factor:number,shift:number}
export const openWater=():Lee=>({shelter:0,funnel:0,factor:1,shift:0})
/** Local wind as a factor and a shift in degrees over the chosen one. In the
    lee it comes in puffs, weaker and turning, the more so the deeper in. */
export const landWind=(land:Land,x:number,z:number,from:number,time:number):Lee=>
  puffs(shelter(land,x,z,from),funnel(land,x,z,from),x,z,time)
/** The same with the cover and the gap already known. */
export function puffs(cover:number,squeeze:number,x:number,z:number,time:number):Lee{
  const gap=squeeze*(1-Math.min(1,cover*3))
  const puff=.6*Math.sin(time*.23+x*.004)+.4*Math.sin(time*.61+z*.006+1.7)
  const veer=.65*Math.sin(time*.17+z*.005+.6)+.35*Math.sin(time*.43+x*.007)
  return {shelter:cover,funnel:gap,factor:Math.max(.12,(1-cover)*(1+.55*cover*puff)*(1+gap)),shift:26*cover*veer}
}
/** Moves the wind on board towards its new value without a jump. */
export function settle(now:Lee,next:Lee,dt:number):Lee{
  const k=1-Math.exp(-dt/2.5),mix=(a:number,b:number)=>Math.abs(b-a)<1e-4?b:a+(b-a)*k
  return {shelter:mix(now.shelter,next.shelter),funnel:mix(now.funnel,next.funnel),factor:mix(now.factor,next.factor),shift:mix(now.shift,next.shift)}
}
export const felt=(wind:number,from:number,lee:Lee)=>({wind:wind*lee.factor,from:lee.shift?wrap(from+lee.shift):from})
export function leeWords(lee:Lee,wind:number,from:number){
  if(wind<2)return
  const quarter=['norte','nordeste','este','sudeste','sur','suroeste','oeste','noroeste'][Math.round(wrap(from)/45)%8]
  if(lee.shelter>.22)return {title:'Al abrigo de la costa',hint:'La tierra al '+quarter+' te quita un '+Math.round(lee.shelter*20)*5+' % del viento'}
  if(lee.funnel>.08)return {title:'Viento encajonado',hint:'Entre las dos orillas sopla un '+Math.round(lee.funnel*20)*5+' % más'}
}
