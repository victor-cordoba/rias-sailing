import {far} from './world.ts'
import {coruxoMark} from './coruxo-site.ts'
import {vaoMark} from './vao-site.ts'
import {span,tower} from './toralla-site.ts'
import {samilMark} from './samil-site.ts'
import {gallery,lantern} from './alcabre-site.ts'
import {carrier,bouzasPoint} from './bouzas-site.ts'
import {crossing,sanSimon,sanAnton} from './simon-site.ts'
import {lightPorta} from './porta.ts'
import {parador} from './monterreal.ts'
import {pintaPier,yachtClub} from './baiona.ts'
import {alongDike,cangasHead,market,promenadePoint} from './cangas.ts'
import {avenues} from './vigo-front.ts'
import {innerArm,promenade} from './harbour-arms.ts'
import {onQuay} from './waterfront.ts'
import {pierPoint} from './nosa.ts'
import {quayAxis,lightCies,causewayPoint,swimCentre} from './rodas.ts'
import {bridgePoint} from './rafts.ts'
import {zones} from './norte/zones.ts'
import {rande,pylon} from './navigation.ts'
import {rad,wrap} from './sim.ts'

// Look at the model in place. These are visual references, not safe waypoints.
export type Landmark={name:string,x:number,z:number,y:number}
/** Marks of the Rías, which the chart lessons look up by name. */
export const riaLandmarks:Landmark[]=[
  {name:'Náutico de Vigo',x:350,z:280,y:10},
  {name:'Trasatlánticos',x:254,z:38,y:4},
  {name:'Estación Marítima',x:-45,z:312,y:13},
  {name:'A Laxe',x:45,z:446,y:18},
  {name:'Guixar',x:1450,z:-350,y:25},
  {name:'Dique de Cangas',...alongDike(0,177,4),y:2.6},
  {name:'Lonja de Cangas',x:market.x,z:market.z,y:9},
  {name:'Rodeira',x:-3770,z:-2065,y:2},
  {name:'Puente de Rande',x:rande.x,z:rande.z,y:49},
  {name:'Playa de Rodas',x:-14300,z:2368,y:3},
  {name:'Domaio',...bridgePoint(232,382),y:8},
  {name:'Pantalán de Rande',...bridgePoint(578,451),y:9},
  {name:'Monteagudo',x:-15192,z:-248,y:187},
  {name:'Illa do Faro',x:-15384,z:3312,y:174},
  {name:'San Martiño',x:-13992,z:5216,y:170},
  {name:'Peirao de Rodas',...quayAxis(.85),y:4},
  {name:'Faro de Cíes',...lightCies,y:184},
  {name:'Praia de San Martiño',x:-14560,z:4698,y:2},
  {name:'Dique do Lago',...causewayPoint(.5),y:3.2},
  {name:'Cantil do Lago',x:-14912,z:2368,y:17},
  {name:'Praia de Nosa Señora',x:-14328,z:3096,y:2.5},
  {name:'Peirao de Carracido',...pierPoint(1),y:2.7},
  {name:'Pantalanes del Náutico',x:158,z:241,y:2},
  {name:'Marina del Náutico',x:491,z:222,y:3},
  {name:'Rótulo VIGO',...onQuay(-23,17.16),y:18.15},
  {name:'Dique interior del Náutico',...innerArm[innerArm.length-1],y:2.34},
  {name:'Paseo del Náutico',...promenade.centre,y:3.3},
  {name:'Pilono norte de Rande',...pylon(-1),y:56},
  {name:'Pilono sur de Rande',...pylon(1),y:56},
  {name:'Boyas de baño · Rodas',...swimCentre,y:.42},
  {name:'Morro de Cangas',...cangasHead,y:6},
  {name:'Faro da Porta',...lightPorta},
  {name:'Monterreal · Baiona',...parador,y:38},
  {name:'La Pinta',...pintaPier,y:6},
  {name:'Monte Real Club de Yates',...yachtClub,y:9},
  {name:'Monteferro',x:-9568,z:10048,y:138},
  {name:'As Avenidas · Vigo',...avenues},
  {name:'Paseo de Cangas',...promenadePoint(22,8),y:15},
  {name:'Ponte de San Simón',x:crossing.x,z:crossing.z,y:3.7},
  {name:'San Simón · Lazareto',...sanSimon,y:10},
  {name:'Illa de San Antón',...sanAnton,y:6.6},
  {name:'Portacoches de Bouzas',x:carrier.x,z:carrier.z,y:18.6},
  {name:'Terminal de Bouzas',...bouzasPoint(257,12),y:8.4},
  {name:'Museo do Mar',x:gallery.x,z:gallery.z,y:13.8},
  {name:'Faro do Museo',...lantern},
  {name:'Praia de Samil',...samilMark},
  {name:'Torre de Toralla',...tower},
  {name:'Ponte de Toralla',x:span.x,z:span.z,y:5.4},
  {name:'Praia do Vao',...vaoMark},
  {name:'Praia da Fontaíña',...coruxoMark},
  ...zones.flatMap(zone=>zone.landmarks)
]
/** Marks of the map on show. */
export const landmarks:readonly Landmark[]=far?.landmarks??riaLandmarks

export function sightline(eye:{x:number,y:number,z:number},target:Landmark){
  const dx=target.x-eye.x,dz=target.z-eye.z
  const range=Math.hypot(dx,dz)
  return {bearing:wrap(Math.atan2(dx,-dz)/rad),range,pitch:Math.atan2(target.y-eye.y,range)}
}

// A terrain-only check. Deliberately ignore nearby foliage, masts, buildings
// and the last few metres of the target's own summit. Never a routing test.
export function behindLand(eye:{x:number,y:number,z:number},target:Landmark,
  height:(x:number,z:number)=>number){
  const dx=target.x-eye.x,dz=target.z-eye.z,range=Math.hypot(dx,dz)
  for(let d=4;d<range-6;d+=4){
    const t=d/range
    if(height(eye.x+dx*t,eye.z+dz*t)>eye.y+(target.y-eye.y)*t+1)return true
  }
  return false
}
