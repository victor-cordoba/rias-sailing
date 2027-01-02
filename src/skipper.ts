import * as T from 'three/webgpu'
import {bodyFor,bodyPending,dress,type Palm} from './crew-body.ts'
import {harnessFor} from './harness.ts'
import {atEase,copied,handsFor,onFeet,type Standing} from './crew-stand.ts'
import {articulate,fingersFor,type Lively} from './crew-fingers.ts'
import {wheelHands,type Stroll} from './crew-wheel-hands.ts'
import {guideTiller,passTiller,takeTiller,underBoom} from './crew-tiller-path.ts'
import {tillerHands} from './crew-tiller-hands.ts'
import {rudeFor,rudePose} from './crew-gesture.ts'
import {gasparAboard,gasparFor,gasparPending,grounds,type Ground} from './gaspar-crew.ts'
import {cranium,crewFinish,faceUV} from './crew-face.ts'
import {cockpit} from './j80-cockpit.ts'
import {hinge as stickHinge,hingeHeight,pivot} from './j80-tiller.ts'
import type {State} from './sim.ts'

import {dot,plus,minus,cross,unit,length,mix,turn,smooth,at,link,hinge,type V,type Frame} from './crew-frames.ts'
import {restingHand,rimHand,rimHold} from './steer-hand.ts'
import {dinghyPose} from './ilca-pose.ts'
import {gaze} from './crew-gaze.ts'
import {walkAt} from './crew-walk.ts'
export type SkipperId='nemo'|'gabi'|'infiesta'|'patoso'|'pirata'|'capitan'|'gaspar'
// The order the owner wants wherever the crew is listed. The first one sails
// until the player picks another. Pirata Fracasado will go between Patoso and
// Nemo.
export const crewOrder:readonly SkipperId[]=['capitan','gabi','infiesta','patoso','pirata','nemo','gaspar']
export function skipperId(value:string|null):SkipperId{
  return crewOrder.find(id=>id===value)??(value==='gaby'?'gabi':crewOrder[0])
}
// Two aboard: whoever the player asked for. Nobody sails twice, so without
// a wish, or with the wish at the helm, the first free one of the list.
let wish:SkipperId|undefined
export function shipmate(id?:SkipperId){wish=id}
export const mate=(helm:SkipperId)=>wish&&wish!==helm?wish:crewOrder.find(id=>id!==helm)!
type Watch=Pick<State,'boat'|'heel'|'time'|'boom'> & Partial<Pick<State,'hiker'|'post'|'rig'|'afoot'>>
const pi=Math.PI,rad=pi/180,sin=Math.sin,cos=Math.cos
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(v,b))
// Milliseconds a helmsman on foot waits for the clothes that hang.
const patience=4000
// Metres from the joint on the tiller to the middle of the fist on the foam
// grip, and from the rudder stock forward to the helmsman's bench.
export const stickLength=.95,helmSeat=1.72
export const crewFrames={turn,at,link,hinge,mix,plus}
// Closest points of two segments, the first one on a-b.
function nearest(a:V,b:V,c:V,d:V):[V,V]{
  const u=minus(b,a),v=minus(d,c),w=minus(a,c)
  const uu=dot(u,u),uv=dot(u,v),vv=dot(v,v),uw=dot(u,w),vw=dot(v,w),den=uu*vv-uv*uv
  let s=den>1e-9?clamp((uv*vw-vv*uw)/den,0,1):0
  let t=clamp((uv*s+vw)/vv,0,1)
  s=clamp((uv*t-uw)/uu,0,1)
  return [plus(a,u,s),plus(c,v,t)]
}

