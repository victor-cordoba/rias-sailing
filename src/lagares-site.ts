import {galicia} from './world.ts'
// Mouth of the Lagares, south of Samil. The course, the banks and the road
// bridge are read from the 2023 orthophoto and the 2 m relief of the Xunta
// (© Instituto de Estudos do Territorio). The real estuary almost dries at
// low water: the bed below is invented for the game and is not a sounding.
// East, south and half the width of the water, from the sea upstream.
export const lagaresCourse:readonly (readonly [number,number,number])[]=[
  [-4326,4384,24],[-4292,4426,16],[-4267,4461,13.5],[-4246,4494,14.5],[-4222,4516,20],
  [-4197,4535,29],[-4180,4561,27],[-4170,4590,19],[-4164,4615,15.5],[-4164,4644,24],
  [-4166,4677,25],[-4155,4722,24],[-4110,4738,22],[-4052,4727,20],[-3952,4713,16],
  [-3852,4708,14],[-3753,4714,12]
]

// Road bridge of the avenue, 32 m between abutments. Deck level from the
// relief on both banks. Thickness, piers and rails are scenery, so the
// headroom is not surveyed either: the whole deck stops hulls and masts.
export const lagaresBridge={x:-4164,z:4615,length:36,width:12.4,deck:4.9,depth:1.15,piers:[-5.4,5.4]}
/** Underside of the deck over the datum: what a mast would have to clear. */
export const lagaresHeadroom=lagaresBridge.deck-lagaresBridge.depth
export function nearLagaresBridge(p:{x:number,z:number},margin=0){
  if(!galicia)return false
  return Math.abs(p.x-lagaresBridge.x)<=lagaresBridge.length/2+margin&&
    Math.abs(p.z-lagaresBridge.z)<=lagaresBridge.width/2+margin
}

/** Metres outside the edge of the water. Negative in the channel. */
export function lagaresBank(x:number,z:number){
  if(x< -4420||x> -3690||z<4340||z>4800)return Infinity
  let best=Infinity
  for(let i=1;i<lagaresCourse.length;i++){
    const [ax,az,aw]=lagaresCourse[i-1],[bx,bz,bw]=lagaresCourse[i]
    const ux=bx-ax,uz=bz-az
    const t=Math.min(1,Math.max(0,((x-ax)*ux+(z-az)*uz)/(ux*ux+uz*uz)))
    const d=Math.hypot(x-ax-t*ux,z-az-t*uz)-(aw+(bw-aw)*t)
    if(d<best)best=d
  }
  // The river fades out before the east edge of the fine grid.
  return best+Math.max(0,x+3790)*.4
}

export function lagaresSurface(x:number,z:number,h:number){
  const s=lagaresBank(x,z)
  if(s>40)return h
  return Math.min(h,s<0?Math.max(-2.2,s*.24):s*.42)
}

/** No house, tree or lamp of the surveyed layers in the water or on the bridge. */
export function lagaresOpen(x:number,z:number,margin=4){
  return lagaresBank(x,z)<margin||nearLagaresBridge({x,z},margin+2)
}
