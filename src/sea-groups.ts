// Real waves come in groups and no crest runs straight for long. Four slow
// waves, far longer than the chop, make the short ones swell, fade and bend.
// The hull, the grid and the shader read this same table.
const tau=2*Math.PI
const slow=(length:number,towards:number,speed:number,phase:number)=>{
  const k=tau/length
  return {kx:k*Math.sin(towards),kz:k*Math.cos(towards),omega:k*speed,phase}
}
export const groups=[slow(57,.5,1.7,.3),slow(33,2.3,1.1,2.1),slow(41,-.9,.8,4.4),slow(24,1.4,-.6,5.6)] as const

// Heights of wind waves and of the residual crossing sea. Divided by their
// own mean power, so that the sea as a whole keeps its energy.
export const swellUp={wind:[.52,.31],cross:[-.36,.42]} as const
const even=([a,b]:readonly [number,number])=>1/Math.sqrt(1+.5*(a*a+b*b))
export const evenWind=even(swellUp.wind),evenCross=even(swellUp.cross)
// Tangent of half the phase that bends the crests. As a tangent, turning a
// sine and a cosine needs no further trigonometry.
export const twist=[.5,.32] as const

export type Group={wind:number,cross:number,bend:number}
export function groupAt(x:number,z:number,t:number):Group{
  const [a,b,c,d]=groups
  const s=(g:typeof a)=>Math.sin(g.kx*x+g.kz*z-g.omega*t+g.phase)
  return grouped(s(a),s(b),s(c),s(d))
}
export function grouped(a:number,b:number,c:number,d:number):Group{
  return {
    wind:evenWind*(1+swellUp.wind[0]*a+swellUp.wind[1]*b),
    cross:evenCross*(1+swellUp.cross[0]*a+swellUp.cross[1]*c),
    bend:twist[0]*c+twist[1]*d
  }
}
