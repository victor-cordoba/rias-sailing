import {coach} from './assistance.ts'
import {rande,starts} from './navigation.ts'
import {rad,signed,type Input,type State} from './sim.ts'

// A single, rehearsed game itinerary in prescribed simulated wind.
// It never routes to arbitrary user marks or claims real-world clearance.
const site=(name:string)=>starts.find(p=>p.name===name)!
export const departure=site('San Simón')
export const breeze={from:345,wind:12}
export const passage=[
  {name:'Vano de Rande',x:rande.x,z:rande.z},
  {...site('Puente de Rande'),name:'Salida de Rande'},
  {...site('Vigo · Náutico'),name:'Náutico de Vigo'},
  {...site('Cíes · Rodas'),name:'Rodas'}
]

export function createGuide(){
  let index=0
  return {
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
      if(goal&&Math.hypot(goal.x-s.x,goal.z-s.z)<=5)index++
    }
  }
}
