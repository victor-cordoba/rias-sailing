import {noise} from '../noise.ts'

// Outlines of the harbours of Cambados, Vilanova and the Illa de Arousa, read
// on the 2023 orthophoto and the 2 m relief of the Xunta (© Instituto de
// Estudos do Territorio. Xunta de Galicia). Line of the bridge and of the
// pontoons checked with © OpenStreetMap contributors, ODbL. Local metres.
// Heights of the small works, colours and the boats are scenery.
export type P=readonly [x:number,z:number]

/** A breakwater along its axis. `rocks` are the sides with armour stone,
 *  walking from the first point: left, right. */
export type Mole={line:readonly P[],width:number,top:number,rocks:readonly [boolean,boolean],wall?:-1|1,round?:number}
/** A quay face, walked with the water on the left. `depth` goes inland. */
export type Wharf={line:readonly P[],depth:number,top:number}
/** A pier standing in the water, along its axis. */
export type Pier={a:P,b:P,width:number,top:number}
export type Craft='lancha'|'velero'|'marisqueo'|'bateeiro'
export type Pontoon={a:P,b:P,width?:number,boats?:Craft,size?:number,gap?:number,
  /** Sides with boats, walking from a to b: -1 left, 1 right. */
  sides?:readonly (-1|1)[],full?:number,skip?:number}

export const moles:Mole[]=[
  // Cambados, fishing harbour of Tragove.
  {line:[[-8289,-30503],[-8157,-30299]],width:9,top:4.1,rocks:[false,true],wall:1,round:6},
  {line:[[-7658,-30523],[-7998,-30305],[-8013,-30284],[-8030,-30209],[-8084,-30173]],width:8.6,top:4.2,rocks:[true,false],wall:-1,round:5},
  // Cambados, marina of San Tomé and the old mole before it.
  {line:[[-7499,-29470],[-7537,-29602],[-7592,-29765],[-7568,-29850]],width:10,top:3.3,rocks:[true,false],wall:-1},
  {line:[[-7545,-30135],[-7549,-30058],[-7579,-30005]],width:8,top:3.3,rocks:[false,true],round:3.5},
  {line:[[-7549,-30056],[-7480,-30047],[-7346,-30032]],width:9,top:3.3,rocks:[false,false]},
  // Vilanova.
  {line:[[-8498,-35841],[-8620,-35868],[-8732,-35892]],width:10,top:3.6,rocks:[true,true],round:10},
  {line:[[-8716,-35822],[-8740,-35814],[-8769,-35778],[-8789,-35690],[-8816,-35585],[-8827,-35532],[-8818,-35493],[-8809,-35467]],width:12,top:3.7,rocks:[false,true],wall:1,round:8},
  {line:[[-8702,-35194],[-8893,-35402]],width:13,top:3.4,rocks:[true,true],round:7},
  // O Xufre, Illa de Arousa.
  {line:[[-11100,-36066],[-11131,-36106],[-11296,-36163]],width:9.5,top:3.9,rocks:[false,true],wall:1,round:5}
]
/** Round head of the mole of San Tomé. */
export const heads=[{x:-7559,z:-29861,r:13,top:3.3}]

