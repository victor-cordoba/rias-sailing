// Port of Baiona, read on the 2023 photograph of the Xunta: breakwater, club,
// caravel pier, fishing quay and both marinas stand on their real outlines.
// Heights, piles and moored boats are scenic, not current port records.
import {paseoShore} from './paseo-site.ts'

export const pintaPier={x:-9801,z:13630.5,angle:-.82}
export const yachtClub={x:-9921,z:13532}

type Site={
  put:(color:number,x:number,y:number,z:number,w:number,h:number,d:number,
    kind?:'ashlar'|'hip'|'pane'|'house'|'fitting')=>void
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
  const clubhouse=area(yachtClub.x,yachtClub.z,.52)
  clubhouse.put(0xf4f0df,0,6.3,0,36,6.6,24,'house')
  clubhouse.put(0xbf6c4a,0,11,0,38.6,3.4,26.4,'hip')
  clubhouse.put(granite,14,5.8,15,20,.5,9)
  for(let i=-4;i<=4;i++){
    clubhouse.put(0x243d48,3.4*i,7.8,12.1,2.7,2.2,.13,'pane')
    clubhouse.put(0xf6f4ee,14+i*2.2,4.2,18.6,.32,3.2,.32)
  }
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
