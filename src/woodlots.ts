import {roadDistance} from './approach.ts'
import {noise} from './noise.ts'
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
  const spacing=isles?8.2:14.2
  const angle=rande.bearing*Math.PI/180
  const ca=Math.cos(angle),sa=Math.sin(angle)
  // No crowns over the bridge deck, road or the margins of the lagoon.
  for(let v=north;v<south;v+=spacing)for(let u=west;u<east;u+=spacing){
    const x=u+random()*spacing,z=v+random()*spacing
    if(!isles){
      const dx=x-rande.x,dz=z-rande.z,u=sa*dx-ca*dz
      if(Math.abs(u)<805&&roadDistance(u,ca*dx+sa*dz)<37)continue
    }
    // New south-bank settlement. Preserve the groves above its upper road.
    if(!isles&&x>5620&&x<6480&&z>-4560&&z<-3780&&x+.8*z>2340&&x+.8*z<2930)continue
    const y=height(x,z)
    if(!(y>(isles?5:7))||isles&&y>116)continue
    const rgb=pixel(x,z),red=rgb>>16,green=rgb>>8&255,blue=rgb&255
    const light=(red+2*green+blue)/4
    if(light>160||red>green+12||blue>green+21)continue
    // Keep some open ground and low scrub around the patches. This also
    // limits the number of instances on the mainland.
    const patch=noise(x/92,z/92)
    const coverage=Math.min(1,Math.max(0,(149+patch*25-light)/69))
    if(random()>coverage*(isles?.86:.59)*(.78+.49*patch))continue
    const pine=light<99+patch*32&&random()<.51+patch*.44
    const h=(pine?11+random()*10:4+random()*6)*(isles?.82:1)
    const w=spacing*((isles?1.15:1.01)+random()*.82)
    const reach=w*.39
    if([height(x+reach,z),height(x-reach,z),height(x,z-reach),height(x,z+reach)]
      .some(a=>!(a>1)||Math.abs(a-y)>h*.55))continue
    sites.push({x,z,y,h,w,yaw:random()*Math.PI,tint:pine?(patch<.52?0x97ada3:0xb1b3a9):(patch<.36?0xc8b184:0xc4c1a6)})
  }
  return sites
}