// Bone indices: trunk, head, port and starboard limbs (6 each), extension/tail.
// `slide` is for the dolphin, who has no legs to step across the sole with:
// he goes over the deck abaft the tiller, on his belly.
export function skipperPose(s:Watch,helm:number,slide=false,eyes=false){
  if(s.boat==='ilca')return dinghyPose(s,helm)
  const wheel=s.boat==='oceanis',time=s.time
  // The wheel has two posts and nobody steers from between them: the boat
  // remembers which one is manned, also with the sails down. The keelboat
  // remembers the bench in the same way.
  const post=wheel?s.post??(s.rig&&!s.rig.main&&!s.rig.jib?1:undefined):s.post
  // The crossing starts and ends gently.
  // Between the wheels of the cruiser the recorded walk takes over from the
  // pose of whichever wheel is nearer. Gaspar has no feet to walk on.
  const walk=wheel&&!slide&&s.afoot&&post!==undefined&&Math.abs(post)<1?walkAt((1+s.afoot*post)/2,s.afoot):undefined
  const side=walk?Math.sign(post!)||1:post===undefined?-Math.tanh(s.boom/(wheel?9:12)):post*(1.5-.5*post*post),shift=1-side*side
  const duck=0
  const yaw=side*(wheel?.1:.63)
  // The chest rises with each breath, a little more than the sea moves it.
  const bob=.005*sin(time*2.7)*sin(time*.93)+.009*sin(time*1.46)
  // Walking between the wheels, each foot stays planted while the other
  // one travels. Four short steps each, never a slide.
  const stride=(k:number)=>2*pi*side+(k>0?0:pi)
  const pace=wheel?shift**.25:0
  // The rudder hangs on the transom, so on the keelboat he goes across ahead
  // of the tiller's tip and behind the mainsheet, low under the boom,
  // one foot first and the other after it.
  const step=(k:number)=>smooth(-.55-.25*k,.55-.25*k,side)
  // He sits ahead of the end of the tiller, as on the class boats: it
  // swings behind him and the extension comes forward to his hand.
  const yawT=-helm*.76,reach=stickHinge
  // Looking ahead, brace the knees instead of leaning over the wheel.
  const brace=eyes&&!slide?.035:0
  let seat:V=wheel?[.99*side,2.065-brace-.05*shift+.012*pace*cos(2*stride(1)),eyes?4.22:4.165]:
    slide?[.723*side,.866+.135*shift,pivot[2]-helmSeat+(helmSeat+.21)*shift]:
      [.723*side,.866-.1*shift,pivot[2]-helmSeat+(helmSeat-1.32)*shift]
  // The trunk goes with the arm: it leans in when the tiller is pushed away
  // and sits back when it is pulled. At the wheel it turns with the hands.
  const push=wheel?0:clamp(sin(yawT)*reach*side,-.7,.7)*(1-shift)
  let lean=s.heel*rad*.42+side*.03-(wheel?.05*Math.sin(helm*2.36):0)
  // Straighten up to look ahead under the boom. Both feet remain planted
  // and the elbow solver keeps each hand on the same point of the rim.
  const forward=wheel?(eyes?.01:.225):.21+(slide?.94:.45)*shift
  const pitch=forward+(push>0?.58:.3)*push
  let heading=yaw+(wheel?.07*Math.sin(helm*2.36):.34*side*push),bow=pitch+bob
  if(walk){
    // He leans against the heel whichever way he faces: sideways at the
    // wheel, forwards or back on the way.
    const {away}=walk,about=walk.yaw*away
    seat=mix(seat,[walk.hips[0],2.065-brace+walk.hips[1],4.24+walk.hips[2]],away)
    bow+=(walk.pitch+.06-bow)*away+lean*sin(about)
    lean=lean*cos(about)+walk.roll*away
    heading+=(walk.yaw-heading)*away
  }
  const body=turn(seat,heading,bow,lean)
  const neck=at(body,0,.546,0)
  // The eyes go from the bow to the sail and to the water to windward, and
  // into the turn when the helm goes over.
  const look=gaze(time)
  const ahead=clamp(side*look.yaw+.25*helm,yaw-.8,yaw+.8)*(1-.6*shift)
  const head=walk?turn(neck,mix([.42*yaw+.7*ahead,0,0],[walk.head[0],0,0],walk.away)[0],
    .065+look.pitch*(1-walk.away)+walk.head[1]*walk.away+bob,lean*.45):turn(neck,wheel?.42*yaw+.7*ahead:ahead,.065+look.pitch*(1-shift)+(wheel?0:.1*shift)+bob,lean*.45)
  const frames:Frame[]=[body,head]
  const base:V=[-sin(yawT)*reach,pivot[1]+hingeHeight(),
    pivot[2]-cos(yawT)*reach]
  // The hand nearer the stern steers. Each one has the stick on its own
  // bench and for a moment, in the middle, both do.
  // Only the player has a timed step across the cockpit. Traffic and
  // race crews are driven directly by their booms, without a post.
  const seated=s.boat==='j80'&&!slide&&s.post!==undefined
  const holds=(k:number)=>wheel?0:seated?takeTiller(-k*side):smooth(-.35,.1,-k*side)
  const idle=turn(seat,yaw,forward+bob,lean)
  const centre:V=[0,base[1],pivot[2]-reach]
  const waist=at(body,0,.17,0)
  const near=smooth(.1,.85,base[0]*side)
  const steer=(k:number)=>{
    // Seated, the fist holds the foam grip in front of the chest and the
    // stick keeps its length. Crossing, it goes round behind the back and
    // the fist slides down the tube as far as it has to.
    // With the tiller hard over on his own bench the joint is behind his
    // hip: the fist comes down and forward over his lap and the tube stays
    // away from his side.
    const rest=at(idle,.03*k,.44-.09*near,-.27-.17*near),behind:V=[seat[0]+.15*k,seat[1]+.21,seat[2]+.2]
    const aim=mix(rest,behind,shift)
    const slid=clamp(length(minus(behind,base)),.4,stickLength),long=stickLength+(slid-stickLength)*shift
    let hand=plus(base,unit(minus(aim,base)),long)
    const shoulder=at(body,k*.195,.474,0)
    for(let i=0;i<4;i++){
      const arm=minus(hand,shoulder),d=length(arm)
      if(d>.61)hand=plus(shoulder,unit(arm),.61)
      hand=plus(base,unit(minus(hand,base)),long)
    }
    // Pulled towards him, the stick passes in front of his ribs and never
    // through them.
    const to=minus(waist,base),far=Math.hypot(to[0],to[2]),h=minus(hand,base),run=Math.hypot(h[0],h[2])
    const wrap=(a:number)=>a-2*pi*Math.round(a/(2*pi))
    const middle=Math.atan2(to[0],to[2]),front=Math.sign(wrap(Math.atan2(rest[0]-base[0],rest[2]-base[2])-middle))||1
    // A hand's width of air between the tube and his side, more of it
    // when the joint is behind his hip.
    const room=.27+.11*near
    const need=Math.asin(Math.min(1,room/Math.max(room,far)))*(1-smooth(.15,.5,shift))*smooth(far-.32,far-.1,run)
    const off=wrap(Math.atan2(h[0],h[2])-middle)*front
    if(off<need){
      const a=middle+front*need
      hand=[base[0]+run*sin(a),hand[1],base[2]+run*cos(a)]
    }
    // and he lifts it over his thigh.
    hand[1]=Math.max(hand[1],base[1]+(.042+.22*smooth(.3,.8,base[0]*side))*(1-shift))
    hand=plus(base,unit(minus(hand,base)),long)
    // Past the reach of the arm, the nearest point he can still hold.
    const span=minus(shoulder,base),gap=length(span),most=.64
    if(gap>=long+most)hand=plus(shoulder,unit(span),-most)
    else if(length(minus(hand,shoulder))>most){
      const u=unit(span),along=(long*long-most*most+gap*gap)/(2*gap)
      const v=minus(hand,base),out=plus(v,u,-dot(v,u))
      hand=plus(plus(base,u,along),unit(out),Math.sqrt(Math.max(0,long*long-along*along)))
    }
    return hand
  }
  // Neither tube nor fist may go through him. Whatever the two hands ask
  // for, the stick swings clear of the trunk and of the head, behind the
  // back while he crosses, and the fist takes it where the arm still reaches.
  const clear=(wanted:V):V=>{
    let u=unit(minus(wanted,base))
    const crown=at(head,0,.2,0),full=stickLength+.055
    if(seated){
      u=guideTiller(u,base,body,full,shift,s.heel*side)
      u=underBoom(u,base,s.boom,shift)
    }
    for(let i=0;i<6;i++){
      const tip=plus(base,u,full)
      for(const [a,b,room] of [[seat,neck,.21],[neck,crown,.16]] as [V,V,number][]){
        const [p,q]=nearest(base,tip,a,b),gap=minus(p,q),d=length(gap)
        if(d>=room)continue
        const out=unit(plus(d>1e-4?unit(gap):[0,0,1],[0,.35,1],shift*smooth(.12,.02,d)*4))
        u=unit(minus(plus(q,out,room+.005),base))
      }
    }
    // The hand nearer the stern is the one that steers.
    const k=seated?1-2*smooth(-.2,.2,side):side<0?1:-1,shoulder=at(body,k*.195,.474,0)
    const low=seated?.2:.3
    const far=clamp(length(minus(wanted,base)),low,stickLength)
    const best=clamp(dot(minus(shoulder,base),u),low,stickLength)
    const hand=plus(base,u,far)
    return length(minus(hand,shoulder))>.62?plus(base,u,far+(best-far)*smooth(.62,.7,length(minus(hand,shoulder)))):hand
  }
  const wish:V=wheel?[0,0,0]:mix(steer(1),steer(-1),smooth(-.2,.2,side))
  const grip:V=wheel?wish:clear(seated?passTiller(wish,idle,base,side,near,shift):wish)
  const stick=wheel?[0,1,0] as V:unit(minus(grip,base))
  // Axis inside each closed hand: the rim of the wheel or the extension.
  const shafts:(V|undefined)[]=[undefined,undefined],rests:V[]=[]
  for(const k of [-1,1]){
    const hip=at(body,k*.102,0,0)
    const lift=wheel?.05*pace*(1-cos(stride(k)))*.5:.075*sin(pi*step(k))
    const tread=walk?.feet[k<0?0:1]
    const foot:V=tread?[tread.at[0],1.175+tread.at[1],tread.at[2]]:wheel?[.99*(side-pace*sin(stride(k))/(2*pi))+.184*k,1.175+lift,4.24+.109*k*side*cos(8*side)]:
      [.305*(2*step(k)-1)+.145*k,cockpit.sole+.086+lift,seat[2]-(slide?.5:.25*shift-.12)-.067*k*side]
    const knee=hinge(hip,foot,tread?at(turn([0,0,0],.5*(heading+tread.yaw)),.12*k,.04,-1):[-.21*side+(wheel?.12+.1*shift:.43-.12*shift)*k,wheel?.04:1,-1],.447,.429)
    const shoulder=at(body,k*.195,.474,0)
    const held=holds(k)
    let hand:V,angle=yaw,out=.42,back=.30
    if(wheel){
      // Transfer the outside hand first. The coloured spoke still follows
      // the whole wheel turn as the palms slide around its leather rim.
      const band=Math.sign(side),a=pi/2-k*.60+rimHand(helm*2.36,k)
      const rim:V=[.99*band+.435*cos(a),1.70+.435*sin(a),3.82]
      const release=walk?rimHold(k,seat[0]/.99):rimHold(k,side)
      // Between the wheels the arms hang and swing a little with the opposite leg.
      const swung=walk?.hands[k<0?0:1]
      const loose=swung?mix(restingHand(body,side,k),at(body,k*.195+swung[0],.474+swung[1],swung[2]),walk!.away):restingHand(body,side,k)
      if(walk)rests.push(loose)
      hand=mix(loose,rim,release)
      angle=walk?heading*walk.away:0
      // Off the rim the elbows drop to the sides.
      out=.14+.28*release
      back=.5-.2*release
      if(release>.5)shafts[k<0?0:1]=[rim[1]-1.70,.99*band-rim[0],0]
    }else{
      // The free hand rests on its knee. Two fists on the stick sit side by side.
      const free=plus(knee,[0,.085,.030])
      const apart=.05*k*smooth(.15,.6,shift)
      hand=held<1?mix(free,plus(grip,stick,-apart),held):apart?plus(grip,stick,-apart):grip
      if(seated&&held>0&&held<1){
        const arc=sin(pi*held)
        hand=plus(plus(hand,body.x,.34*k*arc),[0,.092,-.045],arc)
      }
      if(held>.5)shafts[k<0?0:1]=stick
    }
    const elbow=hinge(shoulder,hand,walk?minus(at(body,k*out,-1,back),body.p):wheel?[k*out,-1,back]:[k*(.60-.34*held),-1,.10+.26*held],.318,.34)
    frames.push(link(shoulder,elbow),link(elbow,hand),turn(hand,angle),link(hip,knee),
      link(knee,foot),tread?turn(foot,tread.yaw,tread.toes):turn(foot,yaw*.5+.14*k))
  }
  // The end of the extension comes out past the fist that holds it.
  frames.push(link(base,wheel?plus(grip,stick,.055):plus(base,stick,stickLength+.055)))
    const tail:V=[seat[0],wheel?1.13:.78-(slide?0:.3*shift),seat[2]+(wheel?.19:.24)]
  frames.push(link(tail,seat),turn(tail,yaw*.36),turn(wheel?[-.44,1.084,3.68]:[-.49,cockpit.sole,1.72]))
  return {frames,base,grip,duck,shafts,stroll:walk&&{rests,gone:(1-Math.abs(post!))/2}}
}

