import type {Zone} from './zone.ts'
import {at,flashes} from './at.ts'
import {buildCombarro,combarroPads} from './pontevedra-combarro.ts'
import {buildMarin,marinPads} from './pontevedra-marin.ts'
import {buildTambo,tamboPads} from './pontevedra-tambo.ts'

export const pontevedra:Zone={
  name:'Pontevedra, Marín y Combarro',...at(42.412,-8.705),reach:6000,
  starts:[
    {name:'Combarro',note:'Los hórreos al borde del agua',...at(42.43133,-8.70188),look:286},
    {name:'Marín · Illa de Tambo',note:'Entre la isla y el puerto',...at(42.401,-8.715),look:70}
  ],
  beacons:[
    {name:'Illa de Tambo',...at(42.40803,-8.70789),y:35,colour:'white',rhythm:[[1,1],[1,1],[1,3]],focal:35,range:'11'},
    {name:'Marín',...at(42.39899,-8.70498),y:9,colour:'green',rhythm:flashes(1,5),focal:9,range:'5'},
    {name:'Combarro',...at(42.42701,-8.70363),y:9,colour:'red',rhythm:flashes(3,9),focal:9,range:'5'},
    {name:'Lérez',...at(42.41425,-8.69074),y:7,colour:'red',rhythm:flashes(1,5),focal:7,range:'5'}
  ],
  landmarks:[
    {name:'Combarro',...at(42.432,-8.705),y:8},
    {name:'Illa de Tambo',...at(42.4112,-8.7093),y:70},
    {name:'Marín',...at(42.393,-8.702),y:15}
  ],
  patches:['combarro.bin','marin-oeste.bin','marin-este.bin','tambo.bin','mogor-portocelo.bin','chancelas.bin'],
  pads:[...combarroPads,...marinPads,...tamboPads],
  works(area,height){
    buildCombarro(area,height)
    buildMarin(area,height)
    buildTambo(area,height)
  }
}
