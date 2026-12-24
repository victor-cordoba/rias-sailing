import {fleet} from './fleet.ts'

// Sport catamaran. Metres with Z aft, reference plane at rest with two
// sailors. Only the principal dimensions and beam stations are references.
// Rocker, asymmetric sections, scantlings and foil shape are original.
export const patin=1,rail=1.115,bow=-fleet.cat16.length/2
export const frontBeam=bow+2.07,aftBeam=bow+4.145,meshY=.51
export const rudderZ=2.664
export const front=frontBeam+.041,back=aftBeam-.171
export const arch=(x:number)=>.10*Math.max(0,1-(x/.925)**2)
export const frontY=(x:number)=>meshY+arch(x)
export function fabric(x:number,z:number){
  const v=Math.min(1,Math.max(0,(z-front)/(back-front)))
  return meshY+arch(x)*(1-v)**3-.041*Math.sin(Math.PI*v)*(1-(x/1.11)**2)
}
export function catFrame(z:number){
  const r=Math.max(0,z-bow)
  const fore=Math.max(0,1-r/2.34),aft=Math.max(0,(r-2.34)/2.71)
  // A fine entry that ends in a blunt, rounded nose rather than a knife.
  const w=Math.max(.003,(.205-.187*fore**2.5-.053*aft**2.08)*Math.sqrt(Math.min(1,r/.035)))
  // Loaded waterline is 35 mm above the profile datum.
  // Raked stem. The keel line sweeps up to the tip over the first metre
  // instead of dropping plumb from it.
  const bottom=.373-.6783*(1-Math.exp(-2.3*r))+.315*(r/5.05)**2.07
  const edge=.269+.24*fore**2.27+.072*aft**1.7
  return {w,bottom,edge}
}

// Fraction of half-beam from inboard (-1) to outboard (+1). The keel
// runs outboard of the crown. A rounded V: both flanks fall away from the
// sheer to a full, blunt keel, the outside face steeper than the inside one.
export const keelAt=.37
// Width power and depth power of each catFlank: [inboard, outboard].
export const catFlank=[[1.8,1.4],[2.3,1.7]] as const
export function catSkin(frame:ReturnType<typeof catFrame>,f:number){
  const {bottom,edge}=frame
  const out=f<keelAt?0:1,[p,q]=catFlank[out]
  const u=Math.min(1,Math.abs(f-keelAt)/(out?1-keelAt:1+keelAt))
  return bottom+(edge-bottom)*(1-(1-u**p)**(1/q))
}
// The inverse on one catFlank: fraction of half-beam at a height.
export function catSide(frame:ReturnType<typeof catFrame>,y:number,out:0|1){
  const {bottom,edge}=frame,[p,q]=catFlank[out]
  const depth=Math.min(1,Math.max(0,(edge-y)/(edge-bottom)))
  const u=(1-depth**q)**(1/p)
  return keelAt+(out?1-keelAt:-1-keelAt)*u
}
