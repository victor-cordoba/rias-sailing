// West coast of Ibiza, from Cala Salada to Es Cubells: boathouses, church and
// places read on the aerial photograph of 2023 of the Institut Cartogràfic i
// Geogràfic de les Illes Balears (CC BY 4.0). Metres of the map of Ibiza.
/** Boathouses: middle of the front, where the front looks, width and depth. */
export type Shed=readonly [x:number,z:number,turn:number,width:number,depth:number]
export type Row={name:string,sheds:readonly Shed[]}
const east=Math.PI/2
export const boathouses:readonly Row[]=[
  {name:'Cala Corral',sheds:[
    [-15412,-2786,.35,6,7],[-15367,-2790,0,5,6.5],[-15360,-2791,0,5,6.5],[-15353,-2791,0,5,6.5],[-15342,-2788,-.35,5.4,7],
    [-15334,-2786,-.5,5,6.5],[-15324,-2779,-.785,5.4,7],[-15319,-2773,-1,5,6.5],[-15314,-2766,-1.15,5,6.5],[-15307,-2758,-1.3,5,6.5]]},
  {name:'Cala Vedella',sheds:[[-16152,652,0,4.8,5.5],[-16146,652,0,4.6,5.5],[-16138,652,0,5,6],[-16128,652,0,4.8,5.5],[-16120,652,0,4.6,5.5]]},
  {name:'Cala d’Hort',sheds:[[-16192,3263,0,5,6.5],[-16186,3264,.1,5,6.5],[-16014,3414,-1.57,5,6]]},
  {name:'Cala Llentrisca',sheds:[[-13557,6350,east,5,7],[-13557,6356,east,5,7],[-13557,6362,east,5,6.5],[-13557,6368,east,5,7],[-13557,6376,east,5.4,7],[-13557,6383,east,5,6.5]]}
]
/** Es Cubells: white nave along north and south, front to the square, and the
 *  house of two terraces at its back, over the cliff. */
export const cubells={x:-11920.5,z:4313.3,turn:.11,nave:{width:10.6,length:15.5,height:7.4},house:{width:14.6,length:9.2,height:6.6}}
