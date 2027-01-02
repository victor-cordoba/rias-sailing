import {walk,walkColumns,walkSeconds} from './crew-walk-data.ts'
import type {V} from './crew-frames.ts'

// The walk between the two wheels of the cruiser: he opens out towards the
// other post, takes four steps and squares up to the bow again. It is a gait
// made with Ajian Motion and cut to this cockpit by
// scripts/tripulacion/caminar.py, recorded to starboard and mirrored to port.
export type Foot={at:V,yaw:number,toes:number}
export type Walk={hips:V,yaw:number,pitch:number,roll:number,head:[number,number],feet:[Foot,Foot],hands:[V,V],away:number}

/** Posts a second, for the clock that carries him from one wheel to the other. On a deck he takes it a tenth slower than ashore. */
export const walkPace=2/(1.1*walkSeconds)

const last=walk.length/walkColumns-1
// `u` goes from 0, hands just off one wheel, to 1, standing at the other.
export function walkAt(u:number,towards:number):Walk{
  const t=Math.max(0,Math.min(1,u))*last,i=Math.min(last-1,Math.floor(t)),f=t-i
  // Cubic through the recorded keys, so no joint changes speed at one.
  const a=.5*f*(-1+f*(2-f)),b=.5*(2+f*f*(-5+3*f)),c=.5*f*(1+f*(4-3*f)),d=.5*f*f*(f-1)
  const row=(j:number)=>walkColumns*Math.max(0,Math.min(last,j))
  const at=(k:number)=>.001*(a*walk[row(i-1)+k]+b*walk[row(i)+k]+c*walk[row(i+1)+k]+d*walk[row(i+2)+k])
  const k=towards<0?-1:1
  const foot=(o:number):Foot=>({at:[k*at(o),at(o+1),at(o+2)],yaw:k*at(o+3),toes:at(o+4)})
  const hand=(o:number):V=>[k*at(o),at(o+1),at(o+2)]
  const feet:[Foot,Foot]=[foot(8),foot(13)],hands:[V,V]=[hand(18),hand(21)]
  if(k<0){feet.reverse();hands.reverse()}
  const edge=(v:number)=>{const q=Math.max(0,Math.min(1,v/.14));return q*q*(3-2*q)}
  return {hips:[k*at(0),at(1),at(2)],yaw:k*at(3),pitch:at(4),roll:k*at(5),head:[k*at(6),at(7)],feet,hands,
    // How much of the pose is the walk's and no longer the helmsman's.
    away:edge(u)*edge(1-u)}
}
