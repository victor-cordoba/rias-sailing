import type {P} from './litoral.ts'

// The Maresme in metres of its own map. Plans from OpenStreetMap (ODbL 1.0);
// shapes of the landmarks read on photographs of Wikimedia Commons.
/** Towns with a house by house list; same boxes as scripts/mapas/maresme-cajas.json. */
export const towns={malgrat:[9900,-5000,10560,-4440],susanna:[7400,-3600,8300,-2960],pineda:[5700,-2750,6750,-2250],calella:[2650,-1750,4250,-1200],pol:[330,-480,1180,60],canet:[-3330,1080,-2330,1660],arenys:[-5650,2000,-5050,2480],caldes:[-7750,3250,-6900,3760],balis:[-9700,4250,-8950,4800],mataro:[-14450,6650,-13420,7500]} as const
/** Stations where a suburban train waits. */
export const trains:readonly P[]=[[10511,-4618],[6537,-2486],[4288,-1636],[802,-181],[-2815,1507],[-5453,2512],[-9000,4480],[-14092,7445],[-800,590],[-11000,5570]]
export const light={x:2611.4,z:-904.8,focal:50}
/** Hermitage of Sant Pau over the sea, and its plan. */
export const pau={x:927,z:-234,plan:[[918.8,-237.6],[918.7,-230.7],[933.5,-230.6],[935.7,-232.5],[935.3,-236],[932.7,-237.4]] as P[]}
export const torretes:readonly P[]=[[2226.5,-876.7],[2203,-862]]
export const encantats:readonly P[]=[[-7039.4,3134],[-7044.3,3134.7],[-7043.5,3139.2],[-7039,3138.7]]
export const palafolls:readonly P[]=[[9955.2,-8770.1],[9982.4,-8757.2],[9997.7,-8749],[10024.6,-8737.4],[10045.9,-8747.4],[10033.2,-8765.4],[10017.6,-8766.5],[9992.5,-8778.4],[9964.4,-8785.1]]
/** Parish churches seen over the roofs: centre, turn, length, width, eaves and belfry. */
export const churches:readonly {name:string,x:number,z:number,turn:number,length:number,width:number,height:number,tower:number}[]=[
  {name:'Santa Maria de Mataró',x:-13988,z:6566,turn:1.95,length:62,width:24,height:19,tower:38},
  {name:'Santa Maria i Sant Nicolau de Calella',x:3617,z:-1540,turn:1.15,length:58,width:18,height:16,tower:32},
  {name:'Santa Maria d’Arenys',x:-5462,z:2158,turn:2,length:48,width:18,height:17,tower:30},
  {name:'Sant Pere i Sant Pau de Canet',x:-2702,z:1130,turn:.4,length:50,width:18,height:16,tower:35},
  {name:'Santa Maria de Pineda',x:6228,z:-3200,turn:1.57,length:32,width:15,height:12,tower:24},
  {name:'Sant Nicolau de Malgrat',x:10606,z:-5167,turn:.4,length:40,width:18,height:16,tower:34}]
export const maresmePads=()=>[{x:light.x,z:light.z,r:24},{x:pau.x,z:pau.z,r:12},{x:-7041.5,z:3136.5,r:5},...torretes.map(([x,z])=>({x,z,r:6})),...churches.map(c=>({x:c.x,z:c.z,r:c.length*.45}))]