// Parts are authored once in joint coordinates. Rigid ranges share one
// indexed mesh, including the hands, the embroidered patch and the visor.
type Row=[number,number,number,number?,number?]
function tailor(id:SkipperId,harness=false){
  const uv:number[]=[],vertices:number[]=[],faces:number[]=[],colors:number[]=[],joints:number[]=[]
  const gabi=id==='gabi',nemo=id==='nemo',fish=id==='gaspar'
  const navy=0x132b43,ink=0x101a26,tread=0x263945,ice=0xe8eee6,gold=0xe4ae44,steel=0xaabcc2
  const rain=0xe4a02c,tee=0x232f4d,red=0xc54132,slate=0x40556a
  const suit=nemo?rain:gabi?tee:navy,trim=nemo?0xbb6615:gabi?0x1e7791:0x344b5d
  const skin=gabi?0xb9714a:nemo?0xd58a5b:0xd99c73,hair=gabi?0x251b1c:id==='capitan'?0xaba297:0x402a24
  const beard=gabi?0x382522:id==='infiesta'?0xd99c73:id==='capitan'?0xd4cbc0:0x39241e
  let joint=0
  const origin=turn([0,0,0])
  const channel=(a:number)=>a<11?a/3294.6:((a/255+.055)/1.055)**2.4
  function vertex(p:V,color:number,shade=1,face=false){
    const cloth=!fish&&(color===suit||color===red||color===navy||color===trim||color===slate||
      color===tread||color===rain||color===0xbb342a||color===0x213e54)
    if(face)uv.push(...faceUV(p))
    else if(cloth){
      const link=joint===14||joint>=2&&joint<14&&(joint-2)%6!==2&&(joint-2)%6!==5
      uv.push(.174+(p[0]+p[2]*.48)*.422,.13+p[1]*(link?.664:.943))
    }else uv.push(.014,.014)
    vertices.push(...p)
    joints.push(joint)
    colors.push(shade*channel(color>>16),shade*channel(color>>8&255),shade*channel(color&255))
    return vertices.length/3-1
  }
  // Rings progress upwards, each row giving height, radii and local offsets.
  function profile(rows:Row[],color:number,n=12,f=origin,belly=0){
    const start=vertices.length/3
    for(let i=0;i<rows.length;i++){
      const [y,w,d,z=0,x=0]=rows[i]
      for(let j=0;j<n;j++){
        const u=cos(j*2*pi/n),v=sin(j*2*pi/n)
        const suitPanel=!fish&&joint!==1&&(color===suit||color===navy||color===red)
        const fabric=suitPanel&&rows.length>=5&&w>.035&&f===origin
        const folds=fabric?(joint===0?.003:.0025)*
          (.77*sin(2.16*j+.39*joint+8*y)+.52*cos(1.43*j-1.35*i)+.51*sin(1.93*i)):0
        const lift=fabric?sin(1.68*j+.54*i)*.008:0
        const cavity=fabric?1+folds*33-.16*(joint===0&&y>.47?1:0)-.15*Math.max(0,v):1
        const a=vertex(at(f,x+(w+folds)*u,y+lift,z+(d+folds)*v),belly&&v<-.33?belly:color,
          (.94+.06*u*u)*(.54+.46*cavity))
        if(i){
          const b=start+i*n+(j+1)%n
          faces.push(a-n,a,b-n,b-n,a,b)
        }
      }
    }
    for(const i of [0,rows.length-1]){
      const [y,,,z=0,x=0]=rows[i],p=vertex(at(f,x,y,z),color)
      for(let j=0;j<n;j++){
        const a=start+i*n+j,b=start+i*n+(j+1)%n
        if(i)faces.push(p,b,a)
        else faces.push(p,a,b)
      }
    }
  }
  function oval(x:number,y:number,z:number,w:number,h:number,d:number,color:number,n=10,roll=0){
    const rows:Row[]=[]
    const m=Math.max(4,Math.ceil(n*.52))
    for(let i=0;i<=m;i++){
      const a=(i/m-.5)*3.03
      rows.push([h*sin(a),w*cos(a),d*cos(a)])
    }
    profile(rows,color,n,turn([x,y,z],0,0,roll))
  }
  function cord(a:V,b:V,r:number,color:number,q=r,n=7){
    profile([[0,r,r],[1,q,q]],color,n,link(a,b))
  }
  function path(points:V[],radius:number,color:number){
    for(let i=1;i<points.length;i++)cord(points[i-1],points[i],radius,color)
  }
  function stripe(y:number,w:number,d:number,h:number,c:number,z=0){
    profile([[y,w,d,z],[y+h,w,d,z]],c,16)
  }
  // Curved straps and folded lapels over the shoulders. Transport a
  // stitched edge on either side of the same ribbon, leaving no gaps.
  function ribbon(side:number,rows:[number,number,number,number][],c:number,seam:number){
    for(const [i,[x,y,z,w]] of rows.entries()){
      let base=0
      for(const [j,f] of [-1,-.72,-.61,.61,.72,1].entries()){
        const outward=Math.sign(z)
        const v=vertex([side*x+w*f,y,z+outward*.004*(1-f*f)],j===1||j===4?seam:c,
          j===0||j===5?.55:j===1||j===4?.74:1)
        if(!j)base=v
        if(i&&v!==base)faces.push(v-7,v-1,v-6,v-6,v-1,v)
      }
    }
  }
  function star(x:number,y:number,z:number,size:number,c:number){
    const p=vertex([x,y,z],c)
    for(let i=0;i<10;i++){
      const a=i*pi/5,r=size*(i%2?.46:1)
      vertex([x+sin(a)*r,y+cos(a)*r,z],c)
      faces.push(p,p+i+1,p+(i+1)%10+1)
    }
  }
  if(!fish){
    // Hips, shaped shell, storm collar and separate flotation panels.
    oval(0,.008,0,.18,.11,.139,navy,12)
    profile([[-.003,.163,.131],[.052,.186,.144],[.083,.174,.129],
      [.101,.184,.139],[.122,.18,.133],[.166,.179,.139],[.178,.17,.131],
      [.204,.182,.136],[.228,.168,.129],[.276,.176,.131],[.34,.191,.141],
      [.373,.197,.138],[.431,.211,.128],[.456,.218,.125],[.494,.202,.12],
      [.521,.174,.101],[.527,.118,.089],[.544,.087,.075]],suit,20)
    stripe(.056,.189,.148,.022,trim)
    profile([[.48,.078,.065],[.52,.064,.058],[.55,.052,.054],[.59,.052,.057]],skin,16)
    if(gabi){
      stripe(.526,.092,.083,.01,0xb19a53)
      stripe(.532,.092,.082,.007,tee)
    }else{
      const c=nemo?0xd4851a:0x9d3f32
      profile([[.479,.112,.109],[.492,.128,.114],[.509,.112,.096],
        [.521,.121,.093],[.544,.11,.082,.011],[.553,.101,.08,.017]],c,22)
      profile([[.498,.092,.08],[.548,.099,.08,.015],[.555,.095,.078,.018],
        [.559,.073,.068,.02]],0x223341,18)
      for(const k of [-1,1]){
        ribbon(k,[[.012,.451,-.135,.009],[.027,.475,-.135,.024],[.046,.499,-.127,.032],
          [.063,.526,-.113,.039],[.088,.551,-.084,.03],[.09,.559,-.044,.018]],
          c,nemo?rain:0xce6456)
      }
    }
    if(nemo){
      // Folded yellow hood and shoulder reflector, visible from astern.
      profile([[.332,.076,.035,.106],[.372,.137,.062,.112],
        [.445,.173,.071,.116],[.506,.166,.074,.09],[.533,.121,.059,.077]],rain,18)
      for(const k of [-1,1]){
        cord([k*.137,.474,.151],[0,.403,.183],.009,trim,.004)
        cord([k*.126,.512,.131],[0,.468,.187],.008,0xf8c642,.015)
      }
      stripe(.31,.191,.148,.038,ice)
      stripe(.305,.192,.149,.006,navy)
      path([[0,.098,-.148],[0,.237,-.142],[0,.34,-.155],[0,.452,-.134],[0,.494,-.12]],.006,ink)
      path([[-.015,.112,-.148],[-.015,.335,-.157],[-.015,.455,-.136]],.01,0xd4841c)
      cord([0,.391,-.151],[.005,.439,-.14],.006,steel,.009)
      path([[.08,.415,-.127],[.079,.384,-.135],[.073,.283,-.127]],.004,navy)
      cord([.072,.407,-.135],[.078,.383,-.14],.004,ice)
      cord([.08,.391,-.139],[.099,.37,-.135],.004,ink,.007)
    }else if(gabi){
      profile([[.127,.181,.157],[.176,.191,.159],[.329,.211,.16],
        [.429,.221,.152],[.453,.209,.147],[.456,.189,.145]],0xbb342a,20)
      stripe(.18,.197,.164,.038,navy)
      stripe(.298,.214,.164,.024,ink)
      stripe(.385,.221,.157,.03,ice)
      for(const k of [-1,1]){
        profile([[.141,.057,.023,-.143,k*.078],[.158,.074,.034,-.149,k*.087],
          [.267,.082,.046,-.143,k*.098],[.326,.082,.044,-.145,k*.104],
          [.38,.078,.042,-.139,k*.108],[.416,.064,.042,-.138,k*.118],
          [.468,.041,.028,-.111,k*.128],[.49,.033,.025,-.074,k*.132]],red,14)
        ribbon(k,[[.123,.398,-.19,.033],[.124,.425,-.186,.032],[.126,.459,-.164,.031],
          [.127,.494,-.139,.031],[.126,.522,-.112,.029],[.126,.542,-.068,.028],
          [.126,.552,0,.028],[.126,.542,.068,.028],[.124,.522,.112,.028],
          [.122,.493,.139,.029],[.117,.434,.163,.031],[.114,.392,.171,.031]],ink,slate)
        ribbon(k,[[.125,.419,-.194,.028],[.126,.448,-.181,.029],
          [.126,.474,-.163,.028],[.126,.499,-.141,.026]],red,0xe79171)
        cord([k*.058,.383,-.177],[k*.146,.38,-.178],.012,ice)
        cord([k*.043,.317,-.187],[k*.161,.314,-.18],.013,ink)
        cord([k*.023,.306,-.19],[k*.047,.304,-.19],.016,slate)
      }
      path([[0,.128,-.166],[0,.298,-.165],[0,.414,-.154],[0,.448,-.133]],.009,ink)
      cord([0,.351,-.17],[.008,.391,-.165],.006,steel)
    }else{
      // Wool peacoat, reefer lapels and brass fasteners.
      for(const k of [-1,1]){
        ribbon(k,[[.011,.255,-.144,.004],[.046,.316,-.149,.036],
          [.084,.353,-.142,.063],[.116,.392,-.125,.055],
          [.129,.417,-.113,.021],[.126,.433,-.116,.045],
          [.12,.464,-.122,.032],[.111,.49,-.109,.031],[.093,.508,-.096,.019]],trim,0x586878)
        for(const y of [.162,.235,.31])oval(k*.065,y,-.139,.011,.011,.007,gold,8)
      }
      path([[0,.079,-.137],[0,.211,-.144],[0,.32,-.149]],.004,ink)
      oval(0,.535,.043,.132,.074,.08,navy,12)
    }
    for(const k of [-1,1]){
      cord([k*.165,.072,.06],[k*.182,.324,.055],.007,trim)
      if(nemo)cord([k*.07,.21,-.129],[k*.146,.258,-.094],.01,0xae611a)
    }
    if(!gabi){
      // Sewn white and blue salt-water burgee on the back.
      const y=nemo?.234:.339,z=nemo?.136:.146
      oval(0,y,z,.069,.046,.007,ice,14)
      cord([-.045,y+.028,z+.007],[.045,y-.028,z+.007],.01,0x56a1ce)
    }
    joint=1
    cranium(id,(p,front)=>vertex(p,front?0xffffff:hair,1,front),faces)
    for(const k of [-1,1]){
      const outer=k*(nemo?.085:.081)
      oval(outer,.106,.006,.015,.032,.018,skin,11,-k*.12)
      oval(1.041*outer,.109,-.004,.011,.019,.008,gabi?0x8d482f:0xac604a,9)
      oval(outer,.098,-.009,.011,.01,.008,skin,8)
      oval(k*.074,.124,.041,.016,.053,.051,hair,11,-k*.075)
      if(nemo){
        // Separate tapered whiskers, clear of the sculpted nose.
        const basis=turn([k*.003,.064,-.102],0,0,-k*1.571)
        profile([[0,.002,.003],[.004,.006,.006,0,k*-.001],
          [.013,.009,.006,-.001,k*.001],[.024,.009,.008,.003,k*.004],
          [.034,.0075,.007,.009,k*.007],[.044,.006,.005,.018,k*.008],
          [.053,.004,.003,.028,k*.004],[.06,.001,.001,.036,k*-.006]],beard,8,basis)
      }
    }
    if(nemo){
      profile([[.154,.102,.11],[.214,.105,.106],[.245,.086,.092],[.264,.05,.062],[.27,.016,.02]],navy,20)
      profile([[.149,.106,.114],[.151,.108,.116],[.154,.11,.118],
        [.183,.11,.118],[.188,.108,.116],[.191,.105,.114]],0x213e54,28)
      for(let i=0;i<32;i++){
        const a=i*pi/16,x=.11*cos(a),z=.118*sin(a)
        cord([x,.153,z],[x,.186,z],.0019,0x354a60,.0019,4)
      }
      oval(0,.17,-.119,.019,.017,.004,gold,12)
      star(0,.17,-.1235,.012,navy)
    }else if(gabi){
      profile([[.154,.102,.109],[.189,.103,.115],[.214,.091,.102],
        [.24,.058,.071],[.247,.021,.028]],navy,20)
      oval(0,.163,.121,.102,.011,.102,navy,16)
      oval(0,.248,0,.014,.007,.015,slate)
      oval(0,.173,-.107,.042,.02,.005,hair)
      cord([-.046,.159,-.107],[.046,.159,-.107],.008,slate)
      cord([-.02,.159,-.115],[.001,.159,-.115],.007,steel)
    }else{
      profile([[.155,.099,.111],[.192,.107,.115],[.205,.127,.137,-.015],
        [.211,.13,.139,-.015],[.227,.128,.138,-.017],[.24,.121,.132,-.019],
        [.246,.104,.117,-.021],[.247,.079,.099,-.021]],ice,24)
      profile([[.204,.13,.14,-.015],[.208,.131,.141,-.015]],0xbcc7c8,24)
      oval(0,.16,-.092,.111,.013,.102,ink,18)
      stripe(.155,.109,.121,.041,navy)
      stripe(.156,.11,.122,.008,gold)
      oval(0,.182,-.124,.023,.02,.005,gold)
      star(0,.182,-.13,.016,navy)
    }
    for(const k of [-1,1]){
      joint=k<0?2:8
      // A short sleeve ends before the elbow. The wet longer smock
      // bunches on its way into the elbow rather than forming a ball.
      const sleeve:Row[]=[[-.181,.023,.023],[-.149,.054,.056],[-.097,.073,.075],
        [-.036,.082,.084],[.059,.082,.083],[.109,.074,.078],[.185,.08,.076],
        [.213,.077,.081],[.284,.07,.074],[.418,.074,.076],[.51,.067,.071],
        [.548,.073,.076],[.606,.069,.071]]
      if(!gabi)sleeve.push([.703,.061,.063],[.752,.067,.071],[.808,.058,.061],
        [.84,.068,.067],[.935,.059,.057],[1.054,.052,.049],[1.114,.033,.028])
      profile(sleeve,suit,13)
      if(!gabi)stripe(.32,.077,.079,.103,nemo?ice:trim)
      stripe(.436,.076,.077,.021,trim)
      if(gabi)profile([[.568,.054,.059],[.67,.059,.061],[.844,.055,.058],
        [.975,.05,.053],[1.089,.042,.046]],skin)
      joint++
      profile([[-.13,.046,.044],[-.022,.062,.061],[.049,.063,.065],
        [.127,.057,.059],[.168,.067,.063],[.23,.062,.063],[.32,.063,.066],
        [.42,.06,.063],[.565,.055,.058],[.67,.054,.052],[.71,.049,.049],
        [.73,.054,.058],[.77,.05,.049],[.91,.045,.045],[1,.036,.037]],gabi?skin:suit,14)
      stripe(.75,.05,.05,.105,gabi?ink:nemo?trim:slate)
      if(!gabi)stripe(.87,.046,.047,.066,nemo?ice:navy)
      if(k<0)oval(0,.80,-.049,.025,.074,.006,steel,10)
      joint++
      // Cut-off sailing glove. Knuckles turn around the shaft (local X),
      // exposed fingertips tuck back in and the thumb crosses the palm.
      profile([[-.041,.028,.012,.014],[-.037,.041,.021,.012],
        [-.024,.047,.033,.011],[-.008,.048,.037,.009],
        [.018,.045,.033,.008],[.036,.038,.029,.006],
        [.055,.032,.024,.003]],ink,12)
      profile([[.026,.04,.032,.006],[.032,.04,.032,.006],
        [.036,.038,.031,.006]],tread,10)
      const widths=[.0093,.0103,.0108,.0105]
      for(let i=0;i<4;i++){
        const w=widths[i],x=(1.5-i)*.020*k,d=i===0?.005:0
        profile([[-.033+d,.78*w,.006,-.011,x],[-.029+d,w,.011,-.02,x],
          [-.017,w,.011,-.031,x],[.002,w,.011,-.034,x],
          [.012,.88*w,.009,-.031,x],[.017,.55*w,.006,-.025,x]],skin,7)
      }
      profile([[-.016,.007,.006,-.041,-.005*k],[-.011,.012,.009,-.043,-.013*k],
        [-.002,.015,.011,-.04,-.022*k],[.011,.013,.015,-.034,-.034*k],
        [.024,.014,.016,-.018,-.037*k],[.035,.009,.009,-.011,-.031*k]],skin,8)
      joint++
      profile([[-.15,.082,.079],[.02,.104,.099],[.28,.102,.094],[.69,.09,.081],
        [.94,.078,.069],[1.09,.057,.059]],navy)
      stripe(.74,.092,.081,.188,slate)
      joint++
      profile([[-.14,.059,.054],[0,.079,.074],[.34,.075,.076],[.76,.059,.063],
        [1,.05,.054]],navy)
      stripe(.612,.069,.073,.28,tread)
      stripe(.64,.07,.074,.054,nemo?rain:steel)
      joint++
      // Rubber sole, toe cap and neoprene instep share their footprint.
      profile([[-.088,.051,.122,-.054],[-.085,.058,.135,-.056],
        [-.072,.059,.136,-.056],[-.065,.056,.132,-.055]],ice,14)
      profile([[-.07,.061,.134,-.055],[-.052,.061,.134,-.055],
        [-.037,.06,.126,-.052],[-.024,.056,.099,-.029],
        [.003,.049,.072,-.009],[.046,.045,.055],[.067,.052,.057]],tread,14)
      profile([[-.069,.056,.044,-.153],[-.056,.054,.043,-.151],
        [-.04,.047,.037,-.145],[-.033,.035,.03,-.138]],ink,11)
      for(const y of [-.014,.011])cord([-.043,y,-.078+y],[.04,y+.014,-.078+y],.005,slate,.005,5)
    }
  }else{
    // Gaspar: countershaded melon, short rostrum, dorsal fin and flukes.
    const blue=0x657e90,back=0x455f74,pale=0xd1dcdf,olive=0x67673c
    profile([[-.076,.114,.108],[.05,.176,.152],[.182,.238,.211],
      [.34,.249,.221],[.466,.224,.194],[.544,.181,.164],[.627,.133,.128]],blue,22,origin,pale)
    profile([[.12,.016,.082,.182],[.196,.032,.124,.22],[.334,.038,.111,.24],
      [.365,.029,.09,.284],[.387,.024,.089,.313],[.413,.012,.056,.37],[.435,.003,.011,.438]],back)
    // A linked necklace and a brass name plate below the jaw.
    for(let i=0;i<26;i++){
      const a=i*pi/13
      oval(.209*cos(a),.47+.045*sin(a),.198*sin(a),.031,.016,.026,gold,8)
    }
    for(const sign of [-1,1])cord([sign*.045,.421,-.212],[sign*.061,.398,-.234],.006,gold)
    // Bevelled brass tag with an enamel ground. The letters stay legible
    // under magnification and need neither a canvas nor another draw call.
    function plate(w:number,h:number,z:number,color:number){
      const first=vertex([0,.369,z],color)
      for(const [x,y] of [[-1,-.79],[-1,.79],[-.91,1],[.91,1],[1,.79],[1,-.79],[.91,-1],[-.91,-1]]){
        vertex([x*w,.369+y*h,z],color)
      }
      for(let i=0;i<8;i++)faces.push(first,first+i+1,first+(i+1)%8+1)
    }
    plate(.113,.035,-.232,gold)
    plate(.107,.029,-.233,ink)
    const letters=[
      ['1111','1000','1011','1001','1111'],['0110','1001','1111','1001','1001'],
      ['1111','1000','1111','0001','1111'],['1111','1001','1111','1000','1000'],
      ['0110','1001','1111','1001','1001'],['1110','1001','1110','1010','1001']
    ]
    letters.forEach((letter,i)=>letter.forEach((row,j)=>{
      for(let c=0;c<4;c++)if(row[c]==='1'){
        const x=.097-(i*5+c)*.0067,y=.39-.0084*j
        const a=vertex([x,y,-.234],gold)
        vertex([x,y-.0085,-.234],gold)
        vertex([x-.0068,y-.0085,-.234],gold)
        vertex([x-.0068,y,-.234],gold)
        faces.push(a,a+1,a+2,a+2,a+3,a)
      }
    }))
    joint=1
    oval(0,.051,-.047,.189,.179,.208,blue,20)
    oval(0,-.043,-.182,.149,.066,.153,pale,16)
    oval(0,-.037,-.249,.129,.053,.101,0x3c1c2b,16)
    oval(0,-.056,-.289,.097,.023,.071,0xf27583,14)
    oval(0,.006,-.238,.136,.04,.127,0x91a6ad,16)
    for(const k of [-1,1]){
      path([[k*.12,-.045,-.29],[k*.154,-.034,-.194],[k*.168,-.019,-.144]],.007,ink)
      oval(.101*k,.088,-.202,.104,.077,.047,0x0b1018,16,-k*.11)
      oval(.104*k,.089,-.216,.091,.063,.038,0x0d1922,16,-k*.11)
      oval(.093*k,.109,-.249,.052,.008,.004,slate,10,.17)
      cord([.184*k,.104,-.194],[.19*k,.109,-.027],.015,ink)
    }
    cord([-.037,.105,-.225],[.037,.105,-.225],.018,ink)
    profile([[.153,.185,.192,-.057],[.21,.176,.183,-.056],[.273,.14,.161,-.058],
      [.303,.085,.095,-.052],[.312,.018,.024,-.04]],olive,20)
    oval(0,.168,-.209,.179,.018,.147,olive,18)
    oval(0,.314,-.038,.017,.009,.017,back)
    star(0,.227,-.242,.048,0xf33429)
    for(const k of [-1,1]){
      joint=k<0?2:8
      profile([[-.13,.044,.028],[.20,.104,.045],[.64,.088,.043],[1.12,.072,.037]],back,12,origin,blue)
      joint++
      profile([[-.11,.07,.036],[.36,.084,.04],[.72,.061,.035],[1.06,.035,.021],[1.13,.006,.007]],blue,12,origin,pale)
      joint=16
      oval(.139*k,.002,.018,.167,.031,.093,back,12,k*.08)
      oval(.256*k,.003,.061,.093,.02,.071,back,10)
    }
    joint=15
    profile([[-.03,.073,.059],[.12,.081,.079],[.49,.113,.107],[.8,.141,.124],[.97,.106,.093],[1.04,.106,.082]],blue,16,origin,pale)
    joint=17
    // A compact mesh speaker, and a pale Ribeiro with a gold closure.
    const speaker=0x182029
    cord([-.105,.065,0],[.068,.065,0],.063,speaker,.063,14)
    for(let i=0;i<14;i++){
      const x=i*.011-.092
      cord([x,.064,-.001],[x+.003,.064,-.001],.064,0x333e43,.064,12)
    }
    for(const x of [-.103,.055])cord([x,.065,0],[x+.016,.065,0],.067,ink,.067,14)
    oval(.021,.13,0,.013,.004,.009,0x74d9bc)
    profile([[0,.035,.035],[.021,.039,.039],[.182,.039,.039],
      [.207,.033,.033],[.238,.015,.015],[.294,.013,.013]],0xcbbd73,12,turn([.138,0,0]))
    cord([.138,.06,0],[.138,.149,0],.04,ice,.04,12)
    cord([.138,.28,0],[.138,.309,0],.016,gold,.016,12)
    for(const k of [-1,1])oval(.138,.107,k*.039,.021,.024,.003,0xa48b36)
  }
  const harnessStart=faces.length
  if(harness){
    joint=0
    // Low padded seat harness. Keep the stainless spreader bar and hook
    // in the pelvis frame. The loaded wire terminates at the same point.
    stripe(.049,.199,.157,.073,tread)
    stripe(.061,.201,.159,.018,ink)
    stripe(.111,.202,.158,.008,steel)
    for(const k of [-1,1]){
      path([[k*.13,.06,-.099],[k*.104,.108,-.148],[k*.047,.101,-.165]],.017,ink)
      cord([k*.085,.108,-.157],[k*.014,.108,-.174],.009,steel)
      cord([k*.124,.061,.116],[k*.063,-.073,.074],.023,ink)
      if(!fish){
        cord([k*.153,.12,.113],[k*.119,.36,.136],.012,tread)
        cord([k*.154,.12,.128],[k*.136,.258,.147],.005,ice)
      }
    }
    path([[-.022,.108,-.17],[0,.095,-.19],[.01,.115,-.183],[.004,.127,-.18]],.007,steel)
  }
  const trimCount=faces.length
  {
    // J/80: a telescoping tiller extension. Heights are fractions of the
    // distance from the hinge to the end, radii are metres: rubber joint,
    // 20 mm outer tube, locking collar, 16 mm inner tube and a 32 mm foam
    // grip with shallow grooves and a rounded end.
    joint=14
    const anodised=0x22282c,rubber=0x15191c,foam=0x2e383d
    profile([[-.004,.0118,.0118],[.014,.0122,.0122],[.022,.0066,.0066],
      [.03,.0066,.0066],[.038,.0122,.0122],[.076,.0118,.0118]],rubber,12)
    profile([[.074,.01,.01],[.52,.01,.01]],anodised,12)
    profile([[.512,.0102,.0102],[.518,.0128,.0128],[.554,.0128,.0128],[.562,.0082,.0082]],steel,12)
    profile([[.56,.008,.008],[.672,.008,.008]],0x9aa7ab,12)
    const rows:Row[]=[[.664,.0082,.0082],[.67,.013,.013],[.68,.016,.016]]
    for(let i=0;i<7;i++){
      const y=.7+i*.042
      rows.push([y+.036,.016,.016],[y+.042,.0146,.0146],[y+.048,.016,.016])
    }
    rows.push([1.004,.0155,.0155],[1.013,.012,.012],[1.018,.004,.004])
    profile(rows,foam,12)
  }
  return {vertices,uv,faces,colors,joints,harnessStart,trimCount}
}

