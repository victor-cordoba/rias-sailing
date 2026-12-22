import * as T from 'three/webgpu'
import {catHulls,trampoline,frontY} from './cat-hulls.ts'
import {aftBeam,catFrame,frontBeam,meshY,patin} from './cat-lines.ts'
import {axle,barY,bridle,carX,hounds,mastHead,mastY,mastZ,shaft,steeringAngle,type Point} from './cat-rig.ts'
import {batch} from './deck.ts'

const alloy=0xa1acaf,graphite=0x233640,black=0x182127,hook=0xc3caca
type Parts=ReturnType<typeof batch>

// Three-sheave mainsheet tackle. Local origin is the sheave axis.
// The shells and the pins rotate with the boom or travel along the aft track.
function blocks(p:Parts,y:number,z:number,sign:number){
  for(const i of [-1,0,1]){
    const x=i*.016
    p.rod([x-.006,y,z],[x+.006,y,z],.023,0x434d53)
  }
  for(const i of [-3,-1,1,3]){
    const x=i*.008
    p.rod([x-.002,y,z],[x+.002,y,z],.027,black)
    p.rod([x,y,z],[x,y+sign*.036,z],.007,alloy)
  }
  p.rod([-.031,y,z],[.031,y,z],.007,hook)
  p.rod([-.024,y+.032*sign,z],[.024,y+.032*sign,z],.007,hook)
  p.disc(0,y+.047*sign-.016,z,.012,.032,alloy)
}

function rudder(parent:T.Group,side:number){
  const stock=new T.Group(),p=batch(stock,.2,.31)
  stock.position.x=side*patin
  parent.add(stock)
  // Elliptical blade sections around a rounded leading edge, narrowing
  // into the lower tip. The top and bottom pins ride in the transom fittings.
  const blade:Point[][]=[]
  for(const [y,chord,thickness,offset] of [[-.555,.007,.002,.08],[-.54,.153,.014,.09],
      [-.489,.201,.022,.081],[-.281,.218,.024,.07],[.102,.221,.024,.053],[.195,.11,.018,.033]]){
    const loop:Point[]=[]
    for(let i=0;i<18;i++){
      const t=Math.PI*i/9
      loop.push([Math.cos(t)*thickness*(1-.42*Math.sin(t))*.5,y-axle[1],offset+chord*Math.sin(t)*.5])
    }
    blade.push(loop)
  }
  p.loft(blade,0xede4d5)
  p.disc(0,-.18,0,.026,.166,alloy)
  p.rod([0,-.105,.104],[0,-.012,.008],.034,graphite)
  p.rod([-.037,-.079,.047],[.037,-.079,.047],.013,hook)
  p.rod([0,-.019,.032],[0,.112,-.212],.024,graphite)
  p.rod([0,.112,-.212],[0,barY-axle[1],-shaft],.016,graphite)
  p.rod([0,barY-axle[1]-.043,-shaft],[0,barY-axle[1]+.026,-shaft],.017,alloy)
  p.finish()
  return stock
}

export function buildCat(group:T.Group,tiller:T.Group,boom:T.Group){
  catHulls(group)
  const rig=batch(group,.31,.35,.009)
  trampoline(group,rig)
  rig.disc(0,frontY(0)+.015,frontBeam,.066,.035,alloy)
  rig.rod([0,mastY,frontBeam],[0,mastHead,mastZ(mastHead)],.041,graphite)
  rig.rod([0,mastY+.022,frontBeam+.04],[0,mastHead,mastZ(mastHead)+.04],.009,0x627681)
  for(const y of [mastY+.19,hounds[1],mastHead-.058])
    rig.rod([0,y-.024,mastZ(y-.024)],[0,y+.024,mastZ(y+.024)],.044,alloy)
  rig.rod(bridle,hounds,.004,alloy)
  rig.rod([0,meshY-.094,frontBeam],[0,meshY+.079,frontBeam],.009,hook)
  for(const side of [-1,1]){
    const x=side*patin
    const stem:Point=[x,catFrame(-2.275).edge+.04,-2.275]
    rig.rod(stem,bridle,.0034,hook)
    rig.disc(stem[0],stem[1]-.019,stem[2],.018,.024,alloy)
    rig.rod([x,meshY-.013,frontBeam],[0,meshY-.094,frontBeam],.006,alloy)
    const heel:Point=[1.142*side,.302,-.275]
    rig.box(side*1.139,.263,-.275,.029,.134,.043,alloy)
    rig.rod(heel,hounds,.0042,0x838b8e)
    rig.rod(heel,[1.111*side,.47,-.265],.01,hook)
    // Black jib track, cheek block, red and blue cam jaws.
    rig.box(.592*side,meshY+.082,frontBeam,.716,.026,.064,black)
    const fair=side*.532
    rig.disc(fair,meshY+.098,frontBeam,.028,.029,0xdee1d6)
    rig.disc(fair,meshY+.126,frontBeam,.031,.005,graphite)
    rig.box(fair,meshY+.081,frontBeam+.062,.105,.024,.056,graphite)
    for(const k of [-1,1]){
      rig.disc(fair+.023*k,meshY+.094,frontBeam+.068,.019,.029,side<0?0xab4025:0x1a657c)
      rig.screw(fair+.023*k,meshY+.124,frontBeam+.068)
    }
    for(const y of [.148,.269]){
      rig.rod([x,y,2.51],[x,y,axle[2]],.013,hook)
      rig.disc(x,y-.009,axle[2],.022,.018,black)
    }
    rig.rod([x,meshY,aftBeam],[x*.91,meshY,aftBeam],.037,alloy)
  }
  rig.finish()

  const spar=batch(boom,.32,.32,.008)
  spar.rod([0,0,0],[0,0,2.752],.035,graphite)
  spar.rod([0,-.044,.072],[0,-.044,2.698],.0048,0xcba360)
  spar.rod([0,0,2.7],[0,0,2.765],.036,alloy)
  blocks(spar,-.096,2.531,1)
  spar.finish()
  const car=new T.Group(),lower=batch(car,.3,.31,.008)
  group.add(car)
  lower.panel(0,-.032,0,.129,.035,.092,.016,graphite)
  blocks(lower,.057,0,-1)
  lower.box(0,.008,-.067,.086,.013,.045,alloy)
  for(const x of [-.021,.021]){
    lower.disc(x,.014,-.067,.017,.025,black)
    lower.screw(x,.041,-.067)
  }
  lower.finish()
  tiller.position.set(...axle)
  const port=rudder(tiller,-1),star=rudder(tiller,1)
  const cross=new T.Group(),p=batch(cross,.36,.32)
  tiller.add(cross)
  p.rod([-patin,0,0],[patin,0,0],.016,graphite)
  p.disc(0,-.017,0,.024,.054,alloy)
  p.disc(0,.037,0,.014,.029,black)
  p.finish()
  return (helm:number)=>{
    const a=steeringAngle(helm)
    port.rotation.y=star.rotation.y=a
    cross.position.set(-shaft*Math.sin(a),barY-axle[1],-shaft*Math.cos(a))
    const angle=Math.atan2(boom.quaternion.y,boom.quaternion.w)*360/Math.PI
    car.position.set(carX(angle),meshY+.088,aftBeam)
  }
}
