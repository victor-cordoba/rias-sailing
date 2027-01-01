import type {Moor} from '../moored-fleet.ts'
import type {Beacon} from '../beacons.ts'
import type {Obstacle} from '../navigation.ts'

type Kind='box'|'wall'|'balcony'|'pane'|'rubble'|'hull'|'car'
/** Brushes of port.ts, in metres along and across a site. */
export type Site={
  put:(c:number,u:number,y:number,v:number,w:number,h:number,d:number,kind?:Kind)=>void
  solid:(u:number,v:number,w:number,d:number)=>void
  quay:(u:number,v:number,w:number,d:number,top?:number)=>void
  slope:(c:number,u:number,v:number,width:number,thickness:number,run:number,h0:number,h1:number)=>void
  moor:Moor
  at:(u:number,v:number)=>{x:number,z:number}
}
export type Area=(x:number,z:number,angle:number,floating?:boolean)=>Site
type Ground=(x:number,z:number)=>number

/** A stretch of the coast of the north sheet. Each one lives in its own file,
 *  so that several people can work at once. See GEODATA.md. */
export type Zone={
  name:string
  /** The sheet that holds its patches, «norte» unless told. */
  sheet?:'norte'|'muros'
  /** Harbours and streets are drawn within `reach` metres of this point. */
  x:number,z:number,reach:number
  /** Departures, with the hint of the picker. Each needs public/ajustes/<name>.webp. */
  starts:{name:string,note:string,x:number,z:number,look:number,course?:number}[]
  /** Lighthouses and lights, for the night and for the chart. */
  beacons:Beacon[]
  landmarks:{name:string,x:number,z:number,y:number}[]
  /** Finer relief at 8 m, with .bin: files of public/geodata, made by scripts/costa/relieve/parche.py. */
  patches:string[]
  /** Rocks and posts without a wall of their own. */
  rocks?:Obstacle[]
  /** Discs where the houses read from the flight give way to your own. */
  pads:{x:number,z:number,r:number}[]
  /** Quays, sheds and boats. It runs twice and must do the same both times:
   *  at the start only its solids count, on approach only its drawings do. */
  works?:(area:Area,height:Ground)=>void
}
