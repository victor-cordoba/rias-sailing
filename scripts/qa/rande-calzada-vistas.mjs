// CALZADA=1 node scripts/qa/rande-vehiculos.mjs <salida> contraluz cubierta pretil ...
// El punto de vista mide 2,3 m sobre el agua. Los encuadres de calzada
// permiten examinar las luminarias y el haz a la altura de un conductor.
const t=28.21234
export const views={
  contraluz:['sunset',t,[52,2.3,-242],[10,53,-5],9.2],
  cubierta:['night',t,[52,2.3,-242],[10,53,-5],9.2],
  oblicua:['night',t,[32,2.3,168],[10,53,5],7.4],
  sol:['afternoon',t,[3,2.3,-396],[18.5,54.2,4.2],5.8],
  canal:['night',t,[3,2.3,-396],[18.5,54.2,4.2],5.8],
  escorzo:['night',t,[-126,2.3,171],[28,54,2],10.2],
  paso:['night',t,[5,2.3,12],[5,48,17.7],38],
  pretil:['night',t,[27,50,18.25],[130,47.25,18.5],38],
  ala:['noon',t,[27,50,18.25],[130,47.25,18.5],38],
  encuentro:['night',t,[30.5,50,18.5],[-12,47.75,15],34]
}
