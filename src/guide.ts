import {coach} from './assistance.ts'
import {rande,starts} from './navigation.ts'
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

export function createGuide(tour=islands){
  const passage=tour.legs
  let index=0
  return {
    tour,
    get leg(){return index},
    get target(){return passage[index]},
    get done(){return index===passage.length},
    // Command only the helm and the mainsheet. The normal 60 Hz game
    // clock advances the hull and moving traffic and tests all contacts.
    steer(s:State,c:Input){
      const goal=passage[index]
      if(!goal)return
      const desired=Math.atan2(goal.x-s.x,s.z-goal.z)/rad
      const error=signed(desired-s.heading)
      c.tiller=Math.round(100*Math.max(-1,Math.min(1,(-error+.45*s.yaw)/15)))/100
      c.sheet=coach(s,c).sheet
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
