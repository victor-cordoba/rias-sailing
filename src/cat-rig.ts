import {frontBeam,meshY,aftBeam,patin} from './cat-lines.ts'
export type Point=[number,number,number]
export const mastY=.665,rake=.084
export const mastZ=(y:number)=>frontBeam+(y-mastY)*rake
export const mastHead=mastY+8.08/Math.sqrt(1+rake*rake)
export const hounds:Point=[0,6.735,mastZ(6.735)]
export const tack:Point=[0,1.265,mastZ(1.265)]
export const bridle:Point=[0,.947,-2.212]
export const catCut={
  main:[tack[1],tack[2],7.307,2.74,7.307*rake,0,1.105],
  jib:[bridle[1],bridle[2],5.58,1.93,(hounds[2]-bridle[2])*5.58/(hounds[1]-bridle[1]),-.225,.03]
}
export const axle:Point=[0,.306,2.595]
export const barY=meshY+.035
export const shaft=.75
export const steeringAngle=(helm:number)=>-helm*.66
export function bar(helm:number):Point{
  const a=steeringAngle(helm)
  return [-Math.sin(a)*shaft,barY+.063,axle[2]-Math.cos(a)*shaft]
}
export const strapX=patin+.096
export const carX=(angle:number)=>.86*Math.tanh(angle*.041)
export const traveller=(angle:number):Point=>[carX(angle),meshY+.088,aftBeam]
