import {lightPost} from './pontevedra-combarro.ts'
import {along,armour,chance,concrete,crane,freight,pontoon,quays,shed,ship,steel,white,yards,type Berth,type Ground,type Plan,type Yards} from './pontevedra-obra.ts'
import type {Area} from './zone.ts'

// Marín, read on the 2023 orthophoto of the Xunta (© Instituto de Estudos do
// Territorio. Xunta de Galicia): every quay, the Escuela Naval with its mole,
// the fishing pier, the two commercial platforms and the container yard.
// The ships and the boxes are those of that day. Heights, colours and doors
// are scenery. Each plan is walked with the land on the right hand.

const school:Plan=[[1443,-16913],[1732,-17084],[1733,-17095],[1757,-17096],[1757,-17160]]
const mole:Plan=[[1757,-17160],[1876,-17232],[1890,-17239],[1903,-17225],[1899,-17207],[1790,-17150]]
const schoolQuay:Plan=[[1786,-17152],[1782,-16883],[1960,-16791],[2035,-16750]]
const westJetty:Plan=[[1500,-16772],[1443,-16890],[1407,-16934]]
const yachtMole:Plan=[[2073,-16795],[2048,-16866],[1957,-16914],[1953,-16901],[2036,-16856]]
const promenade:Plan=[[2099,-16880],[2098,-16905],[2108,-17000],[2113,-17045],[2134,-17180],[2125,-17192],[2130,-17236],[2140,-17241],[2158,-17240]]
const smallMole:Plan=[[2112,-17004],[2036,-17015],[2011,-16995],[2016,-16989],[2037,-17004],[2112,-16994]]
const coldStore:Plan=[[2158,-17252],[2222,-17248],[2223,-17232],[2212,-17130],[2188,-17130],[2175,-17035]]
const esplanade:Plan=[[2175,-17035],[2284,-17027],[2345,-16803],[2352,-16768],[2377,-16733],[2400,-16744],[2452,-16690]]
const shipyard:Plan=[[2508,-16725],[2540,-16750],[2552,-16738],[2590,-16680]]
const repairPier:Plan=[[2636,-16738],[2553,-16829],[2561,-16835],[2645,-16748]]
const fishingPier:Plan=[[2640,-16745],[2684,-16772],[2463,-17082],[2488,-17101],[2632,-16896],[2700,-16948]]
const dockShed:Plan=[[2700,-16950],[2637,-17046],[2691,-17083],[2757,-17028],[2813,-17102],[2826,-17093]]
const basin:Plan=[[2826,-17093],[2873,-17056],[2899,-17095],[2931,-17123],[2893,-17152],[2881,-17152],[2852,-17115],[2840,-17125],[2921,-17232]]
const fishMarket:Plan=[[2921,-17232],[3050,-17389],[2926,-17490]]
const platform:Plan=[[2926,-17490],[2612,-17285],[2598,-17281],[2580,-17285],[2500,-17306],[2362,-17343],[2440,-17647],[2600,-17602],[2827,-17545]]
const bulkQuay:Plan=[[2827,-17545],[2871,-17712],[2865,-17727],[2644,-17789],[2612,-17777],[2597,-17807]]
const boxQuay:Plan=[[2597,-17807],[2825,-17922],[3012,-18019],[3050,-18019],[3100,-18027],[3137,-18012],[3150,-18000],[3172,-18034],[3259,-17950],[3231,-17934]]
const eastBank:Plan=[[3231,-17934],[3231,-17912],[3350,-17813],[3322,-17772],[3344,-17748],[3503,-17815],[3560,-17850]]
// A Cabana slipway and the yards of Placeres.
const slipway:Plan=[[3450,-17842],[3450,-17858],[3540,-17872]]

/** Boxes in the yard, cars and boats that the 2009 flight took for houses,
 *  and the buildings modelled here. */
