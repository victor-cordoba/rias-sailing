import type {Zone} from './zone.ts'
import {at,flashes,groups,quick} from './at.ts'

export const ribeira:Zone={
  name:'Ribeira, Aguiño, Sálvora e Corrubedo',...at(42.545,-9.0),reach:9000,
  starts:[
    {name:'Ribeira',note:'El puerto pesquero más grande de la ría',...at(42.556,-8.975),look:300},
    {name:'Illa de Sálvora',note:'Aldea vacía, faro y bolos de granito',...at(42.478,-9.0),look:260},
    {name:'Corrubedo',note:'El faro y las dunas, en mar abierto',...at(42.563,-9.07),look:330}
  ],
  beacons:[
    {name:'Illa de Sálvora',...at(42.46589,-9.01313),y:38,colour:'white',rhythm:groups([3,1],20,6.9,.4,2.3),focal:38,range:'21'},
    {name:'Corrubedo',...at(42.57627,-9.09009),y:32,colour:'white',rhythm:groups([2,3],20,6,.4,2),focal:32,range:'15'},
    {name:'Illa de Rúa',...at(42.54927,-8.93962),y:26,colour:'white',rhythm:groups([2,1],21,6,.5,2.5),focal:26,range:'13'},
    {name:'Illas Sagres',...at(42.5087,-9.04945),y:25,colour:'white',rhythm:flashes(1,5),focal:25,range:'8'},
    {name:'Pedras do Sargo',...at(42.50551,-9.00815),y:13,colour:'green',rhythm:quick,focal:13,range:'8'},
    {name:'Aguiño',...at(42.51867,-9.01597),y:12,colour:'red',rhythm:flashes(3,9),focal:12,range:'5'},
    {name:'Ribeira',...at(42.56046,-8.9875),y:9,colour:'red',rhythm:flashes(2,7),focal:9,range:'3'},
    {name:'Llagareos',...at(42.55736,-8.98331),y:8,colour:'red',rhythm:quick,focal:8,range:'4'}
  ],
  landmarks:[
    {name:'Faro de Sálvora',...at(42.46589,-9.01313),y:36},
    {name:'Faro de Corrubedo',...at(42.57627,-9.09009),y:30},
    {name:'Duna de Corrubedo',...at(42.561,-9.025),y:12},
    {name:'Ribeira',...at(42.556,-8.993),y:14},
    {name:'Faro da Illa de Rúa',...at(42.54927,-8.93962),y:24}
  ],
  patches:[],pads:[]
}
