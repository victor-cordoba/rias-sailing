import * as T from 'three/webgpu'
import {arrivals} from './arrivals.ts'
import {fabric} from './cat-lines.ts'
import type {Frame,V} from './crew-frames.ts'
import {gasparModel,nape,type GasparModel} from './gaspar-model.ts'
import {cockpit} from './j80-cockpit.ts'
import type {State} from './sim.ts'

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

// Half the thickness of the body under each station: the belly while he lies
// on it, the back once the tail folds forward.
const belly=[.29,.283,.255,.23,.19,.166,.13,.11,.1,.09]
const back=[.33,.32,.30,.28,.24,.175,.12,.08,.045,.04]

// What there is under him, in the boat's own metres. The steps are eased so
// that the tail slides over an edge when he changes sides.
const step=(edge:number,wide:number,v:number)=>ramp(v,edge-wide,edge+wide)
// `cross` turns the tail athwart, clear of the bench on either side, and
// `perch` moves the seat of a person to where a dolphin finds support.
type Height=(x:number,z:number)=>number
export type Ground={height:Height,perch?:(seat:T.Vector3)=>void,raise?:number,cross?:number}
const heights:Record<State['boat'],Height>={
  j80(x,z){
    const a=Math.abs(x),tub=1-step(cockpit.aft,.05,z)
    const bench=.665+.1*(1-step(2.45,.04,z))
    const deck=T.MathUtils.lerp(bench,.89-.2*step(2.2,.3,z),step(.96,.05,a))
    const sole=cockpit.sole+.066*(1-step(.09,.03,a))
    return T.MathUtils.lerp(deck,sole,tub*(1-step(cockpit.half-.02,.04,a)))
  },
  // The helmsman's folding bench on either quarter, with teak under it.
  oceanis(x,z){
    const a=Math.abs(x)
    return 1.085+.39*step(.77,.05,a)*step(4.35,.04,z)*(1-step(4.63,.05,z))+.39*step(1.38,.05,a)*step(4.05,.05,z)
  },
  // Past the hull it is the wire of the trapeze that holds him up.
  cat16(x,z){
    const a=Math.abs(x)
    return T.MathUtils.lerp(fabric(Math.min(1.1,a),z)+.03*step(1.03,.05,a),.2,step(1.2,.06,a))+.25*step(1.36,.08,a)
  },
  ilca(x,z){
    const a=Math.abs(x),tub=(1-step(.31,.05,a))*step(.62,.05,z)*(1-step(1.79,.04,z))
    return .2-.14*tub-1.2*step(.72,.1,a)
  }
}

export const grounds:Record<State['boat'],Ground>={
  j80:{height:heights.j80,cross:.55},
  // Sitting on the bench, upright enough to look over the wheel.
  oceanis:{height:heights.oceanis,raise:.3,perch(seat){seat.z+=.23}},
  cat16:{height:heights.cat16,perch(seat){seat.x=clamp(seat.x,-1.44,1.44)}},
  // Hiking, the edge of the deck carries him.
  ilca:{height:heights.ilca,perch(seat){seat.x=clamp(seat.x,-.5,.5)}}
}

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
// The tail finds its own rest in the upright plane he faces: a chain with the
// girth of the body that sinks on to the bench, bends over its edge and ends
// flat on the sole. Angles run from lying aft, 0, through hanging, to forward.
const give=[.1,.16,.26,.36,.44,.48,.5,.5,.42]
const anchor=4,rounds=140
const girth=(i:number,angle:number)=>
  size*T.MathUtils.lerp(belly[i],back[i],ramp(angle,1.2,1.95))*Math.abs(Math.cos(angle))+.012
function rest(first:number,forward:boolean,height:(u:number)=>number){
  const n=stations.length,u=new Float64Array(n),v=new Float64Array(n),a=new Float64Array(n-1).fill(first)
  const last=forward?Math.PI:0,pull=forward?.0012:-.004
  const thick=(i:number)=>girth(i,(a[Math.max(0,i-1)]+a[Math.min(n-2,i)])/2)
  for(let i=1;i<n-1;i++)a[i]=a[i-1]+clamp(last-a[i-1],-give[i],give[i])
  const x=new Float64Array(n),y=new Float64Array(n)
  function chain(){
    for(let i=1;i<n;i++){
      const l=size*(stations[i]-stations[i-1])
      x[i]=x[i-1]-l*Math.cos(a[i-1])
      y[i]=y[i-1]-l*Math.sin(a[i-1])
    }
  }
  chain()
  for(let i=0;i<n;i++){
    u[i]=x[i]-x[anchor]
    v[i]=y[i]
  }
  let lift=-9
  for(let i=1;i<n;i++)lift=Math.max(lift,height(u[i])+thick(i)-v[i])
  for(let i=0;i<n;i++)v[i]+=lift
  for(let turn=0;turn<rounds;turn++){
    const sink=.016*(1-turn/rounds)
    for(let i=0;i<n;i++){
      v[i]=Math.max(v[i]-sink,i?height(u[i])+thick(i):-9)
      if(i>anchor)u[i]+=pull
    }
    for(let i=1;i<n-1;i++){
      let next=Math.atan2(v[i]-v[i+1],u[i]-u[i+1])
      next+=2*Math.PI*Math.round((a[i-1]-next)/(2*Math.PI))
      a[i]=a[i-1]+clamp(next-a[i-1],-give[i],give[i])
    }
    chain()
    let level=0
    for(let i=0;i<n;i++)level+=(v[i]-y[i])/n
    for(let i=0;i<n;i++){
      u[i]=x[i]-x[anchor]
      v[i]=y[i]+level
    }
  }
  return a
}

