import * as T from 'three/webgpu'
import {shapeCloth} from './cloth-shape.ts'
import {hullGeometry} from './hull.ts'
import {j80Boom} from './j80-shrouds.ts'
import {cuts,headsailAngle} from './player-boat.ts'
import {rad} from './sim.ts'
import type {GhostPose} from './logbook.ts'

// Casco y velas translúcidos de la mejor marca. No choca con nada.
export function ghostBoat(scene:T.Scene){
  const root=new T.Group(),boom=new T.Group(),stay=new T.Group()
  root.name='Barco fantasma'
  const paint=new T.MeshBasicMaterial({color:0x9fe9ef,transparent:true,opacity:.3,depthWrite:false,side:T.DoubleSide})
  const hull=new T.Mesh(hullGeometry(24),paint)
  const mast=new T.Mesh(new T.CylinderGeometry(.06,.07,9.2,8).translate(0,5.4,-.65),paint)
  const columns=9,rows=13
  const sail=(parent:T.Group)=>{
    const m=new T.Mesh(new T.PlaneGeometry(1,1,columns-1,rows-1),paint)
    parent.add(m)
    return m.geometry.attributes.position as T.BufferAttribute
  }
  const {main,jib}=cuts.j80,major=sail(boom),front=sail(stay)
  boom.position.set(0,main[0],main[1])
  stay.position.set(0,jib[0],jib[1])
  root.add(hull,mast,boom,stay)
  root.traverse(o=>{o.frustumCulled=false;o.renderOrder=4})
  scene.add(root)
  const axis=new T.Vector3(0,jib[2],jib[4]).normalize()
  return (pose:GhostPose|undefined,near:number,time:number,height:(x:number,z:number)=>number)=>{
    // Out of the way while both boats share the same water.
    const clear=T.MathUtils.smoothstep(near,5,15)
    root.visible=!!pose&&clear>0
    if(!pose||!root.visible)return
    paint.opacity=.34*clear
    const angle=j80Boom(pose.boom),front0=headsailAngle(angle,0)
    root.position.set(pose.x,height(pose.x,pose.z),pose.z)
    root.rotation.set(0,-pose.heading*rad,-pose.heel*rad,'YXZ')
    boom.rotation.y=angle*rad
    stay.quaternion.setFromAxisAngle(axis,front0*rad)
    shapeCloth(major,main[2],main[3],main[4]??0,angle,.6,time,main[5]??0,columns,rows)
    shapeCloth(front,jib[2],jib[3],jib[4]??0,front0,.6,time,jib[5]??0,columns,rows)
    major.needsUpdate=front.needsUpdate=true
  }
}
