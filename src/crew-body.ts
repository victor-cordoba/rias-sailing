import {stamped} from './assets.ts'
import * as T from 'three/webgpu'
import {attribute,cameraPosition,modelWorldMatrixInverse,positionLocal,faceDirection,float,fwidth,length as span,mix as mixed,normalMap,texture,uv,vec2,vec3,vec4} from 'three/tsl'
import {arrivals} from './arrivals.ts'
import {CrewMaterial,surfaceDetail} from './crew-skin.ts'
import {at,cross,dot,length,minus,mix,plus,smooth,unit,type Frame,type V} from './crew-frames.ts'
import {PhotoLoader} from './photo-pack.ts'

// Modelled crew. One skinned mesh per person, bound in a seated pose with
// both hands closed, driven by the same joint frames as the procedural
// figures. Right, up, aft, in metres. scripts/tripulacion builds the files.
type Joints=Record<string,V>
type Range=[number,number]
// `hair` is the share of the atlas height whose strands come from pelo.webp.
// `tall` counts the squares of the map: a generated head brings its own.
type Header={bones:string[],joints:Joints,vertices:number,indices:number,box:[V,V],hair?:number,tall?:number,melena?:number,
  arrays:{position:Range,normal:Range,uv:Range,colour:Range,skin:Range,weight:Range,under?:Range,index:Range}}
type M=[V,V,V] // columns
// What a gesture asks of a hand: `out` is the direction out of the palm in the
// bound pose and `to` where it should look, `up` where the fingers point,
// `weight` how far the hand has left its usual grip for it, from 0 to 1, and
// `grip` and `elbow` where hand and elbow were before it.
export type Palm={out:V,to:V,up:V,weight:number,grip:V,elbow:V}
// How far a wrist bends and a forearm turns, in radians. A wrist gives some
// 70 degrees either way at most and far less sideways, so a pose stays well
// inside; a forearm turns about 85 degrees from thumb-up to palm-up.
/** How far a wrist may lie from its shoulder, in arm lengths, before the trunk leans after it. */
export const reach=1
export const wristLimit=.8,forearmLimit=1.5
const names=['ua1','ua2','fa1','fa2','hand','th1','th2','shin','foot'] as const

const times=(a:M,v:V):V=>plus(plus([a[0][0]*v[0],a[0][1]*v[0],a[0][2]*v[0]],a[1],v[1]),a[2],v[2])
const compose=(a:M,b:M):M=>[times(a,b[0]),times(a,b[1]),times(a,b[2])]
const flip=(a:M):M=>[[a[0][0],a[1][0],a[2][0]],[a[0][1],a[1][1],a[2][1]],[a[0][2],a[1][2],a[2][2]]]
const scale=(a:V,k:number):V=>[a[0]*k,a[1]*k,a[2]*k]
export function basis(y:V,x:V):M{
  const b=unit(y),a=unit(plus(x,b,-dot(x,b)))
  return [a,b,cross(a,b)]
}
// Shortest rotation that carries one direction to another.
function swing(from:V,to:V):M{
  const a=unit(from),b=unit(to),axis=cross(a,b),c=dot(a,b)
  if(c<-.9999)return [[1,0,0],[0,1,0],[0,0,1]]
  const k=1/(1+c),[x,y,z]=axis
  return [[c+k*x*x,z+k*x*y,-y+k*x*z],[-z+k*x*y,c+k*y*y,x+k*y*z],[y+k*x*z,-x+k*y*z,c+k*z*z]]
}
// Blend two nearby rotations by their columns and square them up again.
function blend(a:M,b:M,t:number):M{
  const y=unit(mix(a[1],b[1],t)),x=mix(a[0],b[0],t)
  return length(x)<.05?a:basis(y,x)
}
// Part of the way from one rotation to another, however far apart, about the
// single axis that joins them.
export function turned(a:M,b:M,t:number):M{
  const r=compose(b,flip(a)),c=Math.max(-1,Math.min(1,(r[0][0]+r[1][1]+r[2][2]-1)/2)),angle=Math.acos(c)
  const axis:V=[r[1][2]-r[2][1],r[2][0]-r[0][2],r[0][1]-r[1][0]],n=length(axis)
  return angle<1e-4||n<1e-6?(t<.5?a:b):compose(around(scale(axis,1/n),angle*t),a)
}
function tilt(a:number):M{
  const c=Math.cos(a),s=Math.sin(a)
  return [[1,0,0],[0,c,s],[0,-s,c]]
}
function around(a:V,angle:number):M{
  const c=Math.cos(angle),s=Math.sin(angle)
  return ([[1,0,0],[0,1,0],[0,0,1]] as M).map(v=>
    plus(plus(scale(v,c),cross(a,v),s),a,dot(a,v)*(1-c))) as M
}
// Middle joint of a two-segment limb. Both segments stretch evenly when
// the pose asks for a little more reach than this person has.
function bend(a:V,b:V,pole:V,r:number,q:number){
  const span=minus(b,a),d=Math.max(.02,length(span)),axis=scale(span,1/d)
  const k=Math.max(1,d/((r+q)*.998)),t=(d*d+(r*r-q*q)*k*k)/(2*d)
  const side=unit(plus(pole,axis,-dot(pole,axis)))
  return {joint:plus(plus(a,axis,t),side,Math.sqrt(Math.max(0,r*r*k*k-t*t))),normal:cross(side,axis)}
}

