import * as T from 'three/webgpu'
import {mate,type SkipperId} from './skipper.ts'
import {overTheRail} from './overboard.ts'
import {swimmer} from './swimmer.ts'
import {fleet} from './fleet.ts'
import type {State} from './sim.ts'

const {lerp,smoothstep}=T.MathUtils
// Horseshoe-free ring and dan buoy, both thrown by the crew. The flag stands
// two metres clear of the water: from the helm it is what stays in sight.
function marker(){
  const root=new T.Group()
  root.name='Aro y percha'
  const orange=new T.MeshStandardMaterial({color:0xf2571c,roughness:.6}),white=new T.MeshStandardMaterial({color:0xeef1ec,roughness:.6})
  const ring=new T.Group()
  ring.add(new T.Mesh(new T.TorusGeometry(.3,.068,12,36),orange))
  for(let i=0;i<4;i++){
    const band=new T.Mesh(new T.TorusGeometry(.3,.0705,12,6,.34),white)
    band.rotation.z=i*Math.PI/2-.17
    ring.add(band)
  }
  ring.rotation.x=Math.PI/2
  const buoy=new T.Group()
  const pole=new T.Mesh(new T.CylinderGeometry(.013,.016,2.5,8),white)
  pole.position.y=1
  const float=new T.Mesh(new T.CapsuleGeometry(.09,.24,6,14),orange)
  const cloth=new T.PlaneGeometry(.52,.36,8,1)
  const flag=new T.Mesh(cloth,new T.MeshStandardMaterial({color:0xffa81c,emissive:0x5a2600,roughness:.85,side:T.DoubleSide}))
  flag.position.y=2.02
  buoy.add(pole,float,flag)
  root.add(ring,buoy)
  return {root,ring,buoy,cloth}
}

export function overboardView(scene:T.Scene){
  const person=swimmer(scene),{root,ring,buoy,cloth}=marker()
  scene.add(root)
  return (s:State,boat:T.Group,crew:SkipperId,surface:(x:number,z:number)=>number)=>{
    const p=s.overboard
    root.visible=!!p
    if(!p){
      person(undefined,crew)
      return
    }
    // Up the side on a halyard: first across to the hull, then over the rail.
    const {side}=overTheRail(s,p),band=side<0?-1:1
    const rail=new T.Vector3(band*(fleet[s.boat].beam/2+.28),.35,.6).applyQuaternion(boat.quaternion).add(boat.position)
    const reach=smoothstep(p.lift,0,.55),rise=smoothstep(p.lift,.5,1)
    const x=lerp(p.x,rail.x,reach),z=lerp(p.z,rail.z,reach),water=surface(x,z)
    person({x,z,water,y:water+.02+rise*1.05,time:s.time,effort:0,swimming:p.lift>0&&reach<1,
      heading:Math.atan2(rail.x-p.x,-(rail.z-p.z))},mate(crew))
    const wind=s.chopFrom*Math.PI/180
    ring.position.set(p.x+.95,surface(p.x+.95,p.z+.35)+.03,p.z+.35)
    ring.rotation.z=.2*Math.sin(s.time*.7)
    buoy.position.set(p.x-1.5,surface(p.x-1.5,p.z-.9),p.z-.9)
    buoy.rotation.set(.09*Math.sin(s.time*1.3)-.1*Math.cos(wind),0,.08*Math.cos(s.time*1.1)-.1*Math.sin(wind))
    const at=cloth.attributes.position
    for(let i=0;i<at.count;i++){
      const u=i%9/8
      at.setXYZ(i,-Math.sin(wind)*.52*u,(i<9?.18:-.18)-.04*u,Math.cos(wind)*.52*u)
      at.setX(i,at.getX(i)+Math.cos(wind)*.06*u*Math.sin(s.time*9-u*5))
      at.setZ(i,at.getZ(i)+Math.sin(wind)*.06*u*Math.sin(s.time*9-u*5))
    }
    at.needsUpdate=true
    cloth.computeVertexNormals()
  }
}
