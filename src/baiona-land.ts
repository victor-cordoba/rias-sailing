import {noise} from './noise.ts'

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
type Kind='house'|'hip'|'ashlar'|'balcony'|'tree'|'rock'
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
  const granite=[0x887c6d,0x978f83,0x78756b,0xaca291,0x686665]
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
      if(scrub&&patch<.32)continue
      const w=(fort?5:8)*(scrub?.61+.75*rnd():.79+1.24*rnd())
      if(!dry(height,x,z,w*.66))continue
      const h=w*(scrub?.34+.38*rnd():.32+.45*rnd())
      // Slabs share oblique joint directions within each exposure, broken
      // by lower, weathered blocks nearer the foot of the slope.
      const {put}=area(x,z,.46+.91*patch+.35*rnd())
      if(scrub)put(pick(green),0,y+.27*h,0,w,h,w,'tree')
      // Monteferro wears the scanned outcrops of coast-rocks.ts instead.
      else if(fort)put(pick(granite),0,y+.07*h,0,w,h,w*(.48+.49*rnd()),'rock')
    }
  }
  ledges(monteferro,false)
  ledges(bounds(744,1734,766,1752),true)

  // Break the waterfront into short terraces following the red-grey band
  // behind the pier. Foundations extend to the lowest sampled corner of
  // each terrace, leaving the sand, the harbour and the fortress clear.
  const walls=[0xeee6d6,0xbfb8ac,0xf6f0e8,0xd6b896,0xdddcd6,0xd7c9b6]
  const tiles=[0x9b5139,0x874c3a,0xad6341,0xc17654,0x875746]
  const awnings=[0x436555,0xd1b882,0x98402e,0xbab090,0x426275]
  function street(u:number,v:number,endU:number,endV:number,front=false){
    const p=point(u,v),dx=16*(endU-u),dz=16*(endV-v)
    const length=Math.hypot(dx,dz),angle=Math.atan2(-dz,dx)
    const c=Math.cos(angle),s=Math.sin(angle)
    for(let offset=0;offset<length;){
      const w=11+8*rnd(),d=9+5*rnd(),t=offset+w/2,b=(rnd()-.5)*(front?3:7)
      offset+=w+(rnd()<.23?5:1)+rnd()*1.5
      if(t+w/2>length)break
      const x=p.x+c*t+s*b,z=p.z-s*t+c*b
      let high=height(x,z),low=high
      for(const a of [-w/2-1,0,w/2+1])for(const f of [-d/2-2,0,d/2+1]){
        const y=height(x+c*a+s*f,z-s*a+c*f)
        low=Math.min(low,y)
        high=Math.max(high,y)
      }
      if(!(low>1.8&&high-low<4.8))continue
      const {put}=area(x,z,angle)
      const sill=high+(front?2.89:.48),eaves=sill+7.3+2.7*rnd()
      put(0xd6cbbb,0,(sill+low-1)/2,0,w,sill-low+1,d,'ashlar')
      put(pick(walls),0,(sill+eaves)/2,0,w,eaves-sill,d,'house',3)
      put(pick(tiles),0,eaves,0,w+.63,1.47+1.21*rnd(),d+.8,'hip')
      if(rnd()<.68)put(0xe5decb,w*.26,eaves+1.16,1,1.17,3.13,.96,'balcony')
      if(!front)continue
      // Recessed shop fronts, alternating awnings and balcony shadows.
      const face=-d/2
      put(0x354849,0,sill-1.42,face-.09,w-.81,2.57,.2,'balcony')
      for(const i of [-1,0,1])put(0xd4cbbc,i*w*.29,sill-1.49,face-.22,.38,3,.35,'balcony')
      if(rnd()<.77)put(pick(awnings),w*.1,sill-.36,face-.86,w*.72,.49,1.79,'balcony')
      put(0xebe3d7,0,eaves-.16,face-.2,w+.3,.33,1.04,'balcony')
      for(let j=1;j<3;j++){
        if(rnd()<.29)continue
        const y=sill+j*(eaves-sill)/3,span=w*(.51+.34*rnd())
        put(0xd8d0bd,0,y,face-.47,span,.24,1.21,'balcony')
        put(0x4e5c5d,0,y+.62,face-.96,span,.68,.14,'balcony')
      }
      const a=-w*.37,f=face-5.3,px=x+c*a+s*f,pz=z-s*a+c*f
      const y=height(px,pz)
      if(rnd()>.55&&y>2&&dry(height,px,pz,3.6)){
        put(0x544839,a,y+1.9,f,.29,5.1,.29,'balcony')
        put(pick(green),a,y+5.15,f,5.3,4.31,5.3,'tree')
      }
    }
  }
  street(743,1779,754,1792,true)
  street(754,1792,772,1802,true)
  street(772,1802,784,1814,true)
  for(let i=0;i<6;i++)street(736-2*i,1779+.6*i,768-2*i,1805+.9*i)
}
