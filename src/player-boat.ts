import {extrusion} from './extrusion.ts'
import {rudderLift} from './samil-bank.ts'
import {pivot as tillerPivot} from './j80-tiller.ts'
import {heelLift} from './displacement.ts'
import {j80Rig,j80Boom,supportJ80,shroudPoint} from './j80-shrouds.ts'
import * as T from 'three/webgpu'
import {jibWork,leeSide} from './deck-work.ts'
import {deckGear} from './deck-gear.ts'
import {spinnaker,type Water} from './kite.ts'
import {spritAxis} from './kite-trim.ts'
import {skirt} from './guards.ts'
import {headsailSheets} from './ropework.ts'
import {reefedMain,reefs,rolledJib} from './reef.ts'
import {stowage} from './reef-view.ts'
import {deckBatch,buildDeck} from './deck.ts'
import {fitHull} from './hull.ts'
import {buildCruiser} from './cruiser.ts'
import {buildCat} from './cat16.ts'
import {catCut} from './cat-rig.ts'
import {catCrew} from './cat-crew.ts'
import {mastGuard} from './cat-mast-guard.ts'
import {cruiserBoom,cruiserMainGuard} from './cruiser-shrouds.ts'
import type {SkipperId} from './skipper.ts'
import {catStop} from './trapeze.ts'
import {buildDinghy} from './dinghy.ts'
import {dinghyPose} from './ilca-pose.ts'
import {fleet,type BoatId} from './fleet.ts'
import {shapeCloth,shapeMembrane,sailColumns,sailRows} from './cloth-shape.ts'
import {telltales} from './telltales.ts'
import {SailMaterial} from './sail-material.ts'
import {sailcloth} from './sailcloth.ts'
import {takeSea} from './seaway.ts'
import {hold} from './stranding.ts'
import {isRigged,lockers} from './dinghy-sail-art.ts'
import {apparent,rad,type Input,type State} from './sim.ts'
import {inWater} from './capsize.ts'

// Positions in boat coordinates. The first pair locates the tack (Y, Z).
// Luff rise, foot and foretriangle rake are visual approximations in metres.
export const cuts={
  cat16:catCut,
  j80:{main:[j80Rig.tack[1],j80Rig.tack[2],8.15,3.48],jib:[.85,-3.84,7.35,2.6,3.19,.43]},
  oceanis:{main:[2.62,-1.1,11.2,4.25],jib:[1.32,-4.94,11.5,3.65,3.84,.76]},
  ilca:{main:[.90,-1.22,5.1,2.68],jib:null}
}

function sport(boat:T.Group,tiller:T.Group,boom:T.Group){
  fitHull(boat)
  const rig=deckBatch(boat,.41,.29)
  rig.loft(extrusion(.052,.065,[.6,10],(u,v,t)=>[u,t,-.65+v]),0xa3abad)
  rig.box(0,10.006,-.65,.092,.014,.128,0x2a2f33)
  // Collar of the gooseneck, riveted to the aft face.
  rig.box(0,1.66,-.588,.058,.15,.012,0x2a2f33)
  rig.rod([0,.85,-3.84],[0,8.2,-.65],.01,0x728086)
  rig.rod([0,1.12,3.57],[0,9.9,-.65],.007,0x66737b)
  // Retracted sprit and tack line on the starboard side of the stem.
  // The carbon pole runs in a white tube moulded into the starboard bow,
  // a hand below the sheer, and its mouth stands clear of the topsides.
  const [sx,sy]=spritAxis
  const nose=deckBatch(boat,.02,.37)
  nose.loft([[-3.15,.058],[-3.5,.07],[-3.82,.074],[-3.86,.071],[-3.875,.062],[-3.875,.05]].map(([z,r])=>
    Array.from({length:18},(_,i):[number,number,number]=>{
      const a=i*Math.PI/9
      return [sx+r*Math.cos(a),sy+r*Math.sin(a),z]
    })),0xf4f4f0)
  nose.finish()
  rig.rod([sx,sy,-3.6],[sx,sy,-4.19],.045,0x15191c)
  rig.rod([sx,sy,-4.15],[sx,sy,-4.21],.048,0x909ba2)
  rig.rod([sx,sy+.03,-4.18],[.11,.88,-3.61],.006,0xc4673f)
  rig.finish()
  tiller.position.set(...tillerPivot)
  const spar=deckBatch(boom,.28,.39)
  // The boom starts clear of the mast and hangs from a toggle and a pin.
  // Clear anodised, like the mast.
  spar.loft(extrusion(.046,j80Rig.boom,[.118,3.55],(u,v,t)=>[-u,v,t]),0xa3abad)
  spar.box(0,0,.121,.082,.112,.012,0x9aa3a6)
  spar.box(0,.024,.096,.030,.012,.046,0xa1aaac)
  spar.box(0,-.024,.096,.030,.012,.046,0xa1aaac)
  spar.rod([0,-.046,.082],[0,.046,.082],.0095,0xc4cbcc)
  spar.rod([0,0,3.52],[0,0,3.57],.067,0xa1aaac)
  spar.rod([0,-.06,.21],[0,-.06,3.44],.006,0xe2d1ad)
  spar.finish()
  const update=buildDeck(boat,tiller,boom)
  return (_helm:number,load:number)=>update(load)
}

