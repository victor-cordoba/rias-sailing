import {signed,type State} from './sim.ts'
import {adrift} from './anchor.ts'

// A night at anchor in under a minute: the clock runs from ten to seven, the
// wind veers and freshens before dawn, and the boat swings to it for real.
// The simulation runs eight times faster; the hours are only the clock's.
export const night={seconds:360,pace:8,from:22,hours:9,most:25}
export type Watch={
  /** Simulated seconds since turning in. */
  t:number,
  /** Wind at dusk, degrees it will veer through, and how much it freshens. */
  wind:number,from:number,veer:number,fresh:number,
  /** Degrees swung round the anchor so far, last bearing, and strongest wind. */
  swung:number,last:number,peak:number}
const bearingOf=(s:State)=>Math.atan2(s.x-s.anchor!.x,-(s.z-s.anchor!.z))*180/Math.PI
// The same anchorage gives the same night, so a saved one resumes as it was.
const dice=(x:number,z:number,n:number)=>{
  const v=Math.sin(x*.0137+z*.0191+n*12.9898)*43758.5453
  return v-Math.floor(v)
}
/** Why the crew cannot turn in yet, or nothing. */
export function awake(s:State){
  const a=s.anchor
  if(!a||!a.goal)return 'Fondea antes'
  if(a.out<a.goal-1||a.second&&a.second.out<a.second.goal-1)return 'Espera a que salga todo'
  if(a.set<.45&&a.bottom!=='rock')return 'Clava antes el ancla'
  if(adrift(s))return 'El ancla garrea'
  if(Math.abs(s.engine?.lever??0)>.05)return 'Motor en punto muerto'
}
export function turnIn(s:State,wind:number,from:number):Watch{
  const a=s.anchor!,side=dice(a.x,a.z,1)<.5?-1:1
  return {t:0,wind,from,veer:side*(70+80*dice(a.x,a.z,2)),fresh:.25+.3*dice(a.x,a.z,3),swung:0,last:bearingOf(s),peak:wind}
}
const ease=(f:number)=>f*f*(3-2*f)
/** Hours of the tide since the chosen moment. At night it turns soon, so that the
    boat has time to follow it, and by morning it runs as it did at dusk. */
export const hoursIn=(w:Watch|undefined)=>w?2+Math.min(1,w.t/night.seconds)*night.hours:0
/** Wind, sky and clock for this moment of the night. */
export function forecast(w:Watch){
  const f=Math.min(1,w.t/night.seconds),bump=Math.exp(-(((f-.62)/.17)**2))
  const minutes=Math.floor(f*night.hours*60/10)*10,hour=(night.from+Math.floor(minutes/60))%24
  return {done:f>=1,
    wind:Math.min(night.most,Math.round(w.wind*(1+w.fresh*bump))),
    from:Math.round(w.from+w.veer*ease(f)+360)%360,
    light:f<.1?'sunset':f<.88?'night':'dawn',
    clock:String(hour).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')}
}
/** One step of the night. Says why it ends early, if it does. */
export function keepWatch(w:Watch,s:State,dt:number){
  if(!s.anchor?.goal)return 'up'
  if(adrift(s))return 'drag'
  if(Math.abs(s.engine?.lever??0)>.05)return 'engine'
  w.t+=dt
  const now=bearingOf(s)
  w.swung+=Math.abs(signed(now-w.last))
  w.last=now
  w.peak=Math.max(w.peak,forecast(w).wind)
}
export const morning=(w:Watch)=>({title:'Amanece · el ancla aguantó',hint:'Borneaste '+Math.round(w.swung/5)*5+'° · hasta '+w.peak+' nudos'})
export const watchWords=(w:Watch)=>({title:'Noche al ancla · '+forecast(w).clock,hint:'Toca el motor para despertar'})
/** A night from a saved voyage, or nothing if a figure makes no sense. */
export function readWatch(value:unknown):Watch|undefined{
  const v=value as Watch|undefined
  if(!v||![v.t,v.wind,v.from,v.veer,v.fresh,v.swung,v.last,v.peak].every(n=>typeof n==='number'&&Number.isFinite(n)))return
  if(v.t<0||v.t>=night.seconds||v.wind<0||v.wind>60||Math.abs(v.veer)>180||v.fresh<0||v.fresh>1)return
  return {t:v.t,wind:v.wind,from:v.from,veer:v.veer,fresh:v.fresh,swung:v.swung,last:v.last,peak:v.peak}
}