type Grip={
  align:(axis:V,side:number)=>V,protraction:number,
  elbow?:(side:number)=>V
}
export function crewSolver(header:Pick<Header,'bones'|'joints'>,grip?:Grip){
  const {bones,joints:j}=header,matrices=new Float32Array(16*bones.length)
  const clavicle=grip?.protraction??.05,pole=grip?.elbow
  let offset:V=[0,0,0]
  const slot=new Map(bones.map((n,i)=>[n,i]))
  const thumbs=[0,0]
  function put(name:string,r:M,p:V,pivot:V){
    const o=(slot.get(name)??0)*16,t=minus(p,times(r,pivot))
    for(let c=0;c<3;c++){
      for(let i=0;i<3;i++)matrices[o+4*c+i]=r[c][i]
      matrices[o+4*c+3]=0
    }
    matrices.set(t,o+12)
    matrices[o+15]=1
  }
  const sides=[1,-1].map((k,i)=>{
    const s=i?'.R':'.L',g=(n:string)=>j[n+s]
    const upper=length(minus(g('fa1'),g('ua1'))),fore=length(minus(g('hand'),g('fa1')))
    const thigh=length(minus(g('shin'),g('th1'))),shin=length(minus(g('foot'),g('shin')))
    // Reference planes of the elbow and the knee in the bound pose.
    const plane=(a:V,m:V,b:V)=>{
      const axis=unit(minus(b,a)),p=minus(m,a)
      return cross(unit(plus(p,axis,-dot(p,axis))),axis)
    }
    const arm=plane(g('ua1'),g('fa1'),g('hand')),leg=plane(g('th1'),g('shin'),g('foot'))
    const thumb=unit(g('thumb')),reach=minus(g('grip'),g('hand'))
    const fingers=unit(plus(reach,thumb,-dot(reach,thumb)))
    return {k,s,g,upper,fore,thigh,shin,thumb,reach,fingers,arm,
      hand:flip(basis(thumb,cross(thumb,fingers))),
      ua:flip(basis(minus(g('fa1'),g('ua1')),arm)),fa:flip(basis(minus(g('hand'),g('fa1')),arm)),
      th:flip(basis(minus(g('shin'),g('th1')),leg)),sh:flip(basis(minus(g('foot'),g('shin')),leg))}
  })

  // A shaft is the axis a closed hand holds. Without one the hand keeps
  // the lateral axis of its frame.
  // Standing, the pelvis stays level under the chest as in the bound pose.
  // A gesture can say which way a palm looks and its fingers point.
  function solve(frames:Frame[],shafts:(V|undefined)[]=[],standing=false,palms:(Palm|undefined)[]=[]){
    // A fitted grip gives the direction of the knuckles as well as the
    // tube. Reach the actual wrist. A palm turned across the shaft can't
    // contribute its full length in the direction of the forearm.
    const fitted=grip&&sides.map((q,i)=>{
      const hand=frames[q.k>0?4:10],axis=unit(shafts[i]??hand.x),thumb=scale(axis,q.k)
      const fist=compose(basis(thumb,cross(thumb,grip.align(axis,i))),q.hand)
      return {fist,wrist:minus(hand.p,times(fist,q.reach))}
    })
    const trunk=frames[0],seated:M=[trunk.x,trunk.y,trunk.z]
    let root=trunk.p
    if(fitted){
      // Downward reach with both feet planted. Soften the knees before
      // pitching the whole chest towards the lower of the two wrists.
      let down=0
      for(const [i,q] of sides.entries()){
        const shoulder=plus(root,times(seated,minus(q.g('ua1'),j.pelvis)))
        const d=minus(fitted[i].wrist,shoulder),range=q.upper+q.fore+clavicle+.01
        const vertical=Math.sqrt(Math.max(0,range*range-d[0]*d[0]-d[2]*d[2]))
        down=Math.max(down,-d[1]-vertical)
      }
      root=plus(root,[0,-Math.min(.055,down),0])
    }
    // A pose is drawn for the tallest of the crew. Whoever has shorter arms
    // leans from the waist towards what the hand holds, as anyone does, so
    // that the arm never has to be longer than it is.
    let chest=seated,spare=.16
    for(let pass=0;pass<7;pass++){
      let far=0,to:V=[0,0,0]
      for(const q of sides){
        const from=plus(root,times(chest,minus(q.g('ua1'),j.pelvis)))
        const target=fitted?.[q.k>0?0:1]
        const d=minus(target?.wrist??frames[q.k>0?4:10].p,from)
        const over=length(d)-reach*(q.upper+q.fore)-(target?clavicle+.01:.9*length(q.reach))
        if(over>far){far=over;to=unit(d)}
      }
      if(!far)break
      const span=times(chest,minus(mix(sides[0].g('ua1'),sides[1].g('ua1'),.5),j.pelvis))
      // What leaning does not reach, she comes closer for.
      if(pass>4){root=plus(root,to,Math.min(far,.1-.05*(pass-5)));continue}
      const step=Math.min(far,spare)
      chest=compose(swing(span,plus(span,to,step)),chest)
      spare-=step
    }
    const inChest=(p:V)=>plus(root,times(chest,minus(p,j.pelvis)))
    if(fitted)offset=minus(inChest(j.neck),plus(trunk.p,times(seated,minus(j.neck,j.pelvis))))
    put('chest',chest,inChest(j.chest),j.chest)
    // The lower back rounds as the thighs come up.
    let fold=0
    for(const i of [5,11]){
      const d=plus(minus(frames[i].p,root),frames[i].y,1)
      fold+=.5*Math.atan2(-dot(d,chest[2]),-dot(d,chest[1]))
    }
    // Upright it keeps the curve of the bound pose; at a right angle the
    // pelvis has rolled back some thirty degrees, as it does on any bench.
    const round=standing?0:Math.max(-.05,Math.min(.62,.36*fold))
    const pelvis=compose(seated,tilt(round)),waist=compose(blend(seated,chest,.5),tilt(.5*round))
    put('pelvis',pelvis,root,j.pelvis)
    const low=plus(root,times(pelvis,minus(j.spine,j.pelvis)))
    put('spine',waist,mix(low,inChest(j.spine),.5),j.spine)
    // The pose places the head relative to the collar.
    const skull:M=[frames[1].x,frames[1].y,frames[1].z]
    const shift=minus(frames[1].p,at(trunk,0,.546,0))
    const neck=blend(chest,skull,.5),collar=plus(inChest(j.neck),shift,.45)
    put('neck',neck,collar,j.neck)
    put('head',skull,plus(plus(collar,times(neck,minus(j.head,j.neck))),shift,.55),j.head)
    for(const [i,q] of sides.entries()){
      const {g,s,k}=q,f=k>0?2:8
      const own=frames[f+2]
      const rest=inChest(g('ua1'))
      const axis=unit(shafts[i]??own.x),limit=q.upper+q.fore
      const hang=plus(plus(scale(chest[1],-1),chest[0],.42*k),chest[2],.2)
      // One arm to a hand and an elbow. `held` is a hand as it sat on its
      // forearm somewhere else, carried along instead of gripping anew.
      const settle=(grip:V,elbow:V,shown?:Palm,held?:M)=>{
      // A hand close to the shoulder lets the elbow hang down and outwards.
      const tuck=.45*(1-smooth(.34,.82,length(minus(grip,rest))/limit))
      // Near full reach the old elbow can lie on the new wrist axis.
      // A wheel hand keeps its elbow aft, a little outboard and low,
      // so the forearm never flips as the wrist passes through that line.
      const aft=fitted&&(pole?.(-k)??plus(plus(scale(chest[0],-.45*k),chest[1],-.6),chest[2]))
      const aim=(from:V,to:V)=>aft??mix(unit(minus(elbow,mix(from,to,.5))),hang,tuck)
      // Orientation of the fist: around the shaft, knuckles away from the
      // elbow. The wrist moves the elbow a little, so settle it twice.
      let joint=mix(elbow,plus(rest,hang,q.upper*.8),tuck),wrist=grip,shoulder=rest
      let fist=chest,hinge=bend(rest,grip,aim(rest,grip),q.upper,q.fore)
      for(let pass=0;pass<(shown?3:2);pass++){
        if(fitted)fist=fitted[i].fist
        else{
          const pull=minus(grip,joint)
          const point=unit(plus(pull,axis,-dot(pull,axis)))
          const about=(sign:number)=>{
            const t=scale(axis,sign)
            return compose(basis(t,cross(t,point)),q.hand)
          }
          fist=about(1)
          const other=about(-1),natural=compose(chest,swing(minus(g('hand'),g('fa1')),times(flip(chest),pull)))
          const near=(m:M)=>dot(m[0],natural[0])+dot(m[1],natural[1])+dot(m[2],natural[2])
          // Keep the thumb on its side until the other one is clearly easier.
          const gain=near(fist)-near(other)
          if(!held){
            if(!thumbs[i])thumbs[i]=gain<0?-1:1
            else if(thumbs[i]*gain<-.9)thumbs[i]*=-1
          }
          if(thumbs[i]<0)fist=other
        }
        if(held)fist=compose(basis(minus(wrist,joint),hinge.normal),held)
        // With nothing to hold, no forearm turns the palm further than this.
        if(standing&&!shown){
          const bone=unit(minus(minus(grip,times(fist,q.reach)),joint))
          const own=compose(basis(bone,hinge.normal),q.fa)
          const flat=(v:V)=>unit(plus(v,bone,-dot(v,bone)))
          const from=flat(times(own,q.thumb)),to=flat(times(fist,q.thumb))
          const twist=Math.atan2(dot(cross(from,to),bone),dot(from,to))
          fist=compose(around(bone,Math.max(-1.3,Math.min(1.3,twist))-twist),fist)
        }
        if(shown){
          // The gesture turns the hand from its grip to where it asks, and
          // then the wrist and the forearm give only what a real arm gives.
          const out=unit(shown.out),level=unit(plus(q.fingers,out,-dot(q.fingers,out)))
          const to=unit(shown.to),high=unit(plus(shown.up,to,-dot(shown.up,to)))
          const bound:M=[out,level,cross(out,level)],asked:M=[to,high,cross(to,high)]
          // Thumb up is the middle of the turn of a forearm: the palm then
          // looks across the plane of the elbow, to the side it did when bound.
          // The hand goes round the forearm through that middle, never the
          // other way about, and the rest of the way by the shortest turn.
          const inner=minus(shoulder,joint),across=scale(hinge.normal,dot(out,q.arm)<0?-1:1)
          const turn=(m:M)=>{
            const bone=unit(minus(minus(grip,times(m,q.reach)),joint)),fold=unit(plus(inner,bone,-dot(inner,bone)))
            const face=times(m,out)
            return {bone,sign:dot(cross(across,fold),bone)<0?-1:1,angle:Math.atan2(dot(face,fold),dot(face,across))}
          }
          // First the hand lines up with the forearm and goes palm-up round
          // it, through thumb-up and never the other way about; as the arm
          // arrives, when the elbow is where it will stay, it takes the exact
          // wish, as far as the forearm turns.
          const lie=unit(minus(g('hand'),g('fa1'))),start=turn(fist)
          const straight=compose(swing(times(fist,lie),start.bone),fist),here=turn(straight)
          const along=compose(around(here.bone,(forearmLimit-here.angle)*here.sign*shown.weight),turned(fist,straight,shown.weight))
          const free=compose(asked,flip(bound)),there=turn(free)
          // A wish that reads as palm-down is taken round the palm-up end.
          const asks=there.angle<-.5?there.angle+2*Math.PI:there.angle
          const wanted=Math.max(-forearmLimit,Math.min(forearmLimit,asks))
          fist=turned(along,compose(around(there.bone,(wanted-asks)*there.sign),free),smooth(.3,1,shown.weight))
          const bone=unit(minus(minus(grip,times(fist,q.reach)),joint))
          const carried=times(fist,lie),folded=Math.acos(Math.max(-1,Math.min(1,dot(carried,bone))))
          if(folded>wristLimit)fist=compose(around(unit(cross(carried,bone)),folded-wristLimit),fist)
          // Straightening the wrist can leave the forearm past its turn again.
          const now=turn(fist),most=Math.max(-forearmLimit,Math.min(forearmLimit,now.angle))
          if(most!==now.angle)fist=compose(around(now.bone,(most-now.angle)*now.sign),fist)
        }
        wrist=minus(grip,times(fist,q.reach))
        const span=minus(wrist,rest)
        shoulder=plus(rest,unit(span),clavicle*smooth(.80,1.16,length(span)/limit))
        if(shown){
          // A shoulder is not a fixed ball: as the arm of a gesture lifts,
          // the collarbone carries it up and a little towards the elbow.
          const lifted=unit(minus(joint,shoulder)),high=smooth(-.75,.15,dot(lifted,chest[1]))*shown.weight
          shoulder=plus(plus(shoulder,chest[1],.03*high),plus(lifted,chest[1],-dot(lifted,chest[1])),.02*high)
        }
        hinge=bend(shoulder,wrist,aim(shoulder,wrist),q.upper,q.fore)
        joint=hinge.joint
      }
      return {fist,wrist,shoulder,hinge}
      }
      // A gesture starts from the hand as it lay before, riding its forearm:
      // gripping anew on the way up would turn it over as the arm passes the
      // line of what it held.
      const palm=palms[i],was=palm&&settle(palm.grip,palm.elbow)
      const {fist,wrist,shoulder,hinge}=settle(frames[f+2].p,frames[f+1].p,palm,
        was&&compose(flip(basis(minus(was.wrist,was.hinge.joint),was.hinge.normal)),was.fist))
      const ua=compose(basis(minus(hinge.joint,shoulder),hinge.normal),q.ua)
      const fa=compose(basis(minus(wrist,hinge.joint),hinge.normal),q.fa)
      const base=inChest(g('clav'))
      const clav=compose(swing(minus(rest,base),minus(shoulder,base)),chest)
      put('clav'+s,clav,base,g('clav'))
      const arm=compose(swing(times(clav,minus(g('fa1'),g('ua1'))),minus(hinge.joint,shoulder)),clav)
      put('ua1'+s,blend(arm,ua,.45),shoulder,g('ua1'))
      const along=(a:string,m:string,b:string,p:V,e:V)=>mix(p,e,length(minus(g(m),g(a)))/length(minus(g(b),g(a))))
      put('ua2'+s,ua,along('ua1','ua2','fa1',shoulder,hinge.joint),g('ua2'))
      put('fa1'+s,fa,hinge.joint,g('fa1'))
      const roll=compose(swing(times(fist,minus(g('hand'),g('fa1'))),minus(wrist,hinge.joint)),fist)
      // Let the seated cuff slip on the wrist as the hand goes behind
      // the back. Stay on the elbow side of the half turn.
      const sleeve=pole?.12+.18*(1+dot(fa[0],roll[0])):.6
      put('fa2'+s,blend(fa,roll,sleeve),along('fa1','fa2','hand',hinge.joint,wrist),g('fa2'))
      put('hand'+s,fist,wrist,g('hand'))
      const hip=plus(root,times(pelvis,minus(g('th1'),j.pelvis)))
      const knee=frames[f+4].p,ankle=frames[f+5].p
      const leg=bend(hip,ankle,minus(knee,mix(hip,ankle,.5)),q.thigh,q.shin)
      const th=compose(basis(minus(leg.joint,hip),leg.normal),q.th)
      const top=compose(swing(times(pelvis,minus(g('shin'),g('th1'))),minus(leg.joint,hip)),pelvis)
      put('th1'+s,blend(top,th,.5),hip,g('th1'))
      put('th2'+s,th,along('th1','th2','shin',hip,leg.joint),g('th2'))
      put('shin'+s,compose(basis(minus(ankle,leg.joint),leg.normal),q.sh),leg.joint,g('shin'))
      const sole=frames[f+5]
      put('foot'+s,[sole.x,sole.y,sole.z],ankle,g('foot'))
    }
    return matrices
  }
  return {matrices,solve,get offset(){return offset}}
}

