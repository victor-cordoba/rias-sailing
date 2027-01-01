import {sheet,type Grid} from './height-field.ts'
import {coastStrips} from './poniente-land.ts'

// Relief of the maps away from the Rías: one grid of 32 m for the whole map
// and fine grids of 8 m, each inside one tile (scripts/mapas/relieve.py).
// Both hold decimetres with a submerged slope, so the shoreline falls where
// OpenStreetMap draws it. Same shape as the relief of the Rías.
export async function farField(relief:Uint8Array<ArrayBuffer>,fine:string|readonly Uint8Array<ArrayBuffer>[],rock:Uint8Array<ArrayBuffer>[]=[],coasts:{name:string,bytes:Uint8Array<ArrayBuffer>}[]=[]){
  // One array for each grid: the south of Creus doubled what stays in memory.
  const [base,...patches]=await Promise.all([sheet(relief),...(typeof fine==='string'?fine.trim().split(/\s+/).filter(Boolean).map(t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0))):fine).map(sheet)])
  if(base.step!==32)throw Error('Paso del mapa inválido')
  const stride=1+Math.floor((base.east-base.x0)/4096),index=new Map<number,Grid[]>()
  const keyAt=(x:number,z:number)=>Math.floor((x-base.x0)/4096)+stride*Math.floor((z-base.z0)/4096)
  let peak=base.peak
  for(const p of patches){
    if(p.step!==8||keyAt(p.x0,p.z0)!==keyAt(p.east-1,p.south-1)||[p.x0,p.z0,p.east,p.south].some(n=>n%32))throw Error('Detalle fuera de su tesela '+[p.x0,p.z0])
    const key=keyAt(p.x0,p.z0)
    index.set(key,[...index.get(key)??[],p])
    peak=Math.max(peak,p.peak)
    // The edge lies on the coarse triangles and eases into the fine relief.
    for(let j=0;j<p.rows;j++)for(let i=0;i<p.width;i++){
      const d=8*Math.min(i,j,p.width-1-i,p.rows-1-j)
      if(d>=32)continue
      const t=d/32,weight=t*t*(3-2*t),k=j*p.width+i
      p.surface[k]=base.sample(p.x0+i*8,p.z0+j*8)*(1-weight)+p.surface[k]*weight
    }
  }
  // Outcrops of 2 m over both, for coasts known by their rock. They may cross
  // tiles; their edge eases into whatever lies under it.
  function under(x:number,z:number){
    for(const p of index.get(keyAt(x,z))??[])if(p.contains(x,z))return p.sample(x,z)
    return base.sample(x,z)
  }
  const crags=await Promise.all(rock.map(sheet))
  for(const c of crags){
    if(c.step!==2||[c.x0,c.z0,c.east,c.south].some(n=>n%32)||!base.contains(c.x0,c.z0)||!base.contains(c.east,c.south))throw Error('Roca fuera de la cuadrícula '+[c.x0,c.z0])
    peak=Math.max(peak,c.peak)
    for(let j=0;j<c.rows;j++)for(let i=0;i<c.width;i++){
      const d=2*Math.min(i,j,c.width-1-i,c.rows-1-j)
      if(d>=32)continue
      const t=d/32,weight=t*t*(3-2*t),k=j*c.width+i
      c.surface[k]=under(c.x0+2*i,c.z0+2*j)*(1-weight)+c.surface[k]*weight
    }
  }
  const strip=coasts.length?await coastStrips(coasts,under):undefined
  if(strip)peak=Math.max(peak,strip.peak)
  function height(x:number,z:number){
    if(!base.contains(x,z))return NaN
    const own=strip?.find(x,z)
    if(own)return Math.max(0,own.sample(x,z))
    for(const c of crags)if(c.contains(x,z))return Math.max(0,c.sample(x,z))
    const bucket=index.get(keyAt(x,z))
    if(bucket)for(const p of bucket)if(p.contains(x,z))return Math.max(0,p.sample(x,z))
    return Math.max(0,base.sample(x,z))
  }
  return {base,patches,crags,strip,height,peak}
}
