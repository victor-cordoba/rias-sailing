import {fleet} from './fleet.ts'
import {knot,waterSpeed,type State} from './sim.ts'

// Averías de la navegación libre. Se arreglan a bordo, con el barco parado.
export const kinds={
  rudder:{title:'Timón averiado',tip:'Gobierna poco. Se repara con el barco parado'},
  halyard:{title:'Driza de mayor rota',tip:'Sigue con el foque o cámbiala con el barco parado'},
  leak:{title:'Vía de agua',tip:'Entra agua y el barco se frena. Párate y tapónala'},
  electric:{title:'Fallo eléctrico',tip:'Sin corredera, equipo de viento ni GPS. Queda el compás. Se arregla parado'}
} as const
export type Fault=keyof typeof kinds
export const faultOf=(value:unknown):Fault|undefined=>typeof value==='string'&&Object.hasOwn(kinds,value)?value as Fault:undefined

/** A hard blow on the after half, or a hard grounding on rock, jams the rudder. */
export function breakRudder(s:State,hit:{loss:number,arm:number,reason:string,bank?:{sand:boolean}}){
  if(s.fault||hit.loss<6||hit.bank?.sand)return false
  if(hit.arm>-fleet[s.boat].length*.18&&hit.reason!=='Encallado')return false
  s.fault='rudder'
  return true
}
/** A full mainsail in a gale works on its halyard. Minutes, with warning. */
export function workHalyard(s:State,apparent:number,dt:number){
  if(s.boat!=='j80'&&s.boat!=='oceanis'||s.fault)return
  const gust=apparent/knot-27
  const load=gust>0&&s.rig.main>.9?gust/6:-.5
  s.strain=Math.max(0,s.strain+load*dt/75)
  if(s.strain<1)return
  s.strain=0
  s.fault='halyard'
}
/** A hard blow forward of the rudder holes the hull. Sand never does. */
export function holeHull(s:State,hit:{loss:number,arm:number,reason:string,bank?:{sand:boolean}}){
  if(s.fault||hit.loss<9||hit.bank?.sand||hit.reason==='Encallado')return false
  if(hit.arm<=-fleet[s.boat].length*.18)return false
  s.fault='leak'
  return true
}
/** Seconds for an open leak to fill the boat, and for the crew to bail it. */
export const fills=150,bails=45
/** Water aboard, from 0 to 1. It rises while the leak is open and the crew
    bails it out once the hole is plugged. A full boat sails at half speed. */
export function flood(s:State,dt:number){
  s.bilge=Math.max(0,Math.min(1,s.bilge+(s.fault==='leak'?dt/fills:-dt/bails)))
}
/** Only the keelboats carry a battery, a log, wind gear and a plotter. */
export const wired=(s:State)=>s.boat==='j80'||s.boat==='oceanis'
export const dark=(s:State)=>s.fault==='electric'
export const canMend=(s:State)=>!s.capsize&&!s.grounded&&(!!s.fault||s.damage>0)&&waterSpeed(s)<1.6*knot
/** One tick of the crew's work. The fault first, then patching the hull. */
export function mend(s:State,dt:number){
  if(!canMend(s)){s.mending=0;return false}
  s.mending+=dt/(s.fault?20:.8)
  if(s.mending<1)return true
  s.mending=0
  if(s.fault)s.fault=undefined
  else s.damage=Math.max(0,s.damage-1)
  return !!s.fault||s.damage>0
}
