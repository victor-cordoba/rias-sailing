import {fleet} from './fleet.ts'
import {knot,waterSpeed,type State} from './sim.ts'

// Averías de la navegación libre. Se arreglan a bordo, con el barco parado.
export const kinds={
  rudder:{title:'Timón averiado',tip:'Gobierna poco. Se repara con el barco parado'},
  halyard:{title:'Driza de mayor rota',tip:'Sigue con el foque o cámbiala con el barco parado'}
} as const
export type Fault=keyof typeof kinds
export const faultOf=(value:unknown):Fault|undefined=>value==='rudder'||value==='halyard'?value:undefined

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
