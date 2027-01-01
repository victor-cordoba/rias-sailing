import {randeWater} from './rande-relieve.ts'
import {vaoGrid,vaoSurface} from './vao-site.ts'
import {torallaSurface} from './toralla-site.ts'
import {samilGrid,samilSurface} from './samil-site.ts'
import {lagaresSurface} from './lagares-site.ts'
import {breakwater,museumSurface} from './alcabre-site.ts'
import {terminal,apronSurface} from './bouzas-site.ts'
import {straitSurface} from './simon-site.ts'
import {guixarHeight} from './guixar.ts'
import {dikeHeight,bend,marketHeight} from './cangas.ts'
import {armHeight,promenadeHeight} from './harbour-arms.ts'
import {apronHeight,domaio} from './domaio.ts'
import {front,quayHeight} from './waterfront.ts'
import {paseoGrids,paseoSurface} from './paseo-site.ts'
import {canidoBasin,canidoEdge} from './canido-site.ts'
import {sunk} from './norte/morrazo-ground.ts'

// Shared by the navigation checks, chart and renderer. VIG1 stores metre
// elevations, in row order from the north-west vertex. The sea is a mask.
export const decode=(encoded:string|Uint8Array<ArrayBuffer>)=>unpack(typeof encoded==='string'?Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)):encoded)
/** A grid of its own file, in one array: below zero it is sea. */
export const sheet=(bytes:Uint8Array<ArrayBuffer>)=>unpack(bytes,true)
/** The same once out of its gzip, without waiting. */
export const sheetOf=(raw:Uint8Array<ArrayBuffer>)=>read(new DataView(raw.buffer,raw.byteOffset,raw.byteLength),true)
async function unpack(bytes:Uint8Array<ArrayBuffer>,sheet=false) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  return read(new DataView(await new Response(stream).arrayBuffer()),sheet)
}
function read(view:DataView,sheet:boolean) {
  const width = view.getUint16(4, true), rows = view.getUint16(6, true)
  const x0 = view.getInt32(8, true), z0 = view.getInt32(12, true)
  const step = view.getUint32(16, true)
  const count = width * rows
  // VIG2 keeps decimetres over -10 m, from the 2 m relief of the Xunta, with
  // a submerged slope that places the shoreline between two vertices.
  // VIG3 and VIG4 are both again, each height told from the plane of its three
  // neighbours already read: the same numbers in fewer bytes (scripts/arranque).
  const kind=view.getUint32(0)-0x56494731,plane=kind>1,fine=kind%2===1,unit=fine?.1:1
  const signed=fine?new Float32Array(count):undefined
  if (kind<0||kind>3 || !step || view.byteLength !== 20 + count * 2) {
    throw new Error('Tesela VIG1 inválida')
  }
  // The sheets of their own file keep one array: below zero it is sea.
  const land = sheet&&signed?signed:new Float32Array(count)
  let y = 0,peak=0,corner=0
  const row=new Int32Array(plane?width:0)
  const packed=new Uint8Array(view.buffer,view.byteOffset)
  for (let i = 0; i < count; i++) {
    const column=i%width
    if(!column)y=corner=0
    const v = packed[20+i] | (packed[20+count+i] << 8)
    y += (v >>> 1) ^ -(v & 1)
    if(plane){
      const above=row[column]
      y+=above-corner
      corner=above
      row[column]=y
    }
    if(y<0||y*unit>2000)throw Error('Cota VIG1 fuera de rango')
    if(signed)signed[i]=y*unit-10
    if(land!==signed)land[i] = signed?Math.max(0,signed[i]):y
    if(land[i]>peak)peak=land[i]
  }
  // Monterreal has its own photograph and the capes share that of their tile.
  // The Cíes keep the finish they had with the older relief.
  if(sheet&&signed)return grid(x0,z0,step,width,rows,land,signed,peak,'sheet')
  if(signed)return grid(x0,z0,step,width,rows,land,signed,peak,x0===-10432?'xunta':x0< -12900?'mdt':'cabo')
  const surface=land.slice()
  // A skirt closes each coastal triangle below the water. It is never a sounding.
  for(let i=0;i<count;i++)if(!land[i]){
    surface[i]=-Math.max(2,land[i-width]||0,land[i+width]||0,
      i%width?land[i-1]:0,(i+1)%width?land[i+1]:0)
  }
  return grid(x0,z0,step,width,rows,land,surface,peak)
}

