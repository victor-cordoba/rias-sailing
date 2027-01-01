import type {WaterShape} from './hull-contact.ts'
import type {Obstacle} from './navigation.ts'

// Coto Wagner. ETRS89 UTM 29N, PNOA 2023, 15 cm/px. The beam goes from
// (226.5,620) to (1150,193) on the 1600 × 1200 crop in the visual review.
// U follows the truss ENE, W goes ashore. Heights are for the game only.
export const startPier={x:6039.83,z:-4818.39}
export const endPier={x:6178.39,z:-4881.97}
export const pierAngle=Math.atan2(startPier.z-endPier.z,endPier.x-startPier.x)
export const pierLength=Math.hypot(endPier.x-startPier.x,endPier.z-startPier.z)
export const berthWidth=12,spanFloor=7.72,track=11.68
export const caissons=[0,63.65,127.3] as const
export const shoe={length:24.3,width:16.1,w:1.45,top:4.35}
export const loader={u:130.3,bottom:11.85,top:36.9,half:14.85,baseW:-5,tipW:-8.15}
export const link={u:147.7,first:5.4,pier:50.25,last:93.4,width:3.75,floor:12.1,roof:15.45}
const cos=Math.cos(pierAngle),sin=Math.sin(pierAngle)
export function cargoPoint(u:number,w:number){
  return {x:startPier.x+u*cos+w*sin,z:startPier.z-u*sin+w*cos}
}

// One true outline per support and separate broad phase discs, as for a
// quay. A span can stop the mast without closing the water to the hull.
export function cargoContacts(objects:Obstacle[]){
  function outline(u:number,w:number,width:number,depth:number,top:number,clear?:number){
    const p=cargoPoint(u,w)
    const hull:WaterShape={...p,dx:-sin,dz:-cos,reach:Math.hypot(width,depth)/2,
      sections:[[-depth/2,width/2,0],[depth/2,width/2,0]]}
    const radius=Math.min(width,depth)*.5,count=Math.ceil(Math.max(width,depth)/(2*radius))
    for(let i=0;i<count;i++){
      const offset=count===1?0:(i/(count-1)-.5)*Math.abs(width-depth)
      const disc=cargoPoint(u+(width>depth?offset:0),w+(width<depth?offset:0))
      objects.push({...disc,radius,hull,top,clear})
    }
  }
  for(const start of caissons)outline(start+shoe.length/2,shoe.w,shoe.length,shoe.width,shoe.top)
  outline(link.u,link.pier,4.35,4.9,link.floor)
  outline(link.u,link.last,4.4,3.2,link.floor)
  outline(pierLength/2,0,pierLength,berthWidth,track,spanFloor)
  outline(link.u,(link.first+link.last)/2,link.width,link.last-link.first,link.roof,link.floor)
  outline(loader.u,0,5.1,2*loader.half,loader.top,loader.bottom)
}
