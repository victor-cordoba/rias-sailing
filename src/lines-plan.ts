// Original sport keelboat study. Stations measured along local +Z (aft).
// Beam and draft targets are approximate. These are not builder's lines.
// Z, half-beam at the deck edge, sheer, bottom of the canoe body.
const stations=[
  [-4,.012,.855,.035],[-3.8,.142,.816,-.088],[-3.4,.378,.755,-.189],
  [-2.7,.719,.676,-.286],[-1.8,.981,.66,-.356],[-1,1.122,.66,-.393],
  [0,1.224,.66,-.421],[.88,1.255,.66,-.395],[1.8,1.235,.66,-.327],
  [2.75,1.153,.66,-.217],[3.45,1.045,.677,-.101],[4,.933,.704,.018]
]

export function station(z:number){
  z=Math.max(-4,Math.min(4,z))
  let i=0
  while(i<stations.length-2&&stations[i+1][0]<z)i++
  const a=stations[i],b=stations[i+1],span=b[0]-a[0],t=(z-a[0])/span
  // Monotone cubic interpolation. Flatten at extrema to keep the maximum
  // beam on its station and the cockpit rim level with the existing deck.
  function curve(k:number){
    const slope=(j:number)=>(stations[j+1][k]-stations[j][k])/(stations[j+1][0]-stations[j][0])
    const d=slope(i)
    const blend=(v:number)=>d*v>0?2*d*v/(d+v):0
    const left=i===0?d:blend(slope(i-1)),right=i===stations.length-2?d:blend(slope(i+1))
    return a[k]+t*t*(3-2*t)*(b[k]-a[k])+span*t*(1-t)*((1-t)*left-t*right)
  }
  return {beam:curve(1),sheer:curve(2),bottom:curve(3)}
}