// One draw for both cap shrouds. Keep the mast, spreader tips and
// chainplates pinned and skip buffer uploads while neither wire bends.
function movingShrouds(boat:T.Group){
  const n=j80Rig.segments,part=new T.CylinderGeometry(j80Rig.wire,j80Rig.wire,1,7,1,true)
  const rig=new T.InstancedMesh(part,new T.MeshStandardMaterial({color:0x95a1a5,metalness:.32,roughness:.29}),4*n)
  rig.name='Obenques · J/80'
  rig.instanceMatrix.setUsage(T.DynamicDrawUsage)
  rig.frustumCulled=false
  boat.add(rig)
  const a=new T.Vector3(),b=new T.Vector3(),axis=new T.Vector3(0,1,0)
  const dir=new T.Vector3(),pose=new T.Object3D()
  let low=NaN,high=NaN
  return ({side,bend}:ReturnType<typeof supportJ80>)=>{
    if(low===side*bend[0]&&high===side*bend[1])return
    low=side*bend[0]
    high=side*bend[1]
    let index=0
    for(const sign of [-1,1])for(let span=0;span<2;span++){
      const bow=side===sign?bend[span]:0
      shroudPoint(a,sign,span,0,bow)
      for(let i=1;i<=n;i++){
        shroudPoint(b,sign,span,i/n,bow)
        pose.position.lerpVectors(a,b,.5)
        dir.subVectors(b,a)
        pose.scale.y=dir.length()+.001
        pose.quaternion.setFromUnitVectors(axis,dir.normalize())
        pose.updateMatrix()
        rig.setMatrixAt(index++,pose.matrix)
        a.copy(b)
      }
    }
    rig.instanceMatrix.needsUpdate=true
  }
}

function cloth(parent:T.Group,{map,normal,through,roughnessMap}:ReturnType<typeof sailcloth>){
  const g=new T.PlaneGeometry(1,1,sailColumns-1,sailRows-1)
  if(g.attributes.position instanceof T.BufferAttribute)g.attributes.position.setUsage(T.DynamicDrawUsage)
  const material=new SailMaterial({map,emissiveMap:through,normalMap:normal,color:0xe6e8e5,
    emissiveIntensity:0,roughness:roughnessMap?1:.88,roughnessMap:roughnessMap??null,side:T.DoubleSide})
  const sail=new T.Mesh(g,material)
  parent.add(sail)
  return sail
}
export type Cloth=ReturnType<typeof cloth>
export function headsailAngle(boom:number,back:number){
  // Held to windward, on the opposite side to where the bow should go.
  return boom*.74*(1-Math.abs(back))-28*back
}

function trim(sail:Cloth,cut:number[],s:State,load:number,angle=s.boom,guard?:ReturnType<typeof skirt>,
  shrouds?:ReturnType<typeof movingShrouds>,air?:ReturnType<typeof apparent>){
  const g=sail.geometry
  if(air)shapeMembrane(g.attributes.position,cut,angle,load,s.time,air,s.boat)
  else shapeCloth(g.attributes.position,cut[2],cut[3],cut[4]??0,angle,load,s.time,cut[5]??0,sailColumns,sailRows,cut[6])
  if(shrouds)shrouds(supportJ80(g.attributes.position,angle,load))
  if(guard&&sail.parent)guard(g.attributes.position,sail.parent)
  g.attributes.position.needsUpdate=true
  g.computeVertexNormals()
  g.computeBoundingSphere()
}