export function grid(x0:number,z0:number,step:number,width:number,rows:number,
  land:Float32Array,surface:Float32Array,peak:number,source:'san-simon'|'samil'|'vao'|'paseo'|'mdt'|'xunta'|'cabo'|'sheet'='mdt',joints:readonly string[]=[]){
  const east=x0+(width-1)*step, south=z0+(rows-1)*step
  function contains(x:number,z:number){return x>=x0&&x<=east&&z>=z0&&z<=south}
  function sample(x:number,z:number){
    const a=(x-x0)/step,b=(z-z0)/step
    const i=Math.min(Math.floor(a),width-2),j=Math.min(Math.floor(b),rows-2)
    const k=j*width+i,u=a-i,v=b-j
    return u+v<=1 ? surface[k]*(1-u-v)+surface[k+1]*u+surface[k+width]*v
      : surface[k+width+1]*(u+v-1)+surface[k+width]*(1-u)+surface[k+1]*(1-v)
  }
  return {width,rows,x0,z0,east,south,step,land,surface,contains,sample,peak,source,joints,interpolated:!['mdt','xunta','cabo','sheet'].includes(source)}
}

export type Grid=Awaited<ReturnType<typeof decode>>

// Refine continuous 32 m triangles. Keep their original sampled heights
// separate from local edits, just like a measured patch.
function districtGrid(base:Grid,source:'san-simon'|'samil'|'vao'|'paseo',
  extent:{x0:number,z0:number,east:number,south:number},
  shape:(x:number,z:number,original:number)=>number,joints:readonly string[]=[]){
  const {x0,z0,east,south}=extent,step=8,width=(east-x0)/step+1,rows=(south-z0)/step+1
  const land=new Float32Array(width*rows),surface=new Float32Array(width*rows)
  let peak=0
  for(let j=0;j<rows;j++)for(let i=0;i<width;i++){
    const k=j*width+i,x=x0+i*step,z=z0+j*step
    const original=base.sample(x,z)
    land[k]=Math.max(0,original)
    surface[k]=shape(x,z,original)
    peak=Math.max(peak,land[k],surface[k])
  }
  return grid(x0,z0,step,width,rows,land,surface,peak,source,joints)
}

/** Several sheets in one file: «FIN1», how many, the size of each, and they. */
export function unbundle(file:ArrayBuffer){
  const view=new DataView(file),count=view.getUint32(4,true),sheets:Uint8Array<ArrayBuffer>[]=[]
  if(view.getUint32(0)!==0x46494e31)throw Error('Relieve inválido')
  for(let i=0,at=8+4*count;i<count;i++){
    const size=view.getUint32(8+4*i,true)
    sheets.push(new Uint8Array(file,at,size))
    at+=size
  }
  return sheets
}