export const marinPads=[
  {x:2188,z:-17190,r:38},{x:2182,z:-17160,r:26},{x:2190,z:-17215,r:24},{x:2205,z:-16835,r:26},{x:2240,z:-16830,r:20},{x:2225,z:-16780,r:26},
  {x:2170,z:-16742,r:8},{x:2232,z:-16695,r:22},{x:2300,z:-16705,r:30},{x:2335,z:-16705,r:22},{x:2474,z:-16658,r:16},{x:2530,z:-17515,r:40},{x:2528,z:-17460,r:30},{x:2580,z:-17485,r:30},
  {x:2760,z:-17484,r:13},{x:2995,z:-17818,r:16},{x:2980,z:-17740,r:24},
  ...[2860,2900,2940,2980,3020,3060,3100,3140,3180].flatMap(x=>[{x,z:-17800-.5*(x-2860)-45,r:26},{x,z:-17800-.5*(x-2860)-5,r:22}])
]

const berths:readonly Berth[]=[
  {bow:[2965,-18014],stern:[2853,-17953],beam:19,kind:'boxes',hull:0xa33f34},
  {bow:[2719,-17587],stern:[2802,-17562],beam:14.5,kind:'bulk',hull:0xffffff},
  {bow:[2551,-17632],stern:[2466,-17652],beam:14.5,kind:'bulk',hull:0xdfe4e6},
  {bow:[2836,-17592],stern:[2855,-17674],beam:13,kind:'freezer',hull:0xdfe7ea},
  {bow:[2498,-17302],stern:[2579,-17277],beam:13,kind:'freezer',hull:0xe8ebe6},
  {bow:[2491,-17107],stern:[2534,-17049],beam:11.5,kind:'freezer',hull:0xeae9e0},
  {bow:[2463,-17072],stern:[2502,-17017],beam:10.5,kind:'trawler',hull:0x2c6a62},
  {bow:[2702,-17086],stern:[2749,-17042],beam:12,kind:'trawler',hull:0xa8382f},
  {bow:[2683,-17083],stern:[2653,-17065],beam:8,kind:'trawler',hull:0xe3ddc9},
  {bow:[2567,-17003],stern:[2584,-16982],beam:7,kind:'inshore',hull:0x3a7468},
  {bow:[2536,-16963],stern:[2556,-16931],beam:8,kind:'inshore',hull:0x2e6c6a},
  {bow:[2608,-16943],stern:[2633,-16916],beam:9,kind:'trawler',hull:0x5a4640},
  {bow:[2567,-16920],stern:[2588,-16895],beam:9,kind:'inshore',hull:0x2f7c6c},
  {bow:[2590,-16891],stern:[2610,-16867],beam:8.5,kind:'inshore',hull:0x2f7c6c},
  {bow:[2609,-16865],stern:[2628,-16842],beam:8,kind:'inshore',hull:0x2c6a8a},
  {bow:[2566,-16826],stern:[2608,-16768],beam:11,kind:'trawler',hull:0x2c6a62},
  {bow:[2579,-16832],stern:[2599,-16801],beam:9,kind:'trawler',hull:0x39505f},
  {bow:[2330,-16878],stern:[2341,-16846],beam:8,kind:'inshore',hull:0x29394a},
  {bow:[2986,-17442],stern:[3001,-17422],beam:8,kind:'inshore',hull:0x8b6a4a},
  // Escuela Naval: patrol and training boats at its quay.
  {bow:[1826,-17168],stern:[1797,-17153],beam:7.5,kind:'inshore',hull:0x2f6f5b},
  {bow:[1790,-17003],stern:[1789,-17030],beam:5.6,kind:'navy',hull:0x9aa4a8},
  {bow:[1790,-17067],stern:[1789.5,-17046],beam:5.6,kind:'navy',hull:0xe4e6e2},
  {bow:[1790,-17093],stern:[1789.6,-17073],beam:5.6,kind:'navy',hull:0xe4e6e2},
  {bow:[1796.4,-17093],stern:[1796,-17073],beam:5.6,kind:'navy',hull:0xe4e6e2},
  {bow:[1790,-17115],stern:[1789.6,-17099],beam:4.6,kind:'navy',hull:0x9aa4a8},
  {bow:[1790,-17142],stern:[1790,-17126],beam:4.8,kind:'inshore',hull:0x2f6f5b}
]

