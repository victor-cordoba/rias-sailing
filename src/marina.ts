// Berths near the heads of the existing pontoons. This is scenic
// occupancy in the simulator, not a record of actual moorings.
// The sign chooses a side and the magnitude is measured along the finger.
export const berths=new Map<number,number[]>([
  [571,[17.8,-24.2]],
  [-4694,[-11.3,11.3,-23.9,30.2,36.5,42.8,49.1,55.4,61.7,-68,68,74.3,-80.6,-93.2,-112.1,112.1,-118.4,118.4,-124.7,124.7]],
  [-4673,[-23.6,23.6,29.8,-42.2,48.4,-54.6,-60.8,-67]],
  [-4643,[-11.2,17.4,-23.6,23.6,36,48.4,-54.6,54.6,-60.8,-67,-73.2]],
  [-4613,[-17.4,-54.6,-60.8,67]],
  [127,[17.8,24.2,-30.6,-37,43.4,62.6]],
  [163,[-17.8,17.8,24.2,30.6,37,43.4,49.8]],
  [195,[-24.2,-49.8,-56.2,56.2]],
  [482,[-11.4,-24.2,43.4,-49.8]],
  [507,[-11.4,11.4,17.8,-24.2,24.2,-37,-62.6]],
  [536,[-17.8,-24.2,-43.4,49.8,56.2]]
])

export function sternDistance(x:number,side:number,d:number){
  if(Math.abs(d-43.4)>.01)return d
  if(x===571&&side===1)return 42
  if(x===195&&side===-1)return 43.8
  return d
}

/** Visitors' berths at the heads of two pontoons, kept free for the docking
 * lessons: west face of the first one of the Náutico and both faces of the
 * first one of Monte Real. They match `heads` in berth.ts. */
export const reserved=(x:number,side:number,d:number)=>x===482?side<0&&d>49&&d<70:x===-9819&&d>106
