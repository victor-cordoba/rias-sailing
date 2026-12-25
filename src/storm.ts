import * as T from 'three/webgpu'

/** A lightning strike at a moment of the game clock. One falls in most
    slots of nine seconds, never at the same point of the slot, and flickers
    twice before it fades. `bearing` is the compass bearing from the eye and
    `distance` is in metres: the thunder takes three seconds per kilometre.
    Without `bolt` the discharge stays inside the cloud and only lights it. */
export type Strike={n:number,age:number,level:number,bearing:number,distance:number,bolt:boolean}
export const slot=9
/** Speed of sound in the air, in metres per second. */
export const sound=343
const nearest=500,span=5000
function chance(n:number,k:number){
  const v=Math.sin(n*127.1+k*311.7)*43758.5453
  return v-Math.floor(v)
}
export function strike(time:number):Strike|undefined{
  const n=Math.floor(time/slot)
  if(chance(n,0)<.28)return
  const age=time-n*slot-(.6+chance(n,1)*(slot-2.2))
  if(age<0)return
  const again=.11+chance(n,2)*.12
  const first=Math.exp(-age*16),second=age<again?0:(.55+chance(n,3)*.45)*Math.exp(-(age-again)*9)
  const bolt=chance(n,4)>.3,distance=nearest+span*chance(n,5)**1.3
  // A far strike lights the sea less, and one that stays in the cloud less still.
  const reach=(.55+.45*(1-(distance-nearest)/span))*(bolt?1:.7)
  const level=Math.max(first,second)*reach
  return {n,age,level:level<.02?0:Math.min(1,level),bearing:chance(n,6)*360,distance,bolt}
}
/** Brightness of the sky from lightning, 0 to 1. */
export const lightning=(time:number)=>strike(time)?.level??0

/** How hard the squall blows, 0 to 1. It comes in bursts of some twenty
    seconds with calmer spells between them. */
export function squall(time:number){
  const v=.6*Math.sin(time*2*Math.PI/41+1.3)+.4*Math.sin(time*2*Math.PI/17+.4)
  const t=Math.min(1,Math.max(0,(v+.2)/.9))
  return t*t*(3-2*t)
}
/** Wind of the squall for the wind that was chosen: up to two fifths more. */
export const gusting=(knots:number,time:number)=>knots*(1+.4*squall(time))

/** Where a raindrop of the pattern is, measured from the eye. The pattern
    repeats every `size` metres and stays anchored to the world: turning or
    moving the camera never drags the rain along. */
export function wrapped(seed:number,drift:number,eye:number,size:number){
  const v=(seed*size+drift-eye)%size
  return (v<0?v+size:v)-size/2
}

/** The path of a bolt in its own plane: `u` sideways and `y` up, both as a
    share of its height, from the cloud (y = 1) to the sea (y = 0). Each
    piece carries its brightness: the forks are fainter than the channel. */
export function forks(n:number){
  let seed=(n*2654435761+97)>>>0
  const random=()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
  const pieces:{u0:number,y0:number,u1:number,y1:number,glow:number}[]=[]
  const steps=26
  let u=(random()-.5)*.2,lean=(random()-.5)*.05
  for(let i=0;i<steps;i++){
    const y=1-i/steps,kink=random()<.2?2.6:1
    const next=u+lean+(random()-.5)*.075*kink
    pieces.push({u0:u,y0:y,u1:next,y1:y-1/steps,glow:1})
    // A fork leaves the channel downwards and dies before the sea.
    if(i>2&&i<steps-5&&random()<.24&&pieces.length<70){
      const side=random()<.5?-1:1,length=4+Math.floor(random()*6)
      let a=next,b=y-1/steps
      for(let k=0;k<length;k++){
        const c=a+side*(.012+random()*.05),d=b-(.012+random()*.03)
        if(d<.03)break
        pieces.push({u0:a,y0:b,u1:c,y1:d,glow:.5*(1-k/length)})
        a=c;b=d
      }
    }
    u=next
  }
  return pieces
}