// A stranded hull rests on the bottom, at the selected water datum, until she
// is worked off. The sea goes on around her and barely moves her.
export function placeHull(boat:T.Group,s:State,level:number,
  wave:(x:number,z:number,time:number,chop:number)=>number){
  const h=s.heading*rad,dx=Math.sin(h),dz=-Math.cos(h)
  const hull=fleet[s.boat],scale=hull.length/8,span=hull.beam/2.51
  const {y,pitch,roll,yaw}=takeSea(boat,s,(x,z)=>wave(x,z,s.time,s.chop))
  const a=s.aground,k=hold(a)*.94,free=1-k
  boat.position.set(s.x,free*y+k*level+heelLift(s.boat,s.heel)+k*(a?.rise??0),s.z)
  boat.rotation.set(free*pitch+s.pitchHit+k*(a?.pitch??0),free*yaw-h,free*roll-s.heel*rad+s.rollHit-k*(a?.roll??0),'YXZ')
  return {h,dx,dz,scale,span,free}
}

type Sea=(x:number,z:number,time:number,chop:number)=>number
const level=new T.Vector3(),point=new T.Vector3(),turn=new T.Quaternion()
/** The water under a hull that has already been placed for this frame. */
export function afloat(hull:T.Object3D,s:State,sea:Sea):Water{
  hull.updateWorldMatrix(true,false)
  level.set(0,1,0).applyQuaternion(hull.getWorldQuaternion(turn).invert())
  return {up:[level.x,level.y,level.z],over(x,y,z){
    point.set(x,y,z).applyMatrix4(hull.matrixWorld)
    return point.y-sea(point.x,point.z,s.time,s.chop)
  }}
}

