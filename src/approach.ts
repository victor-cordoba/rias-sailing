// Plan and grade in the bridge-local frame. Centre span lies on the
// measured PNOA axis. Radii and vertical profile are scenic approximations
// fitted to the road course and terrain, not the engineering alignment.
const northRadius=680,southRadius=900
export function roadDistance(u:number,v:number){
  if(u< -347)return Math.abs(Math.hypot(u+347,v+northRadius)-northRadius)
  if(u>650)return Math.abs(Math.hypot(u-650,v-southRadius)-southRadius)
  return Math.abs(v)
}

export function approach(x:number,z:number){
  const north=x<0,side=north?-1:1,radius=north?northRadius:southRadius
  const origin=north?347:650
  const distance=Math.abs(x)
  const a=Math.max(0,distance-origin)/radius
  const grade=north ? .033 : -.0275
  const rise=grade*Math.max(0,distance-347)
  const pitch=distance>347?Math.atan(grade*side):0
  if(a===0)return {x,z,rise,yaw:0,pitch}
  const sin=Math.sin(a),cos=Math.cos(a)
  return {
    x:side*(origin+radius*sin)-z*sin,
    z:side*radius*(1-cos)+z*cos,
    yaw:-a,rise,pitch
  }
}
