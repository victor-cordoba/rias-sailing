import * as T from 'three/webgpu'
import {bodyFor,bodyPending,dress,type Body,type BodyId} from './crew-body.ts'
import {crewFrames,skipperPose} from './skipper.ts'
import {handleHeight,hinge as stickHinge,pivot,tillerSection,tip} from './j80-tiller.ts'
import {cockpit} from './j80-cockpit.ts'
import {drum} from './sheet-route.ts'
import type {State} from './sim.ts'

type V=[number,number,number]
type Frame=ReturnType<typeof skipperPose>['frames'][number]
type Watch=Pick<State,'time'|'boom'|'heel'>
type Sampler=(time:number,p:T.Vector3)=>T.Vector3
type Uniform={colour:number,style:number,helm:boolean,body?:BodyId}
// Shoulder and hip in the frame of the trunk, and how far a fist and a
// heel get from them.
export type Build={shoulder:V,hip:number,arm:number,leg:number}
const {turn,at,link,hinge,mix}=crewFrames
const rad=Math.PI/180,sin=Math.sin,cos=Math.cos

// Use the J/80 player's lever and extension pivot. Positive helm points
// the stick to starboard. Both hands stay in the same local pose as the hull.
export function helmPose(s:Watch,tiller:number){
  const {frames,base,grip}=skipperPose({boat:'j80',time:s.time,boom:s.boom,heel:s.heel},tiller)
  frames[15]=turn(pivot,-tiller*.76)
  frames[16]=turn([0,0,0])
  return {frames,base,grip}
}

// Move along the windward coaming, duck forward of the mainsheet and
// change hands on the winch as the boom passes overhead. He sits right
// behind his winch, his knees beside it: the helmsman's bench is
// three quarters of a metre further aft and each has room for his elbows.
export const trimmerSeat=.55
// Height of an ankle standing on the cockpit sole.
const soleStep=cockpit.sole+.083
export function trimmerPose(s:Watch,phase=0,build?:Build){
  const side=-Math.tanh(s.boom/10),duck=1-side*side,t=s.time+phase
  const work=.5+.5*sin(2.6*t+.62*sin(.73*t))
  const lean=s.heel*rad*.39+.03*side
  const aft=drum(false,1)[2]-.26
  const seat:V=[.943*side,.997+.106*duck,aft+trimmerSeat-.108*duck]
  const body=turn(seat,.38*side,.27+1.11*duck+.052*work,lean)
  const head=turn(at(body,0,.541,0),side*.17+.39*sin(t*.88),.13+.52*duck+.11*sin(t*1.57),.45*lean)
  const frames=[body,head]
  for(const k of [-1,1]){
    const hip=at(body,k*.106,0,0),shoulder=at(body,k*.19,.469,0)
    let foot:V=[side*.351+.14*k,.825,aft+trimmerSeat-.272-.104*k*side+.129*duck]
    // A modelled sailor rests her feet on the cockpit sole, knees below the
    // hips as on any seat, and a shorter one brings her heels in.
    if(build)foot=within(at(body,k*build.hip,0,0),[side*.40+.12*k,soleStep,foot[2]],build.leg)
    const knee=hinge(hip,foot,[-.46*side+(.27+.24*duck)*k,1-.3*duck,-1],.416,.414)
    const wind:V=[.779*side,.98,aft+.26]
    const haul:V=[.547*side,1.067+.087*work,aft+trimmerSeat-.2+.10*work]
    let hand=mix(mix(haul,wind,.5+.5*k*side),[k*.483,1.125,aft+.107],duck)
    // On the winch and the sheet every arm arrives. Ducking under the
    // boom, shorter arms hold on closer to the body.
    if(build)hand=within(at(body,k*build.shoulder[0],build.shoulder[1],build.shoulder[2]),hand,build.arm*(.99-.1*Math.min(1,3*duck)))
    const elbow=hinge(shoulder,hand,[.83*k,-.26+.48*duck,.78],.305,.327)
    frames.push(link(shoulder,elbow),link(elbow,hand),turn(hand,side*.36),
      link(hip,knee),link(knee,foot),turn(foot,side*.22+.16*k))
  }
  return frames
}

