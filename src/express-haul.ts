import * as T from 'three/webgpu'
import {delivered,fetching,goal,pierX,type Run} from './express.ts'
import {afloat,berths} from './express-craft.ts'

const smooth=T.MathUtils.smoothstep
const quay=new T.Vector3(-8.78,4.769,2)
const hook=new T.Vector3(0,16,2)
// Floor and rows of the roof rack, in metres from the car origin on the sand.
export const rack={y:1.98,z:-.95,step:.8}
const roof=new T.Vector3(),level=new T.Quaternion()
const vertical=new T.Vector3(0,1,0)
const end=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3()

function link(line:T.Object3D,from:T.Vector3,to:T.Vector3){
  end.subVectors(to,from)
  const length=end.length()
  line.visible=length>.005
  if(!line.visible)return
  line.position.lerpVectors(from,to,.5)
  line.scale.y=length
  line.quaternion.setFromUnitVectors(vertical,end.multiplyScalar(1/length))
}

// One object follows a complete arc from the freighter into its actual
// cradle and on to a roof rack. All coordinates below are world metres.
export function cargoMotion(s:Run,ship:T.Object3D,scale:T.Vector3,boxes:T.Object3D[],
  trolley:T.Object3D,cable:T.Object3D,block:T.Object3D,slings:T.Object3D[]){
  const {phase,loadTime,jet}=s,stage=(loadTime-1.5)/2
  const slot=phase==='loading'&&stage>=0&&stage<3?Math.floor(stage):-1
  const beach=phase==='finish'&&delivered(s)
  block.visible=trolley.visible=slot>=0
  cable.visible=false
  for(const sling of slings)sling.visible=false
  for(let i=0;i<boxes.length;i++){
    const box=boxes[i],side=i%2?1:-1,row=Math.floor(i/2)
    const lost=i===s.cargo&&s.spill>0,returning=i===s.cargo&&fetching(s)
    box.visible=i===slot||i<(phase==='select'?6:s.cargo)||lost||returning
    if(!box.visible)continue
    // Match the local deck height, pitch and bank of each hull.
    if(afloat[jet?1:0]){
      const berth=berths[jet?1:0]
      box.scale.set(...berth.bale)
      box.position.set(...berth.slot(side,row))
    }else{
      box.scale.set(jet?.438:1.32,jet?.285:.61,jet?.31:.837)
      box.position.set(side*(jet?.53:.55),jet?.945:1.013,(jet?2.25:1.885)+row*.742).multiply(scale)
    }
    box.position.y+=box.scale.y*.5
    box.position.applyMatrix4(ship.matrix)
    box.quaternion.copy(ship.quaternion)
    if(i===slot){
      const t=stage-i,travel=smooth(t,.14,.54),settled=smooth(t,.54,.75)
      const lift=smooth(t,0,.22),clear=8.66+Math.sin(travel*Math.PI)*.52
      const base=quay.y+box.scale.y*.5
      const y=base+(clear-base)*lift
      box.position.x=quay.x+(box.position.x-quay.x)*travel
      box.position.z=quay.z+(box.position.z-quay.z)*travel
      box.position.y=y+(box.position.y-y)*settled
      box.quaternion.slerp(level,1-settled)
      const back=smooth(t,.77,.985),pull=Math.sin(back*Math.PI)
      hook.x=box.position.x+(quay.x-box.position.x)*back
      trolley.position.copy(hook)
      // The gantry stays above the same cross beam. The bridle can swing
      // out of plane as the vessel rises to meet it.
      a.copy(box.position).lerp(quay,back)
      a.y+=box.scale.y*.5*(1+back)+.91+4.9*pull
      block.position.copy(a)
      link(cable,a,hook)
      if(t>.75)continue
      for(let j=0;j<slings.length;j++){
        b.set((j%2?1:-1)*.295*box.scale.x,.5*box.scale.y,0)
          .applyQuaternion(box.quaternion).add(box.position)
        link(slings[j],b,a)
      }
    }else if(beach){
      const time=(s.finish-i*.27)*.84,r=smooth(time,0,1)
      roof.set(pierX+side*4,1+rack.y+box.scale.y*.5,-goal-19+rack.z+(row-1)*rack.step)
      box.position.lerp(roof,r)
      box.position.y+=Math.sin(r*Math.PI)*(6.3+row*.65)
      box.quaternion.slerp(level,r)
      box.rotateX(r*Math.PI*2)
    }else if(lost){
      const t=1-s.spill/.78
      box.position.x+=side*t*6
      box.position.y+=Math.sin(Math.PI*t)*4
      box.position.z+=Math.min(13,s.speed*.3)*t
      box.rotateX(t*16)
    }
  }
}
