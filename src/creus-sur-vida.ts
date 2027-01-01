import type {Beach,People} from './beach-people.ts'

// Who is on the sand between Empúries and L'Estartit on a summer morning:
// plans read on the orthophoto of the ICGC (CC BY 4.0). Metres of the map of
// Creus; each list, in steps of `k` metres from a corner.
type P=readonly [x:number,z:number]
const from=(x0:number,z0:number,k:number)=>(...list:P[]):P[]=>list.map(([x,z])=>[x0+k*x,z0+k*z])
const riuet=from(-13900,15420,.7692),marti=from(-13750,16100,.6154),escala=from(-12520,17480,.4),montgo=from(-9760,19640,.5077),estartit=from(-7600,25780,1.2308)
export const beaches:readonly (Beach&{name:string})[]=[
  {name:'Platja del Riuet',people:26,bathers:6,parasols:9,seed:3,sand:riuet([20,100],[70,60],[82,150],[110,280],[95,290],[60,190])},
  {name:'Platja del Riuet, junto al espigón',people:44,bathers:12,parasols:18,seed:41,sand:[[-13745,15955],[-13640,15955],[-13640,16035],[-13700,16040]]},
  {name:"Platja d'Empúries",people:96,bathers:22,parasols:22,seed:7,sand:marti([125,60],[175,45],[185,140],[205,250],[230,380],[265,500],[310,590],[380,630],[290,625],[240,560],[200,480],[165,350],[150,240],[120,150])},
  {name:"Platja de l'Escala",people:58,bathers:12,parasols:16,seed:13,sand:escala([5,345],[90,330],[190,310],[188,380],[120,405],[60,400],[15,370])},
  {name:"Port d'en Perris",people:9,parasols:2,seed:19,sand:escala([480,375],[560,368],[550,420],[500,420])},
  {name:'Cala Montgó',people:120,bathers:28,parasols:40,seed:29,sand:montgo([340,30],[520,10],[540,45],[470,110],[420,200],[395,300],[340,310],[320,220],[300,130])},
  {name:"Platja Gran de l'Estartit",people:84,bathers:16,parasols:24,seed:37,sand:estartit([600,60],[620,110],[540,190],[480,260],[430,350],[400,430],[375,420],[410,300],[480,200])}
]
export function southBeaches(people:People){for(const b of beaches)people.beach(b)}
