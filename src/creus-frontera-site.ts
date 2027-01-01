// Measured places between Llançà and the French border, in metres of the map
// of Creus. Plans from OpenStreetMap (ODbL), heights from the LiDAR of the IGN
// of Spain and the IGN of France; no drawing, only figures.
type P=[number,number]
/** International station of Portbou: glazed shed of 1930 and the building
 *  beside it. `turn` is the bearing of its length, as a rotation over Y. */
export const station={x:-10469.6,z:-15532.1,turn:.2527,length:163,half:17.5,spring:7,crown:17.5,base:29,
  hall:{x:-10445.4,z:-15538.4,width:13.5,eaves:12,ridge:15}}
export const parish={x:-10457.2,z:-15701,turn:.26,length:31,width:11,eaves:14,ridge:20,base:29,tower:{x:-10450.4,z:-15679.3,body:24.5,top:33.5}}
/** Iron railway bridge over Colera, 1878: 188 m on four pillars. */
export const bridge={from:[-10885.7,-13067.2] as P,to:[-10854,-13255.3] as P,spans:5,rail:22.6,low:19.8,high:25.2,width:8.4}
export const cemetery:P[]=[[-9972.8,-15729.1],[-9994.2,-15758.3],[-10011.4,-15745.7],[-10009.3,-15742.9],[-10017.4,-15737],[-10011.2,-15728.5],[-10015.7,-15725.2],[-10013.3,-15722],[-10008.6,-15725.4],[-9988.1,-15697.5],[-9996.4,-15691.5],[-9987.2,-15678.9],[-9972.7,-15689.5],[-9979.9,-15699.3],[-9969.3,-15710.1]]
/** «Passatges», by Dani Karavan: a steel stairway down the cliff. */
export const passage={from:[-10014.4,-15767.3] as P,to:[-9999.6,-15782.9] as P}
/** Hôtel Belvédère du Rayon Vert, a concrete ship beside the railway. */
export const ship:P[]=[[-9676.9,-17658],[-9671.2,-17663.7],[-9660.6,-17673.9],[-9644.5,-17689.2],[-9639.9,-17694.4],[-9638.8,-17696.8],[-9641.2,-17705.3],[-9643.4,-17711.2],[-9654.9,-17716.9],[-9665.4,-17692.5],[-9674.2,-17675.7],[-9682.1,-17661.6],[-9682.2,-17659],[-9680.7,-17657.1],[-9679.1,-17657]]
export const rose={x:-9812.6,z:-17285,turn:-1.235,length:25,width:11}
export const capLight={x:-8911,z:-17182}
export const querroig={x:-13502.3,z:-17029,r:2.9,h:9}
/** Circles that keep the general houses out of these plans. */
export function frontierPads(){
  const out:{x:number,z:number,r:number}[]=[]
  for(let v=-76;v<=76;v+=19)out.push({x:-10457+v*Math.sin(station.turn),z:-15535+v*Math.cos(station.turn),r:23})
  for(const v of [-12,0,12,22])out.push({x:parish.x+v*Math.sin(parish.turn),z:parish.z+v*Math.cos(parish.turn),r:10})
  const [a,b]=bridge.from,[c,d]=bridge.to
  for(let t=0;t<=1;t+=.05)out.push({x:a+(c-a)*t,z:b+(d-b)*t,r:5.5})
  out.push({x:-9992,z:-15728,r:30},{x:-10025,z:-15729,r:6},{x:-10007,z:-15775,r:8},{x:-9661,z:-17689,r:30},{x:rose.x,z:rose.z,r:14},{...capLight,r:12},{x:querroig.x,z:querroig.z,r:12})
  return out
}
