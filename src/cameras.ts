import type {BoatId} from './fleet.ts'
import {winchZ} from './sheet-route.ts'

/** The order in which the round button of the top bar visits them. */
export const shots=['chase','aboard','helm','bow','crew','boat','rig'] as const
export type Shot=typeof shots[number]
export const nextShot=(shot:Shot):Shot=>shots[(shots.indexOf(shot)+1)%shots.length]
export const shotName=(shot:Shot,boat:BoatId)=>({chase:'Exterior',aboard:'A bordo',helm:boat==='oceanis'?'Rueda':'Caña',
  bow:'Amura',crew:'Tripulante',boat:'De cerca',rig:boat==='cat16'?'Carro':boat==='ilca'?'Escota':'Winche'})[shot]

export type Mount={eye:[number,number,number],aim:[number,number,number]}
// Hull coordinates in metres: starboard +X, up +Y, bow at -Z. The last
// figure is the way round ahead of the forestay.
const bow:Record<BoatId,Mount&{ahead:number}>={
  j80:{eye:[1.36,2.15,-2.2],aim:[.1,1.25,1.9],ahead:-4.7},
  cat16:{eye:[1.55,1.8,-2.35],aim:[1.42,1.1,.8],ahead:-3.5},
  ilca:{eye:[1.02,1.4,-1.8],aim:[.15,.62,.72],ahead:-2.8},
  oceanis:{eye:[1.95,3.3,-2.4],aim:[.25,2.1,4],ahead:-6.6}
}
/** Windward side of the boom, from -1 to 1. Zero as it crosses overhead. */
export const windward=(boom:number)=>-Math.tanh(boom/6)
// On the windward bow, clear of the headsail, looking back at the crew. In a
// tack it goes round ahead of the forestay instead of through the cloth.
export function bowMount(boat:BoatId,boom:number):Mount{
  const {eye,aim,ahead}=bow[boat],side=windward(boom),round=1-side*side
  return {eye:[eye[0]*side,eye[1]+.25*round,eye[2]+(ahead-eye[2])*round],aim:[aim[0]*side,aim[1],aim[2]]}
}
/** Over the helmsman's shoulder, a step inboard so the bow stays in sight. */
export function shoulder(head:readonly number[]):[number,number,number]{
  const inboard=.46+.3*Math.min(1.2,Math.max(0,Math.abs(head[0])-.8))
  return [head[0]-inboard*Math.tanh(2.4*head[0]),head[1]+.36,head[2]+1.72]
}
const rad=Math.PI/180
/** Vertical field of the wide lens at the helm: 116° across, up to 100° tall. */
export const wideField=(aspect:number)=>Math.min(100,Math.max(68,2*Math.atan(Math.tan(58*rad)/aspect)/rad))
/** Seated amidships, under the boom, with a winch at either hand. */
export function winchMount(aspect:number):{eye:[number,number,number],pitch:number}{
  const tall=Math.max(0,Math.min(1,(1-aspect)/.45))
  return {eye:[0,1.5,winchZ+1.66+.42*tall],pitch:-.33+.07*tall}
}
/** Both winches across, 78° wide where the screen allows it. */
export const winchField=(aspect:number)=>Math.min(100,Math.max(56,2*Math.atan(Math.tan(39*rad)/aspect)/rad))
/** Behind the tiller, or beside the helmsman on the boat with two wheels. */
export function helmMount(boat:BoatId,boom:number):{eye:[number,number,number],pitch:number}{
  if(boat==='cat16')return {eye:[.5*windward(boom),1.95,3.9],pitch:-.42}
  if(boat==='ilca')return {eye:[0,1.42,2.72],pitch:-.38}
  if(boat==='oceanis')return {eye:[.6*windward(boom),2.98,5.2],pitch:-.4}
  return {eye:[.2*windward(boom),2.3,4.1],pitch:-.33}
}
