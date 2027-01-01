import {noise} from './noise.ts'
import {paseoRows} from './paseo.ts'
import {paseoLevel} from './paseo-site.ts'
import {matas} from './monterreal-acabado-mato.ts'

// Approximate bands read in public/geodata/ria.webp at 16 m/px. The atlas
// resolves woods, rock and built-up areas, not individual trees or plots.
const point=(u:number,v:number)=>({x:16*u-22016,z:16*v-14848})
function bounds(u:number,v:number,east:number,south:number):[number,number,number,number]{
  const a=point(u,v),b=point(east,south)
  return [a.x,a.z,b.x,b.z]
}
export const monteferro=bounds(741,1519,809,1600)
export const baionaWoods=[monteferro,bounds(674,1780,719,1850),bounds(719,1815,775,1856)]

type Ground=(x:number,z:number)=>number
type Kind='car'|'house'|'hip'|'ashlar'|'balcony'|'tree'|'rock'
type Area=(x:number,z:number,angle:number)=>{
  put:(colour:number,u:number,y:number,v:number,w:number,h:number,d:number,kind?:Kind,storeys?:number)=>void
}

// Cosmetic only. The outer envelope of the chipped granite and the crowns
// must stay inland even with the manual tide raised by 1.2 metres.
function dry(height:Ground,x:number,z:number,r:number){
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4
    if(!(height(x+r*Math.cos(a),z+r*Math.sin(a))>1.2))return false
  }
  return true
}

export function buildBaionaLand(area:Area,height:Ground){
  // A separate stream keeps the fleet and every contact in port.ts stable.
  let seed=2325
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const pick=(tones:number[])=>tones[Math.floor(rnd()*tones.length)]
  const green=[0x94a690,0xabb295,0xc2bd8c,0xabbba9]
  function ledges(rect:number[],fort:boolean){
    const [west,north,east,south]=rect
    const step=fort?6.5:12
    for(let a=west;a<east;a+=step)for(let b=north;b<south;b+=step){
      const x=a+step*rnd(),z=b+step*rnd(),y=height(x,z)
      if(!(y>1.2&&y<(fort?12.5:32)))continue
      if(fort&&x< -10108&&z<13055)continue
      const patch=noise(x/43,z/26)
      const scrub=y>(fort?6:12)+4*patch
      // The bare rock below comes from the scans of coast-rocks.ts.
      if(!scrub||patch<.32)continue
      const w=(fort?5:8)*(.61+.75*rnd())
      if(!dry(height,x,z,w*.66))continue
      const h=w*(.34+.38*rnd())
      const {put}=area(x,z,.46+.91*patch+.35*rnd())
      put(pick(green),0,y+.27*h,0,w,h,w,'tree')
    }
  }
  ledges(monteferro,false)
  const {trees,cars}=paseoRows(),top=paseoLevel
  for(const {x,z,h,w,k} of trees){
    const {put}=area(x,z,0)
    put(0x4a4035,0,top+k/2,0,.2,k+.6,.2,'balcony')
    put(pick([0x9fb58c,0xaebf96,0x93aa86]),0,top+k+h/2-.3,0,w,h,w,'tree')
  }
  for(const {x,z,turn,k} of cars)area(x,z,turn).put([0xd9dbda,0x25292d,0x8e9497,0x7c2424,0x2c4a6b,0xc9c5ba][Math.floor(k*6)],0,top-.1,0,1,1,1,'car')

  // Low scrub on the north face of Monterreal. Its footprint comes from
  // the 2023 aerial photograph. Height is estimated from the local tone.
  // Keep each crown rooted in the slope, even from the seaward side.
  const heath=[0x64805e,0x818c69,0xa1a87c,0xb9ac74,0xd3b57b,0xe4c98c]
  for(const [x,z,g] of matas){
    const y=height(x,z),shade=Math.min(1,(126-g)/65),patch=noise(x/19,z/11)
    const w=Math.min(4.8,2.07+1.81*shade+.48*patch+1.48*noise(x,z))
    if(!(y>1.2&&dry(height,x,z,w*.66)))continue
    const h=Math.min(3.75,w*(.36+.38*shade+.63*noise(z,x)**2))
    const straw=.48*(1-shade)+.34*patch+.18*noise(x+1,z-1)
    area(x,z,0).put(heath[Math.floor(straw*heath.length)],0,y+.23*h,0,w,h,w,'tree')
  }
}
