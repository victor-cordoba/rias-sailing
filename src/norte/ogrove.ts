import type {Zone} from './zone.ts'
import {at,flashes,quick} from './at.ts'

export const ogrove:Zone={
  name:'O Grove e A Toxa',...at(42.494,-8.863),reach:6000,
  starts:[
    {name:'O Grove',note:'El puerto, con A Toxa detrás',...at(42.505,-8.856),look:200},
    {name:'San Vicente do Mar',note:'Calas de granito en la punta de la península',...at(42.4500,-8.9345),look:350}
  ],
  beacons:[
    {name:'O Grove',...at(42.49793,-8.85859),y:11,colour:'green',rhythm:flashes(2,7),focal:11,range:'3'},
    {name:'Bajo Golfeira',...at(42.505,-8.86637),y:10,colour:'green',rhythm:quick,focal:10,range:'3'},
    {name:'Pombeiriño',...at(42.48188,-8.94699),y:15,colour:'green',rhythm:flashes(2,12),focal:15,range:'7'},
    {name:'Bajo Praguero',...at(42.51593,-8.87962),y:10,colour:'green',rhythm:flashes(4,11),focal:10,range:'5'},
    {name:'Lobeira de Cambados',...at(42.51171,-8.86504),y:11,colour:'red',rhythm:flashes(3,9),focal:11,range:'5'}
  ],
  landmarks:[
    {name:'O Grove',...at(42.4955,-8.864),y:12},
    {name:'A Toxa',...at(42.488,-8.848),y:12},
    {name:'Monte Siradella',...at(42.476,-8.895),y:160}
  ],
  patches:[],pads:[]
}
