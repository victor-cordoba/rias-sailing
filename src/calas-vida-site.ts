import type {Beach} from './beach-people.ts'

// Cala Salada, Cala Gració and Cala Codolar as they are on a summer morning:
// plans read on the PNOA aerial photograph of the Instituto Geográfico
// Nacional (CC BY 4.0, scne.es), shapes compared with photographs taken from
// the shore. Metres of the map of Ibiza.
export type P=readonly [x:number,z:number]
const from=(x0:number,z0:number,k:number)=>(...list:P[]):P[]=>list.map(([x,z])=>[x0+k*x,z0+k*z])

const salada=from(-9860,-10200,.25),gracio=from(-10500,-8180,.2),codolar=from(-15960,-3560,.2625),quay=from(-9700,-9935,.0625),villa=from(-9605,-10060,.05)
export const beaches:readonly (Beach&{name:string})[]=[
  {name:'Cala Salada',people:112,bathers:24,parasols:44,seed:11,sand:salada([1066,835],[1106,832],[1108,905],[1090,960],[1092,1050],[1084,1125],[1012,1138],[992,1126],[1026,1080],[1046,1010],[1054,930])},
  {name:'Cala Saladeta',people:62,bathers:16,parasols:22,seed:23,sand:salada([368,142],[362,110],[392,62],[430,32],[480,32],[515,66],[534,112],[524,146],[470,136],[410,134])},
  {name:'Cala Gració',people:66,bathers:18,parasols:10,seed:5,sand:gracio([640,612],[700,664],[780,756],[800,790],[700,786],[688,880],[628,896],[650,830],[668,740],[656,660])},
  // Behind the beds, where the photograph was taken.
  {name:'Cala Gració, al fondo',people:14,parasols:4,seed:8,sand:gracio([850,990],[930,960],[1010,1040],[1000,1100],[930,1060])},
  {name:'Cala Gracioneta',people:30,bathers:7,parasols:8,seed:31,sand:gracio([172,330],[240,256],[292,272],[286,306],[232,356],[214,346])},
  {name:'Cala Codolar',people:22,bathers:7,parasols:5,seed:17,sand:codolar([622,688],[700,706],[752,772],[772,816],[744,870],[734,950],[704,960],[712,880],[708,820],[690,772],[654,728])}
]
/** Places without loose stones or bushes: sand, moles and the track of the house. */
export const swept:readonly P[][]=[...beaches.map(b=>[...b.sand]),gracio([800,690],[960,690],[980,900],[850,1000],[640,940],[690,780]),
  quay([440,520],[440,360],[960,260],[1340,180],[1500,330],[1400,400],[1000,430])]

/** Low stone moles between which the fishermen hauled their boats: root, tip
 *  and width. The tips fell in long ago on most of them. */
export const moles:readonly {a:P,b:P,width:number}[]=([
  [1290,335,1268,170,2.1],[1238,335,1228,190,1.5],[1190,340,1172,205,2],[985,395,968,290,3.4],[900,390,884,245,2.2],[850,396,838,262,2.3],
  [775,412,760,290,2],[712,420,698,318,1.7],[660,428,645,322,1.7],[608,438,592,336,1.8],[550,448,534,345,2],[486,458,470,352,2.1]
] as const).map(([a,b,c,d,width])=>({a:quay([a,b])[0],b:quay([c,d])[0],width}))
/** The apron at their root and the wall behind it. */
export const apron=quay([1330,322],[1190,338],[985,388],[900,384],[690,415],[470,452],[475,486],[690,450],[910,414],[1000,420],[1130,374],[1330,388])
export const terrace=quay([470,486],[690,452],[910,416],[1000,422],[1130,376],[1330,392],[1440,362])
/** Heap of stones that shelters them. */
export const spur={a:quay([1092,345])[0],b:quay([1040,165])[0],width:6.4}

/** The pink house: closed plans with the height of their roof over the sand. */
export const pink={
  south:villa([350,982],[376,1119],[642,1106],[668,938],[392,892]),
  middle:villa([392,896],[660,942],[692,704],[490,612]),
  porch:villa([415,900],[565,922],[590,772],[440,752]),
  tower:villa([610,428],[713,444],[706,566],[606,546]),
  deck:villa([450,345],[530,275],[820,330],[925,410],[880,570],[750,662],[490,610],[436,590]),
  pool:villa([548,292],[816,352],[804,424],[544,352]),
  garden:villa([378,1120],[680,1106],[686,1306],[448,1284])
}
/** Mouths of the caves of Cala Codolar: a point of the cliff at the water,
 *  where it looks, and width and height. */
export const caves:readonly {x:number,z:number,turn:number,width:number,height:number}[]=[
  {x:-15883,z:-3366,turn:.25,width:17,height:14},{x:-15856,z:-3374,turn:.2,width:10,height:6.5},{x:-15905,z:-3376,turn:.5,width:6,height:4}
]
/** Boats: kind, bow (as in `area.moor`), length and tone; `dry` on the sand. */
export const boats:readonly {kind:'lancha-rapida'|'semirrigida'|'lancha-consola'|'bote'|'chalana'|'velero',x:number,z:number,turn:number,length:number,tone:number,dry?:boolean}[]=[
  {kind:'lancha-rapida',x:-9634,z:-9944,turn:.75,length:8.8,tone:4},{kind:'semirrigida',x:-9616,z:-9982,turn:3.7,length:6,tone:1},
  {kind:'bote',x:-9655,z:-9962,turn:1.2,length:4.6,tone:3},{kind:'velero',x:-9742,z:-10010,turn:.9,length:11.4,tone:2},
  {kind:'lancha-consola',x:-9617.5,z:-9923.5,turn:1.45,length:5.4,tone:2,dry:true},
  {kind:'semirrigida',x:-15845,z:-3268,turn:1.3,length:5.2,tone:3},{kind:'bote',x:-15826,z:-3322,turn:.4,length:4.4,tone:1},
  {kind:'bote',x:-10391,z:-8061,turn:.1,length:4.5,tone:2},{kind:'lancha-consola',x:-10440,z:-8040,turn:1.5,length:5.2,tone:5}
]
/** Yellow buoys of the line for swimmers. */
export const buoys:readonly P[]=[[-9648,-9990],[-9652,-10012],[-9640,-9968],[-15822,-3300],[-15830,-3318],[-15816,-3282],[-15838,-3332],[-10412,-8040],[-10410,-8022],[-10408,-8058]]
/** Huts and walls on both sides of Cala Gració. */
export const huts:readonly {x:number,z:number,turn:number,width:number,depth:number,height:number,red:boolean}[]=[
  {x:-10377,z:-7991,turn:-.25,width:6.4,depth:4,height:2.7,red:true},{x:-10359.5,z:-7986.3,turn:-.28,width:5.5,depth:3,height:2.5,red:false},{x:-10375.6,z:-8063,turn:.25,width:4,depth:3.6,height:2.6,red:true}]
export const walls:readonly P[][]=[gracio([214,868],[330,908],[498,946],[596,972],[752,1004]),gracio([214,868],[150,1146])]
/** Agaves: by the pink house and at the back of Cala Gració. */
export const agaves:readonly P[]=[...villa([250,620],[300,700],[330,640],[395,690],[190,560],[420,1180],[480,1200],[560,1170],[500,1240],[600,1220]),
  [-10331.4,-8024.3],[-10333,-8026.2],...gracio([870,742],[884,760],[892,778],[862,728],[904,800],[846,712])]
