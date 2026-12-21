import {sightline,type Landmark} from './landmarks.ts'

type Spot={x:number,z:number}

// One framing per opening. Never overwrite the destination, pilot or position.
export function sightFrame(boat:Spot,target:Landmark,width:number,height:number){
  const x=(boat.x+target.x)/2,z=(boat.z+target.z)/2
  const marginX=Math.min(92,width*.21),marginY=Math.min(76,height*.28)
  const required=Math.max(Math.abs(target.x-boat.x)/(width-2*marginX),
    Math.abs(target.z-boat.z)/(height-2*marginY))
  const zoom=Math.max(-2,Math.min(5,Math.floor(Math.log2(18520/(Math.min(width,height)*required)))))
  return {center:{x,z},zoom}
}

export function visualFix(boat:Spot,target:Landmark){
  // The chart uses the vessel's centre, the optical view uses the helm.
  return sightline({x:boat.x,z:boat.z,y:0},target)
}
