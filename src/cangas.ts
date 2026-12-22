// Two arms traced on the PNOA harbour crop. Local X east and Z south.
// Outboard is positive on both legs, from the town towards the beacon.
export const bend={x:-4474,z:-1600}
export const cangasHead={x:-4318,z:-1811}
// Street behind the marina. The lookout and the model share the same
// plot centres. The division into properties is an approximation.
export const promenadeRow={x:-4788,z:-1788,angle:-.129}
export const promenadeOffset=(i:number)=>-244+i*14.6
export function promenadePoint(i:number,u:number){
  const {x,z,angle}=promenadeRow,c=Math.cos(angle),s=Math.sin(angle),v=promenadeOffset(i)
  return {x:x+u*c+v*s,z:z-u*s+v*c}
}

// Dark belts above the market and Rodeira in ria.webp. Keep north of
// the residential strip and within tile 4-2 for independent culling.
export const cangasSlopes:[number,number,number,number][]=[
  [-5520,-4160,-5024,-3008],[-2992,-3376,-2240,-2640]
]
function span(a:{x:number,z:number},b:{x:number,z:number}){
  const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz)
  return {a,b,length,c:dx/length,s:dz/length}
}
export const dikeCangas=[span({x:-4773,z:-1620},bend),span(bend,cangasHead)]

export function alongDike(i:number,u:number,d:number){
  const {a,c,s}=dikeCangas[i]
  return {x:a.x+u*c-d*s,z:a.z+u*s+d*c}
}

// Remove the low raster ridge where it hides the modelled rock armour.
// Keep the broad apron inside the elbow and the junction with the shore.
// The arm itself has a solid core and collision discs. Negative values
// close the display mesh under the sea, they are not depth estimates.
export function dikeHeight(x:number,z:number,h:number){
  if(h<=0||h>4||x< -4720||x> -4288||z< -1832||z> -1576)return h
  for(const {a,c,s,length} of dikeCangas){
    const u=(x-a.x)*c+(z-a.z)*s,d=(z-a.z)*c-(x-a.x)*s
    const inside=a===bend?15:u>222?10:31
    if(u>=-13&&u<=length+17&&d>=-inside&&d<=23)return -3
  }
  return h
}

// Approximate fish market footprint in the same PNOA crop as the dike.
// +U is towards the water, +V along the long wall to the south.
export const market={x:-4780,z:-1408,angle:-.2}
// Dimensions of the model for both the port and its optical silhouette.
export const landing={edge:53,half:66,top:3.5}
export const shed={centre:11,rear:-24,width:33,half:42,eaves:12.7,ridge:15.86,pitch:7.33,
  endPitch:9,endWidth:6.78,endSill:3.65,endHead:10.59}
const ca=Math.cos(market.angle),sa=Math.sin(market.angle)
export function marketPoint(u:number,v:number){
  return {x:market.x+u*ca+v*sa,z:market.z-u*sa+v*ca}
}

// Advance across V and rise per metre back along U, towards the buildings.
// Disable the cast shadow for sunlight parallel to or away from this wall.
export function marketSun(sun:{x:number,y:number,z:number}){
  const toward=-sun.x*ca+sun.z*sa
  if(toward<.05||sun.y<=0)return
  return {along:(sun.x*sa+sun.z*ca)/toward,rise:sun.y/toward}
}

// For a ray pointing north or south, only one of the return walls faces
// its source in the water. This projection is independent of the front:
// high midday light can graze a side even when the main wall is sunlit.
export function marketSideSun(sun:{x:number,y:number,z:number}){
  const dv=sun.x*sa+sun.z*ca
  const speed=Math.abs(dv)
  if(speed<.01||sun.y<=0)return
  return {side:-Math.sign(dv),across:(sun.x*ca-sun.z*sa)/speed,rise:sun.y/speed}
}

export function marketHeight(x:number,z:number,h:number){
  if(h<=0||h>4||x< -4840||x> -4688||z< -1512||z> -1296)return h
  const dx=x-market.x,dz=z-market.z
  const u=dx*ca-dz*sa,v=dx*sa+dz*ca
  if(u< -8||u>83||Math.abs(v)>95)return h
  return Math.min(h,3.36,Math.max(-4,Math.min(50-u,63-Math.abs(v))*.7))
}

// Small blocks inferred from the urban band west of the coastal road
// on PNOA tile 4-3 (4 m/px). Roof shapes and storeys are illustrative.
// Reject the whole house if the terrain no longer supports its corners.
export function marketHillside(height:(x:number,z:number)=>number){
  const sites=[
    [-4920,-1488,3],[-4936,-1472,2],[-4948,-1452,3],[-4956,-1432,3],
    [-4972,-1420,2],[-4992,-1396,3],[-5004,-1380,3],[-5024,-1360,2],
    [-5040,-1348,3],[-5048,-1332,2],[-5064,-1320,2],[-5072,-1300,3]
  ]
  return sites.flatMap(([x,z,floors],i)=>{
    const angle=-.59+.07*Math.sin(i*7),width=10+i%3,depth=12+i%5
    const c=Math.cos(angle),s=Math.sin(angle),samples=[height(x,z)]
    for(const u of [-width/2,width/2])for(const v of [-depth/2,depth/2])
      samples.push(height(x+u*c+v*s,z-u*s+v*c))
    const high=Math.max(...samples),low=Math.min(...samples)
    if(!(low>5&&high-low<5))return []
    return [{x,z,angle,width,depth,floors,base:low-.6,top:samples[0]+3.05*floors}]
  })
}
