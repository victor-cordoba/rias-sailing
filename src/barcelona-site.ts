import type {P} from './litoral.ts'
import type {Work} from './far-works.ts'

// Barcelona and its coast in metres of their own map. Plans and heights from
// OpenStreetMap (ODbL 1.0), corners read on the orthophoto of the PNOA (CC BY
// 4.0 scne.es); shapes, from photographs of Wikimedia Commons.
/** Towns with a house by house list; same boxes as scripts/mapas/barcelona-cajas.json. */
export const towns={vilassar:[7000,-6250,7900,-5700],premia:[4700,-4850,5700,-4420],masnou:[250,-3500,1700,-3080],montgat:[-3000,-2250,-1700,-1450],badalona:[-4900,-450,-3950,650],olimpica:[-9100,6250,-8600,6800],barceloneta:[-9950,7400,-9350,8350],fusta:[-10800,7700,-10150,8200]} as const
/** Stations where a suburban train waits. */
export const trains:readonly P[]=[[452,-2992],[1234,-3226],[-2733,-1435],[-4659,477],[5150,-4560],[7420,-5950],[-9800,7320]]
export const vela={x:-9582,z:9059,turn:.13,length:76,depth:24,top:98.8}
export const arts={x:-9066,z:7017.5,side:44,top:154,plan:[[-9064.9,6992.8],[-9067.3,6992.9],[-9090.5,7016.1],[-9090.5,7018.6],[-9067.4,7042.2],[-9065.2,7042.2],[-9041.5,7018.4],[-9041.5,7016.3]] as P[]}
export const mapfre:readonly P[]=[[-8972.1,6942.1],[-8948.6,6918.7],[-8972,6895.1],[-8995.5,6918.6]]
export const gas={plan:[[-9538.6,7423],[-9552.7,7435.3],[-9556.6,7443.9],[-9544.8,7481.9],[-9500.5,7468.6],[-9516.8,7415.7]] as P[],top:85}
export const glories={x:-9624.6,z:5168.5,r:19.3,top:144.4}
/** The golden fish: from its head over the beach to the tail. */
export const fish={from:[-8986,7124] as P,to:[-9026,7088] as P,top:35}
/** Towers of the Sagrada Família: x, z, radius at the foot and height. */
export const spires:readonly (readonly [x:number,z:number,r:number,top:number])[]=[[-10889,5160.5,8.5,172],[-10905.5,5144.5,7,138],[-10889,5145,5.6,135],[-10873.5,5160.5,5.6,135],[-10889,5176.5,5.6,135],[-10904.5,5160.5,5.6,135],
  [-10875.5,5125.5,4,98],[-10854.5,5147.5,4,98],[-10859.5,5142.5,4,107],[-10870.5,5131.5,4,107],[-10909.5,5191.5,4.2,112],[-10904,5196,4,107],[-10920,5182,4.2,112],[-10925,5176.5,4,107]]
export const colom={x:-10603.6,z:8250.5,top:57}
/** Cable car over the harbour: the two towers and the station of Miramar. */
export const towersCable={sebastia:{x:-9767.3,z:8543.8,top:78.4,r:7.5},jaume:{x:-10410,z:8665,top:107,r:9},miramar:{x:-11130,z:8905}}
export const clock={x:-9937.7,z:8346.9,top:19}
export const castle:readonly P[]=[[-11721.6,9625.7],[-11686.1,9657.2],[-11667.4,9650.5],[-11640.5,9698.1],[-11653.9,9710.1],[-11644.9,9756.6],[-11518,9667],[-11508.2,9676.3],[-11450.6,9653.9],[-11482.2,9622.6],[-11500.3,9628.6],[-11516.5,9600.8],[-11536.7,9566.1],[-11520,9555.1],[-11532.8,9510.5],[-11608.1,9555],[-11592,9570.4],[-11596.4,9584.2]]
export const montjuic={x:-11582,z:9899,focal:108}
export const tibidabo={x:-15515,z:3109,top:70},collserola={x:-15897,z:3641,top:288}
/** Power station of Sant Adrià: three chimneys and the turbine hall. */
export const chimneys:readonly P[]=[[-5877,2611],[-5829,2566],[-5789,2528]]
export const turbines:readonly P[]=[[-5868,2639],[-5744,2523],[-5721,2547],[-5848,2662]]
export const solar={x:-6417,z:4270}
/** The old oil jetty of Badalona, on piles over the swell. */
export const petroli:readonly P[]=[[-4872.5,962.6],[-4832.9,988],[-4669.9,1092.5]]
export const oil:Work[]=[{c:'pantalan',f:0,w:3.4,a:0,p:petroli.flat()}]
/** OpenStreetMap draws that jetty too: it is raised apart. */
export const ownWork=({p}:Work)=>{let x=0,z=0;for(let i=0;i<p.length;i+=2){x+=p[i]*2/p.length;z+=p[i+1]*2/p.length}return x>-4880&&x<-4640&&z>950&&z<1120}
/** Gantry cranes of the container quays. */
export const cranes:readonly P[]=[[-11043,10370],[-11040,10444],[-11058,10481],[-11090,10547],[-11129,10290],[-11161,10262],[-11158,10683],[-11178,10724],[-11403,11179],[-11428,11230],[-11509,11393]]
/** Stacked cubes on the sand of Sant Miquel. */
export const cubes={x:-9450,z:8070}
export const barcelonaPads=()=>[{x:vela.x,z:vela.z,r:48},{x:-9530,z:9005,r:20},{x:arts.x,z:arts.z,r:26},{x:-8972,z:6918.6,r:26},{x:-9528,z:7450,r:34},{x:glories.x,z:glories.z,r:22},{x:-9007,z:7107,r:26},{x:-10889,z:5160,r:58},{x:colom.x,z:colom.z,r:16},
  {x:-9767,z:8544,r:16},{x:-10410,z:8665,r:16},{x:clock.x,z:clock.z,r:8},{x:-11590,z:9610,r:70},{x:montjuic.x,z:montjuic.z,r:16},{x:tibidabo.x,z:tibidabo.z,r:36},{x:collserola.x,z:collserola.z,r:22},...chimneys.map(([x,z])=>({x,z,r:22})),{x:-5828,z:2561,r:20},{x:-5762,z:2557,r:26},{x:-5836,z:2625,r:26},{x:solar.x,z:solar.z,r:50}]
