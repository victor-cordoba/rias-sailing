import type {Zone} from './zone.ts'
import {at,flashes,quick} from './at.ts'
import {bridge,headroom,onRoad,sheds,wharves,cabalo,fefinans} from './salnes-site.ts'
import {buildSalnes} from './salnes-works.ts'

export const salnes:Zone={
  name:'Cambados, Vilanova e Illa de Arousa',...at(42.545,-8.862),reach:6000,
  starts:[
    {name:'Cambados',note:'La villa del albariño, desde la boca del puerto',...at(42.5132,-8.8222),look:82},
    {name:'Illa de Arousa · Faro',note:'Punta Cabalo y su faro',...at(42.57405,-8.88603),look:152}
  ],
  beacons:[
    {name:'Punta Cabalo',...at(42.57242,-8.88399),y:13,colour:'white',rhythm:flashes(4,11),focal:13,range:'10'},
    {name:'Cambados',...at(42.51644,-8.82709),y:11,colour:'red',rhythm:flashes(3,9),focal:11,range:'3'},
    {name:'A Loba',...at(42.53104,-8.91609),y:10,colour:'green',rhythm:flashes(2,7),focal:10,range:'7'},
    {name:'Piedra Seca',...at(42.54893,-8.91877),y:12,colour:'green',rhythm:flashes(3,9),focal:12,range:'7'},
    {name:'Vilanova',...at(42.56236,-8.83602),y:9,colour:'green',rhythm:flashes(4,11),focal:9,range:'1'},
    {name:'O Xufre',...at(42.56567,-8.86824),y:9,colour:'red',rhythm:quick,focal:9,range:'3'}
  ],
  landmarks:[
    {name:'Faro de Punta Cabalo',...at(42.57242,-8.88399),y:11},
    {name:'Cambados',...at(42.514,-8.815),y:12},
    {name:'Vilanova de Arousa',...at(42.564,-8.828),y:12},
    {name:'Illa de Arousa',...at(42.562,-8.87),y:15}
  ],
  patches:['salnes-cambados.bin','salnes-vilanova.bin','salnes-vilanova-sur.bin','salnes-arousa.bin','salnes-punta-cabalo.bin'],
  // The houses read from the flight leave the quays and the sheds free.
  pads:[
    ...sheds.flatMap(s=>{
      const n=Math.max(1,Math.round(s.length/s.span))
      return Array.from({length:n},(_,i)=>{
        const v=((i+.5)/n-.5)*s.length
        return {x:s.x+v*Math.sin(s.angle),z:s.z+v*Math.cos(s.angle),r:.72*s.span}
      })
    }),
    ...wharves.flatMap(w=>w.line.slice(1).flatMap((b,k)=>{
      const a=w.line[k],length=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(length/10)
      return Array.from({length:n},(_,i)=>{
        const t=(i+.5)/n,u=(b[0]-a[0])/length,v=(b[1]-a[1])/length
        return {x:a[0]+t*length*u-7*v,z:a[1]+t*length*v+7*u,r:8}
      })
    })),
    {...cabalo,r:13},{x:-12852,z:-36570,r:34},{x:fefinans.x,z:fefinans.z,r:13},{x:fefinans.x-2,z:fefinans.z-10,r:13}
  ],
  // The deck stops a mast that does not fit. The hull passes between piers.
  rocks:Array.from({length:Math.floor(bridge.length/10)},(_,i)=>({...onRoad(i*10+5),radius:6.6,clear:headroom(i*10+5)})),
  works:buildSalnes
}
