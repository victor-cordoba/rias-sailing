import {fleet} from './fleet.ts'
import {weights} from './hiking.ts'
import {start,type Input,type State} from './sim.ts'

// La travesía libre se guarda en el propio dispositivo para seguir otro día.
const poses=['x','z','heading','speed','boom','heel','board','time','chop','chopFrom','crewSide'] as const
const choices=['wind','from','sheet'] as const
export type Extras={place:number,tide:string,light:string,assist:string}
export type Voyage={version:1,at:number,boat:State['boat'],trapeze:State['trapeze'],weight?:State['weight'],
  pose:Pick<State,typeof poses[number]>,trim:Pick<Input,typeof choices[number]>}&Extras
export const voyageKey='ria-travesia'
const shelf=60*86400000

const pick=<K extends string>(from:Record<K,number>,keys:readonly K[])=>
  Object.fromEntries(keys.map(k=>[k,+from[k].toFixed(4)])) as Record<K,number>

export function pack(s:State,c:Input,extras:Extras,at=Date.now()):Voyage{
  return {version:1,at,boat:s.boat,trapeze:s.trapeze,weight:s.weight,pose:pick(s,poses),trim:pick(c,choices),...extras}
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
    return v
  }catch{return}
}

export function boardAgain(v:Voyage):State{
  return {...start(v.boat),...pick(v.pose,poses),trapeze:v.trapeze,weight:weights.find(w=>w===v.weight)??'auto'}
}
