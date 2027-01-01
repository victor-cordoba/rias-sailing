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
