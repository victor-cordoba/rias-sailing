import {world,type WorldId} from './world.ts'
import {fleet} from './fleet.ts'
import {tours,type TourId} from './guide.ts'
import {validLog,type RaceLog} from './regatta.ts'
import {weights} from './hiking.ts'
import {faultOf,type Fault} from './faults.ts'
import {planOf,setTo,type Plan} from './reef.ts'
import {keepAnchor,readAnchor,type Kept} from './anchor.ts'
import type {Stay} from './harbour-stay.ts'
import {keepKite,readKite} from './kite-kept.ts'
import {stowed,type Kite} from './kite-trim.ts'
import {gears,launched} from './launch.ts'
import type {Watch} from './night-watch.ts'
import type {Turn} from './tidal-stream.ts'
import {start,type Input,type State} from './sim.ts'

// La travesía libre se guarda en el propio dispositivo para seguir otro día.
const poses=['x','z','heading','speed','boom','heel','board','time','chop','chopFrom','crewSide'] as const
const choices=['wind','from','sheet'] as const
export type Extras={place:number,tide:string,stream?:Turn,light:string,assist:string,marks?:{x:number,z:number}[],night?:Watch,berth?:Stay,launch?:number}
// Un paseo o una regata a medias. Sin ninguno de los dos, navegación libre.
export type Course={damage?:number,tour?:{id:TourId,leg:number},race?:RaceLog}
export type Voyage={version:1,at:number,boat:State['boat'],trapeze:State['trapeze'],weight?:State['weight'],sails?:Plan,fault?:Fault,bilge?:number,anchor?:Kept,kite?:Kite,
  pose:Pick<State,typeof poses[number]>,trim:Pick<Input,typeof choices[number]>}&Extras&Course
/** Each map keeps its own voyage. */
export const voyageKeyOf=(id:WorldId)=>'ria-travesia'+(id==='rias'?'':'-'+id)
export const voyageKey=voyageKeyOf(world.id)
const shelf=60*86400000

const pick=<K extends string>(from:Record<K,number>,keys:readonly K[])=>
  Object.fromEntries(keys.map(k=>[k,+from[k].toFixed(4)])) as Record<K,number>

export function pack(s:State,c:Input,extras:Extras&Course,at=Date.now()):Voyage{
  return {version:1,at,boat:s.boat,trapeze:s.trapeze,weight:s.weight,sails:s.rig.plan,fault:s.fault,bilge:s.bilge?+s.bilge.toFixed(3):undefined,anchor:keepAnchor(s.anchor),kite:s.kite.up||s.kite.hoist?keepKite(s.kite):undefined,damage:s.damage,pose:pick(s,poses),trim:pick(c,choices),...extras}
}

// Cualquier dato extraño descarta la partida entera: mejor la salida normal.
export function unpack(text:string|null,now=Date.now()):Voyage|undefined{
  if(!text)return
  try{
    const v=JSON.parse(text) as Voyage
    const finite=(o:object,keys:readonly string[])=>keys.every(k=>Number.isFinite((o as Record<string,unknown>)[k]))
    if(v.version!==1||!Object.hasOwn(fleet,v.boat)||!(now-v.at<shelf))return
    if(!finite(v.pose,poses)||!finite(v.trim,choices)||!Number.isInteger(v.place))return
    if(v.trim.wind<0||v.trim.wind>60||v.pose.time<0||v.pose.board<0||v.pose.board>1)return
    if(v.damage!==undefined&&!(v.damage>=0&&v.damage<=100))return
    if(v.bilge!==undefined&&!(v.bilge>=0&&v.bilge<=1))return
    if(v.launch!==undefined&&(!gears[v.launch]||v.boat!=='j80'||v.race||v.tour))return
    if(v.tour&&!(Object.hasOwn(tours,v.tour.id)&&v.boat==='j80'&&Number.isInteger(v.tour.leg)&&v.tour.leg>=0&&v.tour.leg<tours[v.tour.id].legs.length))return
    if(v.race&&!(v.boat==='j80'&&validLog(v.race)))return
    return v
  }catch{return}
}

export function boardAgain(v:Voyage):State{
  return {...start(v.boat),...pick(v.pose,poses),damage:v.damage??0,trapeze:v.trapeze,weight:weights.find(w=>w===v.weight)??'auto',rig:setTo(planOf(v.sails)),fault:faultOf(v.fault),bilge:v.bilge??0,anchor:readAnchor(v.anchor,v.boat),kite:v.boat==='j80'&&readKite(v.kite)||stowed(),launch:v.launch===undefined?undefined:launched(v.launch)}
}
