// A sailing start, not a replay. Only the eyes follow a path and only
// until the player takes over. Distances are signed metres past the span.
import {rande,starts} from './navigation.ts'
import {defaults,rad,signed,start,step,type State} from './sim.ts'

const course=rande.bearing-90
const east=Math.sin(course*rad),south=-Math.cos(course*rad)
export const passageWind={wind:12,from:175,sheet:39}
export function randeRequest(search:URLSearchParams,galicia:boolean){
  if(!galicia||search.get('experiencia')!=='rande')return
  if(['vista','modo','averia','avistamiento','trapecio','medir'].some(key=>search.has(key)))return
  if(search.has('barco')&&search.get('barco')!=='oceanis')return
  const place=starts.findIndex(p=>p.name==='Puente de Rande')
  if(place>=0)return {place,gaze:search.get('mirada')!=='libre'}
}
export function randeStart(level=0){
  const boat=start('oceanis'),wind={...defaults(),...passageWind}
  // Arrive under sail at the speed and heel solved by the normal integrator.
  // Settle only on opening this link. There is no ongoing course correction.
  for(let i=0;i<60*45;i++){
    boat.heading=course
    step(boat,wind,1/60,level)
  }
  boat.x=rande.x-77*east
  boat.z=rande.z-77*south
  boat.time=0
  return boat
}
type Crossing=Pick<State,'x'|'z'|'heading'|'boat'>
export const beyondRande=(boat:Crossing)=>(boat.x-rande.x)*east+(boat.z-rande.z)*south

// Metres from midspan, starboard glance, elevation relative to the wheel.
const views=[
  [-77,8,4],[-67,8,4],[-9,21,82],[0,21,82],
  [30,86,42],[42,86,42],[102,0,0]
]
export function randeGaze(boat:Crossing){
  const m=beyondRande(boat)
  if(boat.boat!=='oceanis'||Math.abs(signed(boat.heading-course))>14||m< -85||m>104)return
  for(let i=1;i<views.length;i++){
    const [end,yaw,pitch]=views[i]
    if(m>end)continue
    const [begin,y,p]=views[i-1]
    const t=Math.max(0,(m-begin)/(end-begin)),f=t*t*(3-2*t)
    return {orbit:(y+(yaw-y)*f)*rad,pitch:(p+(pitch-p)*f)*rad}
  }
  return {orbit:0,pitch:0}
}
