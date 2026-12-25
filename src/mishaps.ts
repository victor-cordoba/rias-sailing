import {wired} from './faults.ts'
import type {State} from './sim.ts'

// Contratiempos de la navegación libre: una vía de agua por algo que flota,
// un fallo eléctrico o un banco de niebla. Es un juego, no una predicción.
export type Mishap='leak'|'electric'|'fog'
const names:Record<string,Mishap>={via:'leak',electrico:'electric',niebla:'fog'}
/** `?averia=via`, `electrico` o `niebla` trae uno a los pocos segundos. */
export const previewMishap=(name:string|null):Mishap|undefined=>name&&Object.hasOwn(names,name)?names[name]:undefined

/** Seconds of quiet sailing before the first one and between two. */
export const calm=[420,900] as const
export function mishaps(random=Math.random){
  let left=0,preview:Mishap|undefined
  function reset(request?:Mishap){
    preview=request
    left=request?6:calm[0]+random()*(calm[1]-calm[0])
  }
  reset()
  /** Called from the fixed-step loop. The clock only runs while `ready`:
      under way, with nothing else going on. `foggy` is a sky already closed. */
  function update(s:State,ready:boolean,dt:number,foggy=false):Mishap|undefined{
    if(!ready)return
    left-=dt
    if(left>0)return
    const options:Mishap[]=['leak',...(wired(s)?['electric'] as const:[]),...(foggy?[]:['fog'] as const)]
    const kind=preview&&options.includes(preview)?preview:options[Math.min(options.length-1,Math.floor(random()*options.length))]
    reset()
    return kind
  }
  return {update,reset}
}
