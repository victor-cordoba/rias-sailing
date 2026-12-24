// Port of Baiona, read on the 2023 photograph of the Xunta: breakwater, club,
// caravel pier, fishing quay and both marinas stand on their real outlines.
// Heights, piles and moored boats are scenic, not current port records.
import {flag,signals,type Hoist} from './flags.ts'
import {paseoShore} from './paseo-site.ts'

export const pintaPier={x:-9801,z:13630.5,angle:-.82}
// Monte Real Club de Yates: centre and axis of its roof on the photograph.
export const yachtClub={x:-9919,z:13531,angle:-.476,floor:6.2}
/** Foot of the signal mast, on the pier that leaves the club. */
export const signalMast={x:-9815,z:13556,angle:-.325,deck:2.79}
const local=(o:{x:number,z:number,angle:number},u:number,v:number)=>({x:o.x+u*Math.cos(o.angle)+v*Math.sin(o.angle),z:o.z-u*Math.sin(o.angle)+v*Math.cos(o.angle)})
// Six poles on the lawn of the club and the dressing of the mast: pennant of
// the club at the truck, ensign at the gaff and code flags on both halyards.
const lawnPoles=[-9,-5.4,-1.8,1.8,5.4,9].map(v=>local(yachtClub,39.4,v-1))
const yard=19.6,arm=4.6,foot=2.9
const halyard=(side:number,y:number)=>local(signalMast,side*(arm-(arm-foot)*(yard-y)/(yard-.3)),0)
export const clubHoists:Hoist[]=[
  ...lawnPoles.map((p,i)=>({...p,y:yachtClub.floor+9.2,flag:flag(['espana','galicia','grimpola','baiona','europa','portugal'][i]),size:.62})),
  {...local(signalMast,0,0),y:signalMast.deck+27.1,flag:flag('grimpola'),size:.75},
  {...local(signalMast,0,3.3),y:signalMast.deck+24.3,flag:flag('espana'),size:.8},
  ...[-1,1].flatMap(side=>[17.6,15.6,13.6,11.6,9.6].map((y,i)=>({...halyard(side,y),y:signalMast.deck+y,flag:signals[(i+(side>0?5:0))%signals.length],size:.44,seed:i+side})))
]

type Site={
  put:(color:number,x:number,y:number,z:number,w:number,h:number,d:number,
    kind?:'ashlar'|'hip'|'pane'|'house'|'fitting'|'balcony',storeys?:number)=>void
  beam:(color:number,from:[number,number,number],to:[number,number,number],width:number,kind?:'fitting')=>void
  solid:(x:number,z:number,w:number,d:number)=>void
  quay:(x:number,z:number,w:number,d:number,y?:number)=>void
  facing:(w:number,z:number,top:number)=>void
}
type Area=(x:number,z:number,a:number,floating?:boolean)=>Site
type Pier=(x:number,z:number,a:number,length:number,gap:number)=>void

// Both ends of every floating pier, from the shore out.
const moorings:[number,number,number,number,number][]=[
  // Monte Real Club de Yates.
  [-9819,13547,-9789,13417,6],[-9786,13560,-9746,13430,6],[-9751,13485,-9591,13550,6.4],[-9779,13568,-9626,13627,6.4],
  // Small craft behind the fishing quay.
  [-9871,13740,-9772,13645,8],[-9854,13767,-9739,13660,8],[-9841,13790,-9722,13683,8],
  [-9799,13795,-9702,13705,8],[-9781,13815,-9717,13760,8],
  // Marina on the east side, whose seven arms leave a common spine.
  [-9502,13710,-9400,13770,9.5],[-9529,13758,-9426,13820,9.5],[-9554,13796,-9449,13861,9.5],[-9577,13834,-9471,13901,9.5],
  [-9599,13868,-9492,13932,9.5],[-9619,13898,-9509,13966,9.5],[-9634,13924,-9526,13985,9.5]
]
const run=(x:number,z:number,u:number,v:number)=>({x:(x+u)/2,z:(z+v)/2,length:Math.hypot(u-x,v-z),angle:Math.atan2(z-v,u-x)})

