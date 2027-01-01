import {stamped} from './assets.ts'
import {unbundle} from './height-field.ts'

/** The relief of the ría de Vigo: the base and then its finer patches. The
 *  published game reads one file, made from these seven by scripts/arranque. */
export async function homeRelief():Promise<Uint8Array<ArrayBuffer>[]>{
  if(import.meta.env.DEV){
    const texts=await Promise.all([import('./vigo.b64?raw'),import('./harbours.b64?raw'),import('./cies.b64?raw'),
      import('./alcabre.b64?raw'),import('./toralla.b64?raw'),import('./baiona.b64?raw'),import('./cabos.b64?raw')])
    return texts.flatMap(t=>t.default.trim().split(/\s+/)).map(t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0)))
  }
  const answer=await fetch(stamped('./geodata/ria.bin'))
  if(!answer.ok)throw Error(answer.status+' ria.bin')
  return unbundle(await answer.arrayBuffer())
}