export async function coastField(encoded:string|Uint8Array<ArrayBuffer>,detail:string|readonly Uint8Array<ArrayBuffer>[]){
  const [base,...patches]=await Promise.all([encoded,...typeof detail==='string'?detail.trim().split(/\s+/):detail].map(decode))
  if(base.step!==32)throw Error('Paso de la ría inválido')
  randeWater(base,patches)
  if(base.contains(terminal.x,terminal.z)){
    for(let z=928;z<=1504;z+=base.step)for(let x=-2912;x<=-1888;x+=base.step){
      if(!base.contains(x,z))continue
      const k=(z-base.z0)/base.step*base.width+(x-base.x0)/base.step
      base.surface[k]=apronSurface(x,z,base.surface[k])
    }
  }
  // The coarse relief reads the Baiona breakwater as a string of 1 m shoals.
  // The mole is built in stone, so the ground under it returns to the sea.
  for(let z=13184;z<=13312;z+=32)for(let x=-9760;x<=-9376;x+=32){
    if(!base.contains(x,z))continue
    const k=(z-base.z0)/32*base.width+(x-base.x0)/32
    if(base.land[k]<=2)base.surface[k]=-2
  }
  // Canido: the basin is water again, under the fine grid of Toralla too.
  for(let z=5440;z<=5536;z+=32)for(let x=-6144;x<=-5888;x+=32){
    if(!base.contains(x,z))continue
    const k=(z-base.z0)/32*base.width+(x-base.x0)/32
    if(canidoBasin(x,z,base.land[k])<0)base.surface[k]=z===5536&&x>= -6016?canidoEdge(x):-2
  }
  // Panxón: the coarse relief spreads the mole and its rocks into a flat
  // shelf. The mole is built in stone, so that ground returns to the sea.
  for(let z=11328;z<=11424;z+=32)for(let x=-8096;x<=-7904;x+=32){
    if(!base.contains(x,z)||z===11328&&x< -8000)continue
    const k=(z-base.z0)/32*base.width+(x-base.x0)/32
    if(base.land[k]<=2)base.surface[k]=-2
  }
  // Aldán: the coarse relief fills the basin behind the jetty and the foot
  // of the quay with a flat shelf. The stone is built, so they are sea again.
  for(const [x,z] of [[-7840,-4288],[-7808,-4288],[-7776,-4288],[-7808,-4320],[-7744,-4256],[-7712,-4224]]){
    if(!base.contains(x,z))continue
    const k=(z-base.z0)/32*base.width+(x-base.x0)/32
    if(base.land[k]<=2)base.surface[k]=-2
  }
  // Ons: two vertices of 1 m draw a tongue of grass along the jetty of
  // O Curro. The flight of 2023 shows water, and the stone is built apart.
  for(const [x,z] of [[-16672,-14816],[-16640,-14816]]){
    if(!base.contains(x,z))continue
    const k=(z-base.z0)/32*base.width+(x-base.x0)/32
    if(base.land[k]<=2)base.surface[k]=-2
  }
  // Moaña, O Con, Bueu, Beluso and Punta Lagoa: the same, vertex by vertex.
  for(const [x,z] of sunk){
    if(!base.contains(x,z))continue
    const k=(z-base.z0)/32*base.width+(x-base.x0)/32
    if(base.land[k]<=2)base.surface[k]=-2
  }
  const isles={x0:7936,z0:-7456,east:8384,south:-6816}
  const covers=({x0,z0,east,south}:typeof isles)=>base.contains(x0,z0)&&base.contains(east,south)
  if(covers(isles))patches.push(districtGrid(base,'san-simon',isles,straitSurface))
  if(covers(samilGrid))patches.push(districtGrid(base,'samil',samilGrid,
    (x,z,original)=>lagaresSurface(x,z,samilSurface(x,z,original))))
  if(covers(vaoGrid))patches.push(districtGrid(base,'vao',vaoGrid,vaoSurface))
  // The seafront of Baiona lies across the corner of three tiles. Its coarse
  // vertices change too, so that all three fine grids share their edges.
  if(paseoGrids.every(covers)){
    const {x0:west,z0:north}=paseoGrids[0],{east,south}=paseoGrids[2]
    for(let z=north;z<=south;z+=32)for(let x=west;x<=east;x+=32){
      const k=(z-base.z0)/32*base.width+(x-base.x0)/32
      base.surface[k]=paseoSurface(x,z,base.surface[k])
    }
    for(const g of paseoGrids)patches.push(districtGrid(base,'paseo',g,paseoSurface,g.joints))
  }
  return join(base,patches,true)
}

/** A sheet made apart: signed relief at 32 m, and its patches at 8 m. */
export async function sheetField(relief:ArrayBuffer,detail:readonly ArrayBuffer[]){
  const [base,...patches]=await Promise.all([relief,...detail].map(data=>unpack(new Uint8Array(data),true)))
  if(base.step!==32)throw Error('Paso de la lámina inválido')
  return join(base,patches)
}
/** One sheet after another: the first that holds a point answers. */
export function joinSheets(fields:readonly {base:Grid,height:(x:number,z:number)=>number}[]){
  return (x:number,z:number)=>{
    for(let i=0;i<fields.length;i++)if(fields[i].base.contains(x,z))return fields[i].height(x,z)
    return NaN
  }
}

