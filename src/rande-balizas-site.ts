import {rande} from './navigation.ts'

// Medidas locales del puente, en metros. X avanza hacia Chapela y Z hacia
// Vigo. En cada coronación u va al vano y v gira con la defensa. Los postes
// se sitúan respecto a la cara frontal en el propio vuelo, no a su sombra.
export const dolphinCrown=4.1
export const dolphins=[
  {x:-179.37,z:40.58,beam:11.2,id:'NW',code:'05100',u:2.7,v:-2.5},
  {x:-181.16,z:-45.3,beam:13,id:'NE',code:'05105',u:4,v:.4},
  {x:205.71,z:40.68,beam:11.2,id:'SW',code:'05110',u:4.4,v:0},
  {x:206.29,z:-44.91,beam:13,id:'SE',code:'05115',u:5.3,v:-2}
] as const

// Puerto de Vigo, inventario de balizamiento. Q R en Domaio y Q G en
// Redondela. La geometría y la carta comparten el eje de la óptica.
export const lensHeight=7
const a=rande.bearing*Math.PI/180,s=Math.sin(a),c=Math.cos(a)
export const randeLights=dolphins.map(({x,z,id,code,u,v})=>{
  const sign=x<0?1:-1
  const along=x+u*sign,across=z+v*sign
  return {
    name:'Rande '+id,code,colour:x<0?'red' as const:'green' as const,
    x:rande.x+along*s+across*c,z:rande.z-along*c+across*s,y:lensHeight,
    rhythm:[[.3,.7]] as const,quick:true as const,focal:lensHeight,range:'5'
  }
})
