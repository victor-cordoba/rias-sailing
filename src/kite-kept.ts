import type {Kite} from './kite-trim.ts'

// The spinnaker as it goes into a saved voyage or race.
export const keepKite=({up,hoist,fill,side}:Kite):Kite=>({up,hoist,fill,side})
/** Nothing for a voyage saved before the sail was kept, or for a damaged one. */
export function readKite(kept:unknown):Kite|undefined{
  const k=kept as Kite|null|undefined
  const within=(n:unknown,low:number)=>typeof n==='number'&&n>=low&&n<=1
  if(!k||typeof k.up!=='boolean'||!within(k.hoist,0)||!within(k.fill,0)||!within(k.side,-1))return
  return keepKite(k)
}
