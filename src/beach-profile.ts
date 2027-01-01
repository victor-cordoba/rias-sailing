import {galicia} from './world.ts'
import {coruxoSurface,coruxoSand,coruxoEdge,coruxoCrest,coruxoWidth,coruxoFade} from './coruxo-site.ts'
import {samilSurface,samilSand,sandEdge,beachCrest,beachWidth,beachFade} from './samil-site.ts'
import {vaoSurface,vaoSand,vaoEdge,vaoCrest,vaoWidth,vaoFade} from './vao-site.ts'

// Coordinates along the beach, then across it towards land. At Samil
// these are (z,x), at O Vao (x,z). The same profile drives the foil,
// wave attenuation, chart hatching and the moving front of the foam.
export const samilBeach={
  name:'Samil',northFacing:false,first:3216,last:4336,
  edge:sandEdge,width:beachWidth,crest:beachCrest,fade:beachFade,sand:samilSand,surface:samilSurface
}
export const vaoBeach={
  name:'O Vao',northFacing:true,first:-5536,last:-5120,
  edge:vaoEdge,width:vaoWidth,crest:vaoCrest,fade:vaoFade,sand:vaoSand,surface:vaoSurface
}
export const coruxoBeach={
  name:'A Fontaíña',northFacing:true,first:-4920,last:-4784,
  edge:coruxoEdge,width:coruxoWidth,crest:coruxoCrest,fade:coruxoFade,sand:coruxoSand,surface:coruxoSurface
}
export type Beach=typeof samilBeach
// Includes room for the hull, the dry part of the beach, run-up and
// attenuation. Keep the early-out cheap on the rest of the water grid.
export function beachAt(x:number,z:number){
  if(!galicia)return
  if(x>=-4394&&x<=-3828&&z>=3136&&z<=4416)return samilBeach
  if(x>=-5592&&x<=-5056&&z>=4900&&z<=5360)return vaoBeach
  if(x>=-4944&&x<=-4760&&z>=4750&&z<=5020)return coruxoBeach
}
