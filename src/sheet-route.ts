import * as T from 'three/webgpu'

type Point=[number,number,number]

// Local geometry for the two independent sheets of the headsail.
// Dimensions in metres, estimated for play. Both drums wind clockwise.
export const ropeRadius=.006,sheaveRadius=.028,runRadius=.03455
const steps=12,approach=7
export const firstTurn=approach+1,secondTurn=firstTurn+steps+1
export const barrel=secondTurn+steps+1
export const joinAngle=1.08,joinRise=.014,pitch=.013/(Math.PI*2)
export const samplesPerSheet=barrel+15
// The last ring of the adjustable sheet and the first ring of the fixed
// wraps use the same helix tangent, even when the entry angle changes.
export function joinTangent(radius:number):Point{
  return [-radius*Math.sin(joinAngle),pitch,radius*Math.cos(joinAngle)]
}
// The primary winches stand on the seats 1.27 m aft of the bulkhead line,
// abreast of the trimmer, as in the J/Boats deck plan.
export const winchZ=1.27
export function sheetLead(cruiser:boolean,side:number):Point{
  return cruiser?[side*.91,1.75,-.69]:[side*.691,1.111,-.17]
}
export function sheetReturn(cruiser:boolean,side:number):Point{
  return cruiser?[side*1.58,1.694,1.28]:[side*.773,.84,winchZ-.148]
}
export function drum(cruiser:boolean,side:number):Point{
  return cruiser?[side*1.345,1.827,2.97]:[side*.779,.829,winchZ]
}
export function drumAngle(x:number,z:number,radius:number,ex:number,ez:number){
  const dx=ex-x,dz=ez-z
  return Math.atan2(dz,dx)+Math.acos(radius/Math.hypot(dx,dz))
}

/** One wheel and the rope that turns round it, between any two points. `reach`
 * is the radius to the centre of the rope. The axis follows both tangents. */
export function block(centre:Point,reach=runRadius){
  const hub=new T.Vector3(...centre),axis=new T.Vector3(),tangent=new T.Vector3()
  const ra=new T.Vector3(),rb=new T.Vector3(),enter=new T.Vector3(),leave=new T.Vector3()
  let arc=0
  function bend(a:T.Vector3,b:T.Vector3){
    ra.subVectors(a,hub)
    rb.subVectors(b,hub)
    const A=Math.acos(Math.min(1,reach/ra.length())),B=Math.acos(Math.min(1,reach/rb.length()))
    ra.normalize();rb.normalize()
    axis.crossVectors(rb,ra).normalize()
    arc=2*Math.PI-Math.acos(T.MathUtils.clamp(ra.dot(rb),-1,1))-A-B
    ra.applyAxisAngle(axis,A)
    rb.applyAxisAngle(axis,-B)
    enter.copy(hub).addScaledVector(ra,reach)
    leave.copy(hub).addScaledVector(rb,reach)
  }
  function write(points:T.Vector3[],start:number,count=steps){
    tangent.crossVectors(axis,ra)
    for(let i=0;i<=count;i++){
      const a=arc*i/count
      points[start+i].copy(hub).addScaledVector(ra,reach*Math.cos(a)).addScaledVector(tangent,reach*Math.sin(a))
    }
  }
  return {hub,axis,enter,leave,bend,write}
}

// A lead block is not held by its axle. It stands by its head on an eye
// of the car and leans as a whole towards the sheet, as a real block does
// on its shackle. The sheet runs through it, between the wheel and a pin.
export const leadArm=.046
export function leadEye(cruiser:boolean,side:number):Point{
  const [x,,z]=sheetLead(cruiser,side)
  return [x,cruiser?1.672:1.058,z]
}
const along=new T.Vector3(),lean=new T.Vector3()
/** Carry the hub of `b` at `arm` from `eye`, leaning towards the straight
 * line `from`-`to`. The lean is measured from a point `depth` below the eye:
 * a sheet that runs past the eye itself would give no direction at all, and
 * the stand-up spring holds the block upright there. */
export function hang(b:ReturnType<typeof block>,eye:T.Vector3,arm:number,from:T.Vector3,to:T.Vector3,depth=.15){
  along.subVectors(to,from).normalize()
  lean.subVectors(from,eye)
  lean.y+=depth
  lean.addScaledVector(along,-lean.dot(along))
  b.hub.copy(eye).addScaledVector(lean.normalize(),arm)
}

export function sheetRoute(cruiser:boolean,side:number){
  const car=block(sheetLead(cruiser,side)),turn=block(sheetReturn(cruiser,side))
  const eye=new T.Vector3(...leadEye(cruiser,side))
  const guide=new T.Vector3(),end=new T.Vector3()
  const [x,y,z]=drum(cruiser,side),radius=(cruiser ? .073 : .067)+.00645
  function target(a:number,p:T.Vector3){
    p.set(x+radius*Math.cos(a),y+joinRise+(a-joinAngle)*pitch,z+radius*Math.sin(a))
  }
  const points=Array.from({length:samplesPerSheet},()=>new T.Vector3())
  function update(tip:T.Vector3,angle:number,load:number){
    // The windward sheet is eased outside the mast. Retain a little sag
    // under self weight and follow the real deformed clew on both tacks.
    const f=((cruiser?-1.25:-.86)-tip.z)/(eye.z-tip.z)
    const loose=.008*(1-load)+.026*(1-side*Math.tanh(angle/6))
    guide.lerpVectors(tip,eye,f)
    guide.x=side*Math.max(.17,side*guide.x)
    guide.y-=4*f*(1-f)*loose
    for(let i=0;i<=approach;i++){
      const u=i/approach
      points[i].lerpVectors(tip,guide,u)
      points[i].y-=4*f*f*u*(1-u)*loose
    }

    // The exit of one sheave is the external tangent of the next.
    // Solve from fixed centres every time, also when scrubbing a replay.
    turn.enter.copy(turn.hub)
    turn.leave.copy(turn.hub)
    let a=0
    for(let i=0;i<7;i++){
      a=drumAngle(x,z,radius,turn.leave.x,turn.leave.z)
      target(a,end)
      hang(car,eye,leadArm,guide,turn.enter)
      car.bend(guide,turn.enter)
      turn.bend(car.leave,end)
    }
    car.write(points,firstTurn)
    turn.write(points,secondTurn)
    // The contact angle shifts as both blocks swivel. Continue the
    // first wrap up to a fixed seam on the static turns, never via a kink.
    for(let i=barrel;i<samplesPerSheet;i++){
      const u=(i-barrel)/(samplesPerSheet-1-barrel)
      target(a+(joinAngle-a)*u,points[i])
    }
  }
  return {points,car,turn,eye,update}
}

// Brackets are kept on the clear side of each wheel, outside the moving
// parts of both sheets. The two winches rotate in the same direction.
export function bracket(cruiser:boolean,side:number,lower:boolean){
  const [x,y,z]=lower?sheetReturn(cruiser,side):sheetLead(cruiser,side)
  const foot=cruiser?(lower?1.58:1.648):(lower ? .765 : 1.036)
  const dx=lower&&!cruiser ? .037 : !lower&&cruiser ? -side*.061 : 0
  const dz=lower&&!cruiser ? -.018 : !lower&&cruiser ? .024 : 0
  return {x,y,z,foot,postX:x+dx,postZ:z+dz}
}
