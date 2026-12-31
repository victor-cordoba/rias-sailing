import type {PerspectiveCamera} from 'three'
const rad=Math.PI/180
/** The eye of the star lessons: it looks at a direction of the sky past the
    boat, from as far astern as a tall screen needs to hold her sails. */
export function lookPast(camera:PerspectiveCamera,at:{x:number,z:number},level:number,az:number,alt:number,fov:number){
  const a=az*rad,b=alt*rad,back=22
  camera.position.set(at.x-Math.sin(a)*back,level+4.2,at.z+Math.cos(a)*back)
  camera.up.set(0,1,0)
  camera.lookAt(camera.position.x+Math.sin(a)*Math.cos(b),camera.position.y+Math.sin(b),camera.position.z-Math.cos(a)*Math.cos(b))
  if(camera.fov!==fov||camera.zoom!==1){
    camera.fov=fov
    camera.zoom=1
    camera.updateProjectionMatrix()
  }
  camera.updateMatrixWorld()
}
