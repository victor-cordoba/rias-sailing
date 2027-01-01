// One-way absorption and scattering. The round-trip optical path in
// seabed.ts accounts for roughly twice this distance at normal incidence.
// Units are linear RGB and inverse metres. These are visual estimates,
// not local water-quality readings.
export const waterIndex=1.333
export const criticalCos=Math.sqrt(1-1/waterIndex**2)
export const deepestShot=-12

const smooth=(from:number,to:number,x:number)=>{
  const a=Math.max(0,Math.min(1,(x-from)/(to-from)))
  return a*a*(3-2*a)
}
export function waterColumn(x:number,galician:boolean){
  const turbid=galician?smooth(-12500,-1500,x):0
  return galician
    ?{red:.30+.10*turbid,green:.061+.114*turbid,blue:.055+.14*turbid,turbid}
    :{red:.22,green:.041,blue:.030,turbid}
}

// Use the same sampled sea mesh as the swimmer. Near the interface the
// lens can be partly immersed. The transition is spatial, so a paused
// sequence can be scrubbed backwards without a frame of previous state.
export function immersion(eye:number,surface:number){
  return smooth(-.035,.035,surface-eye)
}

// Keep the lens clear of the charted bottom in shoal water. Only the
// camera moves. The chart, collisions, tide and keel retain their depth.
export function seabedLimit(y:number,seaLevel:number,depth:number){
  const floor=seaLevel-depth
  return Math.max(y,floor+Math.min(.40,Math.max(.12,depth*.3)))
}

export function veil(depth:number,coefficient:number){
  return Math.exp(-Math.max(0,depth)*coefficient)
}

// The near plane is the glass of the housing. The normal .15 m clip can
// cut off the sea as the camera descends. Keep the whole glass above water
// until the lens is close enough for a split view, including a wide FOV.
export function portNear(near:number,gap:number,projection:ArrayLike<number>){
  const corner=Math.hypot(1,(1+Math.abs(projection[8]))/projection[0],(1+Math.abs(projection[9]))/projection[5])
  return Math.min(near,Math.max(Math.min(.025,.048/corner),gap/(1.8*corner)))
}

// Water over each corner of the actual projection, in metres. Use local
// axes from the pose rather than the horizon roll of the boat. Return in
// screen order (top left, top right, bottom left, bottom right).
export function portDepths(world:ArrayLike<number>,projection:ArrayLike<number>,near:number,surface:(x:number,z:number)=>number){
  function sample(u:number,v:number){
    const x=(u+projection[8])*near/projection[0],y=(v+projection[9])*near/projection[5]
    const wx=world[12]+world[0]*x+world[4]*y-world[8]*near
    const wy=world[13]+world[1]*x+world[5]*y-world[9]*near
    const wz=world[14]+world[2]*x+world[6]*y-world[10]*near
    return surface(wx,wz)-wy
  }
  return [sample(-1,1),sample(1,1),sample(-1,-1),sample(1,-1)] as const
}
