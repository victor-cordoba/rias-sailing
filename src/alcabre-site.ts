// Local metre trace from the Work JGW. The pier runs NE. Its exposed
// west side has sloping armour, while the beach side has a vertical face.
// Widths and heights are a visual fit, not surveyed quay specifications.
export const breakwater={x:-3424,z:2136,angle:Math.PI/4}
export const gallery={x:-3442,z:2184,angle:1.46}
export const museumWatch={name:'Alcabre · Museo do Mar',x:-3932,z:1652,look:133,course:276}

export function alongMuseum(u:number,v:number){
  return {x:breakwater.x+(u+v)*Math.SQRT1_2,z:breakwater.z+(v-u)*Math.SQRT1_2}
}

export const lantern={...alongMuseum(138,9.5),y:17.5}
export const pierSlabs=[
  {u:71,v:6.5,length:114,width:21,top:3.54},
  {u:136.5,v:9.5,length:27,width:28,top:3.68}
] as const

// Clip the signed triangles *inside* the concrete. Keep the MDT05 samples
// under the west rubble, at the roots and outside this small window.
export function museumSurface(x:number,z:number,h:number){
  if(h<=0||x< -3440||x> -3272||z<1992||z>2152)return h
  const dx=x-breakwater.x,dz=z-breakwater.z
  const u=(dx-dz)*Math.SQRT1_2,v=(dx+dz)*Math.SQRT1_2
  if(u<14||v< -22||v>38)return h
  const inside=Math.max(Math.min(9-v,122-u),Math.min(u-118,15-v,142-u))
  return Math.min(h,3.21,inside*.55)
}

// Low strips of pale sand read from the photo. Keep the granite tips
// between coves. The same weight excludes trees and exposed boulders.
const beaches=[
  [-3996,2691,-3911,2574,28],
  [-3744,2406,-3677,2359,25],
  [-3677,2359,-3629,2278,23],
  [-3427,2157,-3368,2218,23],
  [-3368,2218,-3321,2217,18],
  [-3294,2307,-3230,2330,21]
]
export function alcabreSand(x:number,z:number,y:number){
  if(y>=5.4||z<2128||z>2736)return 0
  const east=x-breakwater.x,south=z-breakwater.z
  const u=(east-south)*Math.SQRT1_2,v=(east+south)*Math.SQRT1_2
  if(u>=12&&v<20)return 0
  let cover=0
  for(const [a,b,c,d,w] of beaches){
    const dx=c-a,dz=d-b
    const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
    cover=Math.max(cover,Math.min(1,1.85-Math.hypot(x-a-t*dx,z-b-t*dz)/w))
  }
  return cover*Math.min(1,(5.4-y)/2.45)
}
