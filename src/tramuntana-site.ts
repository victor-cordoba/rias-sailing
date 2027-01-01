import type {Row} from './poniente-site.ts'
import type {Beach} from './beach-people.ts'
import {beds,sands} from './tramuntana-hotels.ts'

// North coast of Ibiza, from the Cap des Mossons to Cala Sant Vicent: places
// read on the aerial photograph of 2023 of the Institut Cartogràfic i Geogràfic
// de les Illes Balears (CC BY 4.0). The boathouses of s’Illot des Renclí are
// plans of OpenStreetMap (ODbL). Metres of the map of Ibiza.
const east=Math.PI/2
export const boathouses:readonly Row[]=[
  {name:'Es Portitxol',sheds:[
    [-1071,-17207,2.46,7.4,7.5],[-1063.3,-17191.7,2.44,5.8,9],[-1058.8,-17187.9,2.44,5.8,9],[-1054.3,-17184,2.44,5.8,9],
    [-956.9,-17188.6,-2.17,6.5,8],[-960.6,-17183,-2.17,6.5,8],[-952.1,-17197.7,-1.35,6.4,5.5],[-949.6,-17205.4,-1.25,7.6,4.4],
    [-936.7,-17233.1,-east,5.4,7],[-936.3,-17239.7,-east,7.2,7.5],[-936.3,-17247,-east,6,7],[-936,-17253.7,-east,6,7]]},
  {name:'Cala des Moltons',sheds:[[2385.6,-17916.5,2.03,4.3,5.5],[2386.6,-17911.5,2.03,4.5,5.5],[2405.6,-17905.6,2.9,5,5.5]]},
  {name:'S’Illot des Renclí',sheds:[0,1,2,3,4,5].map(i=>[8050.5+2*i,-20064.6-3.2*i,-2.13,3.7,6] as const)},
  {name:'Cala Xuclar',sheds:[[8551.6,-20323,east,3.8,4.5],[8551.6,-20319,east,3.8,4.5]]},
  {name:'Cala d’en Serra',sheds:[[11013.5,-20884.2,0,6.5,8.5],[11019.4,-20884.4,0,5,8],[11024.6,-20883,.3,4.6,7],[11033.5,-20876,-.53,7,6],[11045.6,-20869.4,-.2,5.2,6]]},
  {name:'Racó de sa Talaia',sheds:[
    [12359.6,-19670.4,1.6,4.3,8.5],[12359.4,-19665.9,1.6,4.3,8.5],[12356,-19660,1.45,4.2,9],[12355.4,-19655.6,1.45,4.2,9],
    [12357.7,-19649.8,2.1,4.3,8],[12359.9,-19646,2.1,4.3,8]]}
]
/** Boats hauled out on rails over the bare rock, without a shed: east shore of
 *  Port de Sant Miquel. Head of the slip and where it runs to. */
export const slips:readonly (readonly [x:number,z:number,turn:number])[]=[
  [2677,-17940,-1.9],[2678.5,-17928.5,-1.75],[2679,-17923.5,-1.7],[2674,-17918.5,-1.65],[2681,-17916,-1.6],[2680.5,-17908,-1.6],[2681,-17902,-1.55]]
/** The hotel of Cala d’en Serra, left in bare concrete since the seventies:
 *  middle, size along x and z, and storeys. */
export const serra:readonly {x:number,z:number,w:number,d:number,floors:number}[]=[
  {x:10941.5,z:-20856,w:35,d:12,floors:3},{x:10932.5,z:-20830.5,w:12.5,d:29,floors:3},{x:10894.5,z:-20815,w:11,d:20,floors:2},
  {x:10915,z:-20799.5,w:30,d:9,floors:2},{x:10949,z:-20799,w:34,d:26,floors:1},{x:10896.5,z:-20772,w:11,d:33,floors:2}]
/** The old lighthouse of Punta Grossa, in ruins: four walls without a roof. */
export const grossa={x:17248,z:-17742,turn:-.16,side:15.5,height:4.6}
/** People on each beach, more where the photographs show more towels. Those
 *  on the beds of the promenades come with the beds. */
const clear=beds.map(([x,z])=>({x,z,r:2.6}))
export const beaches:readonly (Beach&{name:string})[]=([
  ['Platja Cala Sant Vicent',90,26,18],['Cala Sant Miquel',70,24,12],['Cala des Moltons',20,7,5],['Portinatx Playa Porto',22,9,4],
  ['Portinatx S\'Arenal Petit',46,14,12],['Cala Xarraca',48,16,13],['Cala de Xuclar',16,6,4],['Cala d\'en Serra',26,9,7]
] as const).map(([name,people,bathers,parasols],i)=>({name,people,bathers,parasols,seed:41+i,sand:sands[name],clear}))
/** Someone on the jetty of Portinatx and by the boats of Sant Miquel. */
export const loose=[{posture:'sentado',x:9467.4,z:-21542,turn:Math.PI,top:1},{posture:'charla',x:9496,z:-21540.4,turn:1.2,top:1},
  {posture:'en-jarras',x:9497.1,z:-21539.6,turn:-1.9,top:1},{posture:'de-pie',x:2683,z:-17926,turn:-1.7}] as const
