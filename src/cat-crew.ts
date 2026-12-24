import {grounds} from './gaspar-crew.ts'
import * as T from 'three/webgpu'
import {cord} from './ropework.ts'
import {sheaves,shells,turnOf} from './sheaves.ts'
import {jibSheet,jibRope,jibRun,carWheel,clewWheel} from './cat-jib-sheet.ts'
import {gripRows,jointRows} from './turned.ts'
import {skipperFigure,crewFrames,mate,type SkipperId} from './skipper.ts'
import type {State} from './sim.ts'
import {catPose} from './cat-pose.ts'
import {frontBeam,meshY,fabric} from './cat-lines.ts'
import {hounds,traveller,type Point} from './cat-rig.ts'

const {mix,plus}=crewFrames
const steel=0x899ca8,black=0x192934,orange=0xd96233,ivory=0xefe6c9

// One dynamic batch for the two pairs of wires, elastic take-ups, swivel
// extension and sheets. No material builds while clipping in or tacking.
function strands(group:T.Group,braid:boolean){
  const tube=new T.CylinderGeometry(1,1,1,braid?9:6,1,true)
  const material=braid?cord(0xffffff,10):new T.MeshStandardMaterial({roughness:.37,metalness:.29})
  const mesh=new T.InstancedMesh(tube,material,braid?160:56)
  mesh.name=braid?'Cat 16 · Escotas':'Cat 16 · Trapecios'
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  group.add(mesh)
  const pose=new T.Object3D(),tip=new T.Vector3(),up=new T.Vector3(0,1,0)
  const tint=new T.Color()
  let count=0
  function line(a:Point,b:Point,r:number,c:number){
    pose.position.fromArray(a)
    tip.fromArray(b).sub(pose.position)
    const length=tip.length()
    if(length<1e-5)return
    pose.position.addScaledVector(tip,.5)
    pose.quaternion.setFromUnitVectors(up,tip.normalize())
    pose.scale.set(r,length+.0006,r)
    pose.updateMatrix()
    mesh.setMatrixAt(count,pose.matrix)
    mesh.setColorAt(count++,tint.setHex(c))
  }
  function finish(){
    mesh.count=count
    mesh.instanceMatrix.needsUpdate=true
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    count=0
  }
  return {line,finish}
}

// The tiller extension: rubber joint on the crossbar, 19 mm anodised tube
// and a 26 mm foam grip that the hand holds near its end. Only the tube
// stretches as the hand slides.
function extensionStick(group:T.Group){
  const lathe=(rows:[number,number][])=>new T.LatheGeometry(rows.map(([y,r])=>new T.Vector2(r,y)),16)
  const dark=new T.MeshStandardMaterial({color:0x1d2327,roughness:.36,metalness:.32})
  const soft=new T.MeshStandardMaterial({color:0x30393e,roughness:.92})
  const root=new T.Group()
  root.name='Cat 16 · Prolongador'
  const joint=new T.Mesh(lathe([[.012,.0001],[.012,.011],...jointRows(.014,.011),[.062,.0095]]),soft)
  const tube=new T.Mesh(lathe([[0,.0095],[1,.0095]]),dark)
  const grip=new T.Mesh(lathe(gripRows(0,.39,.013,.0096)),soft)
  for(const part of [joint,tube,grip])part.frustumCulled=false
  root.add(joint,tube,grip)
  group.add(root)
  const from=new T.Vector3(),to=new T.Vector3(),up=new T.Vector3(0,1,0)
  function set(base:Point,hand:Point){
    from.fromArray(base)
    to.fromArray(hand).sub(from)
    const length=to.length()
    root.position.copy(from)
    root.quaternion.setFromUnitVectors(up,to.normalize())
    const start=Math.max(.2,length-.3)
    tube.position.y=.06
    tube.scale.y=start-.058
    grip.position.y=start
  }
  return {set}
}

