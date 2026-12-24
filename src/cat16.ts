import {extrusion} from './extrusion.ts'
import * as T from 'three/webgpu'
import {catHulls,trampoline,frontY,deckTop} from './cat-hulls.ts'
import {aftBeam,catFrame,frontBeam,meshY,patin} from './cat-lines.ts'
import {axle,barY,bridle,carX,hounds,mastHead,mastY,mastZ,shaft,steeringAngle,type Point} from './cat-rig.ts'
import {deckBatch} from './deck.ts'

const alloy=0xa1acaf,graphite=0x233640,black=0x182127,hook=0xc3caca
type Parts=ReturnType<typeof deckBatch>

// Three-sheave mainsheet tackle. Local origin is the sheave axis.
// The plates and the pins rotate with the boom or travel along the aft track.
function blocks(p:Parts,y:number,z:number,sign:number){
  // Thin plates between the wheels, with the faces of the wheels in view.
  // The three wheels turn with the sheet and are drawn by the crew module.
  for(const i of [-3,-1,1,3]){
    const x=i*.008
    p.rod([x-.0012,y,z],[x+.0012,y,z],.009,black)
    p.rod([x,y,z],[x,y+sign*.036,z],.007,alloy)
  }
  p.rod([-.031,y,z],[.031,y,z],.007,hook)
  p.rod([-.024,y+.032*sign,z],[.024,y+.032*sign,z],.007,hook)
  p.disc(0,y+.047*sign-.016,z,.012,.032,alloy)
}

function rudder(parent:T.Group,side:number){
  const stock=new T.Group(),p=deckBatch(stock,.2,.31)
  // The blade kicks up aft around the bolt through the cheeks.
  const foil=new T.Group(),b=deckBatch(foil,.2,.31)
  foil.name='Pala abatible'
  foil.position.set(0,-.146,.073)
  stock.add(foil)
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
      loop.push([Math.cos(t)*thickness*(1-.42*Math.sin(t))*.5,y-axle[1]+.146,offset+chord*Math.sin(t)*.5-.073])
    }
    blade.push(loop)
  }
  b.loft(blade,0xede4d5)
  b.finish()
  // The cast cheeks and the head of the blade move together. The fixed
  // gudgeons remain on the transom, concentric with this vertical pin.
  p.disc(0,-.18,0,.026,.166,graphite)
  for(const sign of [-1,1]){
    p.panel(sign*.013,-.134,.065,.122,.009,.126,.026,black,sign<0?'port':'starboard')
    p.rod([sign*.019,-.104,.095],[sign*.019,-.033,.01],.011,graphite)
  }
  p.rod([-.027,-.146,.073],[.027,-.146,.073],.009,hook)
  p.rod([-.029,-.146,.073],[.029,-.146,.073],.005,alloy)
  p.rod([0,-.105,.104],[0,-.012,.008],.034,graphite)
  p.rod([-.037,-.079,.047],[.037,-.079,.047],.013,hook)
  p.rod([0,-.019,.032],[0,.112,-.212],.024,graphite)
  p.rod([0,.112,-.212],[0,barY-axle[1],-shaft],.016,graphite)
  p.rod([0,barY-axle[1]-.043,-shaft],[0,barY-axle[1]+.026,-shaft],.017,alloy)
  p.finish()
  return {stock,foil}
}

