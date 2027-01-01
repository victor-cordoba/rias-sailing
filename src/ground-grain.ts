import * as T from 'three/webgpu'
import {positionLocal,texture,vec2,vec3} from 'three/tsl'
import {landImage} from './land-cover.ts'

// The aerial photograph runs out at half a metre to the pixel. From a boat
// at a hundred metres that is a smear, so its light and shade are carried on
// by three flown scans (scripts/costa/suelo_cerca.py): sand in red, thin
// grass in green, stony earth in blue. All three average one half, so the
// mipmaps fade them out with distance and the photograph is left alone.
let map:T.Texture|undefined
function scans(){
  if(!map){
    map=landImage('suelo-cerca')
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=8
  }
  return map
}

/** Two sizes without a common period, one turned: the pattern never lines
 *  up. `broad` breaks the edges of a stain and `grain` averages zero. */
export function groundGrain(){
  const q=positionLocal
  const broad=texture(scans(),vec2(q.x.mul(.8).add(q.z.mul(.6)),q.z.mul(.8).sub(q.x.mul(.6))).div(53)).rgb.sub(.5)
  const fine=texture(scans(),q.xz.add(vec2(q.y,q.y.mul(.7))).div(11.3)).rgb.sub(.5)
  return {broad,fine,grain:broad.mul(.85).add(fine)}
}

/** Dry tufts, darker than the earth around them. */
export const tuft=vec3(.175,.160,.078)
