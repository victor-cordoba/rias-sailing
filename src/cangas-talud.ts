import {float,mix,positionLocal,smoothstep,vec3} from 'three/tsl'
import {peirao} from './cangas-salgueiron-site.ts'

// La malla de 8 m deja poco más de un metro de talud entre cada caño
// y el agua a nivel cero. Seguir el giro de la nave y perder la mancha
// hacia el dique y la curva de la orilla, antes de Frigoríficos.
const c=Math.cos(peirao.angle),s=Math.sin(peirao.angle)
export const bank={
  x:peirao.x+11*c+24*s,z:peirao.z-11*s+24*c,
  across:{x:c,z:-s,half:4.5},along:{x:s,z:c,half:29},
  fade:1.8,low:1.03,high:1.5
}

type Scalar=ReturnType<typeof float>
export function salgueironBank(rock:Scalar,grit:Scalar,rise:Scalar){
  const dx=positionLocal.x.sub(bank.x),dz=positionLocal.z.sub(bank.z)
  const edge=({x,z,half}:typeof bank.across)=>dx.mul(x).add(dz.mul(z)).abs().sub(half)
  const border=edge(bank.across).max(edge(bank.along))
  const mask=smoothstep(0,bank.fade,border).oneMinus()
    .mul(smoothstep(bank.low,bank.high,positionLocal.y).oneMinus())

  // Las dos lecturas de granito ya están hechas para el dique y la orilla.
  // Las juntas se quedan en tierra. La marca de agua sí sigue la marea.
  const mineral=rock.sub(.76)
  const stone=mineral.mul(2.45).add(grit.mul(1.7)).add(.97).clamp(.24,1.68)
  const dry=smoothstep(.04,.68,rise.add(mineral.mul(.45)))
  const colour=mix(vec3(.027,.032,.034),vec3(.084,.08,.076),dry).mul(stone)
  // El terreno sube hacia la pared, donde se ve menos cielo. Esta
  // oclusión es fija y se anula al salir de la franja de Salgueirón.
  const blocked=positionLocal.y.mul(.47).add(.26).clamp(.27,.56)
  const ao=mask.mul(blocked).oneMinus()
  return {mask,colour,ao}
}
