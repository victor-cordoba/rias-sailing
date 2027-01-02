import {Vector3,type PerspectiveCamera} from 'three/webgpu'
import {atHelm,chase,fit,fieldOf,focalOf,limit,onCourse,relative,stillSize,turn,type Anchor,type Format,type Pose,type Rig} from './cinema-camera.ts'

// Leave film(), used by the opening credits, lessons and QA, untouched.
// This gate only exists while the player has opened the camera controls.
const up=new Vector3(0,1,0)
const rad=Math.PI/180
export class CinemaLens{
  format:Format='16:9'
  rig:Rig='vista'
  pose=atHelm()
  printing=false
  mobile=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches
  native=18
  match(camera:PerspectiveCamera){
    this.native=this.pose.mm=limit(focalOf(camera.getEffectiveFOV(),camera.aspect),8,180)
  }
  get detached(){return this.rig!=='vista'}
  get gain(){return 2**this.pose.ev}
  get pixels(){return stillSize(this.format,this.mobile)}
  viewport(w:number,h:number){
    const area=fit(w,h,this.format)
    document.body.style.setProperty('--cine-width',area.width+'px')
    document.body.style.setProperty('--cine-height',area.height+'px')
    return this.printing?this.pixels:area
  }
  switchRig(next:Rig,boat:Anchor){
    if(next===this.rig)return
    const ev=this.pose.ev
    if(next==='vista')this.pose={...atHelm(),mm:this.native}
    else if(this.rig==='vista')this.pose=next==='seguir'?chase():onCourse(chase(),boat)
    else this.pose=next==='libre'?onCourse(this.pose,boat):relative(this.pose,boat)
    this.pose.ev=ev
    this.rig=next
  }
  place(camera:PerspectiveCamera,boat:Anchor,level:number){
    const p=this.rig==='seguir'?onCourse(this.pose,boat):this.pose
    if(this.detached){
      camera.position.set(p.x,level+p.y,p.z)
      camera.up.copy(up)
      camera.rotation.set(p.tilt*rad,-turn(p.yaw)*rad,0,'YXZ')
      camera.near=.12
    }else{
      // Start from this tick's compensated eye and roll, never the last pan.
      camera.rotateOnWorldAxis(up,-p.yaw*rad)
      camera.rotateX(p.tilt*rad)
    }
    camera.zoom=1
    camera.fov=fieldOf(p.mm,camera.aspect)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
}
