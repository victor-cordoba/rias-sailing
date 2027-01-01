import type {Zone} from './zone.ts'
import {at,flashes} from './at.ts'
import {wide} from './sanxenxo-kit.ts'
import {harbourPads,harbours} from './sanxenxo-ports.ts'
import {shore,shorePads} from './sanxenxo-shore.ts'

export const sanxenxo:Zone={
  name:'Sanxenxo, Portonovo y A Lanzada',...at(42.3985,-8.806),reach:9000,
  starts:[
    {name:'Sanxenxo',note:'Silgar y el puerto deportivo',...at(42.3935,-8.806),look:350},
    {name:'A Lanzada',note:'Dos kilómetros y medio de arena al Atlántico',...at(42.449,-8.899),look:80}
  ],
  beacons:[
    {name:'Sanxenxo',...at(42.39662,-8.80109),y:8,colour:'red',rhythm:flashes(1,5),focal:8,range:'5'},
    {name:'Portonovo',...at(42.39411,-8.81876),y:11,colour:'red',rhythm:flashes(2,7),focal:11,range:'5'},
    {name:'Raxó',...at(42.40195,-8.75447),y:7,colour:'red',rhythm:flashes(4,11),focal:7,range:'5'},
    {name:'Bajo Picamillo',...at(42.40429,-8.89097),y:12,colour:'green',rhythm:flashes(1,5),focal:12,range:'8'}
  ],
  landmarks:[
    {name:'Sanxenxo',...at(42.4,-8.8075),y:14},
    {name:'Portonovo',...at(42.3985,-8.82),y:12},
    {name:'Praia da Lanzada',...at(42.456,-8.88),y:4}
  ],
  patches:['sanxenxo-puerto.bin','portonovo.bin','lanzada-ermida.bin','raxo.bin'],pads:[...harbourPads,...shorePads],
  works(area,height){
    // If the sheet failed to load there is no height here: take it as sea.
    const ground=(x:number,z:number)=>height(x,z)||0
    harbours(wide(area),ground)
    shore(wide(area),ground)
  }
}
