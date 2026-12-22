import {islandSea} from './swell.ts'

type Height=(x:number,z:number)=>number

// Offset from the game's reference surface. The sea mask has no depth,
// so the selector must neither uncover its skirt nor open new channels.
export function manualTide(height:Height){
  const waves=islandSea(height)
  let level=0
  function set(metres:number){
    if(!Number.isFinite(metres)||metres<0||metres>1.2)throw RangeError('Nivel fuera del escenario')
    level=metres
  }
  function surface(x:number,z:number,time:number,chop=1,size=0){
    return level+waves.surface(x,z,time,chop,size)
  }
  return {get level(){return level},set,surface,setWind:waves.setWind,exposure:waves.exposure}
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
