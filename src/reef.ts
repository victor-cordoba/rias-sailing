import type {BoatId} from './fleet.ts'

// Cuánta vela hay arriba en los dos veleros con quilla. Una sola orden para la
// mayor y el foque, que se enrolla. Las áreas y los efectos son aproximados.
export const plans={
  full:{main:1,jib:1,label:'Todo el trapo'},
  one:{main:.8,jib:.82,label:'Primer rizo'},
  two:{main:.62,jib:.5,label:'Segundo rizo'},
  jib:{main:0,jib:1,label:'Solo foque'},
  down:{main:0,jib:0,label:'Velas abajo'}
} as const
export type Plan=keyof typeof plans
export const planOf=(value:unknown):Plan=>typeof value==='string'&&Object.hasOwn(plans,value)?value as Plan:'full'
export const reefs=(boat:BoatId)=>boat==='j80'||boat==='oceanis'
/** Heights, 0 stowed to 1 fully set. */
export type Rig={plan:Plan,main:number,jib:number}
export const hoisted=():Rig=>({plan:'full',main:1,jib:1})
export const setTo=(plan:Plan):Rig=>({plan,main:plans[plan].main,jib:plans[plan].jib})
const towards=(a:number,b:number,step:number)=>a+Math.max(-step,Math.min(step,b-a))

/** The slides jam with the wind in the main: it only goes up near the wind. */
export const canHoist=(apparentAngle:number,wind:number)=>Math.abs(apparentAngle)<62||wind<4
export function workRig(r:Rig,apparentAngle:number,wind:number,dt:number,parted=false){
  const goal=plans[r.plan]
  // With its halyard gone the main comes down at once and stays there.
  if(parted)r.main=towards(r.main,0,dt/1.6)
  else if(goal.main<r.main||canHoist(apparentAngle,wind))r.main=towards(r.main,goal.main,dt/9)
  r.jib=towards(r.jib,goal.jib,dt/6)
}
/** Share of the full sail area. Both sails are triangles, reduced in both directions. */
export const area=(r:Rig)=>.58*r.main**2+.42*r.jib*(.35+.65*r.jib)
export function rigWords(r:Rig,apparentAngle:number,wind:number,heel:number,limit:number){
  const goal=plans[r.plan]
  if(goal.main>r.main+.005&&!canHoist(apparentAngle,wind))return 'Aproa al viento para izar'
  if(goal.main>r.main+.005||goal.jib>r.jib+.005)return 'Izando'
  if(goal.main<r.main-.005||goal.jib<r.jib-.005)return 'Recogiendo'
  if(Math.abs(heel)>limit*.95&&(r.plan==='full'||r.plan==='one'))return 'Demasiada vela · Toma un rizo'
  return area(r)<.01?'Sin propulsión':'Escora '+Math.round(Math.abs(heel))+'°'
}
/** Lost to a buried rail and a stalled rudder once the hull will heel no more. */
export const excess=(demand:number,limit:number)=>Math.max(0,Math.min(1,demand/limit-1.4))

/** The cloth that stays aloft: the same sail cut off at the reef line. */
export function reefedMain(cut:readonly number[],k:number){
  const [y,z,height,foot,rake=0,rise=0,roach=.215]=cut
  const wide=1+roach*(1-k)
  return [y,z,height*k,foot*k*wide,rake*k,rise,roach*k/wide]
}
/** Rolled on its stay: same luff, shorter foot, higher clew. */
export function rolledJib(cut:readonly number[],k:number){
  const c=[...cut]
  c[3]*=k
  c[5]=(cut[5]??0)+(1-k)*.55
  return c
}
