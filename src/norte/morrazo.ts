import {armour,pontoon,quays,yards,type Ground,type Plan,type Yards} from './pontevedra-obra.ts'
import {hall,wide} from './sanxenxo-kit.ts'
import {walkway} from '../pontoon.ts'
import type {Craft,Role} from '../moored-fleet.ts'
import type {Area,Zone} from './zone.ts'

// Small harbours next to the beaches that were only relief: Moaña and the
// Praia do Con, Bueu, Beluso and Punta Lagoa. Pontoons from OpenStreetMap
// (© its contributors, ODbL); quays, buildings and boats alongside measured
// on the 2023 orthophoto of the Xunta (© Instituto de Estudos do Territorio.
// Xunta de Galicia). Which boat lies in each berth is scenery.
// Metres from 42.244 N, 8.728 W. Quays are walked with the land on the right.
type Row={a:readonly [number,number],b:readonly [number,number],size:number,gap:number,sides?:readonly number[],sail?:number,fill?:number}
type Alongside=readonly [role:Role|Craft,x:number,z:number,heading:number,length:number]
type Port={quays:readonly {plan:Plan,depth:number,top?:number}[],armour?:readonly Plan[],rows:readonly Row[],
  /** Floating walkways without berths: from, to, width. */
  bare?:readonly (readonly [readonly [number,number],readonly [number,number],number])[],boats?:readonly Alongside[],
  /** Round head of a mole: centre, radius and top. */
  head?:readonly [x:number,z:number,radius:number,top:number],
  /** Sheds: centre, angle, width, depth, ground, eaves, walls, roof. */
  halls?:readonly (readonly [x:number,z:number,angle:number,w:number,d:number,y:number,eaves:number,wall:number,roof:number])[]}

const east=Math.PI/2
export const ports:Readonly<Record<string,Port>>={
  'Moaña':{
    quays:[{plan:[[-652,-3513],[-581,-3453]],depth:28},{plan:[[-592,-3454],[-560,-3454]],depth:31},
      {plan:[[-668,-3568],[-632,-3559],[-641,-3530]],depth:12}],
    rows:[
      {a:[-537,-3508],b:[-456,-3757],size:10,gap:3.9,sides:[-1],sail:.3},{a:[-574,-3534],b:[-503.5,-3754],size:9,gap:3.5,sail:.25},
      {a:[-604,-3553],b:[-537,-3763],size:8.5,gap:3.3},{a:[-633,-3565],b:[-567.5,-3772],size:7,gap:3}
    ],
    halls:[[-646,-3552,.27,22,19,2.3,4.6,0xe9e9e3,0xdfe0da]],
    bare:[[[-632,-3562],[-604,-3553],2.4],[[-604,-3553],[-537,-3508],2.8],[[-621,-3509],[-596,-3492],4]],
    boats:[['catamaran-pasaje',-609,-3493,2.15,24],['pesca',-568,-3458,east,22]]
  },
  'Praia do Con':{
    quays:[{plan:[[-946,-3006],[-898.5,-2992],[-864,-2982],[-774,-3022]],depth:7,top:2.5}],
    armour:[[[-776,-3013],[-866,-2972],[-921,-2989]]],
    rows:[{a:[-899,-2993],b:[-886.5,-3035],size:5.5,gap:3},{a:[-886.5,-3035],b:[-810,-3070],size:9.5,gap:7,sail:.1,fill:.8}],
    bare:[[[-814.5,-3082],[-804,-3056],2],[[-766.5,-3016],[-638,-3073],5]],
    boats:[['bateeiro',-812,-3016,1.15,17],['bateeiro',-815,-3009,1.15,16],['bateeiro',-851,-2998,1.15,17],['bateeiro',-853,-3004,1.15,15],['bateeiro',-787,-3022,1.2,18]]
  },
  Bueu:{
    quays:[{plan:[[-4560,-9541],[-4686,-9500]],depth:11,top:3.05},{plan:[[-4686,-9499],[-4881,-9446]],depth:20,top:3.05},{plan:[[-4881,-9450],[-4843,-9339]],depth:18,top:3.05},
      {plan:[[-4845,-9340],[-4797,-9323],[-4791,-9279],[-4785,-9270]],depth:16,top:3.05},{plan:[[-4786,-9270],[-4644,-9300]],depth:24,top:3.05},
      {plan:[[-4640,-9304],[-4663,-9419]],depth:32,top:3.05},{plan:[[-4663,-9419],[-4602,-9431]],depth:30,top:3.05},{plan:[[-4602,-9431],[-4566,-9296]],depth:32,top:3.05}],
    armour:[[[-4900,-9470],[-4671,-9529],[-4561,-9554]]],
    rows:[
      {a:[-4766,-9274],b:[-4787,-9364],size:7,gap:3.2},{a:[-4744.5,-9279.5],b:[-4768,-9382],size:7.5,gap:3.2},
      {a:[-4721,-9285],b:[-4743,-9388],size:7.5,gap:3.2},{a:[-4678.5,-9294],b:[-4706,-9413],size:9,gap:3.6,sail:.3},
      {a:[-4666.5,-9489],b:[-4568.5,-9518],size:9.5,gap:3.8,sail:.4}
    ],
    bare:[[[-4721,-9409.5],[-4690.5,-9416],2],[[-4750.5,-9386.5],[-4735,-9389.5],2],[[-4664,-9479],[-4660,-9502],2],[[-4571,-9524],[-4565,-9506],2]],
    halls:[[-4630,-9378,.197,27,62,3.1,7,0xd9dbd6,0x9db4c6],[-4584,-9309,.24,15,38,3.1,4.5,0xe4e1d8,0xb9bcb8]],
    boats:[['pesca',-4845,-9450,1.3,16],['bateeiro',-4817,-9456,1.3,19],['bateeiro',-4815,-9449,1.3,18],['pesca',-4787,-9463,1.25,17],
      ['bateeiro',-4758,-9472,1.3,17],['bateeiro',-4757,-9465,1.3,17],['bateeiro',-4755,-9457,1.3,18],
      ['pesca',-4864,-9421,-.35,16],['bateeiro',-4855,-9391,-.1,17],['bateeiro',-4848,-9393,-.1,17],['pesca',-4841,-9391,-.1,16]]
  },
  Beluso:{
    quays:[{plan:[[-5794,-9966],[-5798,-10018]],depth:15},{plan:[[-5785,-10009],[-5871,-10066]],depth:15},{plan:[[-5871,-10066],[-5915,-10003]],depth:24},
      {plan:[[-5915,-10003],[-5904,-9991],[-5930,-9953]],depth:22},{plan:[[-5930,-9953],[-5870,-9921.5]],depth:6,top:2.3}],
    head:[-5792.5,-9957,18,2.8],
    armour:[[[-5901,-10109],[-5784,-10030],[-5776,-9972],[-5775,-9953]]],
    rows:[
      {a:[-5866,-10059],b:[-5905,-10003],size:8,gap:3.6,sides:[-1]},{a:[-5841,-10043],b:[-5874,-9998],size:8,gap:3.1},
      {a:[-5803,-10019],b:[-5846,-9957],size:9.5,gap:3.8,sail:.3},{a:[-5922,-9949],b:[-5890,-9993],size:8,gap:3.6,sides:[1]},
      {a:[-5870,-9921.5],b:[-5829,-9896],size:7,gap:4,sides:[-1,1],fill:.7}
    ]
  },
  'Punta Lagoa':{
    quays:[{plan:[[1695,-1332],[1656,-1600]],depth:11.5,top:3.2},{plan:[[1712,-1336],[1719,-1397]],depth:42,top:4.05},{plan:[[1719,-1397],[1771,-1405]],depth:48,top:4.05},{plan:[[1771,-1405],[1848,-1250]],depth:34,top:4.05}],
    rows:[
      {a:[1670,-1573],b:[1882,-1607],size:10.5,gap:4,sail:.5},{a:[1676,-1528],b:[1889,-1562],size:11.5,gap:4.4,sail:.5},
      {a:[1686,-1474],b:[1850,-1500],size:15,gap:6.2,sail:.5},{a:[1771,-1405],b:[1847,-1418],size:12,gap:5,sail:.5},
      {a:[1793,-1361],b:[1851,-1370],size:7.5,gap:3.1},{a:[1804,-1334],b:[1839,-1339],size:6.5,gap:3},{a:[1816,-1313],b:[1839,-1316.5],size:6,gap:3}
    ],
    bare:[[[1671,-1606],[1886,-1642],4.5]]
  }
}