export const wharves:Wharf[]=[
  // Tragove: long fish quay, shipyard side and the corner of the mole.
  {line:[[-7833,-30774],[-8272,-30512]],depth:20,top:3.9},
  {line:[[-7727,-30637],[-7812,-30768],[-7833,-30774]],depth:18,top:3.6},
  {line:[[-7662,-30523],[-7697,-30593],[-7727,-30637]],depth:18,top:3.6},
  // San Tomé: esplanade and sea wall of the town.
  {line:[[-7307,-29612],[-7313,-29706],[-7345,-29766],[-7343,-29800],[-7301,-29857]],depth:13,top:3.3},
  {line:[[-7340,-29951],[-7353,-29980],[-7350,-30067]],depth:16,top:3.4},
  // Vilanova: marina, auction quay and the inner fishing basin.
  {line:[[-8526,-35661],[-8626,-35688],[-8768,-35725]],depth:18,top:3.6},
  {line:[[-8502,-35838],[-8506,-35790],[-8526,-35661]],depth:14,top:3.4},
  {line:[[-8784,-35585],[-8775,-35632],[-8692,-35613],[-8708,-35545],[-8716,-35499],[-8620,-35475],[-8606,-35500],[-8620,-35540],[-8600,-35587],[-8591,-35617],[-8442,-35584],[-8425,-35561],[-8440,-35471],[-8479,-35488],[-8500,-35432],[-8518,-35405],[-8532,-35379],[-8460,-35350],[-8372,-35350]],depth:16,top:3.5},
  // O Xufre: shipyard platform, and the dock between it and the long quay.
  {line:[[-11083,-35858],[-11166,-35890],[-11143,-35981],[-11114,-36057]],depth:20,top:3.5},
  {line:[[-11464,-35633],[-11321,-35695]],depth:16,top:3.4}
]
export const piers:Pier[]=[
  // Tragove: fish pier, two fingers and the quay of the shipyard.
  {a:[-8064,-30641],b:[-8037,-30590],width:25,top:3.7},
  {a:[-7779,-30733],b:[-7835,-30701],width:8,top:3.4},
  {a:[-7750,-30683],b:[-7803,-30650],width:8,top:3.4},
  {a:[-7722,-30640],b:[-7779,-30609],width:14,top:3.5},
  // Vilanova: two piers of the inner basin.
  {a:[-8500,-35429],b:[-8570,-35444],width:12,top:3.3},
  {a:[-8521,-35401],b:[-8573,-35417],width:4,top:3},
  // The apron of its fish market, a hand below the quays around it.
  {a:[-8646,-35600],b:[-8667,-35490],width:84,top:3.42},
  {a:[-8571,-35668],b:[-8575,-35696],width:5,top:3},
  // O Xufre: the long quay, and three short ones.
  {a:[-11482,-35621],b:[-11537,-35783],width:41,top:3.5},
  {a:[-11431,-35650],b:[-11445,-35691],width:10,top:3},
  {a:[-11390,-35668],b:[-11403,-35705],width:10,top:3},
  {a:[-11348,-35684],b:[-11371,-35738],width:10,top:3},
  // O Campo, Peirao de Pau and O Nabal.
  {a:[-11905,-35525],b:[-11924,-35470],width:17,top:3.2},
  {a:[-12031,-35520],b:[-12026,-35464],width:6,top:2.7},
  {a:[-11878,-35688],b:[-11859,-35721],width:10,top:3.1},
  {a:[-11859,-35719],b:[-11870,-35751],width:9,top:3.1}
]
/** Footbridges: a slender deck on posts. */
export const walks:{a:P,b:P,width:number,top:number}[]=[
  {a:[-8460,-35352],b:[-8517,-35200],width:3,top:4.2},
  {a:[-7347,-29950],b:[-7390,-29907],width:5,top:3.4},
  {a:[-7434,-29771],b:[-7446,-29716],width:2,top:1.3}
]

export const pontoons:Pontoon[]=[
  // Cambados, working boats behind the west mole. The east ones are empty.
  {a:[-8265,-30512],b:[-8131,-30319],boats:'marisqueo',size:6.4,gap:3.3,full:.93},
  {a:[-8237,-30466],b:[-8181,-30502]},
  {a:[-8182,-30504],b:[-8120,-30406],boats:'bateeiro',size:10,gap:5,full:.95},
  {a:[-7961,-30420],b:[-7923,-30360]},
  {a:[-7956,-30411],b:[-7894,-30448]},
  {a:[-7944,-30392],b:[-7879,-30427]},
  {a:[-8062,-30342],b:[-8023,-30312],width:5},
  // San Tomé.
  {a:[-7392,-29703],b:[-7494,-29725],boats:'lancha',size:7,gap:3.4,full:.85},
  {a:[-7446,-29716],b:[-7454,-29680]},
  {a:[-7400,-29668],b:[-7466,-29682],boats:'lancha',size:6.4,gap:3.2,full:.8},
  {a:[-7512,-29763],b:[-7566,-29745],boats:'lancha',size:7.5,gap:3.8,full:.85},
  {a:[-7559,-29745],b:[-7532,-29669],boats:'marisqueo',size:6.4,gap:3.3,full:.9,skip:10},
  // Vilanova: marina.
  {a:[-8747,-35738],b:[-8741,-35779],boats:'velero',size:10,gap:4.4,sides:[1],full:.8},
  {a:[-8714,-35722],b:[-8703,-35776],boats:'velero',size:11,gap:4.5,full:.85},
  {a:[-8682,-35704],b:[-8657,-35810],boats:'velero',size:9.5,gap:4.1,full:.85},
  {a:[-8649,-35696],b:[-8621,-35825],boats:'velero',size:8.4,gap:3.6,full:.9},
  {a:[-8625,-35689],b:[-8593,-35817],boats:'lancha',size:7.2,gap:3.1,full:.95},
  // Vilanova: inshore fleet.
  {a:[-8612,-35558],b:[-8498,-35535],boats:'bateeiro',size:13,gap:5.6,full:.9,skip:8},
  {a:[-8450,-35563],b:[-8467,-35487],boats:'marisqueo',size:6.2,gap:3.1,full:.95},
  // O Xufre: mussel boats, and the small craft nearer the town.
  {a:[-11191,-35903],b:[-11122,-36060],width:3},
  {a:[-11191,-35903],b:[-11372,-35979],boats:'bateeiro',size:12.5,gap:5.7,full:.93,skip:6},
  {a:[-11160,-35973],b:[-11312,-36037],boats:'bateeiro',size:11.5,gap:5.4,full:.9,skip:6},
  {a:[-11132,-36037],b:[-11280,-36099],boats:'bateeiro',size:10.5,gap:5,full:.85,skip:6},
  {a:[-11321,-35697],b:[-11383,-35857]},
  {a:[-11383,-35857],b:[-11315,-35881],boats:'marisqueo',size:6.4,gap:3.4,sides:[1],full:.7},
  {a:[-11374,-35829],b:[-11281,-35865],boats:'marisqueo',size:6,gap:3.1,full:.95},
  {a:[-11365,-35809],b:[-11253,-35851],boats:'marisqueo',size:6,gap:3.1,full:.95},
  {a:[-11356,-35787],b:[-11224,-35837],boats:'marisqueo',size:6,gap:3.1,full:.95},
  {a:[-11280,-36146],b:[-11500,-35929],width:5}
]
/** Rows of boats with the bow against a quay: face walked with the water on
 *  the left, size and spacing. */
