import {coach} from './assistance.ts'
import {rande,riaStarts as starts,type Obstacle} from './navigation.ts'
import {rad,signed,type Input,type State} from './sim.ts'

// Rehearsed game itineraries in prescribed simulated wind.
// It never routes to arbitrary user marks or claims real-world clearance.
const site=(name:string)=>starts.find(p=>p.name===name)!
export const departure=site('San Simón')
export const breeze={from:345,wind:12}
type Waypoint={x:number,z:number,name:string,card:string,stop?:boolean}
export type Tour={start:typeof departure,wind:typeof breeze,legs:Waypoint[]}
export const passage:Waypoint[]=[
  {name:'Vano de Rande',card:'Rande',x:rande.x,z:rande.z},
  {...site('Puente de Rande'),name:'Salida de Rande',card:'Rande'},
  {...site('Vigo · Náutico'),name:'Náutico de Vigo',card:'Vigo'},
  {...site('Cíes · Rodas'),name:'Rodas',card:'Rodas'}
]

export const islands:Tour={start:departure,wind:breeze,legs:passage}
// Follow the outer side of the small islets off Rodas, then the channel
// between the high coasts. Bearings and gates refer only to this game.
export const atlantic:Tour={
  start:site('Cíes · Rodas'),wind:breeze,
  legs:[
    {name:'Sur de Rodas',card:'Rodas',x:-13760,z:3500},
    {name:'Freu da Porta',card:'Freu',x:-14320,z:3760},
    {name:'Entre las islas',card:'Freu',x:-14920,z:3824},
    {name:'Costa de granito',card:'Faro',x:-15480,z:3910},
    {...site('Atlántico · Faro de Cíes'),name:'Faro de Cíes',card:'Faro'}
  ]
}
// Returning through the same gates with a southerly breeze is a separate
// opt-in exercise. Use the original start object for the place selector.
export const homeward:Tour={
  start:site('Atlántico · Faro de Cíes'),wind:{from:192,wind:12},
  legs:[...atlantic.legs.slice(0,-1).reverse(),{...atlantic.start,name:'Rodas',card:'Rodas'}]
}
export const crossing:Tour={
  start:site('Vigo · Náutico'),
  wind:{from:32,wind:12},
  legs:[
    {name:'Ría · Cangas',card:'Cangas',x:-4320,z:-1090},
    {...site('Cangas'),card:'Cangas',stop:true},
    {name:'Sur del dique',card:'Dique',x:-4420,z:-930},
    {...site('Vigo · Náutico'),name:'Náutico de Vigo',card:'Vigo'}
  ]
}

// West to east through the same span, then north into San Simón.
// The northerly used on the return would stall the initial turn from Vigo.
export const inlet:Tour={
  start:crossing.start,wind:{from:165,wind:12},
  legs:[
    {...passage[1],name:'Entrada de Rande'},
    passage[0],
    {...departure,card:'San Simón'}
  ]
}

export const toVigo:Tour={
  start:atlantic.start,wind:inlet.wind,
  legs:[passage[2]]
}

// The two circuits share the stop off Monterreal. Their separate approaches
// let the boat turn back under sail with the same wind after the pause.
const monterreal={...site('Baiona · Monterreal'),card:'Baiona',stop:true}
const eastOfEstelas={name:'Entre Estelas y Monteferro',card:'Estelas',x:-10250,z:10600}
export const vigoBaiona:Tour={
  start:crossing.start,wind:{from:36,wind:16},
  legs:[
    {name:'Boca de la ría',card:'Boca',x:-10900,z:2050},
    eastOfEstelas,
    {...site('Monteferro'),card:'Monteferro'},
    monterreal,
    eastOfEstelas,
    {name:'Monteagudo · Cíes',card:'Cíes',x:-13500,z:200},
    passage[2]
  ]
}

