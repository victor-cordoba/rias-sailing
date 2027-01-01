import type {Texture} from 'three/webgpu'
import {smoothstep,texture,vec2} from 'three/tsl'
import type {Flow} from './shader-node.ts'
import {spread} from './ripple-tile.ts'

type Train={span:number,turn:number}

// Mean squared slope of this wave spectrum, averaged over the bilinear
// footprint of a texel. The test measures the actual tile at each level.
export const slopeEnergy={first:.94,fall:.19,floor:.25}

// A pixel projects to a strip. Across it, shorter facets remain visible
// than along it. Use the short axis for the mip. Fold back into GGX as
// soon as the long axis sees a substantial part of a repeating tile.
function band(tile:Texture,train:Train,uv:Flow,reach:Flow,length:Flow){
  const texels=reach.mul(tile.image.width/train.span)
  const lod=texels.max(1).log2().toVar()
  const n=texture(tile,uv).level(lod).xy.mul(2*spread).sub(spread).toVar()
  const c=Math.cos(train.turn),s=Math.sin(train.turn)
  const slope=vec2(n.x.mul(c).add(n.y.mul(s)),n.x.mul(s).sub(n.y.mul(c)))
  // The mean squared slope falls by ~0.19 per mip in this baked spectrum.
  // Limit compensation to the first four levels.
  const retained=lod.mul(-slopeEnergy.fall).add(slopeEnergy.first).max(slopeEnergy.floor)
  const resolved=smoothstep(.14,.82,length.div(train.span)).oneMinus()
    .mul(smoothstep(7,30,texels).oneMinus()).toVar()
  return {slope:slope.div(retained.sqrt()),resolved}
}

export function glintFacets(tile:Texture,trains:readonly Train[],turned:Flow[],
  range:Flow,rise:Flow,reach:Flow,lost:Flow){
  const length=reach.div(rise).toVar()
  const fine=band(tile,trains[3],turned[3],reach,length)
  // Offset the second sample to avoid counting the same slope twice.
  // Both trains still use exactly the transport of the physical clock.
  const wide=band(tile,trains[0],turned[0].add(vec2(.31,.47)),reach,length)
  const grazing=smoothstep(.003,.016,rise).mul(smoothstep(.12,.38,rise).oneMinus())
  const variance=lost.mul(.85).mul(smoothstep(4,16,range)).mul(grazing).toVar()
  const short=variance.mul(fine.resolved).toVar()
  const long=variance.sub(short).mul(wide.resolved).toVar()
  const slope=fine.slope.mul(short.sqrt()).add(wide.slope.mul(long.sqrt()))
  return {slope,lost:lost.sub(short).sub(long)}
}
