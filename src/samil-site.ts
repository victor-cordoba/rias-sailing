// Atlantic edges of the pale sand on the 10 m JGW, cross-checked against
// the 25 m DTM. One control every 64 m southwards. The game's cross-shore
// slope and upper edge are interpolations, never depths or observed tides.
const west=[
  -4004,-3984,-3974,-3968,-3958,-3949,-3942,-3940,
  -3946,-3960,-3973,-3990,-4012,-4038,-4060,-4086,
  -4114,-4137,-4160,-4187,-4220,-4261,-4328
]
const north=3056
// The fine grid runs on south over the mouth of the Lagares.
export const samilGrid={x0:-4416,z0:2944,east:-3680,south:4992}
export const samilWatch={name:'Samil · Praia',x:-4376,z:3464,look:90,course:248}

function smooth(v:number){
  const t=Math.min(1,Math.max(0,v))
  return t*t*(3-2*t)
}

export function sandEdge(z:number){
  const t=Math.max(0,Math.min(west.length-1,(z-north)/64))
  const j=Math.min(west.length-2,Math.floor(t)),f=t-j
  const a=west[Math.max(0,j-1)],b=west[j],c=west[j+1],d=west[Math.min(west.length-1,j+2)]
  return b+.5*f*((c-a)+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)))
}

export const beachFade=(z:number)=>smooth(Math.min(z-3136,4416-z)/80)
export const beachWidth=(z:number)=>74+7*Math.sin((z-3144)*.0082)+12*smooth((z-3780)/260)
export const beachCrest=(z:number)=>4.18+.24*Math.cos(z*.027)
export const samilMark={x:sandEdge(3472)+beachWidth(3472)-9,z:3472,y:7.87}

export function samilSurface(x:number,z:number,original:number){
  const fade=beachFade(z)
  if(!fade)return original
  const d=x-sandEdge(z),width=beachWidth(z)
  const gain=fade*smooth((d+54)/30)*smooth((width+43-d)/43)
  if(!gain)return original
  const crest=beachCrest(z)
  const rise=(d/width)*crest+.085*Math.sin(d*.18+z*.081)*smooth(d/16)
  return original+(rise-original)*gain
}

export function samilSand(x:number,z:number,y:number){
  if(y>6.4)return 0
  const d=x-sandEdge(z)
  return beachFade(z)*smooth((d+21)/14)*smooth((beachWidth(z)+9-d)/16)*smooth((6.4-y)/1.56)
}