function build(area:Yards,height:Ground,p:Port){
  p.quays.forEach((q,i)=>quays(area,q.plan,q.depth,(q.top??2.75)+.012*i,i))
  if(p.head){
    const [x,z,r,top]=p.head
    for(let i=0;i<4;i++)area(x,z,i*Math.PI/4).quay(0,0,2*r*Math.tan(Math.PI/8),2*r,top+.01*i)
  }
  for(const [x,z,angle,w,d,y,eaves,wall,roof] of p.halls??[])hall(wide(area as unknown as Area),x,z,angle,w,d,y,eaves,wall,roof,0x8fa3a8)
  p.armour?.forEach(plan=>armour(area,plan,2.5,2))
  for(const r of p.rows)pontoon(area,height,r.a,r.b,r)
  for(const [a,b,width] of p.bare??[]){
    const yard=area(a[0],a[1],Math.atan2(a[1]-b[1],b[0]-a[0]),true),long=Math.hypot(b[0]-a[0],b[1]-a[1])
    yard.solid(long/2,0,long,width)
    walkway(yard,long/2,0,long,width,{concrete:width>3,bare:true})
  }
  p.boats?.forEach(([role,x,z,heading,length],i)=>{
    const boat=area(x,z,-heading,true)
    boat.solid(0,0,length*.32,length)
    boat.moor(role,length,i*3+Math.abs(Math.round(x)))
  })
}

const zone=(name:string,x:number,z:number,reach:number,works:NonNullable<Zone['works']>):Zone=>
  ({name,x,z,reach,starts:[],beacons:[],landmarks:[],patches:[],pads:[],works})
// If the sheet failed to load there is no height here: take it as sea.
const dry=(height:Ground):Ground=>(x,z)=>height(x,z)||0

export const morrazo:readonly Zone[]=[
  zone('Moaña y O Con',-650,-3400,4500,(area,height)=>{
    for(const n of ['Moaña','Praia do Con'])build(yards(area),dry(height),ports[n])
  }),
  zone('Bueu e Beluso',-5200,-9700,4500,(area,height)=>{
    for(const n of ['Bueu','Beluso'])build(yards(area),dry(height),ports[n])
  }),
  zone('Punta Lagoa',1760,-1480,4200,(area,height)=>build(yards(area),dry(height),ports['Punta Lagoa']))
]
