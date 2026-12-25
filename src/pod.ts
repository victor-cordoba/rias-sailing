import * as T from 'three/webgpu'
import {type State} from './sim.ts'
import {leap,type Visit} from './arroaces.ts'
import {splashes} from './splash.ts'
import {dolphin} from './dolphin.ts'

type Surface=(x:number,z:number)=>number|undefined

// Allocated only on first sighting. Six short-lived rings follow the exact
// water triangles while their centres remain at the point of contact.
export function bowVisitors(scene:T.Scene){
  const root=new T.Group()
  root.name='Arroaces a proa'
  scene.add(root)
  const pod=[dolphin(),dolphin(),dolphin(),dolphin(true)]
  for(const {body} of pod)root.add(body)
  // Foam patches with soft rims and drops drawn as thin streaks: the old
  // hard rings and round drops read as white plates from the cockpit.
  const water=splashes(6,'Espuma de los arroaces')
  root.add(water.group)
  const centre=Array.from({length:6},()=>({x:0,z:0,time:-Infinity}))
  let last:Visit|undefined
  function draw(s:State,visit:Visit|undefined,cx:number,cz:number,surfaceY:Surface){
    root.visible=!!visit
    if(last!==visit){
      last=visit
      for(const p of centre)p.time=-Infinity
      water.clear()
    }
    if(!visit)return
    for(const {body} of pod)body.visible=false
    const y=(x:number,z:number)=>surfaceY(x-cx,z-cz)??0
    for(let i=0;i<visit.count;i++){
      const {body,flex,gesture}=pod[visit.kind==='gaspar'?3:i]
      const v=leap(s,visit,i)
      body.visible=v.depth> -1.58
      if(body.visible){
        body.position.set(v.x,y(v.x,v.z)+v.depth,v.z)
        body.rotation.set(v.pitch,v.yaw,v.roll,'YXZ')
        body.scale.setScalar(v.scale)
        flex(v.phase,v.depth<.1?1:.45)
        gesture(0,v.depth>0?.5+.2*Math.sin(3*v.phase):.12)
      }
      for(let j=0;j<2;j++){
        const age=j?v.down:v.up
        if(age<0||age>1.51)continue
        const p=centre[i*2+j]
        if(Math.abs(s.time-age-p.time)>.01){
          p.time=s.time-age
          const velocity=v.cross?Math.hypot(4.62,s.speed):s.speed+1.21
          p.x=v.x+Math.sin(v.yaw)*velocity*age
          p.z=v.z+Math.cos(v.yaw)*velocity*age
        }
        water.burst(i*2+j,p.x,p.z,p.time,(v.cross?1.42:1)*(j?1:.72)*v.scale)
      }
    }
    water.draw(s.time,y)
  }
  return draw
}
