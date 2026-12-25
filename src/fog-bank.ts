import type {State} from './sim.ts'

// Un banco de niebla que se echa encima. Se sale de él navegando, o pasa solo.
export type Bank={start:number,x:number,z:number,end?:number}
/** Metres to sail from where it closed in, seconds until it lifts alone,
    and seconds it takes to close in and to clear. */
export const reach=450,lasts=300,closes=16,clears=12
export const rollIn=(s:State):Bank=>({start:s.time,x:s.x,z:s.z})
const smooth=(t:number)=>{const k=Math.max(0,Math.min(1,t));return k*k*(3-2*k)}
/** How thick it is now, from 0 (clear) to 1. */
export const thickness=(bank:Bank|undefined,time:number)=>!bank?0:
  Math.min(smooth((time-bank.start)/closes),bank.end===undefined?1:1-smooth((time-bank.end)/clears))
export const left=(bank:Bank,s:State)=>Math.max(0,reach-Math.hypot(s.x-bank.x,s.z-bank.z))
/** One tick. Returns the bank while any of it is left. */
export function drift(bank:Bank|undefined,s:State){
  if(!bank)return
  if(bank.end===undefined&&(left(bank,s)<=0||s.time-bank.start>=lasts))bank.end=s.time
  return bank.end!==undefined&&s.time-bank.end>=clears?undefined:bank
}
