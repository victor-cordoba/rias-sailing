import {groupAt} from './sea-groups.ts'

// Short wind sea in world coordinates. Each of the twelve directions
// has a fixed frequency and phase. Redistribute energy instead of rotating
// a wave pattern around the map origin as the wind veers.
const tau=2*Math.PI
const periods=[2.36,1.92,2.17,1.84,2.49,2.08,1.86,2.28,2.04,2.46,1.95,2.24]
const trains=periods.map((period,index)=>{
  const angle=tau*index/12
  const omega=tau/period,k=omega*omega/9.81
  // From north moves to +Z, from east moves to -X.
  return {kx:-k*Math.sin(angle),kz:k*Math.cos(angle),k,omega,phase:index*2.399963}
})

// Height at a fixed position for one trochoidal wave. Horizontal position
// x = q - Q A sin(kq - wt). Invert the phase three times, as kQA is small.
// Restore the mean over horizontal distance. Components are independent,
// an approximation to a coupled Gerstner surface with horizontal motion.
export function trochoid(theta:number,k:number,amplitude:number){
  const steep=.84*k*amplitude
  const once=theta+steep*Math.sin(theta)
  const twice=theta+steep*Math.sin(once)
  return amplitude*(Math.cos(theta+steep*Math.sin(twice))+steep*.5)
}

// Fade oscillations before there are fewer than two vertices per cycle.
// A footprint below one metre retains every local wave at full strength.
export function band(size:number,k:number){
  const phase=size*k
  return phase<=1.6?1:phase>=Math.PI?0:(Math.PI-phase)/(Math.PI-1.6)
}

// Residual crossing waves: wave numbers east and south, pulse and height of
// a sine. The sea shader reads the same table as the hull.
export const crossSea=[
  {kx:.165,kz:-.071,omega:1.327,amplitude:.052,filter:.18},
  {kx:.43,kz:.28,omega:-2.24,amplitude:.124,filter:.513},
  {kx:.24,kz:-.94,omega:3.1,amplitude:.057,filter:.97}
] as const

export function activeTrains(from:number){
  const sector=((from%360)+360)%360/30
  const first=Math.floor(sector)-1
  const active:Array<(typeof trains)[number] & {gain:number}> = []
  for(let i=first;i<first+4;i++){
    // Squared cosine windows sum to constant power across sector edges.
    const gain=Math.cos((i-sector)*Math.PI/4)**2/Math.sqrt(1.5)
    active.push({...trains[(i+12)%12],gain})
  }
  return active
}
export const trainHeight=(chop:number,gain:number)=>.135*Math.min(2.1,Math.max(0,chop))*gain

export function windSea(from:number){
  const active=activeTrains(from),[long,middle,short]=crossSea
  const ripple=(w:typeof crossSea[number],x:number,z:number,t:number,size:number,turn=0)=>
    w.amplitude*band(size,w.filter)*Math.sin(x*w.kx+z*w.kz-t*w.omega+turn)
  return (x:number,z:number,t:number,chop=1,size=0)=>{
    // Residual crossing waves survive a calm after the wind sea decays.
    if(size>=18)return 0
    let y=ripple(long,x,z,t,size)
    if(size>=6.2)return y
    const group=groupAt(x,z,t),turn=2*Math.atan(group.bend)
    y+=group.cross*(ripple(middle,x,z,t,size,-turn)+ripple(short,x,z,t,size,-turn))
    if(chop<=0)return y
    for(let i=0;i<4;i++){
      const w=active[i]
      const a=trainHeight(chop,w.gain)*group.wind*band(size,w.k)
      if(a>0)y+=trochoid(w.kx*x+w.kz*z-w.omega*t+w.phase+turn,w.k,a)
    }
    return y
  }
}