export function parseBody(data:ArrayBuffer){
  const view=new DataView(data)
  if(view.getUint32(0,true)!==0x31475254)throw new Error('Tripulante ilegible')
  const size=view.getUint32(4,true)
  const header=JSON.parse(new TextDecoder().decode(new Uint8Array(data,8,size))) as Header
  const start=8+size,{arrays:a,box:[lo,hi]}=header
  const geo=new T.BufferGeometry()
  const cut=([o,n]:Range)=>data.slice(start+o,start+o+n)
  // Positions are 16-bit fractions of the bounding box.
  const packed=new Uint16Array(cut(a.position)),p=new Float32Array(3*header.vertices)
  for(let i=0;i<p.length;i++)p[i]=lo[i%3]+(hi[i%3]-lo[i%3])*packed[i]/65535
  geo.setAttribute('position',new T.BufferAttribute(p,3))
  // The spare fourth byte of the normal says what the surface is made of.
  const facing=new T.InterleavedBuffer(new Int8Array(cut(a.normal)),4)
  geo.setAttribute('normal',new T.InterleavedBufferAttribute(facing,3,0,true))
  // Three r180 cannot bind a lone snorm8 at byte offset 3 on WebGPU.
  // Reuse the aligned snorm8x4 without copying the crew's vertex data.
  geo.setAttribute('weft',new T.InterleavedBufferAttribute(facing,4,0,true))
  geo.setAttribute('uv',new T.BufferAttribute(new Uint16Array(cut(a.uv)),2,true))
  geo.setAttribute('color',new T.BufferAttribute(new Uint8Array(cut(a.colour)),4,true))
  geo.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(cut(a.skin)),4))
  geo.setAttribute('skinWeight',new T.BufferAttribute(new Uint8Array(cut(a.weight)),4,true))
  // How far the trousers stay behind the garment that covers them. Four
  // bytes a vertex, the least that WebGPU binds.
  const under=new Uint8Array(4*header.vertices)
  if(a.under)new Uint8Array(cut(a.under)).forEach((v,i)=>{under[4*i]=v})
  geo.setAttribute('under',new T.BufferAttribute(under,4,true))
  geo.setIndex(new T.BufferAttribute(new Uint16Array(cut(a.index)),1))
  geo.boundingSphere=new T.Sphere(new T.Vector3(0,1.5,2.2),4.6)
  return {header,geo}
}

