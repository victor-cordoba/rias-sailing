import {far} from './world.ts'
import {coruxoWatch} from './coruxo-site.ts'
import {catFrame,patin} from './cat-lines.ts'
import {sandContact} from './samil-bank.ts'
import {torallaWatch,westWatch} from './toralla-site.ts'
import {vaoWatch} from './vao-site.ts'
import {samilWatch} from './samil-site.ts'
import {museumWatch} from './alcabre-site.ts'
import {bouzasWatch} from './bouzas-site.ts'
import {islesWatch} from './simon-site.ts'
import {overlap,shapeOf,type Overlap,type WaterShape} from './hull-contact.ts'
import {zones} from './norte/zones.ts'
import {fleet,type BoatId} from './fleet.ts'
import {defaults,rad,signed,start,type State} from './sim.ts'

export type Obstacle={x:number,z:number,radius:number,vx?:number,vz?:number,hull?:WaterShape,
  /** The crew has fenders out on this side. */
  soft?:boolean,
  /** Metres over the datum up to which it stops a boom or a mast. */
  top?:number,
  /** A span: the hull passes below and only the rig above this height meets it. */
  clear?:number}
export type Sounding=(x:number,z:number)=>number

// Bearings describe what the camera initially looks at, independently of heading.
// Offshore starts in the local metre grid. Keep the school at the original origin.
export const rande={x:5558.26,z:-4933.49,bearing:185.32}
export const halfSpan=200
export function pylon(side:-1|1){
  const angle=rande.bearing*rad
  return {x:rande.x+side*halfSpan*Math.sin(angle),z:rande.z-side*halfSpan*Math.cos(angle)}
}
type Departure={name:string,x:number,z:number,look:number,course?:number}
/** Departures of the Rías, where tours and lessons take place. */
export const riaStarts:Departure[]=[
  {name:'Vigo · Náutico',x:150,z:-60,look:151},
  {name:'Cangas',x:-4544,z:-1450,look:352},
  {name:'Puente de Rande',x:4953,z:-5000,look:95},
  {name:'Cíes · Rodas',x:-14016,z:2368,look:280},
  {name:'San Simón',x:7296,z:-6912,look:218},
  {name:'Boca de la ría',x:-5850,z:1080,look:262},
  {name:'Atlántico · Faro de Cíes',x:-16200,z:3840,look:59},
  {name:'San Martiño · Praia',x:-14360,z:4450,look:226},
  {name:'Lago dos Nenos · Oeste',x:-14972,z:2072,look:107},
  {name:'Cantil · Oeste do Lago',x:-15090,z:2420,look:74},
  {name:'Nosa Señora · Cala',x:-14300,z:3376,look:354},
  // Keep the view of the marina. Cast off between the mooring dolphins and
  // the inner arm, clear of the steel access walk even with dinghy leeway.
  {name:'Marina · Vigo',x:274,z:124,look:152,course:64},
  {name:'Trasatlánticos · Vigo',x:-114,z:220,look:143},
  {name:'Baiona · Monterreal',x:-9568,z:12812,look:236},
  {name:'Baiona · La Pinta',x:-9562,z:13668,look:279,course:28},
  {name:'Monteferro',x:-9880,z:11360,look:20},
  {name:'Guixar · Terminal',x:1164,z:-262,look:70,course:299},
  islesWatch,bouzasWatch,museumWatch,samilWatch,torallaWatch,westWatch,vaoWatch,coruxoWatch,
  // Primera salida del juego: agua libre, con las Cíes y el sol por la proa.
  {name:'Ante las Cíes',x:-11200,z:2700,look:275},
  // Saved voyages keep the number of their departure: new ones go at the end.
  ...zones.flatMap(zone=>zone.starts.map(({note:_,...site})=>site))
]

/** Departures of the map on show. */
export const starts:Departure[]=far?.starts??riaStarts
export const firstStart=far?starts.length-1:starts.findIndex(p=>p.name==='Ante las Cíes')

export function departureState(boat:BoatId,site:typeof starts[number]){
  const s=start(boat)
  s.x=site.x
  s.z=site.z
  if(site.course!==undefined){
    s.heading=site.course
    const wind=defaults()
    // Start on the new tack without a spurious gybe in the first frames.
    s.boom=-Math.sign(signed((far?.wind.from??wind.from)-s.heading))*wind.sheet
  }
  return s
}

