// Which map is being sailed. The Rías are the game's own sea, with its
// lessons, races and real weather. The other maps share boats, wind, water
// and sky, and bring their own relief, photographs, lights and departures.
// One map per page load: changing it opens the page again.
import {creus} from './world-creus.ts'
import {eivissa} from './world-eivissa.ts'
import {brava} from './world-brava.ts'
import {bravasur} from './world-bravasur.ts'
import {maresme} from './world-maresme.ts'
import {barcelona} from './world-barcelona.ts'
import {garraf} from './world-garraf.ts'
import {daurada} from './world-daurada.ts'
import {dauradasur} from './world-dauradasur.ts'
import {delta} from './world-delta.ts'
import type {FinePlace} from './far-fine.ts'

export type WorldId='rias'|'creus'|'eivissa'|'brava'|'bravasur'|'maresme'|'barcelona'|'garraf'|'daurada'|'dauradasur'|'delta'
type Spot={x:number,z:number}
export type Shore={
  id:WorldId,name:string,
  /** What the sea around is called, on the chart and on the cards. */
  sea:string,
  origin:{lat:number,lon:number},
  /** Whole tiles of 4096 m, in metres from the origin. */
  bounds:{x:number,z:number,width:number,depth:number},
  /** Corner of tile 0-0, if the map has grown north or west since. */
  net?:Spot
  /** Where the map went on to the south, with a seabed file of its own: the
   *  water keeps a window as large as the map was, and the card no more. */
  south?:{z:number,seabed:string}
}
export type Far=Shore&{
  starts:{name:string,x:number,z:number,look:number,course?:number}[],
  zones:{name:string,places:[start:string,note:string][]}[],
  landmarks:{name:string,x:number,z:number,y:number}[],
  beacons:{name:string,x:number,z:number,y:number,colour:'white'|'red'|'green',
    rhythm:readonly (readonly [on:number,off:number])[],code?:string,focal?:number,range?:string,
    /** Height of the tower above its ground, and its shape: `own` is modelled apart. */
    tower?:number,look?:'masonry'|'spiral'|'post'|'own'}[],
  /** Tiles with photograph, houses, trees and rocks. */
  tiles:readonly string[],
  /** Outcrops with relief of 2 m and a photograph of their own. */
  crags?:readonly {name:string,x:number,z:number,w:number,d:number,built?:boolean,beach?:boolean,hill?:boolean,
    /** Limestone cliffs (cliffs.ts): light and dark of the rock, as in `fine`. */
    stone?:Pick<FinePlace,'pale'|'warm'|'sand'|'wood'>,
    /** It brings `name-lejos.webp`, a small photograph for over 4 km. */
    small?:boolean}[],
  /** Whole coasts in strips of 2 m (poniente-land.ts): their files. */
  strips?:readonly string[],
  /** Wind the map opens with: direction in degrees and knots. */
  wind:{from:number,knots:number},
  /** How cloudy the water is by the shore, from 0, clear to the bottom as in
   *  Creus and Ibiza, to 1, that of a harbour. Such a map brings `turbia.png`
   *  (scripts/mapas/turbia.mjs), and the quays of its harbours are paved. */
  water?:number,
  /** Colours of the walls, as sRGB hexadecimals. */
  walls:readonly number[],
  /** Buoys where small craft lie: centre, radius and number of boats. */
  anchorages?:(Spot&{r:number,n:number})[],
  /** Piers with room for open boats only. */
  small?:(Spot&{r:number})[],
  /** Beaches, x, z and radius, where no boulder is laid. */
  sands?:readonly (readonly [number,number,number])[]
  /** Churches seen from the sea: plan, turn and heights in metres. */
  churches?:(Spot&{name:string,turn:number,length:number,width:number,height:number,tower:number,stone?:boolean})[],
  /** Places with their own relief of 2 m. */
  fine?:readonly FinePlace[],
  /** Names written on the chart where no one departs from. */
  names?:(Spot&{name:string})[]
}

const rias:Shore={id:'rias',name:'Rías de Galicia',sea:'Ría de Vigo',origin:{lat:42.244,lon:-8.728},
  bounds:{x:-22016,z:-14848,width:38912,depth:30720}}
export const worlds:readonly Shore[]=[rias,creus,eivissa,brava,bravasur,maresme,barcelona,garraf,daurada,dauradasur,delta]
export const worldKey='ria-mapa'
const known=(id:unknown):id is WorldId=>worlds.some(w=>w.id===id)

/** The address wins over the choice kept in the device. */
export function worldOf(search:string,stored:string|null):WorldId{
  const asked=new URLSearchParams(search).get('mapa')
  return known(asked)?asked:known(stored)?stored:'rias'
}
function current():WorldId{
  if(typeof location==='undefined')return 'rias'
  let stored:string|null=null
  try{stored=localStorage.getItem(worldKey)}catch{}
  // Links and test pages ask for a place of the Rías unless they say more.
  return worldOf(location.search,location.search?null:stored)
}
const id=current()
export const far:Far|undefined=([creus,eivissa,brava,bravasur,maresme,barcelona,garraf,daurada,dauradasur,delta] as const).find(w=>w.id===id)
export const world:Shore=far??rias
export const galicia=!far
/** Who measured what is seen on this map: under the controls and on the chart. */
export const sources=galicia?'IGN y Xunta':world.id==='eivissa'?'IGN':world.id==='creus'?'IGN, ICGC e IGN Francia':'IGN e ICGC'
/** Folder of the relief, photographs and lists of this map. */
export const geodata='./geodata/'+(far?far.id+'/':'')

export function openWorld(next:WorldId){
  try{localStorage.setItem(worldKey,next)}catch{}
  // A clean address, so that the voyage is kept as on any other day.
  location.assign(location.pathname)
}
