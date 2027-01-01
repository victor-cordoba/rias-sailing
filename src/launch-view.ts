import * as T from 'three/webgpu'
import {pilotField,pilotView,pilotVisor} from './launch-pilot.ts'
import {bodyFor,bodyPending,dress,type Body} from './crew-body.ts'
import {turn,type Frame,type V} from './crew-frames.ts'
import {afloat,berths,runabout} from './express-craft.ts'
import {pilotPose,pilotScale} from './express-crew.ts'
import type {Run} from './express.ts'
import {gasparAboard,gasparFor,gasparPending} from './gaspar-crew.ts'
import {planing} from './launch.ts'
import {launchSeat} from './launch-seat.ts'
import {launchHelm} from './launch-helm.ts'
import {launchPanel} from './launch-panel.ts'
import {consoleFinish} from './launch-finish.ts'
import {launchFittings} from './launch-finish-fittings.ts'
import {outboardLegs} from './launch-outboards.ts'
import {launchSpray} from './launch-spray.ts'
import {type State} from './sim.ts'
import type {SkipperId} from './skipper.ts'

// A Voadora: el casco y los cuatro motores de la planeadora de Fariña Express,
// pintada para ir de día, con el arco de radar de una patrullera y el nombre
// en los flotadores. En metros del barco, con la proa hacia -Z.
const navy=0x0b2436,bone=0xe9e4d6,coral=0xff5a36,steel=0xc9d2d5,dark=0x14191d

function lettering(){
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=160
  const c=canvas.getContext('2d')!
  c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle'
  c.font='italic 800 128px "Avenir Next","Helvetica Neue",Arial,sans-serif'
  c.fillText('A VOADORA',512,86,980)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  return map
}

/** Arco de tubo sobre la popa, con radar, focos y luces. */
function arch(parent:T.Group){
  const metal=new T.MeshStandardMaterial({color:steel,metalness:.75,roughness:.24})
  const shell=new T.MeshStandardMaterial({color:bone,roughness:.34}),black=new T.MeshStandardMaterial({color:dark,roughness:.5})
  const lens=new T.MeshStandardMaterial({color:0xfff6dd,roughness:.12})
  const add=(g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0)=>{
    const o=new T.Mesh(g,m)
    o.position.set(x,y,z)
    o.castShadow=o.receiveShadow=true
    parent.add(o)
    return o
  }
  const curve=(z:number,top:number,lean:number)=>new T.CatmullRomCurve3([[-1.16,1.02],[-1.13,1.7],[-1,top-.2],[-.72,top],[0,top+.05],
    [.72,top],[1,top-.2],[1.13,1.7],[1.16,1.02]].map(([x,y])=>new T.Vector3(x,y,z-lean*(y-1.02))),false,'centripetal')
  add(new T.TubeGeometry(curve(3.35,2.72,.2),72,.036,12),metal)
  add(new T.TubeGeometry(curve(3.02,2.72,.2),72,.03,12),metal)
  for(const side of [-1,1])for(const y of [1.45,1.95,2.4]){
    const x=side*(y>2?1.06:1.145),z=3.35-.2*(y-1.02)
    const rung=add(new T.CylinderGeometry(.018,.018,.33,10),metal,x,y,z-.165)
    rung.rotation.x=Math.PI/2
  }
  // Radome: a flat pill, turned in one piece.
  const pill=[[0,0],[.2,0],[.27,.03],[.3,.09],[.28,.16],[.19,.2],[0,.21]].map(([x,y])=>new T.Vector2(x,y))
  add(new T.LatheGeometry(pill,40),shell,0,2.79,2.84)
  for(const x of [-.55,.55]){
    const lamp=add(new T.CapsuleGeometry(.062,.17,6,18),black,x,2.83,2.72)
    lamp.rotation.z=Math.PI/2
    add(new T.SphereGeometry(.055,18,12),lens,x,2.83,2.68).scale.set(1.9,.8,.6)
  }
  for(const x of [-.9,.9]){
    const whip=add(new T.CylinderGeometry(.004,.011,1.7,8),shell,x,3.5,2.95)
    whip.rotation.x=.16
  }
}