// Three probes on each hull for terrain and fixed structures. Moving vessels
// share the outline of their model. Reject distant pairs before projecting.
export type Touch={
  reason:'Límite de la zona'|'Encallado'|'Colisión'
  x:number,z:number,arm:number,offset?:number,radius?:number,object?:Obstacle,overlap?:Overlap
  bank?:{normalX:number,normalZ:number}
}
export function solidContact(s:State,land:Sounding,objects:Obstacle[]):Touch|undefined{
  const dx=Math.sin(s.heading*rad),dz=-Math.cos(s.heading*rad)
  const {arm,radius}=fleet[s.boat]
  let checked:WaterShape|undefined
  const spacing=s.boat==='cat16'?patin*Math.cos(s.heel*rad):0
  for(let band=0;band<=(spacing?1:0);band++)for(let i=-1;i<=1;i++){
    const offset=band?spacing:-spacing,k=i*arm
    const x=s.x+k*dx-offset*dz,z=s.z+k*dz+offset*dx
    const h=land(x,z)
    if(!Number.isFinite(h))return {reason:'Límite de la zona',x,z,arm:k,offset}
    if(h>0)return {reason:'Encallado',x,z,arm:k,offset}
    for(const o of objects){
      if(o.clear!==undefined)continue
      if(o.hull){
        const hull=o.hull
        if(i!==0||offset>0||hull===checked)continue
        checked=hull
        const span=hull.sections
        // More than the maximum corner radius of the player plus the
        // other vessel's furthest section, including a heeled transom.
        const reach=6+(hull.reach??Math.max(-span[0][0],span[span.length-1][0])+1)
        const a=s.x-hull.x,b=s.z-hull.z
        if(Math.abs(a)>reach||a*a+b*b>reach*reach)continue
        const hit=overlap(shapeOf(s),hull)
        if(hit)return {reason:'Colisión',x:hit.x,z:hit.z,arm:hit.arm,object:o,overlap:hit}
        continue
      }
      // Small piles can pass between the probes on a long thin hull.
      // Project them onto the nearest station along the keel instead.
      if(spacing){
        if(i!==0||Math.abs(o.x-x)>o.radius+3||Math.abs(o.z-z)>o.radius+3)continue
        const d=Math.max(-arm,Math.min(arm,(o.x-x)*dx+(o.z-z)*dz))
        const px=x+d*dx,pz=z+d*dz
        const width=catFrame(-d).w
        if((px-o.x)**2+(pz-o.z)**2<=(width+o.radius)**2)
          return {reason:'Colisión',x:px,z:pz,arm:d,offset,object:o,radius:width}
        continue
      }
      const d=x-o.x,r=o.radius+radius
      if(Math.abs(d)>r)continue
      if(d*d+(z-o.z)**2<=r*r)return {reason:'Colisión',x,z,arm:k,offset,object:o}
    }
  }
}

export function findContact(s:State,land:Sounding,objects:Obstacle[],level=0):Touch|undefined{
  const solid=solidContact(s,land,objects)
  if(solid)return solid
  const sand=sandContact(s,level)
  if(sand)return {reason:'Encallado',...sand}
}

export function contact(s:State,land:Sounding,objects:Obstacle[],level=0){
  return findContact(s,land,objects,level)?.reason??''
}

// Static port objects are in a fixed prefix. Traffic is appended and its
// centres move in place, so always keep those references in the candidate
// list. The outer 5 m encloses all three hull discs in every orientation.
export function nearbyObstacles(objects:Obstacle[],fixedCount:number){
  const candidates:Obstacle[]=[]
  let east=Infinity,south=Infinity
  return ({x,z}:{x:number,z:number})=>{
    if(Math.abs(x-east)<=24&&Math.abs(z-south)<=24)return candidates
    east=x
    south=z
    candidates.length=0
    for(let i=0;i<objects.length;i++){
      const o=objects[i]
      const fixed=i<fixedCount?o.hull:undefined
      // The tips of a squared-off quay lie outside the old inscribed circles.
      // Keep one shared contour, even in the corner of a wide cargo terminal.
      if(fixed&&i>0&&objects[i-1].hull===fixed)continue
      const origin=fixed??o,margin=(fixed?.reach??o.radius)+31
      if(i>=fixedCount||Math.abs(origin.x-x)<=margin&&Math.abs(origin.z-z)<=margin)candidates.push(o)
    }
    return candidates
  }
}