export function buildMarin(source:Area,height:Ground){
  const area=yards(source)
  naval(area,height)
  west(area,height)
  fishing(area,height)
  commercial(area,height)
  for(const b of berths)ship(area,height,b)
}

function naval(area:Yards,height:Ground){
  quays(area,school,13,4.2)
  quays(area,mole,13,3.2,2)
  quays(area,schoolQuay,15,2.9,1)
  quays(area,westJetty,10,3.3,3)
  armour(area,westJetty.slice(0,2),3,4)
  armour(area,[[1753,-17100],[1752,-17150],[1762,-17166]],2.8,3)
  // High parapet of the mole, seen from the ría as one long wall.
  const {yard,length}=along(area,mole[0],mole[1])
  yard.put(0xb5ab99,length/2,5,2.2,length,3.8,4.2)
  yard.put(0xc9a98b,length/2,6.95,2.3,length+.3,.18,4.5)
  lightPost(area,1890,-17226,3.2,0x2f7a54)
  // Floating stage of the sailing school.
  const stage=area(1895,-16830,Math.atan2(-64,24),true)
  stage.solid(34,0,70,5)
  stage.put(0x8c7a66,34,.5,0,68,.3,3.4)
  for(let i=0;i<7;i++)stage.put(0x8c7a66,6+9*i,.48,-4.4,1.1,.2,5.6)
  // Mast with its flags on the parade ground.
  const mast=area(1712,-16895,.4),y=height(1712,-16895)
  mast.put(white,0,y+14,0,.34,28,.34)
  mast.put(white,0,y+19,0,9,.2,.2)
  mast.put(0xb9292c,1.5,y+26.6,0,2.8,.5,.06);mast.put(0xe7b52f,1.5,y+26,0,2.8,.8,.06);mast.put(0xb9292c,1.5,y+25.4,0,2.8,.5,.06)
}

function west(area:Yards,height:Ground){
  quays(area,yachtMole,8,2.9)
  quays(area,smallMole,6,2.6,2)
  armour(area,smallMole.slice(0,3),2.5,2)
  const club=area(1998,-16890,-.49)
  club.put(0xe7e3d8,0,5,0,19,4,8)
  club.put(0x2c4450,0,5.3,0,19.1,1.7,7,'pane')
  club.put(0xc9a98b,0,7.1,0,20,.3,9)
  pontoon(area,height,[1997,-16878],[1983,-16842],{size:10,gap:4.6,sail:1})
  pontoon(area,height,[2036,-16858],[2024,-16825],{size:10,gap:4.6,sail:1})
  for(const [z,from] of [[-16970,2042],[-16947,2026],[-16915,2034]])pontoon(area,height,[2097,z],[from,z-3],{size:6,gap:2.9,sail:.08})
  // Promenade on the outer face of the west platform.
  quays(area,promenade,15,3.2)
  armour(area,promenade,3,3)
  for(let i=1;i<promenade.length;i++){
    const {yard,length}=along(area,promenade[i-1],promenade[i])
    for(let u=6;u<length;u+=17){
      yard.put(0x4a5356,u,5.6,2.2,.14,4.8,.14)
      yard.put(0xe6e3d2,u,8.05,2.2,.5,.22,.5)
      yard.put([0x93a77c,0xa4b58c][Math.floor(2*chance(u+i))],u+7,5,10,3.4,4.2,3.4,'tree')
    }
  }
  // Cold store: the tall white box that marks Marín from the whole ría.
  quays(area,coldStore,13,2.9,1)
  const store=shed(area,2195,-17185,-.105,55,94,2.9,21,0,0xe9ebe8)
  for(let v=-42;v<=42;v+=7)for(const u of [-1,1])store.put(0xb9c3c6,u*27.55,13.4,v,.1,21,.22)
  store.put(0x7fa3b4,0,20.9,0,55.3,2,94.3)
  const low=shed(area,2161,-17186,-.105,12,90,2.9,9.5,0,0x9fb3bb)
  low.put(0x6f93a5,0,12.7,0,12.6,.3,90.6)
  quays(area,esplanade,20,3.5,2)
  crane(area,2285,3.6,-16968,-1.15,1.1)
  // Boxes stacked along the inner lanes of the esplanade.
  for(const [x,z,n,a] of [[2203,-16880,4,1.35],[2216,-16835,4,1.35],[2208,-16735,3,1.35],[2238,-16735,4,1.35],[2268,-16755,3,1.35],[2280,-16695,3,1.2],[2182,-16735,3,1.35]]){
    const row=area(x,z,a),y=height(x,z)+.05
    for(let i=0;i<n;i++)for(let j=0;j<2;j++)for(let k=0;k<1+Math.floor(3*chance(x+i*3+j));k++)
      row.put(freight[Math.floor(8*chance(x+i*7+j*3+k*5))],(i-n/2)*12.6,y+1.3+2.6*k,j*2.6,12.15,2.59,2.44,'cargo')
  }
}