// El nombre, sobre el costado curvo de cada flotador.
function names(parent:T.Group){
  const map=lettering()
  const paint=new T.MeshStandardMaterial({color:bone,map,transparent:true,roughness:.55,side:T.DoubleSide,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-2})
  const ray=new T.Raycaster(),from=new T.Vector3(),to=new T.Vector3()
  parent.updateWorldMatrix(true,true)
  const inverse=parent.matrixWorld.clone().invert(),solid:T.Object3D[]=[]
  parent.traverse(o=>{if((o as T.Mesh).isMesh)solid.push(o)})
  const nx=48,ny=8
  for(const side of [-1,1]){
    const g=new T.PlaneGeometry(1,1,nx,ny),p=g.attributes.position
    let outer=0
    for(let row=ny;row>=0;row--){
      // One straight line along the tube per row: a ray lost between the
      // fittings must not drag the letters across the deck.
      const spots=Array.from({length:nx+1},(_,n)=>{
        const i=row*(nx+1)+n,z=.9-side*p.getX(i)*2.5,y=.93+p.getY(i)*.32
        from.set(side*4,y,z).applyMatrix4(parent.matrixWorld)
        to.set(0,y,z).applyMatrix4(parent.matrixWorld).sub(from).normalize()
        ray.set(from,to)
        const hit=ray.intersectObjects(solid,false)[0]
        return {i,y,z,x:hit?Math.abs(hit.point.applyMatrix4(inverse).x):0}
      })
      const middle=(list:number[])=>list.sort((a,b)=>a-b)[list.length>>1]
      const fore=middle(spots.filter(o=>o.z<.9).map(o=>o.x)),aft=middle(spots.filter(o=>o.z>=.9).map(o=>o.x))
      outer=Math.max(outer,fore,aft)
      for(const o of spots){
        const line=Math.max(outer-.16,fore+(aft-fore)*(o.z-.275)/1.25)
        p.setXYZ(o.i,side*(Math.max(line,Math.min(o.x,line+.03))+.01),o.y,o.z)
      }
    }
    g.computeVertexNormals()
    const label=new T.Mesh(g,paint)
    label.name='Nombre · A Voadora'
    parent.add(label)
  }
}

function repaint(hull:T.Object3D){
  const made=new Map<T.Material,T.Material>()
  hull.traverse(o=>{
    const mesh=o as T.Mesh,old=mesh.material as T.MeshStandardMaterial
    if(!mesh.isMesh)return
    let mine=made.get(old)
    if(!mine){
      const next=old.clone()
      if(old.name==='Rubber'){next.color.set(navy);next.roughness=.52}
      if(old.name==='Banda'){next.color.set(coral);next.emissiveIntensity=0;next.roughness=.46}
      if(old.name==='Carbon_Fiber'){next.color.set(bone);next.roughness=.36}
      made.set(old,mine=next)
    }
    mesh.material=mine
  })
}

