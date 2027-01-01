import type {Zone} from './zone.ts'
import {at,flashes} from './at.ts'

export const vilagarcia:Zone={
  name:'Vilagarcía, Carril e Cortegada',...at(42.602,-8.782),reach:6000,
  starts:[
    {name:'Vilagarcía',note:'El puerto grande de la ría',...at(42.601,-8.79),look:95},
    {name:'Illa de Cortegada',note:'El bosque de laureles, frente a Carril',...at(42.614,-8.8),look:60}
  ],
  beacons:[
    {name:'Vilagarcía',...at(42.59099,-8.7909),y:19,colour:'green',rhythm:flashes(2,7),focal:19,range:'5'},
    {name:'Vilaxoán',...at(42.5902,-8.79109),y:6,colour:'red',rhythm:flashes(2,7),focal:6,range:'3'},
    {name:'Carril',...at(42.61471,-8.7786),y:7,colour:'green',rhythm:flashes(3,9),focal:7,range:'1'}
  ],
  landmarks:[
    {name:'Vilagarcía',...at(42.596,-8.765),y:15},
    {name:'Illa de Cortegada',...at(42.619,-8.784),y:18},
    {name:'Carril',...at(42.6132,-8.774),y:8}
  ],
  patches:[],pads:[]
}
