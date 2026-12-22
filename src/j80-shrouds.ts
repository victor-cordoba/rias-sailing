import {sailColumns,sailRows} from './cloth-shape.ts'

type Point=[number,number,number]
type Vector={x:number,y:number,z:number}
type Grid={getX:(i:number)=>number,getY:(i:number)=>number,getZ:(i:number)=>number,setX:(i:number,x:number)=>unknown}

// Original game estimates in the boat frame, not measured class rigging.
// Starboard coordinates. Mirror only X for the port tack.
export const j80Rig={
  foot:[1,.66,-.23] as Point,
  tip:[.86,4.35,-.32] as Point,
  head:[.049,8.4,-.688] as Point,
  inner:[.925,.70,-.39] as Point,
  root:[0,4.35,-.705] as Point,
  tack:[0,1.66,-.65] as Point,
  halyard:[.069,9.88,-.711] as Point,
  lead:[.105,1.151,-.711] as Point,
  wire:.009,boom:.065,spreader:.027,segments:12
}
export const rigSide=([x,y,z]:Point,side:number):Point=>[side*x,y,z]
const {foot,tip,head,inner,root,tack}=j80Rig
const toRad=Math.PI/180
const lower=(tack[1]-foot[1])/(tip[1]-foot[1])
const x0=foot[0]+lower*(tip[0]-foot[0]),z0=foot[2]+lower*(tip[2]-foot[2])-tack[2]
// Tangency of the two tubes at boom height, allowing 6 mm for the joint.
export const j80BoomLimit=(Math.atan2(x0,z0)-Math.asin((j80Rig.boom+j80Rig.wire+.006)/Math.hypot(x0,z0)))/toRad
export const j80Boom=(angle:number)=>Math.max(-j80BoomLimit,Math.min(j80BoomLimit,angle))

// Each span has fixed ends. The leeward wire bows slightly forward under
// pressure. Sample exactly the same arc for the mesh and the cloth support.
export function shroudPoint(q:Vector,side:number,span:number,t:number,bend:number){
  const a=span?tip:foot,b=span?head:tip
  const bow=bend*4*t*(1-t)
  q.x=side*(a[0]+(b[0]-a[0])*t+.36*bow)
  q.y=a[1]+(b[1]-a[1])*t
  q.z=a[2]+(b[2]-a[2])*t-.933*bow
}

export function supportJ80(p:Grid,angle:number,load:number,columns=sailColumns,rows=sailRows,moving=true){
  const side=Math.sign(angle),bend=[0,0]
  const radians=Math.abs(angle)*toRad,c=Math.cos(radians),s=Math.sin(radians)
  const q={x:0,y:0,z:0}
  // Well clear on a beat. Fade the support in before the first touch.
  if(Math.abs(angle)<=33)return {side,bend}
  const f=Math.min(1,(Math.abs(angle)-33)/3),weight=f*f*(3-2*f)
  // Read the unrestrained draft at each wire crossing before altering any
  // panels. A loaded sail pushes harder than a sheet running free.
  if(moving)for(let j=0;j<rows;j++){
    const k=j*columns,y=p.getY(k)+tack[1]
    if(y>head[1])continue
    const span=y>tip[1]?1:0,a=span?tip:foot,b=span?head:tip
    const t=(y-a[1])/(b[1]-a[1])
    shroudPoint(q,1,span,t,0)
    const x=c*q.x-s*(q.z-tack[2]),z=s*q.x+c*(q.z-tack[2])
    let i=k+1
    while(i<k+columns&&p.getZ(i)<z)i++
    if(i===k+columns||z<=0)continue
    const f=(z-p.getZ(i-1))/Math.max(.00001,p.getZ(i)-p.getZ(i-1))
    const push=side*((1-f)*p.getX(i-1)+f*p.getX(i))-x+j80Rig.wire
    const strain=Math.max(0,push)*4*t*(1-t)*(.09+.1*load)
    bend[span]=Math.max(bend[span],(span?.033:.043)*Math.tanh(strain/.041))
  }
  // Work in boom coordinates. The swept spreader is an oblique line at
  // a fixed height. Apply a broad fold between the mast and its tip.
  const xTip=tip[0]*c-(tip[2]-tack[2])*s,zTip=tip[0]*s+(tip[2]-tack[2])*c
  const xRoot=(tack[2]-root[2])*s,zRoot=(root[2]-tack[2])*c
  const slope=(xTip-xRoot)/(zTip-zRoot)
  const coarse=columns<sailColumns
  const clearance=j80Rig.wire+(coarse?.036:.009)
  const spar=(j80Rig.spreader+.014)*Math.hypot(1,slope)
  for(let j=0;j<rows;j++){
    const k=j*columns,y=p.getY(k)+tack[1]
    if(y>head[1]+.22)continue
    const span=y>tip[1]?1:0,a=span?tip:foot,b=span?head:tip
    const t=Math.min(1,(y-a[1])/(b[1]-a[1]))
    shroudPoint(q,1,span,t,bend[span])
    const capX=q.x*c-(q.z-tack[2])*s,capZ=q.x*s+(q.z-tack[2])*c
    const h=Math.min(1,(y-inner[1])/(tip[1]-inner[1]))
    const x=inner[0]+(tip[0]-inner[0])*h,z=inner[2]+(tip[2]-inner[2])*h-tack[2]
    const lowX=x*c-z*s,lowZ=x*s+z*c
    const spread=xRoot-spar+.39*Math.max(0,Math.abs(y-tip[1])-(coarse?.36:.21))
    for(let i=k+1;i<k+columns;i++){
      const depth=p.getZ(i),raw=side*p.getX(i)
      // A curved support rather than a crease narrower than one triangle.
      const d=depth-capZ,e=depth-lowZ
      const cap=capX-clearance+.46*(Math.hypot(d,.29)-.29)
      const low=lowX-clearance+.46*(Math.hypot(e,.29)-.29)
      const pole=spread+slope*(depth-zRoot)+.54*Math.max(0,depth-zTip-.075)
      const limit=Math.min(cap,span?Infinity:low,pole)
      const blend=Math.max(0,.058-Math.abs(limit-raw))
      if(raw>limit||blend)p.setX(i,side*(raw+weight*(Math.min(0,limit-raw)-blend*blend/.232)))
    }
  }
  return {side,bend}
}