export function gasparSolver(hinge:[number,number]){
  const matrices=new Float32Array(16*count)
  const m=new T.Matrix4(),unit=new T.Vector3(1,1,1)
  function put(bone:number,q:T.Quaternion,p:T.Vector3,pivot:T.Vector3,stretch?:T.Matrix4){
    m.compose(p,q,unit).scale(new T.Vector3(size,size,size))
    if(stretch)m.multiply(stretch)
    m.multiply(new T.Matrix4().makeTranslation(-pivot.x,-pivot.y,-pivot.z)).toArray(matrices,16*bone)
  }
  const place=(bone:number,v:T.Vector3)=>v.clone().applyMatrix4(m.fromArray(matrices,16*bone))
  function solve(frames:Frame[],swim?:number,ground?:Ground){
    const trunk=facing(frames[0]),seat=vector(frames[0].p),afloat=swim!==undefined
    const up=afloat?Math.PI/2:lift,chest=trunk.clone().multiply(about(up+(ground?.raise??0)))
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
    if(!afloat)ground?.perch?.(seat)
    const turns=stations.map(z=>chest.clone().multiply(about(angle(z))))
    const line=[new T.Vector3()]
    for(let i=1;i<stations.length;i++){
      const half=turns[i-1].clone().slerp(turns[i],.5)
      line.push(new T.Vector3(0,0,size*(stations[i]-stations[i-1])).applyQuaternion(half).add(line[i-1]))
    }
    const k=stations.findIndex(z=>z>sit),t=(sit-stations[k-1])/(stations[k]-stations[k-1])
    const origin=seat.clone().sub(afloat?new T.Vector3():line[k-1].clone().lerp(line[k],t))
    const settled=!!ground&&!afloat
    if(settled){
      // Stooping under the boom he lies on his belly and the tail trails aft.
      // On its way there it sweeps over the deck towards the middle.
      const fold=1-ramp(frames[0].z[1],.55,.95),middle=-Math.sign(seat.x||1)
      const ahead=new T.Vector3(0,0,-1).applyQuaternion(trunk).setY(0).normalize()
        .applyAxisAngle(new T.Vector3(0,1,0),-middle*fold*(ground.cross??0))
      const aft=new T.Vector3(0,0,1).applyQuaternion(chest)
      const plane=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(
        new T.Vector3(-ahead.z,0,ahead.x),new T.Vector3(0,1,0),ahead.clone().negate()))
      const first=Math.atan2(-aft.y,-aft.dot(ahead)),under=(u:number)=>ground.height(seat.x+ahead.x*u,seat.z+ahead.z*u)
      const folded=fold>0?rest(first,true,under):undefined,astern=fold<1?rest(first,false,under):undefined
      const bend=stations.slice(1).map((_,i)=>T.MathUtils.lerp((astern??folded!)[i],(folded??astern!)[i],fold))
      const lean=chest.clone().multiply(plane.clone().multiply(about(first)).invert())
      const swing=middle*Math.PI/2*Math.sin(Math.PI*fold)
      const turned=(z:number,angle:number)=>new T.Quaternion().setFromAxisAngle(ahead,swing*ramp(z,.1,.5))
        .multiply(plane).multiply(about(angle))
      for(let i=1;i<stations.length;i++){
        const z=(stations[i]+stations[i-1])/2
        line[i].set(0,0,size*(stations[i]-stations[i-1])).applyQuaternion(turned(z,bend[i-1])).add(line[i-1])
      }
      const shift=new T.Vector3(seat.x-line[anchor].x,0,seat.z-line[anchor].z)
      let lift=-9
      line.forEach((point,i)=>{
        const angle=(bend[Math.max(0,i-1)]+bend[Math.min(bend.length-1,i)])/2,z=stations[i]
        point.add(shift)
        if(i)lift=Math.max(lift,ground.height(point.x,point.z)+girth(i,angle)-point.y)
        turns[i].copy(lean).slerp(new T.Quaternion(),ramp(z,0,.5)).multiply(turned(z,angle))
      })
      for(const point of line)point.y+=lift
      origin.copy(line[0])
      for(const point of line)point.sub(origin)
    }
    const hands=[-1,1].map(side=>vector(frames[side<0?4:10].p))
    if(!afloat){
      if(!settled)origin.y+=.12-.07*ramp(frames[0].y[1],.25,.8)
      // Lean over and stoop a little when both fins would fall short.
      const short=new T.Vector3()
      hands.forEach((hand,i)=>{
        const gap=hand.clone().sub(new T.Vector3((2*i-1)*root.x,root.y,root.z).multiplyScalar(size)
          .applyQuaternion(chest).add(origin)),far=gap.length()
        short.addScaledVector(gap,Math.max(0,far-1.2*size*root.distanceTo(tip))/far)
      })
      short.multiplyScalar(.5)
      short.y=Math.min(0,1.5*short.y)
      short.clampLength(0,.16)
      origin.add(short)
      // Only the chest leans: what rests on the boat stays where it is.
      if(settled)stations.forEach((z,i)=>line[i].addScaledVector(short,-ramp(z,.05,.6)))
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
  function solve(frames:Frame[],swim?:number,ground?:Ground){
    solver.solve(frames,swim,ground)
    music.visible=swim===undefined
    const deck=frames[17]
    music.quaternion.copy(facing(deck)).multiply(about(1.02))
    music.scale.setScalar(size)
    music.position.set(-.5,.08,.45).multiplyScalar(size).applyQuaternion(music.quaternion).add(vector(deck.p))
    music.position.y+=.17*size
  }
  return {mesh,solve}
}
