import {beachAt} from './beach-profile.ts'
import {seaGrid,type SeaLines} from './sea-grid.ts'
import {islandSea} from './swell.ts'
import {martinoShelter} from './martino-field.ts'
import {galicia} from './world.ts'

type Height=(x:number,z:number)=>number

// Offset from the game's reference surface. The sea mask has no depth,
// so the selector must neither uncover its skirt nor open new channels.
export function manualTide(height:Height){
  const waves=islandSea(height),shelter=galicia?martinoShelter(height):()=>1
  let level=0
  function set(metres:number){
    if(!Number.isFinite(metres)||metres<0||metres>1.2)throw RangeError('Nivel fuera del escenario')
    level=metres
  }
  function surface(x:number,z:number,time:number,chop=1,size=0){
    const y=waves.surface(x,z,time,chop,size)*shelter(x,z)
    const beach=beachAt(x,z)
    if(!beach)return level+y
    // Spread the last crest over the shallow slope. Keep the same
    // incoming phase across the run-up, so a single short wave can't
    // poke a chain of disconnected sand patches through the sea.
    const along=beach.northFacing?x:z,across=beach.northFacing?z:x
    const edge=beach.edge(along)
    const d=Math.abs(across-edge-level*beach.width(along)/beach.crest(along))
    if(d>=27)return level+y
    const f=Math.min(1,(27-d)/21)
    const gain=f*f*(3-2*f)*beach.fade(along)
    const incoming=waves.surface(beach.northFacing?x:edge-5,beach.northFacing?edge-5:z,
      time,chop,Math.max(size,4.65))
    const wash=0.18*Math.tanh(incoming/0.18)
    return level+y+(wash-y)*gain
  }
  // Heights of a whole grid. Only the beaches need the point by point wash.
  function grid(lines:SeaLines){
    const fill=seaGrid(lines)
    return (out:Float32Array,time:number,chop:number,cx:number,cz:number)=>
      fill(out,waves.direction,chop,time,cx,cz,level,waves.exposure,shelter,
        (x,z,size)=>beachAt(x,z)?surface(x,z,time,chop,size):undefined)
  }
  return {get level(){return level},set,surface,grid,setWind:waves.setWind,exposure:waves.exposure}
}

// Distance from a reference shoreline towards land, in local metres.
// Stop at the first dry cell. Never leap over a dune into the lagoon.
export function inland(height:Height,x:number,z:number,dx:number,dz:number,level:number,limit:number){
  if(level===0)return 0
  for(let d=0;d<=limit;d+=.25){
    if(height(x+dx*d,z+dz*d)>level)return d
  }
  return limit
}
