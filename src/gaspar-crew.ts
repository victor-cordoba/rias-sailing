import * as T from 'three/webgpu'
import {arrivals} from './arrivals.ts'
import type {Frame,V} from './crew-frames.ts'
import {gasparModel,nape,type GasparModel} from './gaspar-model.ts'

// Gaspar as a member of the crew. The same model that swims and calls in
// the ría, skinned here so that he sits up, curls his tail towards the foot
// straps and holds the tiller and the sheet with his pectoral fins.
const size=.66
const lift=1.2 // from lying level to sitting up
const stations=[0,.13,.27,.41,.55,.7,.85,1,1.15,1.29]
const bones={chest:0,nape:stations.length,head:stations.length+1,jaw:stations.length+2,port:stations.length+3,starboard:stations.length+4}
const count=stations.length+5
// Root and tip of the starboard fin, and the point that rests on the seat.
const root=new T.Vector3(.2,-.14,-.52),tip=new T.Vector3(.47,-.3,-.3),sit=.36
const ramp=T.MathUtils.smoothstep,clamp=T.MathUtils.clamp

export function gasparSkin({header,geo}:GasparModel){
  const p=geo.getAttribute('position').array,trait=geo.getAttribute('feature').array as Uint8Array
  const index=new Uint8Array(4*header.vertices),weight=new Float32Array(4*header.vertices)
  for(let i=0;i<header.vertices;i++){
    const x=Math.abs(p[3*i]),y=p[3*i+1],z=p[3*i+2],own:[number,number][]=[]
    if(z>0){
      let k=stations.length-1
      while(stations[k]>z)k--
      const t=k<stations.length-1?(z-stations[k])/(stations[k+1]-stations[k]):0
      own.push([k,1-t],[Math.min(k+1,stations.length-1),t])
    }else{
      const neck=trait[4*i]/255,jaw=trait[4*i+1]/255
      const fin=z>-.85&&z<-.18?ramp(x,.2,.3)*ramp(-y,.06,.14):0
      if(fin)own.push([p[3*i]<0?bones.port:bones.starboard,fin])
      if(jaw)own.push([bones.jaw,jaw])
      // The bend is shared between two joints so the throat keeps its girth.
      const rest=(1-fin)*(1-jaw)
      if(neck<.5)own.push([bones.chest,rest*(1-2*neck)],[bones.nape,rest*2*neck])
      else own.push([bones.nape,rest*(2-2*neck)],[bones.head,rest*(2*neck-1)])
    }
    const sum=own.reduce((s,[,w])=>s+w,0)
    own.slice(0,4).forEach(([bone,w],k)=>{
      index[4*i+k]=bone
      weight[4*i+k]=w/sum
    })
  }
  const skin=new T.BufferGeometry(),speaker=new T.BufferGeometry()
  for(const g of [skin,speaker]){
    for(const name of ['position','normal','uv','feature'])g.setAttribute(name,geo.getAttribute(name))
    g.setIndex(geo.getIndex())
    g.boundingSphere=new T.Sphere(new T.Vector3(),1.75)
  }
  skin.setAttribute('skinIndex',new T.BufferAttribute(index,4))
  skin.setAttribute('skinWeight',new T.BufferAttribute(weight,4))
  skin.setDrawRange(0,header.body)
  speaker.setDrawRange(header.body,header.indices-header.body)
  return {skin,speaker}
}

const right=new T.Vector3(1,0,0)
const about=(a:number)=>new T.Quaternion().setFromAxisAngle(right,a)
const vector=(v:V)=>new T.Vector3(...v)
function facing({x,y,z}:Frame){
  return new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(vector(x).normalize(),vector(y).normalize(),vector(z).normalize()))
}

