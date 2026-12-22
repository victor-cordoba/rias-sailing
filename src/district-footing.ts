type Height=(x:number,z:number)=>number

// The roof above the centre can be underground at a corner, especially
// towards the steeper side of Cangas. Survey the rotated plot, including
// the strips between the corners, on the same height field as the chart.
// No changes to the terrain, coastline, collision shapes or random stream.
export function districtFooting(height:Height,x:number,z:number,angle:number,
  width:number,depth:number,base:number,h:number){
  const c=Math.cos(angle),s=Math.sin(angle)
  const nx=Math.ceil(width/3),nz=Math.ceil(depth/3)
  let low=Infinity,high=-Infinity
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const u=(i/nx-.5)*(width+.12),v=(j/nz-.5)*(depth+.12)
    const y=height(x+u*c+v*s,z-u*s+v*c)
    if(!(y>1.5))return
    low=Math.min(low,y)
    high=Math.max(high,y)
  }
  // Leave at least one inhabited level on the uphill side. Omit a
  // speculative plot rather than building an implausibly tall cliff wall.
  if(high>base+h-2.68||base-low>4.1)return
  return low-.42
}
