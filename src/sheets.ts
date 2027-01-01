// The map is a list of sheets: rectangles of relief, photograph and seabed
// that share one grid of metres, one origin and one net of 4096 m tiles.
// The first is the ría de Vigo, as it always was. The second carries on to
// the north: the rías of Pontevedra and Arousa, with their islands. The third
// is the ría of Muros and Noia, and the fourth only the open sea off Corrubedo.
// The maps away from Galicia are one sheet each, on a net of their own; the
// one of Creus is two, so that its seabed arrives in two files.
// See GEODATA.md, «Lámina norte», for the sources and for adding a zone.
import {zones} from './norte/zones.ts'
import {far,world,type Far} from './world.ts'

export type Extent={x:number,z:number,width:number,depth:number}
export type Sheet=Extent & {
  id:string
  /** Signed relief, VIG2 at 32 m in gzip. The first sheet travels in the bundle. */
  relief?:string
  /** Overview photograph, and depth, bottom and shore at 16 m a pixel. */
  atlas:string,seabed:string
  /** Finer relief, VIG2 at 8 m: one file for each patch. */
  patches:readonly string[]
  /** Tiles with their own photograph, buildings, trees and shore rocks. */
  photos:readonly string[],homes:readonly string[],trees:readonly string[],rocks:readonly string[]
  /** Islands and capes without towns: rock and heath instead of gardens. */
  wild:readonly string[]
}

export const span=4096
const origin=world.net??{x:world.bounds.x,z:world.bounds.z}
const write=(n:number)=>n<0?'n'+-n:String(n)
/** Column and row from the corner of the first sheet. West and north of it
 *  the numbers are negative and «n» stands for the sign: 3-n2. */
export const tileKey=(col:number,row:number)=>write(col)+'-'+write(row)
export const tileAt=(x:number,z:number)=>tileKey(Math.floor((x-origin.x)/span),Math.floor((z-origin.z)/span))
export function tileCorner(key:string){
  const [col,row]=key.split('-').map(n=>Number(n.replace('n','-')))
  return {x:origin.x+span*col,z:origin.z+span*row}
}
/** Metres from a point to a rectangle, 0 inside. */
export const away=(x:number,z:number,e:Extent)=>
  Math.hypot(Math.max(e.x-x,0,x-e.x-e.width),Math.max(e.z-z,0,z-e.z-e.depth))
export const awayFromTile=(x:number,z:number,key:string)=>away(x,z,{...tileCorner(key),width:span,depth:span})

const homeTiles=(
  '1-0 1-7 2-1 2-2 2-3 2-6 2-7 3-1 3-2 3-3 3-4 3-5 3-6 3-7 4-0 4-1 4-2 4-3 4-4 4-5 4-6 4-7 5-0 5-1 5-2 5-3 5-4 6-0 6-1 6-2 6-3 7-0 7-1 7-2 8-0 8-1'
).split(' ')
export const vigo:Sheet={
  id:'vigo',x:-22016,z:-14848,width:38912,depth:30720,atlas:'ria.webp',seabed:'fondo.webp',patches:[],
  photos:[...homeTiles,'1-3','1-4','2-4'],homes:homeTiles,trees:homeTiles,
  // Those with rocks on the shore. Vigo keeps the quays built by hand.
  rocks:('1-0 1-7 2-1 2-2 2-3 2-6 2-7 3-1 3-2 3-3 3-4 3-5 3-6 3-7 4-0 4-1 4-2 4-3 4-4 5-0 5-2 5-4 6-1 6-2 6-3 7-0 7-1 7-2 8-0').split(' '),
  // The south of Ons, which the north sheet completes.
  wild:['0-0','1-0']
}
// South to north, from Ons and Pontevedra to Corrubedo and the Ulla.
const northTiles=(
  '1-n1 2-n1 3-n1 4-n1 5-n1 6-n1 7-n1 2-n2 3-n2 5-n2 6-n2 7-n2 n1-n3 1-n3 2-n3 3-n3 4-n3 n2-n4 n1-n4 0-n4 2-n4 3-n4 4-n4 n1-n5 0-n5 1-n5 2-n5 3-n5 4-n5 n2-n6 n1-n6 0-n6 1-n6 2-n6 3-n6 4-n6 5-n6 n1-n7 1-n7 2-n7 3-n7 4-n7 5-n7 n1-n8 1-n8 2-n8 3-n8 4-n8 5-n8 n1-n9 3-n9 5-n9 6-n9'
).split(' ')
export const norte:Sheet={
  id:'norte',x:-30208,z:-51712,width:47104,depth:36864,
  relief:'norte.bin',atlas:'norte.webp',seabed:'fondo-norte.webp',patches:zones.filter(z=>z.sheet!=='muros').flatMap(z=>z.patches),
  photos:northTiles,homes:northTiles,trees:northTiles,rocks:northTiles.filter(key=>!['7-n1', '3-n2', '4-n3', '0-n4', '4-n5', '5-n6', '5-n7'].includes(key)),
  wild:['1-n1','n1-n3','n2-n4','0-n4']
}
// Porto do Son, Noia, Muros and the beaches outside Monte Louro.
const murosTiles='0-n10 n1-n10 n2-n10 2-n11 1-n11 0-n11 n1-n11 n2-n11 n3-n11 2-n12 1-n12 0-n12 n1-n12 n2-n12 n3-n12 n4-n12 n3-n13'.split(' ')
export const muros:Sheet={
  id:'muros',x:-38400,z:-68096,width:32768,depth:16384,
  relief:'muros.bin',atlas:'muros.webp',seabed:'fondo-muros.webp',patches:zones.filter(z=>z.sheet==='muros').flatMap(z=>z.patches),
  photos:murosTiles,homes:murosTiles,trees:murosTiles,rocks:murosTiles,
  wild:[]
}
// The cape of Corrubedo touches the edge of the second sheet. This strip of
// water, without a single tile of land, gives room to sail round it.
export const poniente:Sheet={
  id:'poniente',x:-38400,z:-51712,width:8192,depth:36864,
  relief:'poniente.bin',atlas:'poniente.webp',seabed:'fondo-poniente.webp',patches:[],
  photos:[],homes:[],trees:[],rocks:[],wild:[]
}
function foreign({id,bounds,south,tiles}:Far):Sheet[]{
  const sheet=(id:string,z:number,depth:number,seabed:string):Sheet=>{
    const own=tiles.filter(key=>{const t=tileCorner(key).z;return t>=z&&t<z+depth})
    return {id,...bounds,z,depth,atlas:'mapa.webp',seabed,patches:[],photos:own,homes:own,trees:own,rocks:own,wild:[]}
  }
  const end=bounds.z+bounds.depth
  return south?[sheet(id,bounds.z,south.z-bounds.z,'fondo.webp'),sheet(id+'-sur',south.z,end-south.z,south.seabed)]:[sheet(id,bounds.z,bounds.depth,'fondo.webp')]
}
export const sheets:readonly Sheet[]=far?foreign(far):[vigo,norte,muros,poniente]

/** The whole map, for the charts and for keels. */
export const extent:Extent=(()=>{
  const x=Math.min(...sheets.map(s=>s.x)),z=Math.min(...sheets.map(s=>s.z))
  return {x,z,width:Math.max(...sheets.map(s=>s.x+s.width))-x,depth:Math.max(...sheets.map(s=>s.z+s.depth))-z}
})()
