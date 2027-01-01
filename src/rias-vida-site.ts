import type {Moored} from './far-works.ts'

// Boats at anchor off the beaches of the Rías, and the lines of buoys that
// keep them out. Read one by one on the 2023 orthophoto of the Xunta
// (© Instituto de Estudos do Territorio): place, length and heading of that
// flight. Off Rodas the flight finds the bay nearly empty: the group by the
// landing is the one of the photographs by tunante80 and by Ignorant Walking
// (Flickr, CC BY-SA 2.0 and CC BY 2.0). Metres from 42.244 N, 8.728 W.
type Boat=readonly [x:number,z:number,length:number,heading:number]
export const anchored:Readonly<Record<string,readonly Boat[]>>={
  'San Martiño':[[-14640,4393,5,.64],[-14608,4431,10,.79],[-14456,4580,9.6,-.14],[-14405,4605,14.6,.42],[-14498,4606,6.4,.39],[-14365,4658,11.4,.51],
    [-14428,4661,14.5,.98],[-14306,4681,11.2,.54],[-14408,4686,8.4,.65],[-14300,4766,8.2,.79],[-14318,4781,5,.59],[-14134,4797,12,1.03]],
  Rodas:[[-14113,2278,7.8,1.2],[-14089,2360,10.8,.82],[-14084,2551,11,.95],[-14061,2700,5.6,.86],[-14085,2730,10.9,.55],
    [-14040,2150,11.4,.9],[-14004,2102,9.2,.72],[-13972,2172,12.6,.84],[-13930,2096,10.4,1.02],[-13934,2222,7.2,.66],[-13888,2160,13.2,.8],[-13850,2070,9.8,.95],
    [-14010,2236,6.2,.7],[-13842,2226,11.2,.88],[-13800,2134,8.4,.78],[-13962,2290,10.2,.93],[-13760,2206,12,.7]],
  Barra:[[-10612,-1756,6.4,-.61],[-10556,-1733,7.8,-.34],[-10598,-1731,7,-.84],[-10249,-1728,9,.57],[-10387,-1714,10.8,.05],[-10452,-1706,12.8,.18],
    [-10561,-1679,13.2,-.4],[-10287,-1662,11.2,.38],[-10516,-1646,11.6,-.66],[-10373,-1591,13,-.33],[-10444,-1574,8.6,.81],[-10386,-1468,11,.22]],
  'Liméns':[[-7157,-1555,12.8,-.46],[-7188,-1491,9,-.69],[-7188,-1598,4.6,.15]],
  Silgar:[[-7139,-17193,10.6,-.49],[-6813,-17148,11.2,-.36]],
  // Off the beach of Beluso, next to its harbour.
  Beluso:[[-5871,-9892,8,-0.7],[-5882,-9879,5.6,0.95],[-5865,-9878,6,-0.8],[-5877,-9867,5.4,0.5],[-5856,-9869,6.4,-0.75],[-5840,-9874,6.4,0.35],[-5853,-9888,5,-0.8],[-5886,-9909,4.6,-1.2],[-5889,-9900,4.6,0.5],[-5898,-9891,4.2,-0.6],[-5880,-9846,5.6,0.7],[-5854,-9856,4.6,-0.8],[-5824,-9860,4.2,-1],[-5812,-9855,6,-0.9],[-5796,-9872,5,-0.8],[-5794,-9856,5,-1.1],[-5836,-9844,5,-0.6],[-5855,-9846,4.6,-0.8]]
}
export const anchoredFleet=():Moored[]=>Object.values(anchored).flat().map(([x,z,size,a])=>{
  const tone=Math.abs(Math.round(x*3+z*7))%997
  // Under nine metres almost everything that calls at a beach is a launch.
  return {x,z,dx:Math.sin(a),dz:-Math.cos(a),size,tone,sail:size>9&&tone%5<3}
})
export const swimLines:readonly (readonly (readonly [x:number,z:number])[])[]=[
  [[-7170,-17247],[-7000,-17251],[-6870,-17240],[-6700,-17220],[-6650,-17232]],
  [[-7880,-17010],[-7800,-17090],[-7715,-17100],[-7650,-17070]]
]
