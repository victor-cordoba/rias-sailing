import {nearSpan} from './toralla-site.ts'
import {keelDraft,shallow} from './samil-bank.ts'
import {fleet,type BoatId} from './fleet.ts'
import {outlines,type WaterShape} from './hull-contact.ts'
import type {WorldId} from './world.ts'
import type {Obstacle,Sounding} from './navigation.ts'

type Point={x:number,z:number}
export type ChartTravel={check?:(p:Point)=>string,move:(p:Point)=>void,
  /** Leaves from one of the listed departures, by its place in the list. */
  start:(site:number)=>void,
  /** Opens the screen with every zone of the game, or the places of one. */
  zones?:(id?:WorldId)=>void}

type Footprint=Point & {radius:number,polygon?:Float64Array}
type ShapeCache=Point & Pick<WaterShape,'dx'|'dz'|'heel'|'sections'|'halfSpacing'> & {parts:Footprint[]}
const shapes=new WeakMap<WaterShape,ShapeCache>()

// The collision system may index one pier or boat by many discs. Render and
// validate its actual plan once. Moving hulls mutate in place at each step.
function footprint(hull:WaterShape){
  const {x,z,dx,dz,heel,sections,halfSpacing}=hull
  const old=shapes.get(hull)
  if(old&&x===old.x&&z===old.z&&dx===old.dx&&dz===old.dz&&heel===old.heel&&
    sections===old.sections&&halfSpacing===old.halfSpacing)return old.parts
  const parts=outlines(hull).map(polygon=>{
    let r2=0
    for(let i=0;i<polygon.length;i+=2)r2=Math.max(r2,(polygon[i]-x)**2+(polygon[i+1]-z)**2)
    return {x,z,polygon,radius:Math.sqrt(r2)}
  })
  const next={x,z,dx,dz,heel,sections,halfSpacing,parts}
  shapes.set(hull,next)
  return parts
}

export function* footprints(objects:readonly Obstacle[]):Generator<Footprint>{
  const seen=new Set<WaterShape>()
  for(const o of objects){
    if(!o.hull){yield o;continue}
    if(seen.has(o.hull))continue
    seen.add(o.hull)
    yield* footprint(o.hull)
  }
}

// Point-in-polygon plus distance to each edge. A long pontoon is not an
// exclusion disc, and a gap between its old markers is not a safe berth.
export function occupied(p:Point,objects:readonly Obstacle[],clearance=0){
  for(const {x,z,radius,polygon} of footprints(objects)){
    const r=radius+clearance
    if(Math.abs(p.x-x)>r||(p.x-x)**2+(p.z-z)**2>r*r+1e-8)continue
    if(!polygon)return true
    let inside=false
    for(let i=0,j=polygon.length-2;i<polygon.length;j=i,i+=2){
      const ax=polygon[j],az=polygon[j+1]
      const dx=polygon[i]-ax,dz=polygon[i+1]-az
      const u=p.x-ax,v=p.z-az
      const t=Math.min(1,Math.max(0,(u*dx+v*dz)/(dx*dx+dz*dz||1)))
      if((u-t*dx)**2+(v-t*dz)**2<=clearance*clearance+1e-8)return true
      if((az>p.z)!==(polygon[i+1]>p.z)&&u<dx*v/dz)inside=!inside
    }
    if(inside)return true
  }
  return false
}

export function travelDistance(a:Point,b:Point){
  const d=Math.hypot(b.x-a.x,b.z-a.z)
  return d<185.2?Math.round(d)+' m':(d/1852).toFixed(2).replace('.',',')+' M'
}

// Spawn only. Reserve room for a turn regardless of the chosen heading.
// The 0.75 m buffer and the shore mask are game rules, never soundings.
// Run on pin placement and again immediately before committing the move.
export function departureProblem(p:Point,id:BoatId,height:Sounding,level:number,
  obstacles:readonly Obstacle[],race:readonly Obstacle[]=[],board=1){
  if(!Number.isFinite(p.x)||!Number.isFinite(p.z))return 'Posición no válida'
  const a=height(p.x,p.z)
  if(!Number.isFinite(a))return 'Zona sin datos'
  if(a!==0)return a>0&&a<=level?'Orilla inundada · Paso cerrado':'Elige un punto en el agua'
  const draft=keelDraft(id,board)
  if(shallow(p,draft,level))return 'Poco fondo · Sin calado para este barco'
  const {length,beam}=fleet[id]
  const reach=.5*Math.hypot(length,beam)+.75
  // Include the four cardinal extremes, not just the centre of the boat.
  const n=Math.ceil(reach/.65),step=reach/n
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
    if(i*i+j*j>n*n)continue
    const x=p.x+i*step,z=p.z+j*step
    const h=height(x,z)
    if(!Number.isFinite(h))return 'Muy cerca del límite de la carta'
    if(h!==0)return 'Muy cerca de la costa'
    if(shallow({x,z},draft,level))return 'Muy cerca de un bajo para este barco'
  }
  if(nearSpan(p,reach))return 'Puente de Toralla · Paso cerrado en el juego'
  if(occupied(p,obstacles,reach)||occupied(p,race,reach))return 'Obstáculo cercano · Elige otro punto'
  return ''
}