function fishing(area:Yards,height:Ground){
  quays(area,shipyard,12,2.9)
  quays(area,repairPier,7,2.9,1)
  quays(area,fishingPier,18,3.3)
  quays(area,dockShed,14,3.4,1)
  quays(area,basin,7,3,2)
  quays(area,fishMarket,16,3.4,3)
  // Lamps along the fishing pier, crates and nets between them.
  const {yard,length}=along(area,fishingPier[1],fishingPier[2])
  for(let u=12;u<length;u+=34){
    yard.put(steel,u,10.5,14,.26,14.2,.26)
    yard.put(0xe4e2d8,u,17.6,14,2.6,.25,.7)
  }
  for(let i=0;i<44;i++)if(chance(i*4.1)<.6)yard.put([0x2f6f9c,0xc9a23a,0x2f7a5a,0x8a3b32,0xb9b5aa][i%5],8+8.2*i,3.95,5+17*chance(i*1.7),2.6,1.1,2,'balcony')
  for(let i=0;i<40;i++)yard.put([0xd9dbda,0x8e9497,0x25292d,0xc9c5ba,0x7a2a26,0x2f4d6b][i%6],20+2.9*i,3.36,21,1,1,1,'car')
  // Yard crane and a hull on the slip.
  crane(area,2598,2.9,-16700,2.6,.8,0xd9a43a)
  const slip=area(2626,-16690,.62)
  slip.put(0x7a8e96,0,5.5,0,9,9,46,'hull')
  slip.put(white,0,10,-6,6.5,3.4,16)
  for(let v=-18;v<20;v+=6)slip.put(0x5a5146,0,2.6,v,5,1.4,.8)
  // Small boats inside the basin.
  pontoon(area,height,[2905,-17118],[2880,-17080],{size:6,gap:3.2,sides:[-1],sail:0})
}