// The bolt is one mesh of ribbons that face the eye: a thin white core and
// a wide faint halo. It is rebuilt once per strike and costs one draw.
const most=70
export function bolts(scene:T.Scene){
  const spots=new T.Float32BufferAttribute(new Float32Array(most*18*3),3)
  const tones=new T.Float32BufferAttribute(new Float32Array(most*18*3),3)
  spots.setUsage(T.DynamicDrawUsage);tones.setUsage(T.DynamicDrawUsage)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',spots)
  geometry.setAttribute('color',tones)
  const material=new T.MeshBasicMaterial({vertexColors:true,fog:false,transparent:true,depthWrite:false,
    side:T.DoubleSide,blending:T.AdditiveBlending})
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Rayo'
  mesh.frustumCulled=false
  mesh.renderOrder=-8
  mesh.visible=false
  scene.add(mesh)
  const towards=new T.Vector3()
  let drawn=-1
  function build(hit:Strike,eye:T.Vector3){
    const a=hit.bearing*Math.PI/180,east=Math.sin(a),north=-Math.cos(a)
    const d=hit.distance,height=Math.min(1700,280+d*.36),core=d*.0011
    const p=spots.array as Float32Array,c=tones.array as Float32Array
    let k=0
    const put=(u:number,y:number,tone:number)=>{
      // `u` runs across the line of sight.
      p[k]=eye.x+east*d-north*u;p[k+1]=y;p[k+2]=eye.z+north*d+east*u
      c[k]=tone*.8;c[k+1]=tone*.88;c[k+2]=tone
      k+=3
    }
    for(const {u0,y0,u1,y1,glow} of forks(hit.n)){
      const ax=u0*height,ay=y0*height,bx=u1*height,by=y1*height
      const length=Math.hypot(bx-ax,by-ay)||1,nx=(by-ay)/length,ny=-(bx-ax)/length
      // The channel thins into the cloud at the top.
      const bright=glow*Math.min(1,(1-y0)*9+.25)
      for(const [from,to,inner,outer] of [[-1,1,9,9],[1,7,1.1,0],[-1,-7,1.1,0]]){
        const w0=core*from*glow,w1=core*to*glow,i=inner*bright,o=outer*bright
        put(ax+nx*w0,ay+ny*w0,i);put(bx+nx*w0,by+ny*w0,i);put(bx+nx*w1,by+ny*w1,o)
        put(ax+nx*w0,ay+ny*w0,i);put(bx+nx*w1,by+ny*w1,o);put(ax+nx*w1,ay+ny*w1,o)
      }
    }
    geometry.setDrawRange(0,k/3)
    spots.needsUpdate=tones.needsUpdate=true
    towards.set(east*d,height*.6,north*d).normalize()
  }
  /** Draws the strike of this moment, if any, and returns where its light
      comes from. */
  function update(on:boolean,camera:T.Camera,hit:Strike|undefined){
    const lit=on&&hit&&hit.bolt&&hit.level>0
    mesh.visible=!!lit
    if(!lit)return
    if(hit.n!==drawn){build(hit,camera.position);drawn=hit.n}
    // Rain hides the far ones, though never as much as it hides the land.
    material.color.setScalar(hit.level*Math.exp(-((hit.distance*.00021)**2)))
    return towards
  }
  return {update}
}

