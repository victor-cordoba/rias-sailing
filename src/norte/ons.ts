import type {Zone} from './zone.ts'
import {at,flashes} from './at.ts'

export const ons:Zone={
  name:'Illa de Ons',...at(42.381,-8.932),reach:6000,
  starts:[
    {name:'Illa de Ons',note:'El muelle y la playa de Area dos Cans',...at(42.3775,-8.92),look:275}
  ],
  beacons:[
    {name:'Illa de Ons',...at(42.38245,-8.93631),y:127,colour:'white',rhythm:flashes(4,24,.4,3.6),focal:127,range:'25'},
    {name:'Os Camoucos',...at(42.39496,-8.9122),y:12,colour:'red',rhythm:flashes(3,18),focal:12,range:'8'},
    {name:'Almacén · Ons',...at(42.37718,-8.92907),y:9,colour:'red',rhythm:flashes(1,4),focal:9,range:'3'}
  ],
  landmarks:[
    {name:'Faro de Ons',...at(42.38245,-8.93631),y:125},
    {name:'Praia de Melide',...at(42.3947,-8.9262),y:4}
  ],
  patches:[],pads:[]
}
