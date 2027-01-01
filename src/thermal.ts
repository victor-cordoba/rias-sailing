import {rad,wrap} from './sim.ts'

// Sea breeze by day and land breeze by night. The sun warms the land, air
// rises over it and the sea sends its own in; at night it runs the other way,
// weaker. A rule of thumb for the game, not a forecast: strengths, hours and
// reach are illustrative. A wind of its own takes over from it: whole under 5
// knots, gone at 12. A calm chosen by the player stays a calm.
type Land=(x:number,z:number)=>number
/** Where the air comes from: knots from the east and from the south. */
export type Draught={x:number,z:number}
export const still=():Draught=>({x:0,z:0})
export const seaBreeze=11,landBreeze=5
const unit=(v:number)=>Math.min(1,Math.max(0,v)),smooth=(v:number)=>{const t=unit(v);return t*t*(3-2*t)}
// Share of the sea breeze at each hour of the game; below zero, off the land.
// Under fog, storm or a closed sky the ground does not warm up.
const hours:Record<string,number>={dawn:-.8,noon:.65,afternoon:1,sunset:.35,night:-1}
const rings=[1500,3000,5000,8000,12000],turns=16

/** Land around a point: how much, 0 to 1, and the bearing of its bulk. */
export function around(land:Land,x:number,z:number){
  let east=0,south=0,n=0
  for(const d of rings)for(let i=0;i<turns;i++){
    const a=2*Math.PI*i/turns,u=Math.sin(a),v=-Math.cos(a)
    if(land(x+d*u,z+d*v)>1.5){east+=u;south+=v;n++}
  }
  return {share:n/(rings.length*turns),bearing:wrap(Math.atan2(east,-south)/rad)}
}
/** Breeze of this hour here. `axis` is where the sea breeze comes from on a
    coast cut by rías, which lead it in; elsewhere it blows onto the land. */
export function thermal(land:Land,x:number,z:number,hour:string,wind:number,axis?:number):Draught{
  const pull=hours[hour]??0
  if(!pull||wind<=0||wind>=12)return still()
  const {share,bearing}=around(land,x,z)
  // The land breeze dies sooner on its way out to sea.
  const near=smooth(share/(pull>0?.25:.45)),room=1-smooth((wind-5)/7)
  const from=(axis??bearing+180)*rad,force=(pull>0?seaBreeze:landBreeze)*pull*near*room
  return {x:force*Math.sin(from),z:-force*Math.cos(from)}
}
/** Sets in and dies away little by little, and ends exact. */
export function waft(now:Draught,next:Draught,dt:number):Draught{
  const k=1-Math.exp(-dt/12),mix=(a:number,b:number)=>Math.abs(b-a)<1e-3?b:a+(b-a)*k
  return {x:mix(now.x,next.x),z:mix(now.z,next.z)}
}
/** The chosen wind with the breeze on top. */
export function joined(wind:number,from:number,d:Draught){
  if(!d.x&&!d.z)return {wind,from}
  const x=wind*Math.sin(from*rad)+d.x,z=-wind*Math.cos(from*rad)+d.z
  return {wind:Math.hypot(x,z),from:wrap(Math.atan2(x,-z)/rad)}
}
const quarters=['norte','nordeste','este','sudeste','sur','suroeste','oeste','noroeste']
const quarter=(d:Draught)=>quarters[Math.round(wrap(Math.atan2(d.x,-d.z)/rad)/45)%8]
const knots=(d:Draught)=>Math.round(Math.hypot(d.x,d.z))
const offLand=(hour:string)=>(hours[hour]??0)<0
/** Said once, as it sets in: still growing, so without a figure. */
export function breezeWords(d:Draught,hour:string){
  if(knots(d)<2)return
  return offLand(hour)?{title:'Terral',hint:'La tierra se enfría y suelta aire del '+quarter(d)}:
    {title:'Brisa de mar',hint:'El sol calienta la tierra y entra aire del '+quarter(d)}
}
/** What the breeze adds, for the line of the wind in Ajustes. */
export const breezeNote=(d:Draught,hour:string)=>knots(d)<2?'':
  ' · '+(offLand(hour)?'Terral':'Brisa de mar')+' de '+knots(d)+' nudos del '+quarter(d)
