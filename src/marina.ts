// Berths near the heads of the existing pontoons. This is scenic
// occupancy in the simulator, not a record of actual moorings.
// The sign chooses a side and the magnitude is measured along the finger.
export const berths=new Map<number,number[]>([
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