export function buildCat(group:T.Group,tiller:T.Group,boom:T.Group){
  catHulls(group)
  const rig=deckBatch(group,.31,.35,.009)
  trampoline(group,rig)
  rig.disc(0,frontY(0)+.015,frontBeam,.066,.035,alloy)
  rig.loft(extrusion(.034,.052,[mastY,mastHead],(u,v,y)=>[u,y,mastZ(y)+v]),graphite)
  for(const y of [mastY+.19,hounds[1],mastHead-.058])
    rig.loft(extrusion(.037,.055,[y-.024,y+.024],(u,v,t)=>[u,t,mastZ(t)+v]),alloy)
  rig.rod(bridle,hounds,.004,alloy)
  rig.rod([-.025,bridle[1],bridle[2]],[.025,bridle[1],bridle[2]],.008,hook)
  rig.rod([0,meshY-.094,frontBeam],[0,meshY+.079,frontBeam],.009,hook)
  for(const side of [-1,1]){
    const x=side*patin
    const stem:Point=[x,catFrame(-2.275).edge+deckTop+.014,-2.275]
    rig.rod(stem,bridle,.0034,hook)
    rig.panel(x,stem[1]-.013,stem[2],.046,.008,.091,.012,alloy)
    for(const dz of [-.03,.03])rig.screw(x,stem[1]-.005,stem[2]+dz,.005)
    rig.rod([x,stem[1],stem[2]-.013],[x,stem[1],stem[2]+.013],.007,graphite)
    rig.rod(stem,[x*.943,stem[1]+.057*(bridle[1]-stem[1]),stem[2]+.057*(bridle[2]-stem[2])],.006,alloy)
    rig.rod([x,meshY-.013,frontBeam],[0,meshY-.094,frontBeam],.006,alloy)
    // The chainplate sits on the flat deck, just inside the rim.
    const plate=catFrame(-.275).edge+deckTop
    const heel:Point=[1.142*side,plate+.008,-.275]
    rig.panel(heel[0],plate-.0015,heel[2],.053,.009,.082,.011,alloy)
    rig.rod(heel,hounds,.0042,0x838b8e)
    // Shroud adjuster, swage and clevis pins lie on the stay itself.
    const link=(h:number,d=0):Point=>{
      const t=h/(hounds[1]-heel[1])
      return [heel[0]*(1-t)+d,heel[1]+h,heel[2]+t*(hounds[2]-heel[2])]
    }
    for(const d of [-.006,.006])rig.rod(link(0,d),link(.132,d),.006,hook)
    rig.rod(link(.126),link(.191),.007,alloy)
    for(let j=0;j<7;j++){
      const h=.012+j*.018,pin=j===0||j===6
      rig.rod(link(h,-.013),link(h,.013),pin?.006:.0036,pin?alloy:black)
    }
    // Black jib track, cheek block, red and blue cam jaws.
    rig.box(.592*side,meshY+.082,frontBeam,.716,.026,.064,black)
    const fair=side*.532
    // Car on the track, with the sprung eye of the block and the eye
    // strap where the sheet is made fast. The block follows the sheet.
    rig.box(fair+side*.018,meshY+.095,frontBeam,.092,.014,.052,alloy)
    rig.disc(fair,meshY+.106,frontBeam,.013,.01,graphite)
    rig.disc(fair,meshY+.111,frontBeam,.005,.012,hook)
    rig.disc(fair+side*.04,meshY+.103,frontBeam,.006,.008,hook)
    rig.box(fair,meshY+.081,frontBeam+.062,.105,.024,.056,graphite)
    for(const k of [-1,1]){
      rig.disc(fair+.023*k,meshY+.094,frontBeam+.068,.019,.029,side<0?0xab4025:0x1a657c)
      rig.screw(fair+.023*k,meshY+.124,frontBeam+.068)
    }
    rig.panel(x,.207,2.523,.066,.011,.194,.018,graphite,'aft')
    for(const y of [.148,.269]){
      for(const d of [-.021,.021])rig.rod([x+d,y,2.531],[x+d,y,2.538],.006,hook)
      rig.rod([x,y,2.51],[x,y,axle[2]],.013,hook)
      rig.disc(x,y-.009,axle[2],.022,.018,black)
    }
    rig.rod([x,meshY,aftBeam],[x*.91,meshY,aftBeam],.037,alloy)
  }
  rig.finish()

  const spar=deckBatch(boom,.32,.32,.008)
  spar.loft(extrusion(.027,.038,[.06,2.752],(u,v,t)=>[-u,v,t]),graphite)
  spar.rod([0,0,0],[0,0,.075],.012,alloy)
  spar.rod([0,-.044,.072],[0,-.044,2.698],.0048,0xcba360)
  spar.rod([0,0,2.7],[0,0,2.765],.036,alloy)
  blocks(spar,-.096,2.531,1)
  spar.finish()
  const car=new T.Group(),lower=deckBatch(car,.3,.31,.008)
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
  const cross=new T.Group(),p=deckBatch(cross,.36,.32)
  tiller.add(cross)
  p.rod([-patin,0,0],[patin,0,0],.016,graphite)
  p.disc(0,-.017,0,.024,.054,alloy)
  p.disc(0,.037,0,.014,.029,black)
  p.finish()
  return (helm:number,_load=0,_board=1,lift=0)=>{
    const a=steeringAngle(helm)
    port.stock.rotation.y=star.stock.rotation.y=a
    port.foil.rotation.x=star.foil.rotation.x=-lift
    cross.position.set(-shaft*Math.sin(a),barY-axle[1],-shaft*Math.cos(a))
    const angle=Math.atan2(boom.quaternion.y,boom.quaternion.w)*360/Math.PI
    car.position.set(carX(angle),meshY+.088,aftBeam)
  }
}
