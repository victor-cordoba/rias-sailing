// Read approximately from PNOA 1-4 at two metres per pixel. Keep the
// contact envelope, camera targets and 3D construction in the same frame.
export const quayRodas={x:-14106,z:1900,dx:-21,dz:87,width:13}
export const lightCies={x:-15386,z:3320}
export function quayAxis(fraction:number){
  const {x,z,dx,dz}=quayRodas
  return {x:x+fraction*dx,z:z+fraction*dz}
}

// Dique do Lago, read from the same PNOA crop as the landing.
export const causeway={x:-14586,z:2116,dx:-94,dz:122,width:5}
export function causewayPoint(fraction:number){
  return {x:causeway.x+fraction*causeway.dx,z:causeway.z+fraction*causeway.dz}
}

// Find the eastern edge of the sand without crossing the lagoon.
type Land=(x:number,z:number)=>number
export function rodasEdge(height:Land,z:number){
  let x=-13700
  while(x>-14500&&height(x,z)===0)x-=4
  while(x<-13700&&height(x,z)>0)x+=.5
  return x
}

// A scenic swimming line, not positions of deployed aids to navigation.
// These soft floats are distinct from solid and hazardous objects.
export const swimCentre={x:-14225,z:2368}
export function swimBuoys(height:Land){
  return Array.from({length:15},(_,i)=>{
    const z=swimCentre.z+(i-7)*34
    return {x:rodasEdge(height,z)+100,z}
  })
}
