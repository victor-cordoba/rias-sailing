import {rande} from './navigation.ts'

export type Woodlot={x:number,z:number,y:number,h:number,w:number,yaw:number,tint:number}

// Deterministic visual proxy only. Darker groups of pixels on the slopes
// are more likely to be canopy, bright pixels tend to be roads or sand.
export function stands(bounds:[number,number,number,number],isles:boolean,
  height:(x:number,z:number)=>number,pixel:(x:number,z:number)=>number){
  const [west,north,east,south]=bounds
  const sites:Woodlot[]=[]
  let seed=west*177+north
  function random(){
    seed=Math.imul(1664525,seed)+1013904223|0
    return (seed>>>0)/4294967296
  }
  const spacing=isles?7.5:12
  const slope=Math.tan((rande.bearing-180)*Math.PI/180)
  // No crowns over the bridge deck, road or the margins of the lagoon.
  for(let v=north;v<south;v+=spacing)for(let u=west;u<east;u+=spacing){
    const x=u+random()*spacing,z=v+random()*spacing
    if(!isles&&Math.abs(z-rande.z)<800&&Math.abs(x-rande.x+(z-rande.z)*slope)<37)continue
    const y=height(x,z)
    if(!(y>(isles?5:7))||isles&&y>116)continue
    const rgb=pixel(x,z),red=rgb>>16,green=rgb>>8&255,blue=rgb&255
    const light=(red+2*green+blue)/4
    if(light>160||red>green+12||blue>green+21)continue
    // Keep some open ground and low scrub around the patches. This also
    // limits the number of instances on the mainland.
    const coverage=Math.min(1,Math.max(0,(162-light)/65))
    if(random()>coverage*(isles?.98:.91))continue
    const pine=light<115&&random()<.8
    const h=(pine?11+random()*10:4+random()*6)*(isles?.82:1)
    const w=spacing*(1.22+random()*.88)
    const reach=w*.39
    if([height(x+reach,z),height(x-reach,z),height(x,z-reach),height(x,z+reach)]
      .some(a=>!(a>1)||Math.abs(a-y)>h*.55))continue
    sites.push({x,z,y,h,w,yaw:random()*Math.PI,tint:pine?0xacc4ae:0xc9c590})
  }
  return sites
}
