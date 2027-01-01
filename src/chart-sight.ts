import {far} from './world.ts'
import {bearingLabel} from './wind-dial.ts'
import {starts} from './navigation.ts'
import {landmarks,sightline,type Landmark} from './landmarks.ts'

type Spot={x:number,z:number}

// One framing per opening. Never overwrite the destination, pilot or position.
export function sightFrame(boat:Spot,target:Landmark,width:number,height:number){
  const x=(boat.x+target.x)/2,z=(boat.z+target.z)/2
  const marginX=Math.min(92,width*.21),marginY=Math.min(76,height*.28)
  const required=Math.max(Math.abs(target.x-boat.x)/(width-2*marginX),
    Math.abs(target.z-boat.z)/(height-2*marginY))
  const zoom=Math.max(-2,Math.min(5,Math.floor(Math.log2(18520/(Math.min(width,height)*required)))))
  return {center:{x,z},zoom}
}

export function visualFix(boat:Spot,target:Landmark){
  // The chart uses the vessel's centre, the optical view uses the helm.
  return sightline({x:boat.x,z:boat.z,y:0},target)
}

export const lengthNM=(metres:number)=>(metres/1852).toFixed(2).replace('.',',')+' M'

// Keep short marks readable. At the centre of the hull no unique
// bearing exists. Continue to use nautical miles for longer legs.
export function chartMark(dx:number,dz:number){
  const range=Math.hypot(dx,dz)
  const distance=range<185.2?Math.round(range)+' m':lengthNM(range)
  const direction=range<.5?'—':bearingLabel(Math.atan2(dx,-dz)*180/Math.PI)
  return 'Marca · '+distance+' · Demora '+direction
}

// Sort a snapshot only at opening so the native touch picker does not
// move under a finger while the boat sails. Preserve IDs used by the chart.
export function sightGroups(boat:Spot){
  const items=landmarks.map((target,id)=>({target,id,range:visualFix(boat,target).range}))
  return [
    {label:'A menos de 1 M al abrir',items:items.filter(item=>item.range<1852).sort((a,b)=>a.range-b.range)},
    {label:far?'Más lejos':'Resto de la ría',items:items.filter(item=>item.range>=1852)}
  ]
}

// Links are a fixed directory of views, never arbitrary positions or routes.
const views=new Map([
  ['vigo',['Vigo · Náutico','Náutico de Vigo']],
  ['lonja',['Cangas','Lonja de Cangas']],
  ['dique',['Cangas','Dique de Cangas']],
  ['rodeira',['Cangas','Rodeira']],
  ['rande',['Puente de Rande','Puente de Rande']],
  ['rodas',['Cíes · Rodas','Playa de Rodas']],
  ['cantil',['Cantil · Oeste do Lago','Cantil do Lago']],
  ['faro',['Atlántico · Faro de Cíes','Faro de Cíes']],
  ['baiona',['Baiona · Monterreal','Monterreal · Baiona']],
  ['pinta',['Baiona · La Pinta','La Pinta']],
  ['monteferro',['Monteferro','Monteferro']],
  ['guixar',['Guixar · Terminal','Guixar']],
  ['avenidas',['Marina · Vigo','As Avenidas · Vigo']],
  ['paseo-cangas',['Cangas','Paseo de Cangas']],
  ['san-simon',['Illas de San Simón','Ponte de San Simón']],
  ['lazareto',['Illas de San Simón','San Simón · Lazareto']],
  ['san-anton',['Illas de San Simón','Illa de San Antón']],
  ['bouzas',['Bouzas · Terminal','Portacoches de Bouzas']],
  ['terminal',['Bouzas · Terminal','Terminal de Bouzas']],
  ['alcabre',['Alcabre · Museo do Mar','Museo do Mar']],
  ['espigon',['Alcabre · Museo do Mar','Faro do Museo']],
  ['samil',['Samil · Praia','Praia de Samil']],
  ['toralla',['Illa de Toralla','Torre de Toralla']],
  ['ponte-toralla',['Illa de Toralla','Ponte de Toralla']],
  ['poniente',['Toralla · Poñente','Torre de Toralla']],
  ['vao',['O Vao · Coruxo','Praia do Vao']],
  ['coruxo',['Coruxo · A Fontaíña','Praia da Fontaíña']]
])
export function openingView(key:string|null){
  const pair=key&&views.get(key)
  if(!pair)return
  const place=starts.findIndex(p=>p.name===pair[0]),mark=landmarks.findIndex(p=>p.name===pair[1])
  if(place>=0&&mark>=0)return {place,mark}
}