// The «equipo» pair is the light version for rival and passing crews. Its
// dyed panels are pale and take the colour of each boat.
export type BodyId='nemo'|'gabi'|'infiesta'|'patoso'|'pirata'|'capitan'|'sobrina'|'ventas'|'bubba'|'sito'|'nico'|'wilmer'|'nemo-equipo'|'gabi-equipo'
export type Body={geo:T.BufferGeometry,header:Header,material:(team?:number)=>T.Material}
type Entry={ready?:Body,failed?:boolean}
const bodies=new Map<BodyId,Entry>()
let wisps:Promise<T.Texture>|undefined

function clothing(colour:T.Texture,relief:T.Texture,strands?:T.Texture,share=0,tall=1,mane=false){
  colour.colorSpace=T.SRGBColorSpace
  for(const map of strands?[colour,relief,strands]:[colour,relief]){
    map.anisotropy=4
    map.needsUpdate=true
  }
  function tailored(team?:number){
    // Strands of hair and the opening of a cap are cut out by the map.
    const material=new CrewMaterial({map:colour,vertexColors:true,side:T.DoubleSide,alphaTest:.34})
    // Moving, two layers of cloth cross by a couple of centimetres. The lower
    // one is drawn that much further along the line of sight: the outline is
    // the same and the upper one always covers it.
    const eye=modelWorldMatrixInverse.mul(vec4(cameraPosition,1)).xyz
    const away=positionLocal.sub(eye).normalize()
    material.positionNode=positionLocal.add(away.mul(attribute('under','vec4').x.mul(.045)))
    if(strands){
      // Hair keeps its own map, fine enough for single strands. Smaller mip
      // levels average them away, so their cover is raised with distance.
      const at=uv(),row=at.y.oneMinus().div(share),own=row.lessThan(1)
      const lock=vec2(at.x,row.oneMinus()),wisp=texture(strands,lock)
      const level=span(fwidth(lock.mul(vec2(2048,256)))).max(1).log2()
      // Long hair is a mass, not loose wires: three mip levels down the strands
      // of a lock run together, and that fills it in between them.
      const mass=texture(strands,lock).bias(float(3)),root=lock.x.mul(8).fract().smoothstep(0,.025) // a lock starts as strands, not as the square end of its card
      // Its locks thin out towards both edges and melt into their neighbours,
      // and the single strands only tint the mass: drawn at full strength they
      // read as bright wires along every lock.
      const side=row.div(.46).fract(), // across the lock: each of the two rows of the map takes .46 of the strip
      far=level.mul(.3).clamp(0,1),feather=mixed(side.mul(side.oneMinus()).mul(4).smoothstep(0,.75),float(1),far) // from the deck the locks close up again
      const cover=mane?wisp.a.max(mass.a.mul(2.8).mul(root)).mul(feather):wisp.a.mul(level.mul(.22).add(1))
      const tone=mane?mixed(mass.r,wisp.r,wisp.a.mul(.22).mul(far.oneMinus())):wisp.r
      const hard=cover.sub(.40).div(fwidth(cover).max(.02)).add(.5).clamp(0,1)
      const crisp=mane?cover.smoothstep(.22,.80):hard
      const cloth=texture(colour)
      const cut=cloth.a.sub(.5).div(fwidth(cloth.a).max(.02)).add(.5).clamp(0,1)
      material.colorNode=vec4(own.select(vec3(tone),cloth.rgb),own.select(crisp,cut))
      material.alphaTestNode=float(.12)
      material.alphaToCoverage=true
    }
    if(team!==undefined){
      const cloth=texture(colour),dye=new T.Color(team)
      material.colorNode=vec4(cloth.rgb.mul(mixed(vec3(dye.r,dye.g,dye.b),vec3(1),cloth.a)),1)
    }
    // Red and green carry the tangent-space slope, blue the roughness.
    const packed=texture(relief),detail=surfaceDetail(tall)
    material.skinNode=detail.skin
    const slope=packed.rg.mul(2).sub(1).add(detail.slope)
    const z=slope.dot(slope).oneMinus().max(.04).sqrt()
    // At a seam the far side of the cloth can peek through by a hair. It takes
    // the light of the near side, or it would show as a bright thread.
    const near=detail.cloth.add(detail.skin).greaterThan(.5).select(faceDirection,float(1))
    material.normalNode=normalMap(vec3(slope.mul(.5).add(.5),z.mul(.5).add(.5))).mul(near)
    material.roughnessNode=packed.b
    material.metalnessNode=detail.metal
    material.name='Tripulante'
    return material
  }
  const plain=new Map<number|undefined,T.Material>()
  return (team?:number)=>{
    let material=plain.get(team)
    if(!material){
      material=tailored(team)
      plain.set(team,material)
    }
    return material
  }
}