function figure(id:SkipperId,harness=false){
  const {vertices,uv,faces,colors,joints,harnessStart,trimCount}=tailor(id,harness)
  const geo=new T.BufferGeometry()
  const p=new T.Float32BufferAttribute(vertices,3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',p)
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  const n=geo.getAttribute('normal') as T.BufferAttribute
  n.setUsage(T.DynamicDrawUsage)
  const rest=n.array.slice()
  const own=harnessStart<faces.length?Math.min(...faces.slice(harnessStart)):0
  geo.boundingSphere=new T.Sphere(new T.Vector3(0,1.5,2.2),4.6)
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const material=new T.MeshStandardMaterial(id==='gaspar'?{vertexColors:true,roughness:.41}:
    {vertexColors:true,roughness:.786,bumpScale:.00063,...crewFinish(id)})
  const mesh=new T.Mesh(geo,material)
  mesh.name={gabi:'Gabi',patoso:'Grumete Patoso',pirata:'Pirata Fracasado',capitan:'O Capitán do Carallo',nemo:'Capitán Nemo',infiesta:'Infiesta',gaspar:'Gaspar'}[id]
  // On his feet at the wheel the jacket hangs; seated it folds on the lap.
  let body:ReturnType<typeof dress>|undefined,loose:(ReturnType<typeof dress>&{geo:T.BufferGeometry})|null|undefined,standing:Standing|undefined,asked:number|undefined
  let dolphin:ReturnType<typeof gasparAboard>|undefined,fitted:T.SkinnedMesh|undefined
  // The trailer borrows either the standing fingers at the wheel or
  // the seated ones at the tiller. Leave the shared body untouched.
  let lively:(ReturnType<typeof dress>&{geo:T.BufferGeometry,hands:Lively})|null|undefined,afoot:Lively|null|undefined,shown=false
  let grip:ReturnType<typeof wheelHands>|undefined
  let stick:ReturnType<typeof tillerHands>|undefined
  function apply(frames:Frame[],extension:boolean,shafts?:(V|undefined)[],swim?:number,upright=false,ground?:Ground,eyes=false,wheel?:number,stroll?:Stroll){
    const ready=id==='gaspar'||(upright?standing:body)?undefined:bodyFor(id),guest=dolphin||id!=='gaspar'?undefined:gasparFor()
    if(guest){
      dolphin=gasparAboard(guest)
      mesh.add(dolphin.mesh)
    }
    dolphin?.solve(frames,swim,ground)
    const hands=ready&&upright&&id!=='gaspar'?handsFor(id):undefined
    // The clothes that hang arrive a moment after the body. Wait for them
    // rather than show a lap on somebody standing, but not for ever.
    const late=!!ready&&upright&&!hands&&!body&&performance.now()-(asked??=performance.now())<patience
    if(ready&&hands&&id!=='gaspar'){
      standing=onFeet(id,ready,hands,true)
      mesh.add(standing.group)
    }else if(ready&&!body&&!late){
      // Also stands in if the file with the hem does not arrive.
      body=dress(ready)
      mesh.add(body.mesh)
      if(harness){
        fitted=harnessFor(ready,body.mesh.skeleton)
        mesh.add(fitted)
      }
    }
    const rude=id==='gaspar'?undefined:rudeFor(id)
    const knuckles=(rude||extension||wheel!==undefined)&&id!=='gaspar'?fingersFor(id):undefined
    if(extension&&loose===undefined&&id!=='gaspar'&&(rude||!knuckles||lively===null)){
      const model=bodyFor(id),hands=model&&handsFor(id)
      if(model&&hands){
        const eased=atEase(model,hands)
        loose=eased?{...dress(eased),geo:eased.geo}:null
        if(loose)mesh.add(loose.mesh)
      }
    }
    // The eased model has its left hand open, for the knee. When that is
    // the hand on the stick, the one with both fists closed sails.
    const usual=upright&&standing||extension&&!shafts?.[0]&&loose||body
    if(knuckles&&standing&&usual===standing&&afoot===undefined&&id!=='gaspar'){
      afoot=articulate(standing.geo,knuckles,true)??null
      const model=bodyFor(id)
      if(afoot&&model)grip=wheelHands(id,model.header,standing,afoot)
    }
    if((rude||extension)&&knuckles&&usual&&usual!==standing&&lively===undefined){
      const model=id==='gaspar'?undefined:bodyFor(id),geo=model&&copied(model),hands=geo&&articulate(geo,knuckles,true)
      if(model&&geo)geo.setIndex(model.geo.index!.clone())
      lively=model&&geo&&hands?{...dress({...model,geo}),geo,hands}:null
      if(lively)mesh.add(lively.mesh)
    }
    if(extension&&!stick&&lively&&id!=='gaspar'){
      const model=bodyFor(id)
      if(model)stick=tillerHands(id,model.header,lively.mesh.skeleton.boneMatrices!,lively.hands)
    }
    const fingers=rude&&knuckles?usual===standing?afoot:lively?.hands:undefined
    const person=(fingers||extension&&stick)&&lively&&usual!==standing?lively:usual
    if(body)body.mesh.visible=person===body
    if(fitted)fitted.visible=person===body||person===lively
    if(loose)loose.mesh.visible=person===loose
    if(lively)lively.mesh.visible=person===lively
    if(standing){standing.group.visible=person===standing;standing.firstPerson(eyes)}
    let balance:V|undefined
    if(rude&&fingers){
      grip?.rest()
      stick?.rest()
      const eased=usual===loose,act=rudePose(frames,shafts??[],rude,eased)
      frames=act.frames
      shafts=act.shafts
      if(usual!==standing)fingers.shape(act.fist.side?0:1,eased&&act.fist.side?'suelta':'puño','puño',[0,0,0,0,0])
      fingers.shape(act.fist.side,act.fist.from,act.fist.to,act.fist.blend)
      shown=true
      // The harness is buckled to the usual body: it follows the same pose.
      if(fitted&&person===lively)body?.solve(frames,shafts)
      const palms:(Palm|undefined)[]=[undefined,undefined]
      if(act.palm)palms[act.hand]={out:knuckles!.palm[act.hand],...act.palm}
      person?.solve(frames,shafts,false,palms)
    }else{
      if(shown)afoot?.reset()
      shown=false
      if(grip&&person===standing&&wheel!==undefined&&shafts)balance=grip.solve(frames,shafts,wheel,stroll)
      else if(stick&&extension&&person===lively)stick.solve(frames)
      else person?.solve(frames,shafts)
    }
    // Transform rigid ranges in boat coordinates. The axial scale changes
    // with joint separation, so normals take the inverse-transpose.
    // Only the extension is left once the person is modelled: the harness
    // is then cut to the clothes. Gaspar has no hips to buckle one to.
    const modelled=person||late||dolphin||(id==='gaspar'?gasparPending():bodyPending(id))
    const first=modelled?trimCount:0
    geo.setDrawRange(first,Math.max(0,(extension?faces.length:trimCount)-first))
    // Cull only the empty base. The dressed crew and the hands are children.
    material.visible=geo.drawRange.count>0
    let from=modelled?own:0
    while(from<joints.length){
      const index=joints[from],{p:o,x,y,z}=frames[index]
      const inv=1/Math.max(1e-8,dot(y,y))
      do{
        const k=from*3,a=vertices[k],b=vertices[k+1],c=vertices[k+2]
        p.setXYZ(from,o[0]+x[0]*a+y[0]*b+z[0]*c,o[1]+x[1]*a+y[1]*b+z[1]*c,
          o[2]+x[2]*a+y[2]*b+z[2]*c)
        const u=rest[k],v=rest[k+1]*inv,w=rest[k+2]
        const d=1/Math.sqrt(Math.max(.0000001,u*u+rest[k+1]*v+w*w))
        n.setXYZ(from,(x[0]*u+y[0]*v+z[0]*w)*d,(x[1]*u+y[1]*v+z[1]*w)*d,
          (x[2]*u+y[2]*v+z[2]*w)*d)
        from++
      }while(joints[from]===index)
    }
    p.needsUpdate=n.needsUpdate=true
    if(eyes&&balance)return {...frames[1],p:plus(frames[1].p,balance)}
  }
  return {mesh,apply,dispose(){standing?.dispose();loose?.geo.dispose();lively?.geo.dispose();fitted?.geometry.dispose()}}
}

export function buildSkipper(boat:T.Group){
  const cache=new Map<SkipperId,ReturnType<typeof figure>>()
  let current:ReturnType<typeof figure>|undefined
  function update(s:Watch,helm:number,tiller:T.Group,visible:boolean,id:SkipperId='nemo',prepared?:ReturnType<typeof dinghyPose>,eyes=false){
    if(current)current.mesh.visible=false
    // One pose drives the hinge, the hand and the sheet even when the
    // cockpit camera hides the sailor.
    const stick=s.boat==='ilca'?tiller.children.find(o=>o instanceof T.Group&&o.position.z===-.96):undefined
    if(!visible&&!prepared){
      if(stick)stick.rotation.set(0,.603+helm*.52,0,'YXZ')
      return
    }
    const pose:ReturnType<typeof dinghyPose>|ReturnType<typeof skipperPose>=prepared??skipperPose(s,helm,id==='gaspar',eyes)
    if(stick){
      const d=unit(minus(pose.grip,pose.base))
      const pitch=Math.asin(Math.min(1,Math.max(-1,d[1])))-Math.atan2(.055,.981)
      stick.rotation.set(pitch,Math.atan2(-d[0],-d[2])-tiller.rotation.y,0,'YXZ')
    }
    if(!visible)return
    current=cache.get(id)
    if(!current){
      current=figure(id)
      cache.set(id,current)
      boat.add(current.mesh)
    }
    if(id==='gaspar'){
      const nod=.037*Math.sin(2*pi*s.time/.56)
      const head=pose.frames[1]
      const y=plus(head.y,head.z,nod)
      head.y=unit(y)
      head.z=cross(head.x,head.y)
    }
    const wheel=s.boat==='oceanis'
    const balanced=current.apply(pose.frames,s.boat==='j80','shafts' in pose?pose.shafts:undefined,undefined,wheel,grounds[s.boat],eyes,wheel?helm*2.36:undefined,'stroll' in pose?pose.stroll:undefined)
    current.mesh.visible=true
    return balanced??pose.frames[1]
  }
  function dispose(){
    for(const {mesh,dispose} of cache.values()){
      dispose()
      boat.remove(mesh)
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    cache.clear()
    current=undefined
  }
  return {update,dispose}
}

export {figure as skipperFigure}
