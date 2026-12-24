// Abrigo de Canido, read on the 2023 photograph and the 2 m relief of the
// Xunta (© Instituto de Estudos do Territorio. Xunta de Galicia).
// Both arms run with the open sea on their local −z side.
export const canidoWatch={name:'Canido',x:-5990,z:5380,course:200,look:200}
export const elbow={x:-6047,z:5490},head={x:-6006,z:5443},root={x:-6008,z:5557}
export const moleWidth=11,moleTop=3.7
// Slip: axis, north toe under water and upper end on the esplanade.
export const slip={x:-5952.5,toe:5527,top:5563,width:29}
// Sea wall from the slip to the beach.
export const seaWall=[[-5937,5565],[-5903,5572],[-5868,5598],[-5845,5626]] as const

// The 25 m relief drew the breakwater as a mound of mud 60 m to the west and
// filled the basin. The stone is built in canido.ts and the water returns.
export function canidoBasin(x:number,z:number,h:number){
  return h<=3&&z>=5424&&z<=5540&&x>= -6144&&x<= -5880?-2:h
}
// Depth given to the 32 m vertices north of the quay, so that the waterline
// falls under the quay wall and at the foot of the slip.
export function canidoEdge(x:number){
  return x< -5968?-8:x< -5936?-1.2:-8
}
// Footprint of the stone, for the sea floor map and the chart.
export function onMole(x:number,z:number,margin=0){
  if(x< -6070||x> -5990||z<5425||z>5570)return false
  for(const end of [head,root]){
    const dx=end.x-elbow.x,dz=end.z-elbow.z,l=Math.hypot(dx,dz)
    const u=Math.min(l,Math.max(0,((x-elbow.x)*dx+(z-elbow.z)*dz)/l))
    if(Math.hypot(x-elbow.x-u*dx/l,z-elbow.z-u*dz/l)<=moleWidth/2+margin)return true
  }
  return false
}
