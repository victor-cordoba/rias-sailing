import type {Woodlot} from './woodlots.ts'

// Estribo de tierra. Medidas aproximadas según vuelos de 2014 a 2024 y
// altura de objetos de la Xunta. Ver docs/revisiones/rande-aleman/medidas.md.
// La proyección local usa X al este, Z al sur. U sale al agua y V al este.
export const aleman={x:5614.78,z:-4479.51,azimuth:11.6*Math.PI/180,span:14.5,deck:22.9,
  head:31.5,gap:1.7,outer:8.2,portal:12.5} as const

const c=Math.cos(aleman.azimuth),s=Math.sin(aleman.azimuth)
export function alemanPoint(u:number,v:number){
  return {x:aleman.x+s*u+c*v,z:aleman.z-c*u+s*v}
}
export function alemanLocal(x:number,z:number){
  const dx=x-aleman.x,dz=z-aleman.z
  return {u:dx*s-dz*c,v:dx*c+dz*s}
}

// Las copas giran alrededor del tronco al pasar el barco. Conservar el
// muestreo de la ladera y dejar sitio para el círculo completo de cada una.
export function clearAlemanCrown(tree:Woodlot,height:(x:number,z:number)=>number){
  if(Math.abs(tree.x-aleman.x)>40||Math.abs(tree.z-aleman.z+12)>40)return
  const {u,v}=alemanLocal(tree.x,tree.z),r=tree.w/2
  const {span,head}=aleman
  function move(a:number,b:number){
    const p=alemanPoint(a,b)
    tree.x=p.x
    tree.z=p.z
    tree.y=height(p.x,p.z)
  }
  if(u< -1){
    // El camino llega hasta la parte trasera del estribo.
    if(u+r> -7.4&&Math.abs(v)<6.7+r)move(-7.4-r,v)
  }else if(u<span&&v>0&&v-r<9.65&&tree.y+tree.h>16.5){
    // El árbol alto de la terraza queda al este de su muro de piedra.
    tree.w=Math.min(10,tree.w)
    tree.h=Math.min(11,tree.h)
    move(u,9.65+tree.w/2)
  }else if(Math.abs(v)<aleman.portal/2+r){
    // Dos matas bajas, una entre los pórticos y otra en el cantil.
    // Reducir solo su extensión, sin variar la posición ni la especie.
    const space=u>head?u-head-.3:Math.min(u-span-1.7,span*2-u-1.3,3.45-v)
    if(space>0)tree.w=Math.min(tree.w,2*space)
  }
}
