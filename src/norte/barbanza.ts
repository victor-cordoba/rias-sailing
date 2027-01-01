import type {Zone} from './zone.ts'
import {at,flashes} from './at.ts'

export const barbanza:Zone={
  name:'Rianxo, Boiro e A Pobra',...at(42.615,-8.895),reach:6000,
  starts:[
    {name:'Rianxo',note:'Al fondo de la ría',...at(42.642,-8.83),look:20},
    {name:'A Pobra do Caramiñal',note:'Bajo la sierra del Barbanza',...at(42.601,-8.925),look:315},
    {name:'Boiro · Barraña',note:'La playa larga de Boiro',...at(42.633,-8.8985),look:350}
  ],
  beacons:[
    {name:'A Pobra do Caramiñal',...at(42.60445,-8.93319),y:9,colour:'red',rhythm:flashes(2,6,.5,1),focal:9,range:'6'},
    {name:'Sinal de Ostreira',...at(42.5946,-8.91258),y:10,colour:'red',rhythm:flashes(1,5),focal:10,range:'5'},
    {name:'Escarabote',...at(42.63589,-8.9004),y:7,colour:'white',rhythm:flashes(3,7,.5,1),focal:7,range:'3'},
    {name:'Cabo de Cruz',...at(42.61672,-8.89207),y:8,colour:'green',rhythm:flashes(2,7),focal:8,range:'3'}
  ],
  landmarks:[
    {name:'A Pobra do Caramiñal',...at(42.606,-8.937),y:12},
    {name:'Rianxo',...at(42.651,-8.818),y:14},
    {name:'Cabo de Cruz',...at(42.6175,-8.8935),y:14},
    {name:'Serra do Barbanza',...at(42.618,-9.005),y:500}
  ],
  patches:[],pads:[]
}