// The point nearest to `to` that a limb of this length reaches from `from`.
function within(from:V,to:V,reach:number):V{
  const d=Math.hypot(to[0]-from[0],to[1]-from[1],to[2]-from[2])
  return d>reach?mix(from,to,reach/d):to
}

// Limbs of a modelled sailor. The legs stop a little short of full stretch.
export function buildOf({joints:j}:Pick<Body['header'],'joints'>):Build{
  const far=(...names:string[])=>names.slice(1).reduce((sum,n,i)=>
    sum+Math.hypot(...j[n+'.L'].map((v,k)=>v-j[names[i]+'.L'][k])),0)
  const shoulder=j['ua1.L'],hip=j['th1.L']
  return {shoulder:[Math.abs(shoulder[0]-j.pelvis[0]),shoulder[1]-j.pelvis[1],shoulder[2]-j.pelvis[2]],
    hip:Math.abs(hip[0]-j.pelvis[0]),arm:far('ua1','fa1','hand','grip'),leg:.98*far('th1','shin','foot')}
}

// Compare the incoming and outgoing headings of the programmed itinerary.
// A few seconds on either side smooth the piecewise-linear track. The sign
// is reversed for the tiller. This is animation, never steering feedback.
export function trafficHelm(a:T.Vector3,b:T.Vector3,c:T.Vector3){
  const dx=b.x-a.x,dz=b.z-a.z,ux=c.x-b.x,uz=c.z-b.z
  return -Math.tanh(1.76*Math.atan2(dx*uz-dz*ux,dx*ux+dz*uz))
}