export const rows:{a:P,b:P,boats:Craft,size:number,gap:number,along?:boolean,full?:number}[]=[
  {a:[-7975,-30690],b:[-8245,-30529],boats:'bateeiro',size:13,gap:17,along:true,full:.7},
  {a:[-8586,-35616],b:[-8466,-35589],boats:'bateeiro',size:11,gap:5,full:.88},
  {a:[-8504,-35437],b:[-8568,-35451],boats:'bateeiro',size:14,gap:6.4,full:1},
  {a:[-8426,-35558],b:[-8439,-35482],boats:'marisqueo',size:6,gap:3.3,full:.85},
  {a:[-11507,-35635],b:[-11557,-35775],boats:'marisqueo',size:8,gap:13,along:true,full:.55},
  {a:[-7549,-29606],b:[-7541,-29575],boats:'marisqueo',size:6,gap:7.5,along:true,full:.8}
]
/** Boats at their buoys: centre, half axes, how many and the heading. */
export const moorings:{x:number,z:number,rx:number,rz:number,n:number,turn:number}[]=[
  {x:-11600,z:-35640,rx:95,rz:70,n:34,turn:.55},
  {x:-11690,z:-35760,rx:70,rz:80,n:13,turn:.5},
  {x:-11150,z:-35832,rx:55,rz:22,n:9,turn:.7},
  {x:-11985,z:-35405,rx:55,rz:55,n:17,turn:1},
  {x:-11900,z:-35845,rx:95,rz:60,n:17,turn:.6},
  {x:-7490,z:-30080,rx:45,rz:12,n:5,turn:.9},
  {x:-7700,z:-30430,rx:45,rz:20,n:4,turn:.9},
  {x:-8690,z:-35335,rx:60,rz:45,n:8,turn:.7}
]

/** Sheds: centre, heading of the ridge, length, span and eaves. */
export const sheds:{x:number,z:number,angle:number,length:number,span:number,eaves:number,wall:number,roof:number}[]=[
  // Tragove: net stores by the fish quay, long store of the esplanade.
  {x:-7985,z:-30744,angle:-1.03,length:44,span:22,eaves:6.5,wall:0xdbd5c6,roof:0xa3927a},
  {x:-7862,z:-30841,angle:.52,length:104,span:17,eaves:7,wall:0xe6e3da,roof:0xc4c9c9},
  {x:-8110,z:-30632,angle:-1.03,length:30,span:12,eaves:5,wall:0xe6e3da,roof:0x7d9db3},
  {x:-7692,z:-30621,angle:.55,length:22,span:9,eaves:5.5,wall:0xcfc8b8,roof:0xa0543f},
  // Vilanova: fish market on the central mole.
  {x:-8624,z:-35592,angle:-.13,length:54,span:20,eaves:7,wall:0xf0eee7,roof:0xe3e6e4},
  {x:-8584,z:-35645,angle:-.13,length:22,span:10,eaves:4,wall:0xf0eee7,roof:0xdfe2e0},
  // O Xufre: market on the head of the quay, stores along it, shipyard halls.
  {x:-11517,z:-35766,angle:.33,length:27,span:13,eaves:5,wall:0xe9e8e0,roof:0x3b9a9c},
  {x:-11488,z:-35690,angle:.33,length:31,span:9,eaves:4.2,wall:0xe6dfd0,roof:0xa9573f},
  {x:-11474,z:-35653,angle:.33,length:40,span:10,eaves:4.6,wall:0xefede5,roof:0xdfe2e1},
  {x:-11388,z:-35626,angle:-1.22,length:58,span:20,eaves:7,wall:0xefede5,roof:0xdde0df},
  {x:-11077,z:-35985,angle:-1.18,length:42,span:27,eaves:9,wall:0xe8ebea,roof:0xe2e6e6},
  {x:-11134,z:-35906,angle:-1.18,length:30,span:22,eaves:11,wall:0xe8ebea,roof:0xe6e9e8}
]

