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
function band(size:number,k:number){
  const phase=size*k
  return phase<=1.6?1:phase>=Math.PI?0:(Math.PI-phase)/(Math.PI-1.6)
}

export function windSea(from:number){
  const sector=((from%360)+360)%360/30
  const first=Math.floor(sector)-1
  const active:Array<(typeof trains)[number] & {gain:number}> = []
  for(let i=first;i<first+4;i++){
    // Squared cosine windows sum to constant power across sector edges.
    const gain=Math.cos((i-sector)*Math.PI/4)**2/Math.sqrt(1.5)
    active.push({...trains[(i+12)%12],gain})
  }
  return (x:number,z:number,t:number,chop=1,size=0)=>{
    // Residual crossing waves survive a calm after the wind sea decays.
    if(size>=18)return 0
    let y=.052*band(size,.18)*Math.sin(x*.165-z*.071-t*1.327)
    if(size>=6.2)return y
    y+=.124*band(size,.513)*Math.sin(x*.43+z*.28+t*2.24)
      +.057*band(size,.97)*Math.sin(x*.24-z*.94-t*3.1)
    if(chop<=0)return y
    for(let i=0;i<4;i++){
      const w=active[i]
      const a=.135*Math.min(2.1,chop)*w.gain*band(size,w.k)
      if(a>0)y+=trochoid(w.kx*x+w.kz*z-w.omega*t+w.phase,w.k,a)
    }
    return y
  }
}
