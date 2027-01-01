import type {Beach} from './beach-people.ts'
import type {Shed} from './poniente-site.ts'
import type {Moored,Work} from './far-works.ts'

// East and south of Ibiza: boathouses read on the aerial photograph of 2023 of
// the Institut Cartogràfic i Geogràfic de les Illes Balears (CC BY 4.0). Metres
// of the map of Ibiza.
const west=-Math.PI/2,east=Math.PI/2
/** Sheds wall to wall, from the front of the first to that of the last. */
const row=([ax,az]:readonly [number,number],[bx,bz]:readonly [number,number],count:number,turn:number,depth:number):Shed[]=>
  Array.from({length:count},(_,i)=>{
    const t=(i+.5)/count
    return [ax+(bx-ax)*t,az+(bz-az)*t,turn,Math.hypot(bx-ax,bz-az)/count,depth]
  })
export const coves:readonly {name:string,sheds:readonly Shed[]}[]=[
  {name:'Pou des Lleó',sheds:[
    [17235.5,-12759,Math.PI,5.2,8],[17252,-12774,west,5.5,8],[17252,-12768,west,5.5,8],
    [17267,-12785.5,-2.7,5,6],[17274,-12787.5,-2.7,5,6],[17281,-12789.5,-2.7,5,6],[17290.5,-12797,west,6,6]]},
  {name:'Porroig',sheds:[
    ...row([-9068,5932],[-9081,5950],5,-2.196,7.5),[-9067,5926,west,4.5,7],[-9067,5930.5,west,4.5,7],
    [-9089,5953.6,-2.7,4.8,6],[-9084.5,5951.4,-2.7,4.8,6],[-9060.5,5905.5,west,4.6,5],[-9060.5,5910.4,west,4.6,5],
    [-9178,5970.5,-2.7,5,5],[-9172.5,5967.5,-2.75,5.5,5.5],[-9161.5,5966.5,-2.85,6,4.5],[-9195.5,5977,3.05,7.5,5.5]]},
  // The horseshoe of sa Caleta, thirty sheds around one small harbour.
  {name:'Sa Caleta',sheds:[
    ...row([-6518,5726.4],[-6495.5,5707.4],6,.70,7.5),...row([-6495,5706],[-6488,5699.5],2,.75,7),
    ...row([-6490,5697.4],[-6474,5697.2],4,.05,7),...row([-6474,5697.2],[-6459,5698.6],3,-.1,7),
    ...row([-6459,5700],[-6446,5713],4,-.785,7),
    ...row([-6521.5,5730],[-6521.5,5749],4,east,6),[-6519.5,5756,1.9,5,7],[-6516,5760.8,2,5,7],
    ...row([-6509,5777],[-6498.9,5789],3,2.27,6),[-6478,5803,1.6,5,7],[-6478,5808.2,1.6,5,7]]}
]

/** What stands on the ground, by its middle, size along its front and across,
 *  turn and height:
 *  house  whitewashed walls, flat roof with its parapet, dark openings
 *  shade  posts under white canvas; `reed` the same under straw; `green` under
 *         turquoise sheets, as at Es Torrent
 *  tin    corrugated roof on pillars of stone, over the water at Cala Mastella
 *  deck   terrace with its edge, where the tables go
 *  sail   triangle of cloth held by three masts */
