import type {Zone} from './zone.ts'
import {at,flashes,quick} from './at.ts'

export const salnes:Zone={
  name:'Cambados, Vilanova e Illa de Arousa',...at(42.545,-8.862),reach:6000,
  starts:[
    {name:'Cambados',note:'La villa del albariño, desde el agua',...at(42.518,-8.833),look:110},
    {name:'Illa de Arousa · Faro',note:'Punta Cabalo y su faro',...at(42.579,-8.88),look:200}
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
  patches:[],pads:[]
}
