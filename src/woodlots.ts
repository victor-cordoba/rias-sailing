import {roadDistance} from './approach.ts'
import {noise} from './noise.ts'
import {rande} from './navigation.ts'
import {randeVillage,randeCrown} from './rande-arbolado.ts'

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
    // The measured crowns take over between the houses of Redondela.
    if(!isles&&randeVillage(x,z))continue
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

// Preserve the old prefix at 64 m. Append the village only to the range
// drawn on the 8 and 32 m terrain, in the same batch as the rest of the hill.
export function hillTrees(trees:Woodlot[],taken:(x:number,z:number)=>boolean,village:boolean){
  const sites=trees.filter(p=>!taken(p.x,p.z))
  const distant=Math.ceil(sites.length/2)
  if(village)for(const p of trees)if(randeCrown(p.x,p.z)&&taken(p.x,p.z))sites.push(p)
  return {sites,distant}
}

// Broad groves for the hills behind the towns: one plane each, 40 m apart.
// The order is shuffled by the seed, so any prefix is an even thinning.
export function groves(bounds:[number,number,number,number],
  height:(x:number,z:number)=>number,pixel:(x:number,z:number)=>number,taken:(x:number,z:number)=>boolean){
  const [west,north,east,south]=bounds,spacing=40
  const sites:Woodlot[]=[]
  let seed=west*131+north*7+5
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
  const angle=rande.bearing*Math.PI/180,ca=Math.cos(angle),sa=Math.sin(angle)
  for(let v=north;v<south;v+=spacing)for(let u=west;u<east;u+=spacing){
    const x=u+random()*spacing,z=v+random()*spacing,a=random(),b=random(),c=random()
    if(taken(x,z))continue
    const y=height(x,z)
    if(!(y>24&&y<430))continue
    const dx=x-rande.x,dz=z-rande.z,along=sa*dx-ca*dz
    if(Math.abs(along)<1100&&roadDistance(along,ca*dx+sa*dz)<60)continue
    // Roofs, streets and ploughed land are light, grey or reddish.
    const rgb=pixel(x,z),red=rgb>>16,green=rgb>>8&255,blue=rgb&255
    const light=(red+2*green+blue)/4
    if(light>118||red>green+3||blue>green+4||light>95&&green-Math.min(red,blue)<3)continue
    // Clearings follow two sizes of patches, and the summits thin out.
    const patch=noise(x/310,z/270)*.6+noise(x/97,z/113)*.4
    if(a>Math.min(1,(118-light)/38+.25)*(.35+1.1*patch)*Math.min(1,(430-y)/160))continue
    const h=13+9*b,w=h*(2.1+.7*c),reach=w*.4
    const around=[height(x+reach,z),height(x-reach,z),height(x,z-reach),height(x,z+reach)]
    if(around.some(g=>!(g>8)||Math.abs(g-y)>h*.9))continue
    sites.push({x,z,y:Math.min(y,...around),h,w,yaw:0,tint:patch<.5?0x97ada3:0xaab09a})
  }
  for(let i=sites.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));[sites[i],sites[j]]=[sites[j],sites[i]]
  }
  return sites
}