function commercial(area:Yards,height:Ground){
  quays(area,platform,20,3.95)
  quays(area,bulkQuay,18,4.05,2)
  quays(area,boxQuay,24,4.3,1)
  quays(area,eastBank,9,3.3)
  quays(area,slipway,10,2.9,2)
  armour(area,eastBank.slice(0,3),3.1,3)
  armour(area,bulkQuay.slice(2,4),3.8,2)
  // Shed of the extension built after the flight.
  const edge=along(area,platform[5],platform[6])
  edge.yard.put(0xa9a69b,edge.length/2,3.7,45,edge.length-4,.52,64)
  shed(area,2466,-17508,-1.32,146,37,3.9,9.5,4.2,0xc9cfcf,0xb4bdc0)
  // Three spans under one roofline beside it.
  for(const [x,z,w] of [[2505,-17500,136],[2541,-17491,130],[2577,-17482,118]])shed(area,x,z,-1.32,w,37,3.9,10,3.6,0xd5d8d4,0xbfc5c6)
  silos(area,2750,-17484,height)
  silos(area,2765,-17494,height)
  for(const [x,z,jib,size] of [[2507,-17630,.25,1],[2589,-17601,-.3,1],[2719,-17566,-.5,1],[2828,-17912,.25,1.35],[2901,-17948,.9,1.35],[3030,-18006,.2,1.35]])
    crane(area,x,4.1,z,jib,size)
  // Container yard, in rows that follow the quay.
  const frame=along(area,boxQuay[1],boxQuay[2]).yard
  const rows=[[20,175,62],[20,175,80],[20,175,104],[20,172,122],[18,165,146],[196,330,52],[196,345,76],[196,350,94],[200,350,118],[205,345,136]]
  for(const [n,[from,to,v]] of rows.entries())for(let u=from;u<to;u+=12.7)for(let j=0;j<2;j++){
    const high=Math.floor(3.9*chance(n*31+u*1.7+j)),p=frame.at(u,v+2.6*j)
    if(p.x>3170||height(p.x,p.z)<2)continue
    for(let k=0;k<high;k++)frame.put(freight[Math.floor(8*chance(n*7+u+j*3+k*5))],u,height(p.x,p.z)+1.33+2.6*k,v+2.6*j,12.15,2.59,2.44,'cargo')
  }
  // Heaps of wood chip and of red clay beside the bulk quay.
  for(const [x,z,w,h,d,c] of [[2785,-17835,50,9,38,0x8f7355],[2802,-17806,42,6,34,0x967b5c],[2768,-17852,34,5.5,26,0x866b4e],[2812,-17830,40,7,40,0x8b7052],[2886,-17655,20,6,26,0x6e3f33],[2887,-17640,19,5,24,0x6a3c31]])
    for(let i=0;i<5;i++){
      const r=chance(x+i*3.1),t=chance(z+i*1.9)
      area(x+(r-.5)*w*.5,z+(t-.5)*d*.5,6*r).put(c,0,3.6,0,w*(.55+.3*t),h*(1+.5*r),d*(.55+.3*r),'rock')
    }
  for(const [x,z] of [[2640,-17560],[2720,-17530],[2420,-17480],[2400,-17380],[2700,-17830],[2900,-17780],[3010,-17960],[3120,-17960]]){
    const l=area(x,z,.5),y=height(x,z)
    l.put(steel,0,y+14,0,.45,28,.45)
    l.put(0xdfe0da,0,y+28,0,4.4,.7,.7)
  }
  // Sport harbour under the railway, and the mussel boats beyond it.
  pontoon(area,height,[3385,-17772],[3395,-17797],{size:6,gap:3,sail:0})
  for(const [x,z] of [[3410,-17782],[3430,-17791],[3452,-17800],[3478,-17809]])pontoon(area,height,[x,z],[x-9,z-30],{size:6,gap:3,sail:.1})
  for(const b of [{bow:[3452,-17841],stern:[3486,-17849],beam:7,hull:0x8fa0a6},{bow:[3455,-17864],stern:[3488,-17869],beam:7,hull:0x6f8a90}] as const)ship(area,height,{...b,kind:'inshore'})
  for(const [x,z,c] of [[3535,-17920,0x2f6f6a],[3530,-17898,0xa8382f],[3545,-17890,0x31475c]]){
    const s=area(x,z,Math.PI/2+.1)
    s.put(c,0,4.4,0,7,6.4,32,'hull')
    s.put(white,0,7.6,4,4.6,3,8)
  }
  const stone=area(3340,-17792,0)
  stone.put(concrete,0,1.6,0,3,3.2,3)
}

/** Steel tanks: many-sided, so that the edge stays round from the water. */
function silos(area:Yards,x:number,z:number,height:Ground){
  const y=height(x,z),r=8.4,n=12
  for(let i=0;i<n/2;i++){
    const s=area(x,z,i*2*Math.PI/n)
    s.put(0xd3d7d5,0,y+11,0,2*r,22,2*r*Math.tan(Math.PI/n))
    s.put(0xbfc5c5,0,y+22.6,0,1.5*r,1.2,1.5*r*Math.tan(Math.PI/n))
    s.put(0xbfc5c5,0,y+23.6,0,.8*r,1,.8*r*Math.tan(Math.PI/n))
  }
}
