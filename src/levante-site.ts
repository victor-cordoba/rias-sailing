import type {Shed} from './poniente-site.ts'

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
    ...row([-6509,5777],[-6495.5,5793],4,2.27,6),[-6478,5803,1.6,5,7],[-6478,5808.2,1.6,5,7]]}
]
