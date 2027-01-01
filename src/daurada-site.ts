import type {P} from './litoral.ts'
import type {Church} from './campanarios.ts'

// The Costa Daurada in metres of its own map. Plans from OpenStreetMap (ODbL
// 1.0), heights from the LiDAR of the ICGC (CC BY 4.0) and outlines read on
// the orthophoto of the PNOA (CC BY 4.0 scne.es).
/** Towns with a house by house list; same boxes as scripts/mapas/daurada-cajas.json. */
export const towns={cunit:[16700,-6200,17600,-5850],segur:[14550,-5950,15500,-5400],calafell:[11950,-5750,12950,-5240],comaruga:[7750,-4850,8900,-4300],roc:[4350,-3520,5150,-3050],torredembarra:[-2650,-250,-1500,850],altafulla:[-4500,250,-3550,760],tamarit:[-5600,900,-5150,1250],partalta:[-14350,2130,-13650,2950],serrallo:[-15600,2950,-14350,3750]} as const
/** Stations, and places of the line by the sea, where a suburban train waits. */
export const trains:readonly P[]=[[-14359,3200],[-13700,2860],[12563,-5511],[15195,-5834],[17296,-6088],[-1615,-310],[-4330,377],[4900,-3440],[-12500,2150],[-9900,1100]]
/** Roman amphitheatre: centre of the arena, direction of its long axis and half axes. */
export const arena={x:-13918,z:2827,turn:2.21,a:37,b:23.5}
/** The tiers that still stand, built up towards the sea: from and to, in turns of the ellipse. */
export const tiers={from:.02,to:.52}
export const pretori={x:-13982,z:2607,plan:[[-13981.6,2594.6],[-13970.7,2597.7],[-13980.4,2614.3],[-13970.8,2621.1],[-13976.2,2629.6],[-13995.3,2616.6]] as P[],top:24}
export const cathedral={x:-13976,z:2325,turn:2.54,length:88,width:17,eaves:22,lantern:[-13967,2313,7.5,34],belfry:[-13949,2311,5.2,49]} as const
/** Castle of Tamarit, on the rock by the beach. */
export const tamarit:readonly P[]=[[-5367,1092.6],[-5354.7,1091.4],[-5343.9,1090.4],[-5330.3,1095.6],[-5327.4,1109.1],[-5342.3,1112],[-5348,1107.6],[-5368.1,1100.8]]
export const tamaritTowers=[{x:-5336,z:1112,r:4.1,h:22,square:true},{x:-5347,z:1101,r:3.2,h:17,square:true},{x:-5367,z:1096,r:3,h:12,square:false},{x:-5330,z:1098,r:2.8,h:13,square:false}] as const
/** Lone watchtowers: x, z, radius and height. */
export const watch:readonly (readonly [number,number,number,number])[]=[[-5478.3,1153.8,2.9,11],[-6957,1575,4.3,14]]
/** Light of Torredembarra, a white tower of 1999. */
export const light={x:-2526.5,z:863.7,focal:58,tower:38}
export const altafulla:readonly P[]=[[-4105.2,-317.2],[-4110.2,-313],[-4130,-308.1],[-4137.1,-302.4],[-4136.5,-300.7],[-4140.9,-292.5],[-4124.1,-278],[-4117.1,-284.3],[-4121,-288.8],[-4112,-297.8],[-4105.2,-297.1]]
/** Castle of Calafell: curtain round the hill, and its church. */
export const calafell:readonly P[]=[[12009.5,-6866.1],[12018.9,-6873.5],[12028,-6863],[12027,-6853],[12024,-6845],[12020.4,-6829.4],[12017,-6815],[12006,-6806],[12000,-6822],[12001,-6845]]
export const creu={x:12017,z:-6865,turn:2.27,length:19,width:9}
/** Roman arch of Berà over the old road. */
export const bera={x:3697,z:-3704,turn:.68}
export const banya={x:-16674.6,z:5832.3,top:17.5}
export const clock={x:-15889,z:4476,top:15}
/** Grain silos and tanks of the harbour: x, z, radius and height. */
export const tanks:readonly (readonly [number,number,number,number])[]=[...[[-16362,3756],[-16344,3749],[-16315,3750],[-16297,3744],[-16278,3737],[-16261,3730],[-16242,3723],[-16304,3727],[-16286,3720],[-16268,3712],[-16249,3706]].map(([x,z])=>[x,z,9,41] as const),
  ...[[-15246,4235],[-15224,4224],[-15201,4212],[-15178,4201],[-15189,4177],[-15212,4189],[-15235,4200],[-15258,4212]].map(([x,z])=>[x,z,11.5,35] as const),
  ...[[-15901,2780],[-15879,3059],[-15889,2905],[-15896,2816],[-15898,2988],[-15967,2893],[-15970,3055],[-15944,2862],[-15888,3025],[-15937,2910],[-15895,2855],[-15938,2988],[-15928,3031],[-15917,3076],[-15967,3093]].map(([x,z])=>[x,z,12.5,17] as const)]
/** Gantries of the container quay, and grain cranes of the older ones. */
export const cranes:readonly P[]=[[-17609,5381],[-17727,5243],[-17882,5059],[-18010,4929]]
export const churches:readonly Church[]=[
  {name:'Sant Martí d’Altafulla',x:-4094,z:-340,turn:.13,length:46,width:20,height:15,tower:27,eight:true},
  {name:'Sant Jaume de Creixell',x:1433,z:-3100,turn:1.48,length:28,width:15,height:13,tower:26},
  {name:'Sant Joan de Tarragona',x:-14657,z:2964,turn:1.37,length:46,width:19,height:17,tower:30},
  {name:'La Trinitat',x:-13941,z:2557,turn:2.54,length:35,width:15,height:14,tower:20}]
export const dauradaPads=()=>[{x:arena.x,z:arena.z,r:60},{x:pretori.x,z:pretori.z,r:14},{x:cathedral.x,z:cathedral.z,r:42},{x:-13950,z:2300,r:22},{x:-5347,z:1101,r:20},...watch.map(([x,z,r])=>({x,z,r:r+2})),{x:light.x,z:light.z,r:8},{x:-4121,z:-298,r:22},{x:12014,z:-6842,r:30},{x:bera.x,z:bera.z,r:8},{x:banya.x,z:banya.z,r:10},{x:clock.x,z:clock.z,r:7},...tanks.map(([x,z,r])=>({x,z,r})),...churches.map(c=>({x:c.x,z:c.z,r:c.length*.45}))]