// The deck stays empty while a person is on the way. The simple figure
// only steps in when the download fails.
export function bodyPending(id:BodyId){
  const entry=bodies.get(id)
  return typeof document!=='undefined'&&!!entry&&!entry.ready&&!entry.failed
}

// The pontoon has no simple figure to fall back on, so it asks again.
export function retryBody(id:BodyId){
  if(bodies.get(id)?.failed)bodies.delete(id)
}

// Starts one download per person.
export function bodyFor(id:BodyId):Body|undefined{
  let entry=bodies.get(id)
  if(!entry){
    const next:Entry={}
    entry=next
    bodies.set(id,next)
    if(typeof document!=='undefined'){
      const base='./tripulacion/'+id,loader=new T.TextureLoader(),photos=new PhotoLoader(),slopes=new PhotoLoader({colour:false})
      void Promise.all([
        fetch(stamped(base+'.bin')).then(r=>{
          if(!r.ok)throw new Error('Tripulante '+r.status)
          return r.arrayBuffer()
        }),
        photos.loadAsync(base+'-color.webp'),slopes.loadAsync(base+'-relief.webp')
      ]).then(async([data,colour,relief])=>{
        const body=parseBody(data),{hair,tall,melena}=body.header
        const strands=hair?await (wisps??=loader.loadAsync('./tripulacion/pelo.webp')):undefined
        next.ready={...body,material:clothing(colour,relief,strands,hair,tall,!!melena)}
        arrivals.count++
      }).catch(()=>{
        next.failed=true
        arrivals.count++
      })
    }
  }
  return entry.ready
}

export function dress({geo,header,material}:Body,team?:number){
  const solver=crewSolver(header)
  const skeleton=new T.Skeleton(header.bones.map(()=>new T.Bone()))
  skeleton.boneMatrices=solver.matrices
  // The solver writes the palette itself; there is no bone hierarchy to walk.
  skeleton.update=()=>{}
  const mesh=new T.SkinnedMesh(geo,material(team))
  mesh.bindMode=T.DetachedBindMode
  mesh.bind(skeleton,new T.Matrix4())
  mesh.frustumCulled=false
  return {mesh,solve:solver.solve}
}
