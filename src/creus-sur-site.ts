// Measured places between Empúries and the Medes, in metres of the map of
// Creus. Plans from OpenStreetMap (ODbL) and the orthophoto of the ICGC;
// heights from the LiDAR of the IGN. No drawing, only figures.
type P=[number,number]
/** Sant Martí d'Empúries: `turn` looks along the nave, towards the apse. */
export const marti={x:-13708.3,z:16126.7,turn:2.286,length:21,width:10,base:14,eaves:9.6,ridge:12.6}
/** House of the Forestry Service, three storeys over the beach. */
export const forestal:P[]=[[-13690.1,16142.9],[-13689,16144],[-13692.7,16147.7],[-13695.8,16144.4],[-13694.7,16143.3],[-13698.1,16139.5],[-13686.1,16127.7],[-13680.5,16133.5]]
/** Edge of the bastion and of the ramp down to the sand. */
export const bastion:P[]=[[-13678,16123],[-13657.5,16133],[-13666.5,16149.5],[-13671.5,16151],[-13671,16166],[-13669.5,16182]]
/** Greek mole of Empúries, 1st century BC. */
export const mole:P[]=[[-13491.6,16457.7],[-13449.8,16518],[-13454.1,16521.1],[-13495.9,16460.8]]
/** Sant Pere de l'Escala, nave along `turn`. */
export const pere={x:-12496.5,z:17832,turn:1.257,length:46,width:13,base:12.6,eaves:18.5,ridge:21.6}
export const montgo={x:-9121.1,z:19371.1,r:5,h:9}
export const anna={x:-7068.5,z:25528,turn:-.25,base:2.1,dome:{x:-7070,z:25525.5,r:7.2},tower:{x:-7053.4,z:25529.2}}
export const clock={x:-6799.5,z:25543.4}
/** Castle of Montgrí: four round towers, never finished inside (1294–1301). */
export const castle={base:300.5,wall:12.5,r:3.3,towers:[[-12633.4,25881.7],[-12602,25879.9],[-12600.8,25910.9],[-12631.8,25913]] as P[]}
/** Light of the Meda Gran: square house and lantern on its roof. */
export const meda={plan:[[-5219.6,26356.2],[-5203.3,26350.8],[-5197.8,26367.9],[-5214,26373.2]] as P[],light:{x:-5208.5,z:26361.2}}
/** Circles that keep the general houses out of these plans. */
export function southPads(){
  const out:{x:number,z:number,r:number}[]=[]
  for(const [c,r] of [[marti,8],[pere,10]] as const)for(const v of [-.4,-.15,.1,.35])out.push({x:c.x+v*c.length*Math.sin(c.turn),z:c.z+v*c.length*Math.cos(c.turn),r})
  for(const t of [.1,.3,.5,.7,.9])out.push({x:-13493.7+41.8*t,z:16459.2+60.3*t,r:9})
  out.push({x:-13689,z:16137.5,r:9},{x:-13670,z:16137,r:5},{x:anna.x,z:anna.z,r:14},{x:clock.x,z:clock.z,r:5},{x:montgo.x,z:montgo.z,r:9},{x:-12617,z:25896,r:28},{x:-5209,z:26362,r:13})
  return out
}