export function buildBaiona(area:Area,pontoon:Pier){
  const granite=0xcac4b7,slate=0x49595a,timber=0x82705c
  const mole=run(-9779,13231,-9432,13281)
  const arm=area(mole.x,mole.z,mole.angle)
  arm.quay(0,0,mole.length,10,3.15)
  arm.facing(mole.length,-5,3.15)
  arm.put(0xb9b2a2,0,4.1,-4.6,mole.length+1,1.9,.9,'ashlar')
  arm.quay(-55,12,16,15,2.6)
  // Clubhouse on its wharf, below the south walls.
  const wharf=run(-9912,13500,-9862,13540)
  area(wharf.x,wharf.z,wharf.angle).quay(0,2,wharf.length,14,2.9)
  const spur=run(-9862,13540,-9779,13568)
  area(spur.x,spur.z,spur.angle).quay(0,0,spur.length,6,2.7)
  club(area)
  // The long timber pier of the caravel.
  const walk=run(-9949,13770,-9796,13628)
  const boards=area(walk.x,walk.z,walk.angle)
  boards.solid(0,6,walk.length,3.4)
  boards.put(timber,0,2.55,6,walk.length,.3,3.4)
  for(const v of [4.4,7.6])boards.put(0xb8bdb8,0,3.65,v,walk.length,.07,.07,'fitting')
  for(let u=-walk.length/2+3;u<walk.length/2;u+=7)for(const v of [4.6,7.4])
    boards.put(0x4b443b,u,.6,v,.34,4.2,.34)
  // Fishing quay, its dog-leg and the market shed.
  const root=run(-9810,13872,-9659,13826)
  const inner=area(root.x,root.z,root.angle)
  inner.quay(0,0,root.length,25,2.82)
  inner.put(0xd9d8cf,-42,5.3,-2,54,4.8,11,'house')
  inner.put(0x8fa3a6,-42,8.3,-2,56,1.5,12.4,'hip')
  const head=run(-9664,13834,-9634,13748)
  const outer=area(head.x,head.z,head.angle)
  outer.quay(0,0,head.length,26,2.82)
  outer.put(0xb9beb9,28,4.8,0,30,3.9,11)
  for(let i=-5;i<=5;i++){
    inner.put(slate,i*13,3.35,11.4,1.1,.77,.75,'fitting')
    inner.put(0x363936,i*13,1.24,12.6,1.28,3.13,.28)
  }
  const light=area(-9437,13280,0)
  light.put(0xfcf2d8,0,6.35,0,2.9,6.22,2.9)
  light.put(0x35836d,0,8.51,0,3,1.05,3)
  light.put(slate,0,9.77,0,3.5,.32,3.5)
  light.put(0x93dbaa,0,10.52,0,1.16,1.22,1.16)
  // Walls of the seafront. The ground only rises a few metres behind them.
  for(let i=1;i<paseoShore.length;i++){
    const wall=run(...paseoShore[i-1],...paseoShore[i])
    area(wall.x,wall.z,wall.angle).solid(0,3,wall.length+1,6)
  }
  // Floating spine of the marina and the long wave screen before it.
  for(const [line,width,high] of [[run(-9639,13936,-9482,13666),3,.6],[run(-9496,13643,-9346,13740),4.4,1.1]] as const){
    const deck=area(line.x,line.z,line.angle,true)
    deck.solid(0,0,line.length,width)
    deck.put(0x9b9484,0,high/2,0,line.length,high,width)
    for(let u=-line.length/2+4;u<line.length/2;u+=24)deck.put(0x59615f,u,1.5,width/2,.5,4,.5)
  }
  // Reuses the fleet generator of Vigo. Run it last to leave its seeded
  // boats intact.
  for(const [x,z,u,v,gap] of moorings)pontoon(x,z,Math.atan2(x-u,z-v),Math.hypot(u-x,v-z),gap)
}

