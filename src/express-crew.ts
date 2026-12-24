import * as T from 'three/webgpu'
import {bodyFor,bodyPending,dress,type BodyId} from './crew-body.ts'
import {gasparAboard,gasparFor,gasparPending} from './gaspar-crew.ts'
import {at,hinge,link,turn,unit,type Frame,type V} from './crew-frames.ts'
import {staged,type Run} from './express.ts'
import {afloat,berths} from './express-craft.ts'

const {sin,cos,PI}=Math

type Limb={hand:V,foot:V,pole:V,knee:V,shaft?:V}
// The 14 frames shared with free sailing: trunk, head and two sets of
// arm, forearm, fist, thigh, shin and foot, port side first.
function figure(hip:V,yaw:number,lean:number,roll:number,look:[number,number],limbs:Limb[]){
  const body=turn(hip,yaw,lean,roll)
  const frames:Frame[]=[body,turn(at(body,0,.546,0),yaw+look[0],look[1],roll*.3)]
  limbs.forEach(({hand,foot,pole,knee},i)=>{
    const k=i?1:-1,shoulder=at(body,k*.195,.474,0),root=at(body,k*.102,0,0)
    const elbow=hinge(shoulder,hand,pole,.318,.34),bend=hinge(root,foot,knee,.447,.429)
    frames.push(link(shoulder,elbow),link(elbow,hand),turn(hand,yaw),link(root,bend),
      link(bend,foot),turn(foot,yaw))
  })
  return {frames,shafts:limbs.map(l=>l.shaft)}
}

// Metres on the hull. The wheel, the bars, the bench and the foot wells
// are those of express-power after its scale.
export const pilotScale=(jet:boolean)=>jet?1.02:1.14
export function pilotPose(s:Run,clock:number){
  const {jet,steer}=s,size=pilotScale(jet)
  const speed=Math.min(1,s.speed/110),bounce=.012*sin(clock*17)*speed-.1*s.landing
  const p=(x:number,y:number,z:number):V=>[x/size,y/size,z/size]
  const glance=s.phase==='loading'?-.32+.1*sin(clock*1.7):-.3*steer+.05*sin(clock*.9)
  if(afloat[jet?1:0]){
    // On the modelled hulls: both hands on the bars of the scooter, or at
    // ten to two on the wheel of the RIB, standing behind the console.
    const scooter=berths[1],rib=berths[0],seat=jet?scooter:rib
    const limbs=[-1,1].map(k=>{
      const [fx,fy,fz]=seat.foot
      if(jet){
        const [gx,gy,gz]=scooter.grip
        return {hand:p(k*gx,gy,gz+.05*k*steer),foot:p(k*fx,fy,fz),
          pole:[k*.75,-.3,.4] as V,knee:[k*.75,.8,-.7] as V,shaft:[1,0,0] as V}
      }
      const a=PI/2-k*1.08-steer*.42,[cx,cy,cz]=rib.wheel,[rx,ry,rz]=rib.rim
      return {hand:p(cx+rx*cos(a),cy+ry*sin(a),cz+rz*sin(a)),
        foot:p(seat.hip[0]+k*fx,fy,fz-.1*k),pole:[k*.7,-.6,.3] as V,knee:[k*.25,.1,-1] as V,
        shaft:unit([-rx*sin(a),ry*cos(a),rz*cos(a)])}
    })
    const [hx,hy,hz]=seat.hip
    return figure(p(hx+(jet?.06*steer:0),hy+bounce,hz),-.08*steer,(jet?.5:.2)+.1*speed,-.16*steer,[glance,.02+.05*speed],limbs)
  }
  const limbs=[-1,1].map(k=>{
    if(jet)return {
      hand:p(k*.375,1.13,-.215+.05*k*steer),foot:p(k*.455,.47,.13),
      pole:[k*.75,-.3,.4] as V,knee:[k*.75,.8,-.7] as V,shaft:[1,0,0] as V
    }
    // Hands follow the rim through the turn at ten to two.
    const a=PI/2-k*1.08-steer*.42
    const rim:V=[.462*cos(a),1.98+.338*sin(a),-.357-.115*sin(a)]
    return {hand:p(...rim),foot:p(k*.3,1.02,.3-.16*k),pole:[k*.7,-.6,.3] as V,knee:[k*.25,.1,-1] as V,
      shaft:unit([-.462*sin(a),.338*cos(a),-.115*cos(a)])}
  })
  const hip=jet?p(.06*steer,.87+bounce,.43):p(0,1.87+bounce,.38)
  return figure(hip,-.08*steer,(jet?.5:.27)+.12*speed,-.16*steer,[glance,.02+.05*speed],limbs)
}