export function catCrew(group:T.Group){
  const gear=strands(group,false),sheet=strands(group,true),stick=extensionStick(group)
  const people=new Map<SkipperId,ReturnType<typeof skipperFigure>>()
  function show(id:SkipperId,pose:ReturnType<typeof catPose>){
    let actor=people.get(id)
    if(!actor){
      actor=skipperFigure(id,true)
      people.set(id,actor)
      group.add(actor.mesh)
    }
    actor.apply(pose.frames,false,pose.shafts,undefined,false,grounds.cat16)
    actor.mesh.visible=true
  }
  const clew=new T.Vector3(),tip=new T.Vector3()
  // Six wheels of the mainsheet and, for each jib sheet, the block on the
  // car and the one at the clew, with their side plates.
  const wheels=sheaves(group,10,'Cat 16 · Roldanas'),lay=.022
  const cases=shells(group,4,'Cat 16 · Motones')
  const routes=[jibSheet(-1),jibSheet(1)]
  const high=new T.Vector3(),low=new T.Vector3(),pull=new T.Vector3(),hub=new T.Vector3()
  const fore=new T.Vector3(),pin=new T.Vector3()
  function update(s:State,id:SkipperId,helm:number,boom:T.Group,jib:T.Group,head:T.Mesh,
    showHelm:boolean,showCrew:boolean){
    const aboard=showHelm||showCrew
    const aft=catPose(s,helm,true),forward=catPose(s,helm,false)
    for(const actor of people.values())actor.mesh.visible=false
    if(showHelm)show(id,aft)
    if(showCrew)show(mate(id),forward)
    const angle=Math.atan2(boom.quaternion.y,boom.quaternion.w)*360/Math.PI
    const car=traveller(angle)
    // Six falls, tangent to the three wheels of each block, joined by half
    // a turn over the boom wheels and under the ones on the car.
    high.set(0,-.096,2.531).applyQuaternion(boom.quaternion).add(boom.position)
    low.set(car[0],car[1]+.057,car[2])
    const gap=high.distanceTo(low)
    pull.subVectors(high,low).divideScalar(gap)
    for(let i=-1;i<=1;i++){
      for(const k of [-1,1]){
        tip.set(.016*i,-.096,2.531+k*lay).applyQuaternion(boom.quaternion).add(boom.position)
        sheet.line(plus(car,[.016*i,.057,k*lay]),tip.toArray(),.0047,orange)
      }
      for(const top of [true,false]){
        hub.set(.016*i,top?-.096:0,top?2.531:0)
        if(top){
          hub.applyQuaternion(boom.quaternion).add(boom.position)
          fore.set(0,0,1).applyQuaternion(boom.quaternion)
          pin.set(1,0,0).applyQuaternion(boom.quaternion)
        }else{
          hub.add(low)
          fore.set(0,0,1)
          pin.set(1,0,0)
        }
        let from=hub.clone().addScaledVector(fore,-lay).toArray()
        for(let j=1;j<=4;j++){
          const a=Math.PI*j/4
          const to=hub.clone().addScaledVector(fore,-lay*Math.cos(a)).addScaledVector(pull,(top?lay:-lay)*Math.sin(a)).toArray()
          sheet.line(from,to,.0047,orange)
          from=to
        }
        // The rope reaches the boom wheels after an odd number of falls.
        const n=2*(i+1)+(top?1:2)
        wheels.set((i+1)*2+(top?0:1),hub,pin,lay-.0047,(top?1:-1)*turnOf(n*gap,lay-.0047),.011)
      }
    }
    const fair=plus(car,[0,.025,-.067])
    sheet.line(plus(car,[0,.057,-.022]),fair,.0047,orange)
    // Without sailors, lay the loose ends on the curved trampoline.
    const rest=(x:number,z:number):Point=>[x,fabric(x,z)+.005,z]
    if(aboard)sheet.line(fair,aft.sheet,.0047,orange)
    else{
      const x=car[0]<0?-.34:.34
      const land=rest(x,1.18)
      sheet.line(fair,land,.0047,orange)
      sheet.line(land,rest(x*.8,.926),.0047,orange)
    }
    const attr=head.geometry.attributes.position
    clew.fromBufferAttribute(attr,attr.count-1).applyQuaternion(jib.quaternion).add(jib.position)
    for(const side of [-1,1]){
      const route=routes[side<0?0:1],{points,car,top}=route,n=side<0?0:1
      // The load passes from one sheet to the other as the clew crosses.
      const load=T.MathUtils.smoothstep(side*clew.x,-.1,.1),active=load>=.5
      const colour=active?0x2d8e99:0x50707c
      const span=route.update(clew,load)
      for(let j=1;j<jibRun;j++)sheet.line(points[j-1].toArray(),points[j].toArray(),jibRope,colour)
      wheels.set(6+n,car.hub,car.axis,carWheel,-turnOf(2*span,carWheel),.016)
      wheels.set(8+n,top.hub,top.axis,clewWheel,-turnOf(span,clewWheel),.013)
      cases.set(n,car.hub,car.axis,tip.subVectors(route.eye,car.hub),carWheel,.016)
      cases.set(2+n,top.hub,top.axis,tip.subVectors(clew,top.hub),clewWheel,.013)
      // Shackles from the eye of the car and from the clew plate.
      gear.line(route.eye.toArray(),hub.copy(car.hub).addScaledVector(route.stand,-1.5*carWheel).toArray(),.0034,steel)
      gear.line(clew.toArray(),hub.copy(top.hub).addScaledVector(tip.normalize(),1.5*clewWheel).toArray(),.003,steel)
      const exit=points[jibRun-1].toArray()
      if(aboard)sheet.line(exit,active?forward.sheet:[side*.45,meshY+.017,.068],jibRope,colour)
      else{
        const land=rest(.48*side,-.085),end=rest(.39*side,.145)
        sheet.line(exit,land,jibRope,colour)
        sheet.line(land,end,jibRope,colour)
        sheet.line(end,rest(.398*side,.24),jibRope,colour)
      }
      for(const pose of [forward,aft]){
        const out=aboard&&side*s.crewSide>0?Math.min(1,pose.out*7):0
        const z=pose===aft?.018:-.135
        const rest:Point=[side*1.086,1.177,z]
        const hook=mix(rest,pose.hook,out)
        const adjust=mix(hook,hounds,.071)
        gear.line(hounds,adjust,.0029,steel)
        gear.line(adjust,hook,.0045,ivory)
        gear.line(hook,[side*1.087,meshY+.017,z+.25],.0032,black)
        gear.line(mix(hook,adjust,.04),hook,.012,steel)
        gear.line(plus(adjust,[0,0,-.073]),plus(adjust,[0,0,.073]),.012,pose===aft?orange:black)
      }
    }
    if(aboard){
      sheet.line(forward.sheet,forward.grip,.0044,0x287887)
      sheet.line(forward.grip,plus(forward.grip,[-.031*s.crewSide,-.16,.048]),.0044,0x287887)
    }
    const handle=aboard?aft.grip:plus(rest(.64,1.15),[0,.012,0])
    stick.set(aft.base,handle)
    gear.finish()
    sheet.finish()
    return aft.head
  }
  return update
}