// Bake the clothes, faces, hardware and vertex colours once. One indexed
// mesh for the entire rival fleet, with a contiguous range per rigid part.
function wardrobe(styles:Uniform[]){
  const vertices:number[]=[],colours:number[]=[],faces:number[]=[]
  const pieces:{bone:number,start:number,end:number}[][]=[]
  const colour=new T.Color(),origin=turn([0,0,0])
  const navy=0x172b3f,ink=0x151f29,steel=0xb1bec0,ice=0xe4e8df,slate=0x38495a
  function joint(bone:number){
    const list=pieces[pieces.length-1],start=vertices.length/3
    if(list.length)list[list.length-1].end=start
    list.push({bone,start,end:start})
  }
  type Row=[number,number,number,number?,number?]
  function loft(rings:Row[],tone:number,n=8,basis=origin,bench=false){
    colour.setHex(tone)
    const offset=vertices.length/3
    for(let i=0;i<rings.length;i++){
      const [h,w,d,z=0,x=0]=rings[i]
      for(let j=0;j<n;j++){
        const a=j*Math.PI*2/n,v=offset+n*i+j,u=offset+n*i+(j+1)%n
        let u0=cos(a),v0=sin(a)
        if(bench){
          u0=Math.sign(u0)*Math.abs(u0)**.27
          v0=Math.sign(v0)*Math.abs(v0)**.27
        }
        vertices.push(...at(basis,x+w*u0,h,z+d*v0))
        const shade=.84+.16*i/(rings.length-1)
        colours.push(colour.r*shade,colour.g*shade,colour.b*shade)
        if(i)faces.push(v-n,v,u-n,u-n,v,u)
      }
    }
    const cap=offset+n*(rings.length-1)
    for(let j=1;j<n-1;j++)faces.push(offset,offset+j,offset+j+1,cap,cap+j+1,cap+j)
  }
  function pad(x:number,y:number,z:number,w:number,h:number,d:number,tone:number,n=8){
    loft([[-h,.33*w,.33*d],[-.45*h,.91*w,.91*d],[.35*h,w,d],[h,.4*w,.4*d]],tone,n,turn([x,y,z]))
  }
  function rod(a:V,b:V,r:number,tone:number,end=r){
    loft([[0,r,r],[1,end,end]],tone,7,link(a,b))
  }
  for(const {colour:team,style:i,helm} of styles){
    pieces.push([])
    const skin=[0xbd815e,0xe5ac83,0x996041,0xd59974][i%4]
    const hair=[0x4c3528,0x352b29,0x171a23,0xb07339][i%4]
    const coat=helm?navy:[ice,0x345269,0xe5ba46][i%3],cap=i%3===0?team:helm?ice:navy
    joint(0)
    pad(0,.01,0,.178,.101,.136,navy,10)
    loft([[-.01,.154,.117],[.145,.174,.13],[.38,.206,.14],[.476,.209,.113],[.54,.098,.084]],coat,12)
    loft([[.53,.063,.063],[.62,.055,.058]],skin)
    loft([[.128,.177,.148],[.286,.198,.165],[.427,.223,.15],[.502,.174,.112]],team,14)
    loft([[.14,.18,.152],[.175,.185,.157]],ink,14)
    loft([[.461,.208,.142],[.487,.195,.122]],ice,14)
    loft([[.492,.147,.112],[.558,.124,.109]],navy,12)
    rod([0,.146,-.152],[0,.433,-.16],.011,ink)
    pad(0,.155,-.165,.04,.024,.009,steel)
    for(const k of [-1,1]){
      rod([k*.121,.196,.123],[k*.117,.473,.11],.023,navy)
      rod([k*.119,.384,.122],[k*.118,.449,.115],.024,ice)
      pad(k*.082,.37,-.145,.044,.021,.012,ice)
    }
    joint(1)
    loft([[.011,.044,.055,-.034],[.056,.079,.077,-.02],[.119,.091,.091],
      [.184,.09,.093],[.228,.061,.066]],skin,14)
    pad(0,.139,.049,.091,.093,.067,hair,12)
    for(const k of [-1,1]){
      pad(k*.09,.104,.009,.017,.033,.021,skin)
      pad(k*.044,.129,-.088,.046,.03,.018,ink,10)
      rod([k*.067,.137,-.103],[k*.042,.143,-.107],.004,0x83b7c7)
      rod([k*.087,.141,-.074],[k*.091,.132,.012],.007,ink)
    }
    pad(0,.099,-.098,.019,.026,.021,skin)
    rod([-.02,.131,-.1],[.02,.131,-.1],.008,ink)
    if(helm&&i%4!==2)pad(0,.047,-.045,.076,.041,.058,i%3?hair:0x645448,12)
    rod([-.028,.066,-.1],[.028,.066,-.1],.005,0x763e30)
    if(i%5===3){
      loft([[.165,.099,.112],[.229,.096,.1],[.278,.05,.053]],navy,12)
      loft([[.151,.102,.109],[.181,.101,.11]],team,12)
    }else{
      loft([[.161,.098,.109],[.207,.098,.104],[.245,.067,.077],[.254,.025,.03]],cap,12)
      pad(0,.165,-.107,.096,.012,.084,cap,12)
      pad(0,.255,0,.017,.009,.017,navy)
      pad(0,.203,-.103,.025,.012,.005,team)
    }
    if(!helm&&i%2)pad(0,.083,.12,.045,.097,.057,hair)
    for(let k=0;k<2;k++){
      const bone=2+6*k
      joint(bone)
      loft([[-.14,.048,.048],[.04,.077,.082],[.54,.071,.067],[1.11,.051,.054]],coat,10)
      loft([[.45,.076,.073],[.53,.076,.073]],team)
      joint(bone+1)
      loft([[-.12,.043,.043],[.18,.062,.06],[.79,.044,.044],[1,.035,.035]],coat)
      loft([[.78,.045,.045],[.95,.041,.041]],ink)
      joint(bone+2)
      pad(0,0,-.008,.046,.045,.067,ink)
      pad(k?-.033:.033,.005,-.034,.021,.022,.04,skin)
      joint(bone+3)
      loft([[-.09,.081,.086],[.25,.099,.091],[.86,.073,.071],[1.1,.056,.055]],navy,10)
      joint(bone+4)
      loft([[-.12,.061,.068],[.27,.075,.069],[.58,.065,.059],[1,.049,.051]],slate,9)
      joint(bone+5)
      pad(0,-.004,-.055,.057,.059,.141,navy)
      pad(0,-.059,-.056,.062,.017,.143,ice)
    }
    if(helm){
      // Hinged extension (joint 14) and the same laminated tiller as the
      // player's boat (joint 15): rubber joint, two tubes, collar and foam grip.
      joint(14)
      loft([[-.004,.0118,.0118],[.076,.0118,.0118]],ink)
      loft([[.074,.01,.01],[.52,.01,.01]],0x22282c)
      loft([[.512,.0128,.0128],[.562,.0128,.0128]],steel)
      loft([[.56,.008,.008],[.672,.008,.008]],0x9aa7ab)
      loft([[.664,.0082,.0082],[.68,.016,.016],[1.004,.0155,.0155],[1.018,.004,.004]],0x2e383d)
      joint(15)
      const handle=(d:number):V=>[0,handleHeight(d),-d]
      rod([0,-.18,0],[0,.058,0],.061,steel)
      rod([0,-1.04,0],[0,0,0],.035,slate)
      for(const k of [-1,1])rod([k*.048,0,0],[k*.037,.05,-.25],.016,steel)
      const cuts=[.034,.09,.2,.32,.6,.95,1.2,tip-.02,tip-.006,tip]
      for(let i=1;i<cuts.length;i++){
        const [w,h]=tillerSection(cuts[i-1]),[u,v]=tillerSection(Math.min(cuts[i],tip-.002))
        loft([[0,1.06*w,1.06*h],[1,1.06*u,1.06*v]],0xd69e62,10,link(handle(cuts[i-1]),handle(cuts[i])))
      }
      pad(0,handleHeight(stickHinge)+tillerSection(stickHinge)[1]+.004,-stickHinge,.012,.005,.026,steel)
      joint(16)
      for(const k of [-1,1]){
        const seat=turn([k*.764,0,1.655])
        loft([[.655,.165,.903],[.751,.171,.94],[.774,.15,.914]],ice,12,seat,true)
        loft([[.774,.125,.887],[.78,.125,.887]],0xabb9b9,12,seat,true)
      }
    }
    const current=pieces[pieces.length-1]
    current[current.length-1].end=vertices.length/3
  }
  return {vertices,faces,colours,pieces}
}

