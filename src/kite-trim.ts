// Asymmetric spinnaker of the J/80, flown by the crew. The player decides
// when it goes up and which course keeps it full. Game estimates, shaped
// after how the boat behaves, not a measured polar with downwind sails.
export type Kite={up:boolean,hoist:number,fill:number,side:number}
export const stowed=():Kite=>({up:false,hoist:0,fill:0,side:0})
const unit=(n:number)=>Math.max(0,Math.min(1,n))
const smooth=(n:number)=>{const u=unit(n);return u*u*(3-2*u)}
const towards=(a:number,b:number,step:number)=>a+Math.max(-step,Math.min(step,b-a))

/** How well it can fly: apparent wind too far forward, or hidden by the main. */
export const flies=(twa:number,awa:number)=>smooth((awa-52)/20)*(1-.8*smooth((twa-160)/14))
/** Share of extra speed at a true wind angle, once full. */
export function kiteGain(twa:number,wind:number){
  return (.31*smooth((twa-84)/40)-.09*smooth((twa-146)/34))*(1+.5*unit((wind-13)/11))
}
export function handleKite(k:Kite,twa:number,apparentAngle:number,apparentSpeed:number,dt:number){
  // Eight seconds for the sprit and the hoist, less to pull it down the hatch.
  k.hoist=towards(k.hoist,k.up?1:0,dt/(k.up?8:4.5))
  if(!k.hoist){k.fill=k.side=0;return}
  const leeward=Math.abs(apparentAngle)>178?Math.sign(k.side)||1:-Math.sign(apparentAngle)
  if(!k.side)k.side=leeward*.01
  k.side=towards(k.side,leeward,dt/1.3)
  const set=k.side*leeward>.75?1:0
  const goal=smooth((k.hoist-.86)/.14)*set*flies(twa,Math.abs(apparentAngle))*smooth(apparentSpeed/2.2)
  k.fill+=(goal-k.fill)*(1-Math.exp(-dt/(goal>k.fill?1:.45)))
}
/** Centreline of the sprit: it leaves a moulded tube on the starboard bow. */
export const spritAxis:[number,number]=[.215,.6]
/** The sprit runs out first. Only then does the halyard go up. */
export const sprit=(hoist:number)=>smooth(hoist/.24)
export const raised=(hoist:number)=>unit((hoist-.2)/.8)
export function kiteWords(k:Kite,twa:number,awa:number){
  if(!k.hoist)return twa>95?'Buen rumbo para izarlo':'Abre a más de 95°'
  if(k.up&&k.hoist<.24)return 'Sale el botalón'
  if(k.up&&k.hoist<1)return 'Izando la driza'
  if(!k.up)return k.hoist<.24?'Entra el botalón':'Arriando'
  if(Math.abs(k.side)<.7)return 'Pasa por delante de la proa'
  if(k.fill>.6)return 'Portando'
  if(awa<70)return 'Flamea · Cae a sotavento'
  if(twa>158)return 'Tapado por la mayor · Orza un poco'
  return 'Hinchándose'
}