// Axis of the road bridge, from Vilanova to the island.
const road:readonly P[]=[
  [-8625.7,-33902.6],[-8665,-33879.9],[-8726.6,-33846.6],[-8786.2,-33817.6],[-8830.3,-33797.1],[-8901,-33766.5],
  [-8961,-33741.6],[-9037.1,-33713.4],[-9122.9,-33684.9],[-9202.2,-33661.6],[-9278.3,-33642.3],[-9355,-33624],
  [-9437.7,-33608.6],[-9518.5,-33596.3],[-9613.2,-33585.5],[-9683.4,-33579.1],[-9763.5,-33575],[-9837.1,-33573.5],
  [-9908.9,-33573.5],[-9998.8,-33576.5],[-10088,-33582.9],[-10169,-33591.6],[-10255.6,-33603.7],[-10338,-33618],
  [-10413.1,-33633.6],[-10483.7,-33651.1],[-10557.3,-33671.8]
]
const marks=road.reduce<number[]>((s,p,i)=>[...s,i?s[i-1]+Math.hypot(p[0]-road[i-1][0],p[1]-road[i-1][1]):0],[])
/** 38 spans of 50 m and one of 40 m at each end, in concrete; a box girder
 *  2.3 m deep with a deck of 13 m, and piers 1.8 m thick (Structurae). */
export const bridge={length:marks[marks.length-1],first:50,span:50,depth:2.3,deck:13}
/** Road level. Both ends come from the relief (7.8 and 7 m). The flight of
 *  2009-2010 finds the deck over 10 m between 350 and 1190 m: the crown at
 *  11.1 m is the smooth line through that, not a surveyed headroom. */
export function roadLevel(s:number){
  const t=Math.min(1,Math.abs(s<650?(s-650)/650:(s-650)/(bridge.length-650))),end=s<650?7.8:7
  return 11.1-(11.1-end)*t**1.5
}
export function onRoad(s:number){
  let i=1
  while(i<marks.length-1&&marks[i]<s)i++
  const t=(s-marks[i-1])/(marks[i]-marks[i-1]),a=road[i-1],b=road[i]
  return {x:a[0]+t*(b[0]-a[0]),z:a[1]+t*(b[1]-a[1])}
}
export const bridgePiers=Array.from({length:39},(_,i)=>bridge.first+i*bridge.span)
export const headroom=(s:number)=>roadLevel(s)-.25-bridge.depth

/** Lighthouse of Punta Cabalo and the ruined tower of San Sadurniño. */
export const cabalo={x:-12842,z:-36517,angle:.12}
export const sadurnino={x:-7703,z:-29324,angle:.35}
/** Church of San Bieito, on the square of Fefiñáns. */
export const fefinans={x:-7047,z:-30639}

/** Rectangles of stone, as strips: what the relief file leaves as sea. */
export function strips(){
  const list:{a:P,b:P,left:number,right:number,whole:boolean}[]=[]
  const each=(line:readonly P[],left:number,right:number,whole=false)=>{
    for(let i=1;i<line.length;i++)list.push({a:line[i-1],b:line[i],left,right,whole})
  }
  for(const m of moles)each(m.line,m.width/2+(m.rocks[0]?13:4),m.width/2+(m.rocks[1]?13:4),true)
  for(const w of wharves)each(w.line,6,w.depth-4)
  for(const p of piers)each([p.a,p.b],p.width/2+4,p.width/2+4)
  for(const h of heads)list.push({a:[h.x-h.r,h.z],b:[h.x+h.r,h.z],left:h.r+7,right:h.r+7,whole:true})
  return list
}

/** Fixed positions: each boat is also a contact. */
export function moored(){
  return moorings.flatMap((m,k)=>Array.from({length:m.n},(_,i)=>{
    // Golden angle inside the ellipse, loosened a little.
    const r=Math.sqrt((i+.5)/m.n),a=i*2.39996+k
    const s=noise(i*3.7+k*11,2.1),t=noise(i*1.9,k*5.3+4)
    return {x:m.x+m.rx*r*Math.cos(a)+7*(s-.5),z:m.z+m.rz*r*Math.sin(a)+7*(t-.5),turn:m.turn+.5*(t-.5),size:4.6+3.4*s*s,i:i+k*7}
  }))
}