// One floating reference and one active model. Cache fittings by hull so
// changing the selection never rebuilds the terrain or duplicates obstacles.
export function boatLocker(root:T.Group){
  // Only the printed layer depends on the hull. Reuse each relief map
  // and create the next pair of sails on first selection of that boat.
  let mainRelief:T.DataTexture|undefined,jibRelief:T.DataTexture|undefined
  function build(id:BoatId){
    const group=new T.Group(),tiller=new T.Group(),boom=new T.Group(),jib=new T.Group()
    group.name=fleet[id].name
    group.add(tiller,boom)
    const cut=cuts[id],front=cut.jib
    boom.position.set(0,cut.main[0],cut.main[1])
    const stow=reefs(id)&&front?stowage(boom,group,cut.main,front):undefined
    let hiker:ReturnType<typeof dinghyPose>|undefined
    const update:(helm:number,load:number,board:number,lift:number,hand?:[number,number,number],state?:State)=>void=({j80:sport,cat16:buildCat,ilca:buildDinghy,oceanis:buildCruiser})[id](group,tiller,boom)
    const cat=id==='cat16'
    const locker=isRigged(id)?lockers[id]:undefined
    let worn=locker?.livery
    const mainMap=sailcloth(false,cut.main,cat?undefined:mainRelief,worn)
    if(!cat)mainRelief=mainMap.bump
    const mainsail=cloth(boom,mainMap)
    const axis=front?new T.Vector3(0,front[2],front[4]).normalize():undefined
    const jibMap=front?sailcloth(true,front,cat?undefined:jibRelief,worn):undefined
    if(jibMap&&!cat)jibRelief=jibMap.bump
    const foresail=jibMap?cloth(jib,jibMap):undefined
    if(cat&&foresail)foresail.material.transparent=true
    const mainYarn=telltales(mainsail,false,cut.main[3],fleet[id].boomStop)
    const jibYarn=foresail&&front?telltales(foresail,true,front[3],fleet[id].boomStop):undefined
    const crew=cat?catCrew(group):undefined
    const mast=cat?new T.Vector3(0,cut.main[2],cut.main[4]).normalize():undefined
    let kite:ReturnType<typeof spinnaker>|undefined,gear:ReturnType<typeof deckGear>|undefined
    const tails=id==='j80'?group.getObjectByName('Chicotes de las escotas'):undefined
    const shrouds=id==='j80'?movingShrouds(group):undefined
    const guard=!front?undefined:cat?mastGuard():skirt(id==='oceanis')
    const mainGuard=id==='oceanis'?cruiserMainGuard():undefined
    const sheets=front&&!cat?headsailSheets(group,id==='oceanis'):undefined
    if(front){
      jib.position.set(0,front[0],front[1])
      group.add(jib)
    }
    function set(s:State,helm:number,load:number,level:number,idCrew:SkipperId,showHelm:boolean,showCrew:boolean,wind?:Input,sea?:Sea){
      if(locker&&worn!==locker.livery){
        // Other sails from the locker: same cloth and relief, new dye.
        worn=locker.livery
        for(const [sail,next] of [[mainsail,sailcloth(false,cut.main,mainRelief,worn)],
          [foresail,front?sailcloth(true,front,jibRelief,worn):undefined]] as const){
          if(!sail||!next)continue
          const {material}=sail
          next.normal.dispose();material.map?.dispose();material.emissiveMap?.dispose()
          material.map=next.map;material.emissiveMap=next.through
          material.needsUpdate=true
        }
      }
      let paid:[number,number]|undefined
      const angleMain=shrouds?j80Boom(s.boom):cat?Math.max(-catStop,Math.min(catStop,s.boom)):id==='oceanis'?cruiserBoom(s.boom):s.boom
      const air=wind?apparent(s,wind):undefined
      if(mast)boom.quaternion.setFromAxisAngle(mast,angleMain*rad)
      else boom.rotation.y=angleMain*rad
      const up=stow?s.rig.main:1,out=stow?s.rig.jib:1
      stow?.(mainsail,foresail,up,out)
      // The yarns need a few whole panels of cloth to lie on.
      trim(mainsail,up<1?reefedMain(cut.main,Math.max(.05,up)):cut.main,s,load,angleMain,mainGuard,shrouds,air)
      mainYarn(air,angleMain,s.time,!!s.capsize||up<.45)
      if(foresail&&front&&axis){
        let angle=headsailAngle(angleMain,s.jibBack)
        let tension=Math.max(load,Math.abs(s.jibBack))
        if(s.deck&&air){
          // A freed jib streams with the wind and shakes.
          const {loose}=jibWork(s.deck,air.angle)
          angle+=(Math.max(-48,Math.min(48,-air.angle*.9))-angle)*loose
          tension*=1-loose
        }
        jib.quaternion.setFromAxisAngle(axis,angle*rad)
        trim(foresail,out<1?rolledJib(front,Math.max(.05,out)):front,s,tension,angle,guard,undefined,air)
        jibYarn?.(air,angle,s.time,!!s.capsize||out<.45)
        paid=sheets?.(jib,foresail.geometry.attributes.position,angle,tension)
      }
      // In the tacking lesson the tails are worked by hand.
      if(tails&&(gear||s.deck)){
        gear??=deckGear(group)
        gear(s.deck,leeSide(air?.angle??-s.boom),paid)
        tails.visible=!s.deck
      }
      if(id==='j80'&&(kite||s.kite.hoist)){
        kite??=spinnaker(group)
        kite(s.kite,air?.angle??-s.boom*2,s.time,sea&&afloat(group,s,sea))
      }
      if(!fleet[id].wheel&&!cat)tiller.rotation.y=-helm*.76
      if(id==='ilca')hiker=inWater(s)?undefined:dinghyPose(s,helm)
      // In the crewless inspection and studio poses the tail rests on the
      // sole. The onboard camera still shares the helmsman's hand position.
      update(helm,load,s.board,s.capsize?0:rudderLift(s,level),showHelm||showCrew?hiker?.sheet:undefined,s)
      if(crew&&foresail)return crew(s,idCrew,helm,boom,jib,foresail,showHelm,showCrew)
    }
    return {id,group,tiller,mainsail,foresail,set,get hiker(){return hiker},face:undefined as ReturnType<typeof set>}
  }
  const cache=new Map<BoatId,ReturnType<typeof build>>()
  let current:ReturnType<typeof build>|undefined
  return (s:State,helm:number,load:number,level=0,idCrew:SkipperId='nemo',showHelm=true,showCrew=true,wind?:Input,sea?:Sea)=>{
    if(current?.id!==s.boat){
      if(current)root.remove(current.group)
      current=cache.get(s.boat)??build(s.boat)
      cache.set(s.boat,current)
      root.add(current.group)
    }
    current.face=current.set(s,helm,load,level,idCrew,showHelm,showCrew,wind,sea)
    return current
  }
}
