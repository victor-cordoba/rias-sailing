// The other sailing boat of a PER crossing: one of the regatta J/80s, with
// her crew, sails and wake, placed by hand instead of raced.
import type * as T from 'three/webgpu'
import {lineUp} from './regatta.ts'
import {raceView} from './rivals.ts'
import {wave,type State} from './sim.ts'
import {boomFor,heelFor,type Pose} from './per-cruces.ts'

export type SeaGrid={water:T.PlaneGeometry,surfaceY:(x:number,z:number)=>number|undefined}

export function otherBoat(scene:T.Scene,sea:SeaGrid,level:()=>number){
  // Built on the first meeting: the regatta fleet costs nothing until then.
  let made:{race:ReturnType<typeof lineUp>,view:ReturnType<typeof raceView>}|undefined
  function make(){
    const race=lineUp()
    race.rivals.length=1
    // A finished race draws no gate. Its buoys stay at the regatta line.
    race.player.leg=4
    const view=raceView(scene,race.rivals,null,null,sea.water)
    view.root.name='Velero del cruce'
    return {race,view}
  }
  return {
    /** Draws her at `pose` beside the player's boat, or hides her. */
    show(pose:Pose|undefined,own:State,from=0,wind=12){
      if(!pose){
        if(made)made.view.root.visible=false
        return
      }
      const {race,view}=made??=make()
      const r=race.rivals[0]
      Object.assign(r.s,{x:pose.x,z:pose.z,heading:pose.heading,speed:pose.speed,time:own.time,chop:own.chop,chopFrom:own.chopFrom,
        boom:boomFor(from,pose.heading),heel:heelFor(from,pose.heading),yaw:0,leeway:0,sway:0})
      Object.assign(r.c,{from,wind,tiller:0})
      const cx=Math.round(own.x*2)*.5,cz=Math.round(own.z*2)*.5
      view.root.visible=true
      view.draw(race,cx,cz,(x,z)=>sea.surfaceY(x,z)??wave(x+cx,z+cz,own.time,own.chop),level())
    }
  }
}
