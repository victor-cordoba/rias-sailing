import {far} from './world.ts'
import {lightPorta} from './porta.ts'
import {lightCies} from './rodas.ts'
import {lightCangas} from './cangas-baliza-site.ts'
import {randeLights} from './rande-balizas-site.ts'
import {lantern} from './alcabre-site.ts'
import {zones} from './norte/zones.ts'

// Colour, rhythm and range: list of aids of the Vigo Port Authority, with its
// national number. Position: each tower read on the PNOA aerial photo of the
// IGN at 17 cm a pixel, good to some 3 m. Focal height: The Lighthouse
// Directory (University of North Carolina), as no open official list was
// within reach; it agrees with the ground of the MDT05 plus the tower. See
// GEODATA.md. Scenery for the game, never an aid to navigation.
type Rhythm=readonly (readonly [on:number,off:number])[]
export type Beacon={name:string,x:number,z:number,y:number,colour:'white'|'red'|'green',rhythm:Rhythm,
  /** National number, focal height for the chart and range in miles. */
  code?:string,focal?:number,range?:string,quick?:true,
  /** Shows white too in another sector, which the game does not draw. */
  sectors?:'WR'}
const flashes=(count:number,period:number,on=.5,off=1.4):Rhythm=>
  Array.from({length:count},(_,i)=>[on,i<count-1?off:period-count*on-(count-1)*off] as const)
/** Two and one: the pattern that marks a junction or a major cape. */
const twoAndOne=(period:number):Rhythm=>[[.5,1.4],[.5,3.6],[.5,period-6.5]]
const at=(lat:number,lon:number)=>({x:(lon+8.728)*111195*Math.cos(42.244*Math.PI/180),z:(42.244-lat)*111195})
/** Lights of the Rías, which the night lessons look up by name. */
export const riaBeacons:Beacon[]=[
  {name:'Monte Faro',...lightCies,y:185,colour:'white',rhythm:flashes(2,8),code:'04740',focal:185,range:'16'},
  // The glow stays on the head of the model, some 3 m under the real one.
  {name:'Punta Canabal',...lightPorta,colour:'white',rhythm:flashes(3,22),code:'04745',focal:63,range:'5'},
  {name:'Monte Agudo',...at(42.24321,-8.90315),y:24,colour:'green',rhythm:flashes(1,5),code:'04730',focal:24,range:'5'},
  {name:'Cabo Vicos',...at(42.19167,-8.89076),y:94,colour:'red',rhythm:flashes(3,9),code:'04750',focal:94,range:'5'},
  {name:'Illa Boeiro',...at(42.17883,-8.90959),y:23,colour:'red',rhythm:flashes(2,7),code:'04755',focal:23,range:'5'},
  // Cotas y duración de luz y oscuridad de la ENC ES400416. El primer
  // encendido sigue el reloj del juego. Alcance de la lista de la APV.
  {name:'Cabo Home',...at(42.25325,-8.87326),y:38,colour:'white',rhythm:[[1,2]],code:'04760',focal:38,range:'10'},
  {name:'Punta Subrido',...at(42.24771,-8.86416),y:53,colour:'white',rhythm:[[4.5,1.5]],code:'04761',focal:53,range:'10'},
  {name:'Punta Robaleira',...at(42.25056,-8.87274),y:29,colour:'red',rhythm:flashes(2,7.5),code:'04770',focal:29,range:'10/7',sectors:'WR'},
  {name:'A Guía',...at(42.25954,-8.70211),y:37,colour:'white',rhythm:[[5.3,2.4],[2.2,2.4],[5.3,2.4]],code:'05010',focal:37,range:'20'},
  {name:'Cabo Silleiro',...at(42.1044,-8.8965),y:85,colour:'white',rhythm:twoAndOne(15),code:'05280',focal:85,range:'30'},
  // The lamp stands 10 m short of the end of the rocks. Only its model has a height.
  {name:'Cangas',...lightCangas,colour:'red',rhythm:flashes(1,5),code:'04840',range:'5'},
  ...randeLights,
  // Private lamp of the museum: not in the official list, so not on the chart.
  {name:'Museo do Mar',...lantern,colour:'white',rhythm:[[1,0]]},
  // North of Cabo Home. Without a national number they stay off the training chart.
  ...zones.flatMap(zone=>zone.beacons)
]
/** Lights of the map on show. */
export const beacons:Beacon[]=far?.beacons??riaBeacons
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