// From Rodas, clear the east side of San Martiño before rounding Estelas
// to the west. The first turn also accommodates arrival from the Freu.
const sanMartino={name:'Sur de San Martiño',card:'San Martiño',x:-12500,z:6200}
export const rodasBaiona:Tour={
  start:atlantic.start,wind:{from:60,wind:14},
  legs:[
    {name:'Rodas · Salida sur',card:'Rodas',x:-13940,z:2900},
    sanMartino,
    {name:'Oeste de Estelas',card:'Estelas',x:-12050,z:10900},
    monterreal,
    {name:'Sur de Estelas',card:'Estelas',x:-12050,z:11400},
    sanMartino,
    passage[3]
  ]
}

// Seconds of lookahead and clear water in metres, measured to each disc.
const cautious={lookout:40,clear:16}
/** Side on which a moving hull would pass too close, 1 starboard, or 0. */
export function crossingTraffic(s:State,traffic:readonly Obstacle[],{lookout,clear}=cautious){
  const course=(s.heading+s.leeway)*rad,sin=Math.sin(course),cos=Math.cos(course)
  let nearest=clear,side=0
  for(const o of traffic){
    if(!o.vx&&!o.vz)continue
    const x=o.x-s.x,z=o.z-s.z,dx=(o.vx??0)-s.speed*sin,dz=(o.vz??0)+s.speed*cos
    const t=Math.max(0,Math.min(lookout,-(x*dx+z*dz)/(dx*dx+dz*dz||1)))
    const east=x+dx*t,south=z+dz*t,gap=Math.hypot(east,south)-o.radius
    if(gap<nearest){
      nearest=gap
      side=east*cos+south*sin<0?-1:1
    }
  }
  return side
}

// Names for a voyage put away halfway. Do not rename: they live on devices.
export const tours={islands,atlantic,homeward,crossing,inlet,toVigo,vigoBaiona,rodasBaiona} as const
export type TourId=keyof typeof tours
export const tourId=(tour:Tour)=>(Object.keys(tours) as TourId[]).find(id=>tours[id]===tour)

export function createGuide(tour=islands,leg=0){
  const passage=tour.legs
  let index=leg
  return {
    tour,
    get leg(){return index},
    get target(){return passage[index]},
    get done(){return index===passage.length},
    // Command only the helm and the mainsheet. The normal 60 Hz game
    // clock advances the hull and moving traffic and tests all contacts.
    steer(s:State,c:Input,traffic:readonly Obstacle[]=[]){
      const goal=passage[index]
      if(!goal)return
      const desired=Math.atan2(goal.x-s.x,s.z-goal.z)/rad
      // Steer the track, allowing for the dinghy's signed leeway.
      const other=crossingTraffic(s,traffic)
      const error=signed(desired-s.heading-s.leeway)-other*30
      c.tiller=Math.round(100*Math.max(-1,Math.min(1,(-error+.45*s.yaw)/15)))/100
      // Bear away from a crossing ferry and spill wind instead of racing it.
      c.sheet=other?88:coach(s,c).sheet
    },
    check(s:State){
      const goal=passage[index]
      if(goal&&Math.hypot(goal.x-s.x,goal.z-s.z)<=5){
        index++
        return goal
      }
    }
  }
}

// No coordinate change, clock reset, heading correction or new boat.
export function continueAt(s:State,next:Tour){
  if(Math.hypot(s.x-next.start.x,s.z-next.start.z)>5)
    throw Error('El tramo debe continuar desde la llegada a '+next.start.name)
  return createGuide(next)
}

export const returnToVigo=(s:State)=>continueAt(s,toVigo)
export const beyondVigo=(s:State)=>continueAt(s,inlet)
export const beyondSimon=(s:State)=>continueAt(s,islands)
export const beyondRodas=(s:State)=>continueAt(s,atlantic)
export const beyondFaro=(s:State)=>continueAt(s,homeward)

// Distance along the remaining polyline. In particular, Vigo–Cangas–Vigo
// must not read zero just because origin and destination coincide.
export function remainingTour(p:{x:number,z:number},legs:readonly Waypoint[],leg=0){
  let metres=0
  for(let i=leg;i<legs.length;i++){
    const m=legs[i]
    metres+=Math.hypot(m.x-p.x,m.z-p.z)
    p=m
  }
  return metres
}
export const milesLeft=(metres:number)=>(metres/1852).toFixed(3).replace('.',',')+' mn'
