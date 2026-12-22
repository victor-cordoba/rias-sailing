import {lagoon} from './coruxo-index.ts'
import {span} from './toralla-site.ts'

// Parse once, off the grid update path. Blue-green sediment and vegetation
// bands change the scatter colour only, never the depth or drag.
const w=lagoon.rows[0].length,h=lagoon.rows.length
const colour=Uint8Array.from(lagoon.rows.join(''),s=>parseInt(s,16))
const smooth=(x:number)=>x<=0?0:x>=1?1:x*x*(3-2*x)
const ca=Math.cos(span.angle),sa=Math.sin(span.angle)
export function coveLight(x:number,z:number){
  const u=(x-lagoon.west)/lagoon.step,v=(z-lagoon.north)/lagoon.step
  if(u<0||v<0||u>=w-1||v>=h-1)return 0
  const i=Math.floor(u),j=Math.floor(v),k=j*w+i,a=u-i,b=v-j
  const edge=Math.min(u,v,w-1-u,h-1-v)
  const offset=colour[k]*(1-a)+colour[k+1]*a
  const next=colour[k+w]*(1-a)+colour[k+w+1]*a
  const measured=(offset+(next-offset)*b)/15
  // Bright shallow sand can desaturate the source right at the beach.
  // Keep the short wading band connected instead of a dark rectangular cut.
  const front=smooth((z-4660)/160)*smooth((-5176-x)/252)*smooth((x+5954)/82)*smooth((5128-z)/77)
  return Math.max(measured,.81*front)*smooth(edge/8)
}

// Soft occlusion under the span. No hard edge at the end of a ramp.
export function underSpan(x:number,z:number){
  const dx=x-span.x,dz=z-span.z
  if(Math.abs(dx)>201||Math.abs(dz)>230)return 0
  const d=Math.abs(dx*ca-dz*sa),s=Math.abs(dx*sa+dz*ca)
  return smooth((span.length*.5+13-s)/16)*smooth((11.8-d)/9.1)
}
