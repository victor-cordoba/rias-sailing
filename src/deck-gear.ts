import * as T from 'three/webgpu'
import {deckBatch} from './deck.ts'
import {lines,running} from './ropework.ts'
import {drum,winchZ,joinAngle,joinRise,joinTangent,pitch} from './sheet-route.ts'
import {other,type Deck,type Side} from './deck-work.ts'

// The two winches of the tacking lesson, worked by hand: the tail bites in a
// cam cleat, or lies slack on the bench. Class rules give each primary
// winch a 150 cam cleat. Its place on the coaming is estimated for play.
type P=[number,number,number]
const signOf=(side:Side)=>side==='port'?-1:1
export const cleatAt=(side:Side):P=>[signOf(side)*.95,.945,winchZ+.24]
const radius=.067+.00645,bench=.765,jaw=.017

/** Three turns round the drum, off it towards the cleat, down to the coil. */
function tail(side:Side,held:boolean):P[]{
  const hand=signOf(side),[x,y,z]=drum(false,hand),[cx,cy,cz]=cleatAt(side),path:P[]=[]
  const off=Math.atan2(cz-z,cx-x)-Math.acos(radius/Math.hypot(cx-x,cz-z))
  const turns=held?3:1
  let last=off
  while(last<joinAngle+turns*2*Math.PI)last+=2*Math.PI
  const n=Math.ceil((last-joinAngle)*5)
  for(let i=0;i<=n;i++){
    const u=i/n,a=joinAngle+(last-joinAngle)*u
    // Let go, the turns open and drop down the drum.
    const r=radius+(held?0:.03*u+.008*Math.sin(5*a)*u)
    path.push([x+r*Math.cos(a),y+joinRise+(a-joinAngle)*pitch*(held?1:.5),z+r*Math.sin(a)])
  }
  const turn=path.length-1,down:P[]=held
    ?[[cx,cy,cz],[cx,cy-.001,cz+.05],[hand*.93,.94,cz+.1],[hand*.9,.9,cz+.13],[hand*.88,.83,cz+.155],[hand*.86,bench+.012,cz+.19]]
    :[[hand*.905,.89,z+.13],[hand*.88,.82,z+.17],[hand*.85,bench+.012,z+.215],[hand*.76,bench+.007,z+.27],[hand*.83,bench+.007,z+.33],
      [hand*.74,bench+.007,z+.39],[hand*.85,bench+.007,z+.46],[hand*.855,bench+.008,z+.55]]
  // The coil left on the bench, one loose loop over another.
  for(let i=0;i<=50;i++){
    const a=i*Math.PI/12
    down.push([hand*(.765+(.085+.006*Math.sin(3*a))*Math.cos(a)),bench+.009+i*.0006,winchZ+.67+.09*Math.sin(a)])
  }
  const curve=new T.CatmullRomCurve3([path[turn],...down].map(p=>new T.Vector3(...p)),false,'centripetal')
  for(const v of curve.getPoints(210).slice(1))path.push([v.x,Math.max(v.y,bench+.006),v.z])
  return path
}

export function deckGear(boat:T.Group){
  const root=new T.Group()
  root.name='Escotas a mano'
  boat.add(root)
  const steel=0xc4ced3,black=0x1c262d,alloy=0x67747d
  const sides=(['port','starboard'] as const).map(side=>{
    const hand=signOf(side),[cx,cy,cz]=cleatAt(side),[x,y,z]=drum(false,hand)
    const base=deckBatch(root,.4,.36)
    base.box(cx,cy-.022,cz,.072,.016,.062,alloy)
    base.rod([cx-.03,cy+.02,cz+.035],[cx+.03,cy+.02,cz+.035],.004,steel)
    for(const d of [-.03,.03])base.rod([cx+d,cy-.014,cz+.035],[cx+d,cy+.02,cz+.035],.004,steel)
    base.finish()
    const jaws=[-1,1].map(edge=>{
      const cam=new T.Group(),part=deckBatch(cam,.12,.5)
      cam.position.set(cx+edge*(jaw+.009),cy-.012,cz)
      part.disc(0,0,0,jaw,.022,black)
      part.disc(0,.022,0,.007,.005,steel)
      // Teeth towards the rope.
      for(let i=-2;i<=2;i++){
        const a=(edge<0?0:Math.PI)+i*.36
        part.rod([jaw*Math.cos(a),0,jaw*Math.sin(a)],[jaw*Math.cos(a),.022,jaw*Math.sin(a)],.0032,0x35424a)
      }
      part.finish()
      root.add(cam)
      return {cam,edge}
    })
    const colour=hand<0?0xb64a38:0x23608b
    const [held,free]=[true,false].map(tight=>{
      const rope=lines(root)
      rope.run(tail(side,tight),colour,.006,joinTangent(radius))
      return rope.finish(tight?'Escota mordida':'Escota suelta')
    })
    // Each tail is alone in its mesh. The braid runs with the sheet.
    const run=[held,free].map(mesh=>running(mesh,{from:0,count:mesh.geometry.attributes.uv.count}))
    const handle=new T.Group(),arm=deckBatch(handle,.45,.3)
    handle.position.set(x,y+.128,z)
    arm.rod([0,-.01,0],[0,.02,0],.017,steel)
    arm.rod([0,.014,0],[.2,.022,0],.0105,steel)
    arm.rod([.2,.01,0],[.2,.05,0],.008,steel)
    arm.rod([.2,.048,0],[.2,.15,0],.0185,black)
    arm.finish()
    root.add(handle)
    return {side,hand,jaws,held,free,handle,run}
  })
  /** `paid` is the length of each sheet from clew to drum, port first. */
  return (deck:Deck|undefined,lee:Side,paid?:[number,number])=>{
    root.visible=!!deck
    if(!deck)return
    for(const {side,hand,jaws,held,free,handle,run} of sides){
      const pull=deck[side],bitten=pull>=.05
      if(paid)run[bitten?0:1](paid[hand<0?0:1])
      held.visible=bitten
      free.visible=!bitten
      for(const {cam,edge} of jaws)cam.rotation.y=edge*(bitten?0:.9)
      // Two and a half turns of the handle bring the sheet home.
      handle.rotation.y=-(hand*.9+pull*5*Math.PI)
      // Only the winch that works carries the handle.
      handle.visible=side===lee||pull>0&&!deck[other(side)]
    }
  }
}
