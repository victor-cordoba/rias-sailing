import type {P} from './litoral.ts'
import type {Church} from './campanarios.ts'

// The Garraf in metres of its own map. Plans from OpenStreetMap (ODbL 1.0),
// heights from the LiDAR of the ICGC (CC BY 4.0) and rows read on the
// orthophoto of the PNOA (CC BY 4.0 scne.es).
/** Towns with a house by house list; same boxes as scripts/mapas/garraf-cajas.json. */
export const towns={castelldefels:[6300,-1900,7400,-1560],ginesta:[4250,-1600,5150,-1000],garraf:[1600,-900,2500,-380],vallcarca:[-1900,350,-1400,1180],aiguadolc:[-5000,1380,-4350,1800],sitges:[-6500,1200,-5150,1860],terramar:[-7500,1950,-6550,2560],vilanova:[-13050,3250,-11650,3900],cubelles:[-16750,4950,-16000,5450]} as const
/** Stations, and places of the line by the sea, where a suburban train waits. */
export const trains:readonly P[]=[[1883,-494],[6460,-1899],[-5874,1200],[-12471,3316],[2900,-1000],[-1700,1120],[-3200,1300],[-9500,2900],[-16300,4900]]
/** Parish church of Sitges over the sea: the two towers as x, z, height over the ground. */
export const tecla={x:-5715,z:1704,turn:1.88,length:40,width:24,towers:[[-5731,1714.5,31,3.3],[-5732,1698,19.5,2.7]] as const}
/** The row of beach huts of Garraf, from the western end. */
export const huts:readonly P[]=[[1902,-444],[1911,-454.5],[1929,-465.5],[1950,-474],[1970,-482],[1990,-490],[2019,-497.5]]
export const light={x:-11932.9,z:3674.3,focal:27,house:[[-11957.1,3676.9],[-11955.4,3664.2],[-11936.4,3667.1],[-11939.3,3682.9],[-11957.6,3680]] as P[]}
export const blava={x:-12936.3,z:3944.9,r:4.1,top:9.5}
export const keep={x:2166.2,z:-617.9,r:2.7,top:12}
export const stop:readonly P[]=[[1891.3,-508.4],[1874.8,-496.4],[1880.9,-487.3],[1896.7,-500.8]]
export const hermitage={x:-5231,z:1509,turn:1.72,length:24,width:11}
/** Castle of Castelldefels: curtain and its towers as x, z, radius and height. */
export const castle:readonly P[]=[[8183.9,-3799.9],[8193.4,-3799.8],[8212.6,-3793.7],[8228.6,-3798],[8244,-3806],[8245,-3822],[8226,-3830],[8200,-3826],[8186,-3816]]
export const towers:readonly (readonly [number,number,number,number])[]=[[8183.9,-3804,3.6,13],[8246,-3808,4,20],[8245,-3822,3.4,15],[8200,-3826,3.2,12],[8212,-3796,3,11]]
export const control={x:17983.5,z:-5072,top:62}
/** Cement works of Vallcarca: silos and towers as x, z, radius and height. */
export const silos:readonly (readonly [number,number,number,number])[]=[[-1540,902,5.5,68],[-1548,882,5,54],[-1566,893,5,46],[-1564,922,4.5,58],[-1584,922,5,44],[-1655,965,7,46],[-1700,1026,8,48],[-1520,938,9,26],[-1585,828,6.5,30]]
export const chimney={x:-1533,z:373,top:62}
export const dome={x:-1980,z:1080,r:21},tank={x:-1393,z:1094,r:13}
export const churches:readonly Church[]=[
  {name:'Sant Antoni Abat de Vilanova',x:-13069,z:2613,turn:.22,length:62,width:26,height:19,tower:46,eight:true},
  {name:'Santa Maria de la Geltrú',x:-12734,z:2597,turn:1.44,length:38,width:20,height:16,tower:30,eight:true},
  {name:'Immaculada de Vilanova Mar',x:-12540,z:3541,turn:1.94,length:33,width:14,height:12,tower:22},
  {name:'Santa Maria de Cubelles',x:-17300,z:4630,turn:1.92,length:30,width:17,height:13,tower:27}]
export const garrafPads=()=>[{x:tecla.x,z:tecla.z,r:19},{x:light.x,z:light.z,r:8},{x:-11947,z:3673,r:10},{x:blava.x,z:blava.z,r:6},{x:keep.x,z:keep.z,r:4},{x:1885,z:-498,r:9},{x:hermitage.x,z:hermitage.z,r:10},{x:8214,z:-3811,r:34},{x:control.x,z:control.z,r:10},
  ...silos.map(([x,z,r])=>({x,z,r:r+2})),{x:chimney.x,z:chimney.z,r:4},{x:dome.x,z:dome.z,r:dome.r},{x:tank.x,z:tank.z,r:tank.r},...churches.map(c=>({x:c.x,z:c.z,r:c.length*.45}))]