export type Piece={is:'house'|'shade'|'reed'|'green'|'tin'|'deck'|'sail',x:number,z:number,w:number,d:number,turn:number,h:number}
const piece=(is:Piece['is'],x:number,z:number,w:number,d:number,turn=0,h=is==='house'?3.4:is==='deck'?.35:2.7):Piece=>({is,x,z,w,d,turn,h})
export const venues:readonly {name:string,parts:readonly Piece[]}[]=[
  {name:'Cala Mastella',parts:[
    piece('deck',16154,-11627,13,9,.6),piece('sail',16142,-11623,11,6,-.35,2.6),piece('tin',16154,-11627,12.4,8.4,.6,2.7),
    piece('house',16163,-11633,7,5,.6,3)]},
  {name:'Pou des Lleó',parts:[
    piece('deck',17296,-12779.5,14,14,-.62),piece('shade',17297,-12779,12,12,-.62),piece('house',17142,-12783,9,6,.1),piece('shade',17136.5,-12783,5,6,.1)]},
  {name:'Cala Nova',parts:[piece('house',14806,-9706,17,12,-.15,3.8),piece('deck',14808,-9722,15,13,-.15),piece('shade',14808,-9719,13,7,-.15),piece('house',14800,-9769,10,7,-.3)]},
  {name:'Cala Llenya',parts:[piece('house',15057,-10610,6,4,1.5,2.8),piece('reed',15062.5,-10610,5,5,1.5)]},
  // White terraces on the slope, one over another.
  {name:'Sol d’en Serra',parts:[
    piece('shade',8687.5,-3029,11,9,.2,3),piece('house',8686,-3021,17,8,.2,3.6),piece('house',8687,-3017.6,17,3,.2,2.9),piece('deck',8688,-3012.3,18,5,.24),piece('shade',8688.5,-3013.6,16,3.6,.24),
    piece('deck',8670,-3006,12,3.5,.5),piece('deck',8703,-3014.3,13,3.5,.17)]},
  {name:'Es Jondal',parts:[
    piece('house',-7990,5802,24,13,-.6,4.2),piece('house',-8008,5815.6,10,8,-.6),piece('house',-8001,5833,13,6,.42,3.4),
    piece('shade',-8019,5807,8,8,-.6,3.2),piece('reed',-8016,5832,5,5),piece('reed',-8010,5838,5,5),piece('reed',-8000,5842,5,5,.5),piece('house',-8027,5801,13,7,-.6),
    piece('house',-8130,5743,17,8,-.35),piece('reed',-8128,5751,12,6,-.35),piece('house',-8108,5735,10,7,.45),piece('house',-8087,5745,11,7,-.1)]},
  {name:'Es Xarcu',parts:[piece('house',-8520,5725.5,6.5,4,.4,3),piece('house',-8514.5,5714,6,6,-.5,3),piece('deck',-8512,5722.5,9,8,-.5),piece('reed',-8512,5722.5,8,7,-.5)]},
  {name:'Sa Caleta',parts:[piece('house',-6751,5715,16,8,-.05,3.6),piece('deck',-6757,5727,13,12,-.05),piece('shade',-6757,5725,12,7,-.05)]},
  {name:'Es Torrent',parts:[
    piece('house',-9638.5,4970.5,13,8,-.64),piece('house',-9632.5,4983,9,11,0,3.6),piece('green',-9623.5,4983,8,11,0,3.1),
    piece('reed',-9630,4994,4,4),piece('reed',-9615,4994,3.2,3.2),piece('reed',-9607,5002,3.2,3.2)]}
]
/** Small jetties of stone with clean sides, which OpenStreetMap lacks: the one
 *  of Cala Mastella, that of Pou des Lleó and the basin of Es Canar. */
const quay=(w:number,a:0|1,p:number[]):Work=>({c:'muelle',f:0,w,a,p})
export const quays:readonly Work[]=[
  quay(3.2,0,[16134.4,-11605.4,16157,-11592.5]),quay(2,0,[17240.3,-12787,17258,-12785.6]),
  quay(3,0,[14577.5,-8949.5,14600,-8941.3]),quay(2.5,0,[14566,-8938,14570.6,-8943.2]),
  quay(2.4,1,[14545.5,-8937,14555.5,-8947.5,14566,-8937.5,14559,-8930,14545.5,-8937])]
/** Beaches without boulders on the photograph. */
export const sands:readonly (readonly [number,number,number])[]=[
  [-9622,5010,45],[-8100,5800,130],[-8000,5845,45],[9520,-3660,110],[15100,-10640,90],[14830,-9760,75],[15890,-14830,90],[14530,-9050,110],[13110,-8150,60],[12320,-8080,60],[8690,-3000,70],[16147,-11627,15]]
const boat=([x,z,turn,size]:readonly [number,number,number,number],n:number):Moored=>({x,z,dx:Math.cos(turn),dz:-Math.sin(turn),size,tone:n*7+3,sail:false})
/** Small craft where the photograph has them: the basin of Es Canar full of
 *  llaüts, and the two of the fisherman of Cala Mastella. */
