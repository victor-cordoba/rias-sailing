import * as T from 'three/webgpu'
import {mastY,mastHead,mastZ} from './cat-rig.ts'
import {sailColumns,sailRows} from './cloth-shape.ts'

// The jib of the Cat 16 overlaps the mast, as on the Hobie 16: its leech has
// to go round the front of the spar on every tack. Keep the cloth on one side
// of the mast and, while the clew crosses, gather it against the fore face.
// Hull coordinates in metres. `mastClear` and `mastFore` are the room kept
// from the mast axis, to the side and ahead. Down by the clew there is more,
// for the block that hangs from it and the two sheets that turn round the spar.
export const mastClear=.05,mastFore=.066,clewRoom=.05
export const mastRoom=(y:number)=>clewRoom*(1-T.MathUtils.smoothstep(y,1,1.6))
/** Half width that the cloth has to keep at a distance aft of the mast axis. */
export function mastLane(aft:number,room=0){
  const fore=mastFore+room,clear=mastClear+room
  if(aft<=-fore)return 0
  if(aft<0)return clear*Math.sqrt(1-(aft/fore)**2)
  // Faired away behind the spar, where the cloth is free again.
  const u=Math.min(1,Math.max(0,(aft-.06)/.22))
  return clear*(1-u*u*(3-2*u))
}
/** Which side the sail lies on, from -1 to 1, by where its clew would be. */
export const mastSide=(clewX:number)=>Math.max(-1,Math.min(1,clewX/.06))

export function mastGuard(){
  const point=new T.Vector3(),inverse=new T.Quaternion()
  const last=sailColumns*sailRows-1
  return (p:T.BufferAttribute|T.InterleavedBufferAttribute,jib:T.Object3D)=>{
    inverse.copy(jib.quaternion).invert()
    const side=mastSide(point.fromBufferAttribute(p,last).applyQuaternion(jib.quaternion).x)
    const way=side<0?-1:1,gather=1-Math.abs(side)
    for(let i=0;i<=last;i++){
      const column=i%sailColumns
      if(!column)continue
      // The luff stays on its wire, also where the wire meets the mast.
      const hold=Math.min(1,p.getZ(i)/.16)
      if(hold<=0)continue
      point.fromBufferAttribute(p,i).applyQuaternion(jib.quaternion).add(jib.position)
      if(point.y<mastY-.08||point.y>mastHead)continue
      const room=mastRoom(point.y),ahead=mastFore+room
      const fore=mastZ(point.y)-ahead
      let aft=point.z-fore
      if(aft<=0)continue
      // In the lane of the mast the cloth bunches forward as the clew crosses.
      const lane=1-T.MathUtils.smoothstep(Math.abs(point.x),mastClear+room,3*(mastClear+room))
      aft*=1-gather*lane*hold
      const width=hold*mastLane(aft-ahead,room)
      point.z=fore+aft
      if(way*point.x<width)point.x=way*width
      point.sub(jib.position).applyQuaternion(inverse)
      p.setXYZ(i,point.x,point.y,point.z)
    }
  }
}