type Person={mesh:T.Object3D,header?:Body['header'],solve:(frames:Frame[],shafts:(V|undefined)[])=>void}
export function launchView(boat:T.Group,scene:T.Object3D){
  const craft=new T.Group()
  craft.name='A Voadora'
  boat.add(craft)
  const hull=runabout(craft,false)
  let dressed=false,drive:ReturnType<typeof outboardLegs>|undefined
  let panel:ReturnType<typeof launchPanel>,finishCoat:ReturnType<typeof consoleFinish>
  function finish(){
    // The model lands on its own time; paint it once it has.
    dressed=true
    repaint(hull)
    names(hull)
    arch(craft)
    drive=outboardLegs(craft)
    panel=launchPanel(hull)
    launchHelm(hull,0,pilotScale(false))
    wheel=hull.getObjectByName('Volante · A Voadora')
    finishCoat=consoleFinish(hull)
    launchFittings(hull,finishCoat?.liquid)
  }
  const people=new Map<SkipperId,Person>()
  function person(id:SkipperId){
    let made=people.get(id)
    if(made)return made
    if(id==='gaspar'){
      const suit=gasparFor()
      if(!suit)return
      const {mesh,solve}=gasparAboard(suit)
      made={mesh,solve:frames=>solve(frames)}
    }else{
      const body=bodyFor(id)
      if(!body)return
      made={...dress(body),header:body.header}
    }
    made.mesh.castShadow=made.mesh.receiveShadow=true
    craft.add(made.mesh)
    people.set(id,made)
    return made
  }
  const spray=launchSpray(scene),seat=launchSeat()
  let shown:SkipperId|undefined,rise=.05,trim=0,then=NaN
  const head=new T.Vector3(),forward=new T.Vector3()
  const visor=pilotVisor(craft),view=pilotView(),localHead=new T.Vector3(-.29,1.92,1.74)
  let wheel:T.Object3D|undefined
  const helm={
    field:pilotField,
    place:(camera:T.PerspectiveCamera,yaw:number,pitch:number)=>view.place(camera,boat,craft,localHead,yaw,pitch),
    target:(camera:T.PerspectiveCamera)=>wheel&&view.hit(camera,wheel),
  }
  function hide(){
    visor()
    craft.visible=false
    spray.clear()
  }
  function draw(s:State,chosen:SkipperId,crewed:boolean,level:number,surface:(x:number,z:number)=>number,firstPerson=false,rain=0){
    const l=s.launch,up=l?planing(s.speed):0
    seat(boat,s,level,up,surface)
    if(!l){
      if(craft.visible)finishCoat?.update(s,0,0)
      hide();return
    }
    craft.visible=true
    if(!dressed&&afloat[0]&&hull.children.length)finish()
    const dt=s.time-then,jump=!(dt>=0&&dt<1),speed=Math.abs(s.speed)
    drive?.(dt,l.lever)
    panel?.(s)
    finishCoat?.update(s,dt,rain)
    then=s.time
    // At speed she runs over the crests instead of following each wave, and
    // in «Volando» she leaves the water altogether.
    const ride=1-.72*up
    boat.position.y=level+(boat.position.y-level)*ride+l.air
    boat.rotation.x*=ride
    // She climbs her own bow wave, then levels off and skips from crest to crest.
    const hump=Math.exp(-(((speed-6)/3.6)**2)),slap=l.blow*Math.exp(-5*l.slap),flying=Math.min(1,l.air/.8)
    const skip=(1-flying)*up*Math.min(1,speed/30)*Math.min(1.2,.25+.75*s.chop)*Math.max(0,Math.sin(s.time*3.1+1.4*Math.sin(s.time*.83)))**2
    const goal=.05+.3*up+.22*skip-.3*slap,lean=.02+.125*hump+.035*up+.05*skip+s.pitchHit+flying*(.07+.02*l.rise)-.05*slap
    const k=jump?1:1-Math.exp(-dt*7)
    rise+=(goal-rise)*k
    trim+=(lean-trim)*k
    craft.rotation.x=trim
    // Pitch about the transom, which stays in the water.
    craft.position.set(0,rise-Math.sin(trim)*1.4,0)
    craft.updateMatrix()
    const mine=person(chosen)??(shown&&people.get(shown))
    if(people.has(chosen))shown=chosen
    for(const p of people.values())p.mesh.visible=crewed&&p===mine
    let face:{p:V,x:V,y:V,z:V}|undefined
    const run={jet:false,steer:l.steer,speed:speed*1.3,landing:0,phase:'run'} as unknown as Run
    const size=pilotScale(false),pose=mine&&pilotPose(run,s.time)
    if(dressed)launchHelm(hull,l.steer,size,pose,shown,mine)
    if(mine&&pose){
      const {frames,shafts}=pose
      if(shown==='gaspar'){
        const [x,y,z]=berths[0].speaker
        for(let i=0;i<4;i++)frames.push(turn([x/size,y/size,z/size]))
      }
      mine.mesh.scale.setScalar(size)
      mine.solve(frames,shafts)
      localHead.fromArray(frames[1].p).multiplyScalar(size)
      head.copy(localHead).applyMatrix4(craft.matrix)
      forward.fromArray(frames[1].z)
      face={...frames[1],p:head.toArray() as V,z:forward.toArray() as V}
    }
    const atHelm=firstPerson&&crewed
    visor(atHelm?mine:undefined)
    spray.draw(s,up,surface)
    return {face,pilot:atHelm?helm:undefined,pending:chosen==='gaspar'?gasparPending():bodyPending(chosen)}
  }
  return draw
}