function assemble(parent:T.Group,styles:Uniform[],name:string,local=true){
  const {vertices,faces,colours,pieces}=wardrobe(styles)
  const geo=new T.BufferGeometry()
  const p=new T.Float32BufferAttribute(vertices,3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',p)
  geo.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  const n=geo.getAttribute('normal') as T.BufferAttribute
  n.setUsage(T.DynamicDrawUsage)
  const rest=n.array.slice()
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.71}))
  mesh.name=name
  if(local)geo.boundingSphere=new T.Sphere(new T.Vector3(0,1,1.45),2.9)
  else mesh.frustumCulled=false
  mesh.visible=false
  parent.add(mesh)
  const bone=new T.Matrix4(),world=new T.Matrix4()
  // Modelled sailors take over as soon as they arrive. The extension, the
  // tiller and the benches (joints 14 to 16) stay in the shared batch.
  const people:(ReturnType<typeof dress>|undefined)[]=styles.map(()=>undefined)
  function sailor(index:number){
    if(!people[index]){
      const {style,colour,body:own}=styles[index],body=bodyFor(own??(style%4%3?'nemo-equipo':'gabi-equipo'))
      if(!body)return
      // Only the team bodies have panels to dye.
      const person=dress(body,own?undefined:colour)
      person.mesh.name=own?'Compañera · '+own:'Regatista'
      person.mesh.matrixAutoUpdate=false
      mesh.add(person.mesh)
      people[index]=person
      for(const part of pieces[index])if(part.bone<14)for(let i=part.start;i<part.end;i++)p.setXYZ(i,0,0,0)
    }
    return people[index]
  }
  function place(index:number,frames:Frame[],pose?:T.Matrix4){
    const person=sailor(index)
    if(person){
      person.solve(frames,styles[index].helm?[undefined,frames[14].y]:[])
      if(pose)person.mesh.matrix.copy(pose)
      person.mesh.matrixWorldNeedsUpdate=true
    }
    for(const part of pieces[index]){
      if(person&&part.bone<14)continue
      const {x,y,z,p:o}=frames[part.bone]
      bone.set(x[0],y[0],z[0],o[0],x[1],y[1],z[1],o[1],x[2],y[2],z[2],o[2],0,0,0,1)
      const m=pose?world.multiplyMatrices(pose,bone).elements:bone.elements
      // Link frames scale along Y to meet the next joint. The inverse
      // transpose keeps the fabric highlight stable as the elbow flexes.
      const inv=1/Math.max(1e-8,m[4]*m[4]+m[5]*m[5]+m[6]*m[6])
      for(let i=part.start;i<part.end;i++){
        const j=3*i,a=vertices[j],b=vertices[j+1],c=vertices[j+2]
        p.setXYZ(i,m[0]*a+m[4]*b+m[8]*c+m[12],m[1]*a+m[5]*b+m[9]*c+m[13],m[2]*a+m[6]*b+m[10]*c+m[14])
        const u=rest[j],v=rest[j+1]*inv,w=rest[j+2]
        const gain=1/Math.sqrt(Math.max(.000001,u*u+rest[j+1]*v+w*w))
        n.setXYZ(i,(m[0]*u+m[4]*v+m[8]*w)*gain,(m[1]*u+m[5]*v+m[9]*w)*gain,(m[2]*u+m[6]*v+m[10]*w)*gain)
      }
    }
  }
  function finish(){
    mesh.visible=true
    p.needsUpdate=n.needsUpdate=true
  }
  return {mesh,place,finish}
}

