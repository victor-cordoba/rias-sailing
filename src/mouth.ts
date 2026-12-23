import type * as T from 'three/webgpu'
import type {Mouth} from './speech.ts'

// Where a head is on the picture that has just been drawn. Uses up `at`.
export function mouthOf(at:T.Vector3,cam:T.PerspectiveCamera,radius=.17,w=innerWidth,h=innerHeight):Mouth{
  const far=at.distanceTo(cam.position)
  at.project(cam)
  return {x:(at.x+1)*.5*w,y:(1-at.y)*.5*h,r:radius/far*cam.projectionMatrix.elements[5]*.5*h,
    seen:at.z<1&&Math.abs(at.x)<1&&Math.abs(at.y)<1}
}
