// The pale shore in the 1-4 PNOA crop follows a diagonal to the SE.
// Resolve its cross-shore position against the same grid as the hull.
// d is positive over water, t along the beach, both in local metres.
const k=Math.SQRT1_2
export const centre={x:-14560,z:4684}
export function place(t:number,d:number){
  return {x:centre.x+(t+d)*k,z:centre.z+(t-d)*k}
}

export function sanMartino(height:(x:number,z:number)=>number){
  const edges:number[]=[]
  for(let i=0;i<=100;i++){
    const t=i*4-200
    let d=60
    for(;d> -60;d-=.5){
      const {x,z}=place(t,d)
      if(height(x,z)>0)break
    }
    edges.push(d)
  }
  function tint(x:number,z:number,profile=edges){
    const u=x-centre.x,v=z-centre.z
    const t=(u+v)*k
    if(Math.abs(t)>310)return 0
    const f=Math.max(0,Math.min(100,(t+200)/4)),i=Math.min(99,Math.floor(f))
    const d=(u-v)*k-profile[i]-(profile[i+1]-profile[i])*(f-i)
    if(d<0)return 0
    const span=480+62*Math.sin(.036*t)+33*Math.sin(.1*t)
    const a=Math.max(0,Math.min(1,(310-Math.abs(t))/160))
    const b=Math.max(0,1-d/span)
    return a*a*(3-2*a)*b*b*(3-2*b)
  }
  return {edges,tint}
}
