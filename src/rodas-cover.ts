import {noise} from './noise.ts'

type Height=(x:number,z:number)=>number
export type Cover={x:number,z:number,y:number,w:number,h:number,yaw:number,tint:number}

// Transition from scattered boulders on benches to exposed rock at 1:2.5.
export const outcropGrade=.4

// Unit gradient (rise/run). The exposed wall gives way to patches of
// low gorse on ledges. Use the same field on the mesh and on its tufts.
export function heath(x:number,z:number,y:number,slope:number){
  const unit=(t:number)=>Math.max(0,Math.min(1,t))
  const ledge=unit((.68-slope)/.39)*unit((y-5)/9)
  return ledge*unit((.6*noise(x/27,z/33)+.4*noise(x/11,z/8)-.26)*3.1)
}

export function grade(height:Height,x:number,z:number){
  return Math.hypot(height(x+4,z)-height(x-4,z),height(x,z+4)-height(x,z-4))/8
}

// Visual proxies from the two bands on PNOA. Do not turn uncertain scrub
// boundaries, ledges or boulders above the waterline into chart obstacles.
export function groundCover(height:Height){
  let seed=8465
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
  const scrub:Cover[]=[],rocks:Cover[]=[]
  function plot(x:number,z:number,dune:boolean){
    const y=height(x,z)
    if(!Number.isFinite(y)||y< (dune?3.9:3)||y>(dune?6.5:49))return
    const cover=noise(x/27,z/33)*.57+noise(x/11,z/8)*.43
    if(dune){
      // Hold back the dry eastern strand. Grass follows the higher ridge.
      if(height(x+14,z)<2.6||height(x-12,z)<2||cover<.36)return
    }else if(cover<.36){
      if(random()>.29)return
      const w=2+random()*6
      if([height(x-4,z),height(x+4,z),height(x,z-4),height(x,z+4)].some(a=>!(a>0)))return
      const h=1.6+random()*2.8,yaw=random()*.55+.6,tint=random()<.6?0xaa9f8e:0x877f74
      // The surf layer already places bedrock on the steep faces.
      if(grade(height,x,z)<outcropGrade)rocks.push({x,z,y,w,h,yaw,tint})
      return
    }
    if(random()>Math.min(.94,(cover-.28)*2.35))return
    const w=dune?1.8+random()*3.5:4+random()*6
    const h=(dune?.38+random()*.84:.66+random()*2.7)*(.8+cover*.44)
    const tint=dune?(cover>.55?0xc4ad70:0xe2cd96):
      (cover>.59?0x61704a:cover>.43?0x7b814a:0x9a8c55)
    // Consume the same sequence even on bare rock so the dune is stable.
    const yaw=random()*Math.PI
    if(dune)scrub.push({x,z,y,w,h,yaw,tint})
    else{
      const density=heath(x,z,y,grade(height,x,z))
      if(density>.14) scrub.push({x,z,y,w:w*(1.09+.4*density),
        h:Math.min(h,1.65)*(.55+.44*density),yaw,tint})
    }
  }
  for(let x=-14960;x< -14618;x+=5)for(let z=2130;z<2510;z+=5)
    plot(x+5*random(),z+5*random(),false)
  for(let x=-14452;x< -14216;x+=2.9)for(let z=2250;z<2810;z+=2.9)
    plot(x+2.9*random(),z+2.9*random(),true)
  return {scrub,rocks}
}
