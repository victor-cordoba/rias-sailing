import type {Frame} from './crew-frames.ts'

// Portrait opens at -15° from the face. Mirror that offset with the seat.
// In light air the boom can hunt about zero while the sailor stays put.
const rad=Math.PI/180,start=-15*rad,gooseneck=-1.22,gap=.14
export function dinghyPortrait(orbit:number,face:Frame,{side,duck}:{side:number,duck:number},boom:number){
  // Follow the sailor below the vang when crossing amidships. Measure across
  // the boom from the actual head joint, using the same radius as the scene.
  const elevation=.19-.1*duck,reach=1.28*Math.cos(elevation),angle=boom*rad
  const distance=Math.abs(face.p[0]*Math.cos(angle)-(face.p[2]-gooseneck)*Math.sin(angle))
  // Leave 14 cm for the spar, foot and near plane. Under the spar the
  // sightline can run parallel to it. Extend asin along its tangent at .8
  // to bound the turn rate when the boom opens beyond the orbit radius.
  const room=Math.max(0,distance-gap)/reach
  const limit=Math.asin(Math.min(.8,room))+5/3*Math.max(0,room-.8)
  const target=(Math.atan2(face.z[0],face.z[2])+start*side)*(1-duck)
  const bearing=angle+Math.max(-limit,Math.min(limit,target-angle))
  // With sailor and spar on the centreline, keep the original three-quarter
  // view clear of the sheet. The whole drag is free, even while paused.
  const centre=duck*(1-side*side)*Math.max(0,1-distance/(2*gap))
  return {yaw:bearing+start*centre+(orbit-start),elevation}
}