// Read on the club's own photographs: one low hall under a wide hipped roof
// of clay tile, its eaves carried all round on granite pillars, granite
// chimneys, a lawn on the old battery and the signal mast on the pier.
function club(area:Area){
  const granite=0xcac4b7,stone=0xd9d2c2,clay=0xcd6d45,floor=yachtClub.floor,eaves=floor+3.45
  const {put}=area(yachtClub.x,yachtClub.z,yachtClub.angle)
  // The old battery, at the level of the survey: masonry from the water to
  // the parapet on its open sides, granite on top and the lawn laid in it.
  for(const [u,v,w,d] of [[41.3,4.5,.7,36.3],[34.5,22.3,14.3,.7],[27.7,16.5,.7,11],[22.5,11.3,11,.7],[29,-13.3,25.3,.7]])put(granite,u,(floor-.7)/2,v,w,floor+2.5,d,'ashlar')
  put(stone,29,floor-.3,-1,24,.5,24)
  put(stone,34.5,floor-.3,16.5,13,.5,11)
  put(0x587338,27.5,floor-.02,-1,15,.06,13)
  put(0x3f5a2c,20.6,floor+.5,2,1.3,1.1,5)
  // Joints of the flags, drawn only from close by.
  for(const [u0,u1,v0,v1] of [[17,41,-13,11],[28,41,11,22]]){
    for(let u=u0+1.7;u<u1;u+=1.7)put(0x8d8778,u,floor-.03,(v0+v1)/2,.1,.04,v1-v0,'fitting')
    for(let v=v0+1.3;v<v1;v+=1.3)put(0x8d8778,(u0+u1)/2,floor-.03,v+(u0>20?.5:0),u1-u0,.04,.1,'fitting')
  }
  // Hall and its lower wing to the west.
  for(const [u,v,w,d,high,pitch] of [[0,0,32,20,eaves,3.3],[-19.5,3.5,13,15,eaves-.5,2.5]]){
    put(granite,u,floor-2.1,v,w+2.6,4.1,d+2.6,'ashlar')
    put(0x6b5240,u,(floor+high)/2,v,w-7,high-floor,d-7,'house',1)
    put(stone,u,high-.1,v,w+2.2,.34,d+2.2)
    put(clay,u,high+.06,v,w+3.4,pitch,d+3.4,'hip')
    const pillar=(a:number,b:number)=>put(stone,u+a,(floor+high)/2,v+b,.46,high-floor,.46,'ashlar')
    for(let k=0;k<=Math.round(w/4);k++)for(const side of [-1,1])pillar(-w/2+k*w/Math.round(w/4),side*d/2)
    for(let k=1;k<Math.round(d/4);k++)for(const side of [-1,1])pillar(side*w/2,-d/2+k*d/Math.round(d/4))
  }
  for(const [u,v] of [[-8,-2.5],[5,2],[12,-3]]){
    put(granite,u,eaves+2.3,v,1.9,3,1.3,'ashlar')
    for(const k of [-.65,0,.65])put(granite,u+k,eaves+4.1,v,.34,.7,.34,'ashlar')
  }
  for(const v of [-9,-5.4,-1.8,1.8,5.4,9])put(0xf3f3ef,39.4,floor+4.7,v-1,.13,9.4,.13)
  // The signal mast: lower mast, topmast and pole, two tops, yard and gaff.
  const {put:step,beam}=area(signalMast.x,signalMast.z,signalMast.angle),deck=signalMast.deck,white=0xf3f2ec,rope=0x4a4f50
  step(0xa5372c,0,deck+.7,0,1.5,1.4,1.5)
  beam(white,[0,deck+1.2,0],[0,deck+15,0],.4)
  beam(white,[0,deck+13.2,0],[0,deck+23,0],.27)
  beam(white,[0,deck+21.6,0],[0,deck+27.2,0],.15)
  step(white,0,deck+14,0,2,.16,2)
  step(white,0,deck+22.2,0,1.2,.14,1.2)
  step(0xd8b23a,0,deck+27.3,0,.3,.22,.3)
  beam(white,[-arm,deck+yard,0],[arm,deck+yard,0],.19)
  beam(white,[0,deck+20.6,.1],[0,deck+24.6,3.4],.14)
  for(const side of [-1,1]){
    beam(rope,[side*arm,deck+yard,0],[side*foot,deck+.3,0],.05)
    beam(rope,[side*1,deck+14,0],[side*2.6,deck,0],.06)
    beam(rope,[0,deck+14,side*1],[0,deck,side*2.3],.06)
    beam(rope,[side*.6,deck+22.2,0],[side*1,deck+14,0],.05)
    beam(rope,[side*arm,deck+yard,0],[0,deck+23,0],.04)
  }
  beam(rope,[0,deck+24.6,3.4],[0,deck+27,0],.04)
}
