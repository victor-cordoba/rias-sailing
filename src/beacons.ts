import {lightPorta} from './porta.ts'
import {lightCies} from './rodas.ts'
import {cangasHead} from './cangas.ts'
import {lantern} from './alcabre-site.ts'

// Rhythms and focal heights from The Lighthouse Directory (University of
// North Carolina), southern Galicia. Sites without published coordinates are
// approximate. Scenery for the game, never an aid to navigation.
type Rhythm=readonly (readonly [on:number,off:number])[]
export type Beacon={name:string,x:number,z:number,y:number,colour:'white'|'red'|'green',rhythm:Rhythm}
const flashes=(count:number,period:number,on=.5,off=1.4):Rhythm=>
  Array.from({length:count},(_,i)=>[on,i<count-1?off:period-count*on-(count-1)*off] as const)
/** Two and one: the pattern that marks a junction or a major cape. */
const twoAndOne=(period:number):Rhythm=>[[.5,1.4],[.5,3.6],[.5,period-6.5]]
const at=(lat:number,lon:number)=>({x:(lon+8.728)*111195*Math.cos(42.244*Math.PI/180),z:(42.244-lat)*111195})
export const beacons:Beacon[]=[
  {name:'Monte Faro',...lightCies,y:185,colour:'white',rhythm:flashes(2,8)},
  {name:'Punta Canabal',...lightPorta,colour:'white',rhythm:flashes(3,20)},
  {name:'Monte Agudo',...at(42.2433,-8.9033),y:24,colour:'green',rhythm:flashes(1,5)},
  {name:'Cabo Vicos',...at(42.1917,-8.8912),y:94,colour:'red',rhythm:flashes(3,9)},
  {name:'Illa Boeiro',...at(42.1783,-8.9117),y:23,colour:'red',rhythm:flashes(2,8)},
  {name:'Cabo Home',...at(42.2533,-8.8733),y:38,colour:'white',rhythm:[[1.3,1.7]]},
  {name:'Punta Subrido',...at(42.2487,-8.8656),y:53,colour:'white',rhythm:[[4.3,1.7]]},
  {name:'Punta Robaleira',...at(42.25,-8.8733),y:29,colour:'red',rhythm:flashes(2,7.5)},
  {name:'A Guía',...at(42.2596,-8.7021),y:37,colour:'white',rhythm:[[5.3,2.4],[2.2,2.4],[5.3,2.4]]},
  {name:'Cabo Silleiro',...at(42.10445,-8.89636),y:85,colour:'white',rhythm:twoAndOne(15)},
  {name:'Cangas',...cangasHead,y:7,colour:'red',rhythm:twoAndOne(15)},
  {name:'Museo do Mar',...lantern,colour:'white',rhythm:[[1,0]]}
]
/** Brightness at an instant, with the short rise and fall of a lamp. */
export function shining(rhythm:Rhythm,time:number){
  const period=rhythm.reduce((sum,[on,off])=>sum+on+off,0)
  let t=((time%period)+period)%period
  for(const [on,off] of rhythm){
    if(t<on)return off===0?1:Math.min(1,t/.08,(on-t)/.12)
    t-=on+off
  }
  return 0
}
/** Colour a vessel shows towards an eye, by the sectors of COLREG rule 21. */
export function vesselLight(heading:number,bearing:number):'green'|'red'|'white'{
  const relative=((bearing-heading+540)%360+360)%360-180
  if(Math.abs(relative)>112.5)return 'white'
  return relative>=0?'green':'red'
}