// Streaks of rain around the camera: thin lines that fall with the wind.
// Nothing beyond a few metres is drawn. The distance is left to the fog.
const drops=7000,width=40,height=18,fall=9.5,exposure=.07
// Where the drops land: a jet that jumps and a ring that opens, for a
// quarter of a second each, on the water around the eye.
const hits=2400,field=52,life=.24
export function rain(scene:T.Scene){
  const seeds=new Float32Array(drops*3)
  let seed=7193
  for(let i=0;i<seeds.length;i++){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    seeds[i]=seed/4294967296
  }
  const spots=new T.Float32BufferAttribute(new Float32Array(drops*6),3)
  spots.setUsage(T.DynamicDrawUsage)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',spots)
  const lines=new T.LineSegments(geometry,new T.LineBasicMaterial({color:0xa9b6bf,transparent:true,opacity:.1,depthWrite:false,fog:false}))
  lines.name='Lluvia'
  lines.frustumCulled=false
  lines.renderOrder=5
  lines.visible=false
  const marks=new T.Float32BufferAttribute(new Float32Array(hits*18),3)
  const fades=new T.Float32BufferAttribute(new Float32Array(hits*18),3)
  marks.setUsage(T.DynamicDrawUsage);fades.setUsage(T.DynamicDrawUsage)
  const pocked=new T.BufferGeometry()
  pocked.setAttribute('position',marks)
  pocked.setAttribute('color',fades)
  const splashes=new T.LineSegments(pocked,new T.LineBasicMaterial({color:0xc4d0d6,vertexColors:true,transparent:true,opacity:.34,
    depthWrite:false,blending:T.AdditiveBlending}))
  splashes.name='Gotas en el agua'
  splashes.frustumCulled=false
  splashes.renderOrder=4
  splashes.visible=false
  const turn=new Int32Array(hits).fill(-1),where=new Float32Array(hits*3)
  scene.add(lines,splashes)
  /** `from` is the compass bearing the wind comes from; `knots`, its force.
      `amount` goes from 0 to 1 with the squall, and `surface` gives the
      height of the water at a point. */
  function update(on:boolean,camera:T.Camera,time:number,from:number,knots:number,amount=1,surface?:(x:number,z:number)=>number){
    lines.visible=on
    splashes.visible=on&&!!surface
    if(!on)return
    // Rain falls at its own speed and is carried at half the wind's.
    const speed=knots*.514*.5,a=from*Math.PI/180
    const vx=-Math.sin(a)*speed,vz=Math.cos(a)*speed
    const eye=camera.position,p=spots.array as Float32Array
    const falling=Math.round(drops*(.5+.5*amount))
    for(let i=0;i<falling;i++){
      const k=i*3,j=i*6
      const x=eye.x+wrapped(seeds[k],vx*time,eye.x,width)
      const y=eye.y+wrapped(seeds[k+1],-fall*time,eye.y,height)
      const z=eye.z+wrapped(seeds[k+2],vz*time,eye.z,width)
      p[j]=x;p[j+1]=y;p[j+2]=z
      p[j+3]=x-vx*exposure;p[j+4]=y+fall*exposure;p[j+5]=z-vz*exposure
    }
    geometry.setDrawRange(0,falling*2)
    spots.needsUpdate=true
    if(!surface)return
    const m=marks.array as Float32Array,f=fades.array as Float32Array
    const landing=Math.round(hits*(.45+.55*amount))
    for(let i=0;i<landing;i++){
      const clock=time/life+seeds[i*3],n=Math.floor(clock),age=clock-n,k=i*3,j=i*18
      if(n!==turn[i]){
        turn[i]=n
        const x=eye.x+wrapped(chance(n,i),0,eye.x,field),z=eye.z+wrapped(chance(n,i+.5),0,eye.z,field)
        where[k]=x;where[k+1]=surface(x,z);where[k+2]=z
      }
      const x=where[k],y=where[k+1]+.015,z=where[k+2]
      const jet=.075*Math.sin(Math.PI*Math.min(1,age*1.6)),ring=.012+.03*age,tone=1-age
      m[j]=x;m[j+1]=y;m[j+2]=z;m[j+3]=x;m[j+4]=y+jet;m[j+5]=z
      m[j+6]=x-ring;m[j+7]=y;m[j+8]=z;m[j+9]=x+ring;m[j+10]=y;m[j+11]=z
      m[j+12]=x;m[j+13]=y;m[j+14]=z-ring;m[j+15]=x;m[j+16]=y;m[j+17]=z+ring
      f.fill(tone,j,j+18)
    }
    pocked.setDrawRange(0,landing*6)
    marks.needsUpdate=fades.needsUpdate=true
  }
  return {update}
}