export function raceCrew(root:T.Group,teams:readonly {color:number}[]){
  const group=assemble(root,teams.flatMap(({color},i)=>[
    {colour:color,style:i*2,helm:true},{colour:color,style:i*2+1,helm:false}
  ]),'Tripulaciones de regata',false)
  return (i:number,pose:T.Matrix4,s:Watch,tiller:number)=>{
    group.place(2*i,helmPose({boom:s.boom,heel:s.heel,time:s.time+1.94*i},tiller).frames,pose)
    group.place(2*i+1,trimmerPose(s,2.71*i),pose)
    if(i===teams.length-1)group.finish()
  }
}

// The friends who came on the original trip take the trimmer's place in
// turn, a different one each race. They are not in the crew selector.
export const mates=['sobrina','ventas','bubba'] as const satisfies readonly BodyId[]
export type Mate=typeof mates[number]
export const mateTurn={next:Math.floor(Math.random()*mates.length)}
// One entry per place aboard. A second place takes the next friend.
const places=[{name:'Trimmer · regata',phase:1.22,pose:trimmerPose}]

// The selected skipper is already on deck. Add only her crew, lazily,
// and remove the whole silhouette from the onboard and inspection cameras.
export function playerCrew(boat:T.Group){
  const drawn=new Map<string,ReturnType<typeof assemble>>()
  let last:object|undefined,turn=-1
  return (s:Watch&Pick<State,'boat'>,visible:boolean,race?:object)=>{
    for(const sailor of drawn.values())sailor.mesh.visible=false
    if(!visible||s.boat!=='j80')return
    if(turn<0||race!==last){
      turn=mateTurn.next
      mateTurn.next=(turn+1)%mates.length
      last=race
    }
    places.forEach(({name,phase,pose},i)=>{
      const id=mates[(turn+i)%mates.length],body=bodyFor(id)
      // Her place stays empty while she is on the way.
      if(bodyPending(id))return
      const key=i+id
      let sailor=drawn.get(key)
      if(!sailor)drawn.set(key,sailor=assemble(boat,[{colour:0xe04d38,style:7,helm:false,body:id}],name))
      sailor.place(0,pose(s,phase,body&&buildOf(body.header)))
      sailor.finish()
    })
  }
}

export function trafficCrew(boat:T.Group,stripe:number){
  const pilot=assemble(boat,[{colour:stripe,style:stripe===0x923f33?1:3,helm:true}],'Timonel · tráfico')
  // The 6.90 m boat has a shorter cockpit. Move the tiller stock and the
  // whole pose together, clear of the lower backstay on a change of side.
  const shift=new T.Matrix4().makeTranslation(0,0,-.44)
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  function draw(time:number,angle:number,roll:number,sample?:Sampler){
    const tiller=sample?trafficHelm(sample(time-2.8,a),sample(time,b),sample(time+2.8,c)):0
    const state={time,boom:angle/rad,heel:-roll/rad}
    pilot.place(0,helmPose(state,tiller).frames,shift)
    pilot.finish()
  }
  draw(0,.46,0)
  return draw
}
