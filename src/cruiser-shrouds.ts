import * as T from 'three/webgpu'
import {sailColumns,sailRows} from './cloth-shape.ts'

type Point=[number,number,number]

// Standing rig of the cruiser: two pairs of swept spreaders, cap shrouds and
// diagonals, no backstay. Starboard coordinates of the hull, in metres; mirror
// X for port. Game estimates, not the builder's rigging plan.
export const cruiserRig={
  mastZ:-1.1,
  base:[1.543,1.077,-.229] as Point,
  lower:[1.163,6.05,-.651] as Point,
  upper:[.826,9.55,-.761] as Point,
  hounds:[0,12.82,-1.1] as Point,
  inner:[0,6.04,-1.1] as Point,
  middle:[0,9.55,-1.1] as Point,
  tack:[0,2.62,-1.1] as Point,
  wire:.009,boom:.062
}
const {base,lower,upper,hounds,inner,middle,tack,mastZ}=cruiserRig
/** Cap shroud in three spans and the two diagonals. */
export const cruiserWires:[Point,Point][]=[[base,lower],[lower,upper],[upper,hounds],[base,inner],[lower,middle]]
const spreaders=[lower,upper]
const toRad=Math.PI/180

/** Where a wire passes a height: distance from the mast axis and bearing from dead aft. */
function wireAt([a,b]:[Point,Point],y:number){
  const t=(y-a[1])/(b[1]-a[1])
  const x=a[0]+(b[0]-a[0])*t,z=a[2]+(b[2]-a[2])*t-mastZ
  return {reach:Math.hypot(x,z),bearing:Math.atan2(x,z)}
}
// The boom lies on the leeward shrouds when the sheet is right out. Find the
// first wire that its tube meets, allowing 6 mm for the joint.
export const cruiserBoomLimit=Math.min(...cruiserWires.filter(([a,b])=>a[1]<tack[1]&&b[1]>tack[1]).map(wire=>{
  const {reach,bearing}=wireAt(wire,tack[1])
  return bearing-Math.asin((cruiserRig.boom+cruiserRig.wire+.006)/reach)
}))/toRad
export const cruiserBoom=(angle:number)=>Math.max(-cruiserBoomLimit,Math.min(cruiserBoomLimit,angle))

/** How far a point of the mainsail may swing out, in radians from dead aft. */
export function cruiserSwing(y:number,reach:number){
  const room=.05/Math.max(reach,.14)
  let most=Math.PI
  for(const wire of cruiserWires){
    if(y<wire[0][1]||y>wire[1][1])continue
    const at=wireAt(wire,y)
    // Cloth nearer the mast than the wire swings past it. Fair that in.
    const inside=Math.max(0,at.reach-reach-.05)
    most=Math.min(most,at.bearing-room+2.4*inside)
  }
  for(const tip of spreaders){
    const out=Math.hypot(tip[0],tip[2]-mastZ),past=Math.max(0,reach-out-.1)
    // Wider than a row of the cloth, so the rows on either side both stop.
    const off=Math.max(0,Math.abs(y-tip[1])-.34)
    most=Math.min(most,Math.atan2(tip[0],tip[2]-mastZ)-room+2.6*off+2*past)
  }
  return most
}

// Lay the mainsail against the leeward spreaders and shrouds instead of
// letting it through them. Each point keeps its distance from the mast.
export function cruiserMainGuard(){
  const point=new T.Vector3(),inverse=new T.Quaternion()
  return (p:T.BufferAttribute|T.InterleavedBufferAttribute,boom:T.Object3D)=>{
    const angle=2*Math.atan2(boom.quaternion.y,boom.quaternion.w)
    // Well clear on a beat and on a close reach.
    if(Math.abs(angle)<.45)return
    const side=Math.sign(angle)
    inverse.copy(boom.quaternion).invert()
    for(let i=0;i<sailColumns*sailRows;i++){
      if(!(i%sailColumns))continue
      point.fromBufferAttribute(p,i).applyQuaternion(boom.quaternion).add(boom.position)
      const z=point.z-mastZ,reach=Math.hypot(point.x,z)
      if(reach<.12)continue
      const bearing=Math.atan2(side*point.x,z),most=cruiserSwing(point.y,reach)
      if(bearing<most-.12)continue
      // A soft stop, so the cloth folds on the wire without a crease.
      const held=.5*(bearing+most-Math.hypot(bearing-most,.03))
      point.x=side*reach*Math.sin(held)
      point.z=mastZ+reach*Math.cos(held)
      point.sub(boom.position).applyQuaternion(inverse)
      p.setXYZ(i,point.x,point.y,point.z)
    }
  }
}