// Standing on deck or on the sand. One hand works, the other balances.
export function standPose(time:number,wave:number){
  const sway=.03*sin(time*1.3),limbs=[-1,1].map(k=>{
    const lift=k>0?wave:0
    return {
      hand:[k*(.31+.12*lift),.93+.92*lift+.06*lift*sin(time*7),-.16-.16*lift+.03*sin(time*1.7+k)] as V,
      foot:[k*.15,.085,k*.07] as V,pole:[k*.9,-.5+.9*lift,.35] as V,knee:[k*.12,0,-1] as V
    }
  })
  return figure([sway,.955,0],.05*sin(time*.7),.06+.03*sin(time*1.1),sway,[.3*sin(time*.8),.03],limbs)
}

// A person takes the place of the drawn figure once the file has landed.
// Nobody waits for it, and a failed download leaves the old one on board.
export function stand(parent:T.Object3D,id:BodyId,drawn:T.Object3D[],dye?:number){
  let person:ReturnType<typeof dress>|undefined
  function pose(make:()=>{frames:Frame[],shafts:(V|undefined)[]},size=1){
    if(!person){
      const body=bodyFor(id)
      if(!body)return false
      person=dress(body,dye)
      person.mesh.name='Augacero · '+id
      person.mesh.castShadow=person.mesh.receiveShadow=true
      // The drawn figures look along +Z and the modelled ones along -Z.
      person.mesh.rotation.y=PI
      parent.add(person.mesh)
    }
    for(const o of drawn)o.visible=false
    person.mesh.scale.setScalar(size)
    const {frames,shafts}=make()
    person.solve(frames,shafts)
    return true
  }
  return {pose,get mesh(){return person?.mesh},dispose(){person?.mesh.removeFromParent()}}
}

// Who can take the helm. Sito belongs to this game only.
export type PilotId='sito'|'nemo'|'capitan'|'gaspar'
export const pilots:readonly {id:PilotId,name:string,short:string,line:string}[]=[
  {id:'sito',name:'Sito Miñanco',short:'Sito',line:'Bigote, cazadora de cuero y ninguna pregunta'},
  {id:'capitan',name:'O Capitán do Carallo',short:'Carallo',line:'Mil temporales y ninguna multa pagada'},
  {id:'nemo',name:'Capitán Nemo',short:'Nemo',line:'Traje de aguas y ni idea de qué lleva la harina'},
  {id:'gaspar',name:'Gaspar',short:'Gaspar',line:'El patrón más malote de la ría'}
]
export const pilotId=(value:string|null)=>pilots.find(p=>p.id===value)?.id??'sito'

// One person per name, kept while the game is open, on whichever hull is out.
export function helm(parent:T.Object3D,drawn:T.Object3D[][]){
  type Person={mesh:T.Object3D,solve:(frames:Frame[],shafts:(V|undefined)[])=>void}
  const people=new Map<PilotId,Person>()
  function person(id:PilotId){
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
      made=dress(body)
    }
    made.mesh.name='Augacero · '+id
    made.mesh.castShadow=made.mesh.receiveShadow=true
    parent.add(made.mesh)
    people.set(id,made)
    return made
  }
  let shown:PilotId|undefined
  const pending=(id:PilotId)=>id==='gaspar'?gasparPending():bodyPending(id)
  function draw(chosen:PilotId,s:Run,clock:number){
    // Nobody leaves the wheel until the next one has come aboard.
    const id=!person(chosen)&&pending(chosen)&&shown?shown:chosen
    const mine=person(id),size=pilotScale(s.jet)
    if(mine)shown=id
    // The simple figure is only for a download that failed.
    const spare=!mine&&!pending(id)
    for(const o of drawn.flat())o.visible=spare
    for(const p of people.values())p.mesh.visible=p===mine
    if(!mine)return
    // Gaspar leaves the wheel to do his own errands.
    if(id==='gaspar'&&staged(s)){mine.mesh.visible=false;return}
    const {frames,shafts}=pilotPose(s,clock)
    // Unused stations of the sailing pose, then the deck under his speaker.
    const spot=afloat[s.jet?1:0]?berths[s.jet?1:0].speaker:s.jet?[-.42,.62,.95]:[-.95,1.02,.9]
    const deck:V=[spot[0]/size,spot[1]/size,spot[2]/size]
    if(id==='gaspar')for(let i=0;i<4;i++)frames.push(turn(deck))
    mine.mesh.scale.setScalar(size)
    mine.solve(frames,shafts)
  }
  return {draw,dispose(){for(const p of people.values())p.mesh.removeFromParent()}}
}