export const llauts:readonly Moored[]=([
  ...[[1310,536],[1322,549],[1340,559],[1358,570],[1376,575],[1394,579],[1412,584],[1430,589],[1448,593],[1466,598],[1484,602]].map(([u,v])=>[14515+(u-880)/8,-9005+v/8,1.05,4.9] as const),
  ...[[1382,478],[1400,489],[1440,505],[1458,509],[1476,516],[1494,525],[1524,540]].map(([u,v])=>[14514+(u-880)/8,-9001+v/8,1.05,4.2] as const),
  [14560.2,-8949.4,.85,4.7],[14535.6,-8955,.1,4.3],
  [16146.4,-11614.3,.5,5.6],[16142.6,-11606.5,.75,4.8],[17238.3,-12768,1.5,4.9],[17232,-12776,1.2,4.6],
  [-6436,5783,.4,5.2],[-6462,5748,2.1,4.7],[-6476,5762,1.2,4.5],[-9104,5912,.7,4.8],[-9122,5930,1.1,4.6],[-8530,5770,2.2,4.6]
] as const).map(boat)
/** Dry sand where people lie, round the hired beds, which have their own. */
export const beaches:readonly (Beach&{name:string})[]=[
  {name:'Es Figueral',people:52,bathers:16,parasols:14,seed:41,sand:[[15868,-14880],[15884,-14868],[15902,-14832],[15926,-14786],[15918,-14780],[15899,-14818],[15885,-14829],[15868,-14862]]},
  {name:'Cala Llenya',people:58,bathers:16,parasols:16,seed:43,sand:[[15066,-10648],[15130,-10652],[15158,-10680],[15161,-10674],[15132,-10640],[15086,-10610],[15072,-10622],[15064,-10618]]},
  {name:'Cala Nova',people:44,bathers:12,parasols:12,seed:47,sand:[[14837,-9800],[14848,-9800],[14843,-9762],[14851,-9724],[14836,-9712],[14824,-9735],[14822,-9758],[14836,-9762]]},
  {name:'Es Canar',people:42,bathers:12,parasols:12,seed:53,sand:[[14513,-9052],[14511,-9018],[14517,-8987],[14524,-8987],[14521,-9020],[14528,-9056],[14556,-9094],[14546,-9098]]},
  {name:'Cala Mastella',people:14,bathers:4,parasols:3,seed:59,sand:[[16030,-11635],[16046,-11654],[16054,-11648],[16042,-11632],[16034,-11617],[16027,-11620]]},
  {name:'Cala Pada',people:22,bathers:8,parasols:6,seed:61,sand:[[13088,-8155.5],[13140,-8158.5],[13140,-8152],[13088,-8149]]},
  {name:'Cala Llonga',people:70,bathers:22,parasols:20,seed:67,sand:[[9430,-3706],[9477,-3712],[9477,-3655],[9521,-3655],[9528,-3690],[9532,-3652],[9556,-3612],[9546,-3606],[9521,-3634],[9440,-3634]]},
  {name:'Sol d’en Serra',people:22,bathers:7,parasols:6,seed:71,sand:[[8666,-2992],[8700,-3005],[8735,-3016],[8737,-3012.5],[8700,-3000.5],[8668,-2988.5]]},
  {name:'Es Jondal',people:44,bathers:14,parasols:10,seed:73,sand:[[-8190,5757],[-8116,5794],[-8066,5808],[-8053,5826],[-8031,5842],[-8006,5846],[-8012,5854],[-8040,5842],[-8072,5816],[-8120,5801],[-8192,5766]]},
  {name:'Sa Caleta · es Bol Nou',people:30,bathers:10,parasols:8,seed:79,sand:[[-6875,5763],[-6835,5762],[-6790,5757],[-6745,5754],[-6716,5764],[-6745,5761],[-6790,5764],[-6835,5768],[-6875,5768]]},
  {name:'Es Torrent',people:18,bathers:6,parasols:5,seed:83,sand:[[-9630,5009],[-9592,5006],[-9592,5028],[-9606,5021],[-9630,5013]]}
]
/** Somebody on each jetty: x, z and where they look. */
export const idlers:readonly (readonly [number,number,number])[]=[[16137,-11604,-2.1],[16139.5,-11602.3,-1.2],[17243,-12786.8,-1.6],[14580,-8948.6,2.6],[14582,-8947.6,2.4],[-8027,5858,.6],[-6484,5706,.4],[-6512,5730,1.4],[-9077,5935,-2.2]]