function join(base:Grid,patches:Grid[],sites=false){
  // Every fine grid is wholly contained in one 4096 m tile. Index
  // once when validating, including samples on the south/east boundary.
  const stride=1+Math.floor((base.east-base.x0)/4096)
  const index=new Array<Grid[]|undefined>(stride*(1+Math.floor((base.south-base.z0)/4096)))
  let peak=base.peak
  for(const p of patches){
    const col=Math.floor((p.x0-base.x0)/4096),row=Math.floor((p.z0-base.z0)/4096)
    const west=base.x0+4096*col,north=base.z0+4096*row
    const key=col+stride*row
    const bucket=index[key]??[]
    if(p.step!==8||!base.contains(p.x0,p.z0)||!base.contains(p.east,p.south)||
      p.x0<west+(p.joints.includes('west')?0:1)||p.east>west+4096-(p.joints.includes('east')?0:1)||
      p.z0<north+(p.joints.includes('north')?0:1)||p.south>north+4096-(p.joints.includes('south')?0:1)||
      [p.x0,p.z0,p.east,p.south].some(n=>n%base.step)||
      bucket.some(q=>q.east>=p.x0&&q.x0<=p.east&&q.south>=p.z0&&q.z0<=p.south))
      throw Error('Detalle de puerto fuera de su tesela '+[p.source,p.x0,p.z0,p.east,p.south])
    bucket.push(p)
    index[key]=bucket
    peak=Math.max(peak,p.peak)
    // Match every signed edge vertex to the coarser triangle. Blend the
    // first two 32 m cells inside. No second surface under the patch.
    for(let j=0;j<p.rows;j++)for(let i=0;i<p.width;i++){
      const free=(side:string,n:number)=>p.joints.includes(side)?Infinity:n
      const d=p.step*Math.min(free('west',i),free('north',j),free('east',p.width-1-i),free('south',p.rows-1-j))
      const band=['xunta','cabo','sheet'].includes(p.source)?32:64
      if(d>=band)continue
      const t=d/band,weight=t*t*(3-2*t),k=j*p.width+i
      const edge=base.sample(p.x0+i*p.step,p.z0+j*p.step)
      p.surface[k]=edge*(1-weight)+p.surface[k]*weight
    }
    if(!sites)continue
    // Only the signed display/contact surface changes. Keep the original
    // sampled heights, all patch borders and other ports untouched.
    const vigo=p.contains(front.x,front.z)
    const cangas=p.contains(bend.x,bend.z)
    const toralla=p.x0===-6528&&p.z0===4256
    const alcabre=p.contains(breakwater.x,breakwater.z)
    if(toralla||vigo||cangas||alcabre||p.contains(domaio.x,domaio.z)){
      for(let j=1;j<p.rows-1;j++)for(let i=1;i<p.width-1;i++){
        const k=j*p.width+i
        const x=p.x0+i*p.step,z=p.z0+j*p.step
        const h=p.surface[k]
        if(toralla)p.surface[k]=canidoBasin(x,z,torallaSurface(x,z,h))
        else if(alcabre)p.surface[k]=museumSurface(x,z,h)
        else if(cangas)p.surface[k]=marketHeight(x,z,dikeHeight(x,z,h))
        else if(vigo)p.surface[k]=guixarHeight(x,z,promenadeHeight(x,z,armHeight(x,z,quayHeight(x,z,h))))
        else p.surface[k]=apronHeight(x,z,h)
      }
    }
  }
  function height(x:number,z:number){
    if(!base.contains(x,z))return NaN
    const bucket=index[Math.floor((x-base.x0)/4096)+stride*Math.floor((z-base.z0)/4096)]
    if(bucket)for(let i=0;i<bucket.length;i++){
      const p=bucket[i]
      if(p.contains(x,z))return Math.max(0,p.sample(x,z))
    }
    return Math.max(0,base.sample(x,z))
  }
  return {base,patches,height,peak}
}
