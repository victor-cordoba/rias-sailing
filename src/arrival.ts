// A trip to another zone opens the page again: where she is bound waits in
// the tab for the new page, which reads it once.
import {far,world,worldKey,worlds,type WorldId} from './world.ts'

export type Arrival={map:WorldId,
  /** Departure by name. Without one, the voyage kept on that map goes on. */
  place?:string,boat?:string,launch?:number,at:number}
export const arrivalKey='ria-llegada'
const patience=10*60000

/** Anything odd is dropped: the map opens as on any other day. */
export function readArrival(text:string|null,map:WorldId=world.id,now=Date.now()):Arrival|undefined{
  if(!text)return
  try{
    const a=JSON.parse(text) as Arrival
    if(!a||a.map!==map||!(Math.abs(now-a.at)<patience))return
    if(a.place!==undefined&&typeof a.place!=='string')return
    return {map:a.map,place:a.place,at:a.at,
      boat:typeof a.boat==='string'?a.boat:undefined,
      launch:Number.isInteger(a.launch)?a.launch:undefined}
  }catch{return}
}
/** Arrival this page was opened for, if any. */
export function arriving(){
  let text:string|null=null
  try{
    text=sessionStorage.getItem(arrivalKey)
    sessionStorage.removeItem(arrivalKey)
  }catch{}
  return location.search?undefined:readArrival(text)
}
export function sailTo(a:Omit<Arrival,'at'>){
  try{
    sessionStorage.setItem(arrivalKey,JSON.stringify({...a,at:Date.now()}))
    localStorage.setItem(worldKey,a.map)
  }catch{}
  location.assign(location.pathname)
}

export type Group={name:string,maps:readonly WorldId[]}
/** The maps by country, from north to south along each coast. */
export const groups:readonly Group[]=[
  {name:'Galicia',maps:['rias']},
  {name:'Islas Baleares',maps:['eivissa']},
  {name:'Cataluña',maps:['creus','brava','bravasur','maresme','barcelona','garraf','daurada','dauradasur','delta']}
]
/** Frame of `zonas.svg` in degrees (scripts/mapas/zonas.py). */
export const frame={west:-10.2,east:4.7,north:44.3,south:38.3}
/** Place of a map on that drawing, in hundredths of its width and height. */
export function pinOf(id:WorldId){
  const {lat,lon}=worlds.find(w=>w.id===id)!.origin
  return {x:100*(lon-frame.west)/(frame.east-frame.west),y:100*(frame.north-lat)/(frame.north-frame.south)}
}
export const here=far?.name??'Rías de Galicia'
/** The same inside a sentence. */
const article:Partial<Record<WorldId,string>>={rias:'las',brava:'la',bravasur:'la',daurada:'la',dauradasur:'la',maresme:'el',garraf:'el',delta:'el'}
export const hereSaid=(article[world.id]?article[world.id]+' ':'')+here
