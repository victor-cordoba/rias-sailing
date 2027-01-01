import type {Work} from './far-works.ts'

// Portbou, Cerbère, Colera and Grifeu, in metres of the map of Creus: where
// each has its own list of houses (scripts/mapas/frontera_pueblos.py, with the
// same boxes in frontera-cajas.json) and the lines of their waterfronts, from
// OpenStreetMap (ODbL) and the aerial photographs of the IGN and the IGN-F.
export type P=readonly [x:number,z:number]
export const towns={portbou:[-10430,-16130,-10030,-15600],cerbere:[-10010,-17770,-9550,-17170],colera:[-10960,-13660,-10500,-13020],grifeu:[-11120,-11420,-10440,-10360]} as const
export const inTown=(x:number,z:number)=>Object.values(towns).some(([a,b,c,d])=>x>a&&x<c&&z>b&&z<d)
/** The harbour of Colera, which OpenStreetMap leaves out: its floating piers
 *  and the quays with boats, read off the aerial photograph of the ICGC. */
export const coleraPort:Work[]=[
  {c:'pantalan',f:1,w:2.4,a:0,p:[-10402,-13272,-10442,-13300]},
  {c:'pantalan',f:1,w:2.4,a:0,p:[-10419,-13248.4,-10459.6,-13275]},
  {c:'pantalan',f:0,w:3,a:0,p:[-10380,-13307,-10420.5,-13334.5,-10443,-13337.5]},
  {c:'pantalan',f:0,w:3,a:0,p:[-10454.4,-13244,-10459,-13216]},
  {c:'pantalan',f:0,w:2.4,a:0,p:[-10476,-13300,-10482.5,-13240]}
]