// Joint frames of a seated or swimming person to the bones of a dolphin.
// `swim` is the phase of the tail when there is no seat to rest on.
export function gasparSolver(hinge:[number,number]){
  const matrices=new Float32Array(16*count)
  const m=new T.Matrix4(),unit=new T.Vector3(1,1,1)
  function put(bone:number,q:T.Quaternion,p:T.Vector3,pivot:T.Vector3,stretch?:T.Matrix4){
    m.compose(p,q,unit).scale(new T.Vector3(size,size,size))
    if(stretch)m.multiply(stretch)
    m.multiply(new T.Matrix4().makeTranslation(-pivot.x,-pivot.y,-pivot.z)).toArray(matrices,16*bone)
  }
  const place=(bone:number,v:T.Vector3)=>v.clone().applyMatrix4(m.fromArray(matrices,16*bone))
  function solve(frames:Frame[],swim?:number){
    const trunk=facing(frames[0]),seat=vector(frames[0].p),afloat=swim!==undefined
    const up=afloat?Math.PI/2:lift,chest=trunk.clone().multiply(about(up))
    // Uniform bend whose chord points from the seat to the feet.
    let curl=0
    if(!afloat){
      const feet=vector(frames[7].p).add(vector(frames[13].p)).multiplyScalar(.5).sub(seat)
        .applyQuaternion(trunk.clone().invert())
      curl=clamp(2*(Math.atan2(-feet.y,feet.z||-1e-6)-up),-.3,1.5)
      // Crawling under the boom, the tail trails along the deck instead.
      curl=T.MathUtils.lerp(.22,curl,ramp(frames[0].y[1],.25,.8))
    }
    const angle=(z:number)=>afloat?.3*ramp(z,0,1.3)*Math.sin(swim-2.1*z):
      curl*ramp(z,-.1,1.05)-.35*ramp(z,1.05,1.3)
    const turns=stations.map(z=>chest.clone().multiply(about(angle(z))))
    const line=[new T.Vector3()]
    for(let i=1;i<stations.length;i++){
      const half=turns[i-1].clone().slerp(turns[i],.5)
      line.push(new T.Vector3(0,0,size*(stations[i]-stations[i-1])).applyQuaternion(half).add(line[i-1]))
    }
    const k=stations.findIndex(z=>z>sit),t=(sit-stations[k-1])/(stations[k]-stations[k-1])
    const origin=seat.clone().sub(afloat?new T.Vector3():line[k-1].clone().lerp(line[k],t))
    const hands=[-1,1].map(side=>vector(frames[side<0?4:10].p))
    if(!afloat){
      origin.y+=.12-.07*ramp(frames[0].y[1],.25,.8)
      // Lean over and stoop a little when both fins would fall short.
      const short=new T.Vector3()
      hands.forEach((hand,i)=>{
        const gap=hand.clone().sub(new T.Vector3((2*i-1)*root.x,root.y,root.z).multiplyScalar(size)
          .applyQuaternion(chest).add(origin)),far=gap.length()
        short.addScaledVector(gap,Math.max(0,far-1.2*size*root.distanceTo(tip))/far)
      })
      short.multiplyScalar(.5)
      short.y=Math.min(0,1.5*short.y)
      origin.add(short.clampLength(0,.16))
    }
    stations.forEach((z,i)=>put(i,turns[i],line[i].add(origin),new T.Vector3(0,0,z)))

    // The beak follows the gaze of the pose as far as the neck allows.
    const gaze=facing(frames[1]).multiply(about(.32)),span=chest.angleTo(gaze)
    const head=chest.clone().slerp(gaze,Math.min(1,1.02/Math.max(.001,span)))
    const pivot=new T.Vector3(0,nape.y,nape.z),collar=place(bones.chest,pivot)
    put(bones.nape,chest.clone().slerp(head,.5),collar,pivot)
    put(bones.head,head,collar,pivot)
    const jaw=new T.Vector3(0,...hinge)
    put(bones.jaw,head.clone().multiply(about(.1)),place(bones.head,jaw),jaw)

    for(const side of [-1,1]){
      const from=new T.Vector3(side*root.x,root.y,root.z),to=new T.Vector3(side*tip.x,tip.y,tip.z)
      const base=place(bones.chest,from).lerp(place(bones.nape,from),.5)
      const own=to.sub(from),length=own.length(),axis=own.clone().normalize()
      const reach=hands[side<0?0:1].clone().sub(base)
      const want=reach.clone().normalize().applyQuaternion(chest.clone().invert())
      const swing=chest.clone().multiply(new T.Quaternion().setFromUnitVectors(axis,want))
      // A little give along the fin, so the tip stays on the tiller.
      const give=clamp(reach.length()/(length*size),.86,1.42)-1,{x,y,z}=axis
      put(side<0?bones.port:bones.starboard,swing,base,from,new T.Matrix4().set(
        1+give*x*x,give*x*y,give*x*z,0,give*x*y,1+give*y*y,give*y*z,0,give*x*z,give*y*z,1+give*z*z,0,0,0,0,1))
    }
  }
  return {matrices,solve}
}

type Suit=ReturnType<typeof gasparSkin>&{material:T.Material,hinge:[number,number]}
type Entry={ready?:Suit,failed?:boolean}
let entry:Entry|undefined
export function gasparFor(){
  if(!entry&&typeof document!=='undefined'){
    const next:Entry={}
    entry=next
    void gasparModel().then(model=>{
      if(model?.material)next.ready={...gasparSkin(model),material:model.material,hinge:model.header.hinge}
      else next.failed=true
      arrivals.count++
    })
  }
  return entry?.ready
}
export const gasparPending=()=>!!entry&&!entry.ready&&!entry.failed

export function gasparAboard({skin,speaker,material,hinge}:Suit){
  const solver=gasparSolver(hinge),skeleton=new T.Skeleton(Array.from({length:count},()=>new T.Bone()))
  skeleton.boneMatrices=solver.matrices
  skeleton.update=()=>{}
  const mesh=new T.SkinnedMesh(skin,material),music=new T.Mesh(speaker,material)
  mesh.bindMode=T.DetachedBindMode
  mesh.bind(skeleton,new T.Matrix4())
  mesh.frustumCulled=false
  mesh.add(music)
  for(const part of [mesh,music])part.castShadow=part.receiveShadow=true
  // The speaker stands on the deck beside him.
  function solve(frames:Frame[],swim?:number){
    solver.solve(frames,swim)
    music.visible=swim===undefined
    const deck=frames[17]
    music.quaternion.copy(facing(deck)).multiply(about(1.02))
    music.scale.setScalar(size)
    music.position.set(-.5,.08,.45).multiplyScalar(size).applyQuaternion(music.quaternion).add(vector(deck.p))
    music.position.y+=.17*size
  }
  return {mesh,solve}
}
