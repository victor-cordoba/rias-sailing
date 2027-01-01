import * as T from 'three/webgpu'
import {foamMaterial} from './sea-surface.ts'
import {Fn,If,float,positionWorld,smoothstep,texture,uniform,vec2} from 'three/tsl'
import {patin} from './cat-lines.ts'
import {flank,hullLight,writeHullOptics} from './hull-reflection.ts'
import {rail} from './sections.ts'
import {fleet,type BoatId} from './fleet.ts'
import type {State} from './sim.ts'
import {aerated,foamSheet} from './spindrift.ts'

// One static lookup per boat. The dinghy uses B for its footwell. On
// the J/80, BA instead describe the tangent and depth of the round bilge.
export function writeDeckMask(bytes:Uint8Array,id:BoatId){
  const count=bytes.length/4
  for(let i=0;i<count;i++){
    const aft=fleet[id].length*(i/(count-1)-.5),p=rail(id,aft)
    const side=id==='j80'?flank(aft):undefined
    bytes[4*i]=Math.round(p.w*127.5)
    bytes[4*i+1]=Math.round((p.y-.024)*127.5)
    bytes[4*i+2]=Math.round((side?.taper??p.well)*255)
    bytes[4*i+3]=Math.round((side?.rise??1)*255)
  }
}

// Cut only water that has risen into the deck or footwell. Removing a
// whole column down to the seabed would leave daylight under a lifted bow.
// Both the ocean and the world-fixed foam use the same inverse rigid pose.
function sealDeck(){
  const count=128,bytes=new Uint8Array(count*8)
  const plan=new T.DataTexture(bytes,count,2)
  plan.magFilter=plan.minFilter=T.LinearFilter
  const centre=uniform(new T.Vector3()),x=uniform(new T.Vector3())
  const y=uniform(new T.Vector3()),z=uniform(new T.Vector3())
  const half=uniform(0),scale=uniform(0),spacing=uniform(0)
  const footwell=uniform(0),hull=hullLight(plan,centre,x,y,z)
  function profile(id:BoatId){
    spacing.value=id==='cat16'?patin:0
    footwell.value=id==='ilca'?1:0
    writeDeckMask(bytes.subarray(0,4*count),id)
    writeHullOptics(bytes.subarray(4*count),id)
    hull.dimensions(id)
    plan.needsUpdate=true
    scale.value=(count-1)/(count*fleet[id].length)
  }
  function seal(material:T.MeshStandardNodeMaterial|T.MeshBasicNodeMaterial){
    material.opacityNode=Fn(()=>{
      const keep=float(1).toVar(),q=positionWorld.sub(centre)
      If(q.dot(q).lessThan(36),()=>{
        const u=q.dot(z),cross=q.dot(x),height=q.dot(y)
        const frame=texture(plan,vec2(u.mul(scale).add(.5),.25)).level(float(0))
        // Project the water vertically onto the rail. Extruding along the
        // rotating deck normal instead opens a strip of daylight on the
        // low side, as wide as the head of water times the tangent of heel.
        const edge=frame.g.mul(2).add(.024)
        const drop=height.sub(edge).max(0).div(y.y.max(.42))
        const beam=cross.sub(x.y.mul(drop)).abs().sub(spacing).abs()
        const deck=beam.sub(frame.r.mul(2)).max(edge.sub(.024).sub(height))
        const well=beam.sub(frame.b.mul(footwell)).max(float(.025).sub(height))
        const outside=deck.min(well).max(u.sub(z.y.mul(drop)).abs().sub(half))
        keep.assign(smoothstep(-.002,0,outside))
      })
      return keep
    })()
    if(!material.transparent)material.alphaTest=.5
  }
  function pose(boat:T.Group,length:number){
    half.value=length*.5-.006
    centre.value.copy(boat.position)
    x.value.setFromMatrixColumn(boat.matrix,0)
    y.value.setFromMatrixColumn(boat.matrix,1)
    z.value.setFromMatrixColumn(boat.matrix,2)
  }
  return {profile,seal,pose,...hull}
}

// A translucent body with broken strands of white water towards the
// leading edge. One repeating tile for both rails, in linear colour.
function laceMap(){
  const w=64,h=192,bytes=new Uint8Array(4*w*h)
  for(let i=0;i<w;i++)for(let j=0;j<h;j++){
    const u=i/(w-1),f=aerated(u,j/h),k=4*(i+j*w)
    bytes[k]=Math.round(255*Math.min(1,.068+1.37*f*f+.38*f))
    bytes[k+1]=Math.round(255*Math.min(1,.39+.82*f))
    bytes[k+2]=Math.round(255*Math.min(1,.55+.69*f))
    bytes[k+3]=Math.round(255*Math.min(1,1-.18*smooth(u,.15,.65)+.25*f))
  }
  const map=new T.DataTexture(bytes,w,h)
  map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

const cuts=64,rows=7,band=(cuts+1)*rows,first=2*band,drops=92
const smooth=T.MathUtils.smoothstep

export function makeGreenWater(boat:T.Group){
  const mask=sealDeck()
  const g=new T.BufferGeometry(),indices:number[]=[]
  const attr=(size:number)=>new T.BufferAttribute(new Float32Array((first+5*drops)*size),size).setUsage(T.DynamicDrawUsage)
  const p=attr(3),c=attr(4),uv=attr(2)
  g.setAttribute('position',p)
  g.setAttribute('color',c)
  g.setAttribute('uv',uv)
  for(let side=0;side<2;side++)for(let i=0;i<cuts;i++)for(let j=0;j<rows-1;j++){
    const k=side*band+i*rows+j
    indices.push(k,k+1,k+rows,k+1,k+rows+1,k+rows)
  }
  const seeds=Array.from({length:drops},(_,i)=>{
    // A bright core with a transparent rim. The four outer vertices
    // stretch with the velocity instead of leaving a solid triangle.
    const k=first+5*i
    indices.push(k,k+1,k+2,k,k+2,k+3,k,k+3,k+4,k,k+4,k+1)
    for(let j=0;j<5;j++){
      uv.setXY(k+j,.47,.33)
      c.setXYZW(k+j,.91,.98,1,0)
    }
    return {k,slot:1+Math.floor((i*.75487767%1)*(cuts-1)),side:i%2,phase:i*.61803399%1,
      rise:i*.312371%1,size:i*.574971%1}
  })
  g.setIndex(indices)
  const wash=new T.Mesh(foamSheet(g),foamMaterial({map:laceMap(),transparent:true,
    vertexColors:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true}))
  wash.name='Agua embarcada · regala'
  wash.visible=wash.frustumCulled=false
  boat.add(wash)
  let hull:BoatId|undefined
  let frames:ReturnType<typeof rail>[]=[]
  const pressure=new Float32Array(2*(cuts+1))
  const reach=[-.048,0,.14,.42,.7,.88,1]
  const opacity=[0,1,.95,.8,.59,.64,0]
  const tint=[.055,.075,.28,.49,.53,.83,.92]

  function update(s:State,cx:number,cz:number,surface:(x:number,z:number)=>number|undefined,enabled=true){
    if(s.boat!==hull){
      hull=s.boat
      mask.profile(hull)
      frames=Array.from({length:cuts+1},(_,i)=>rail(s.boat,fleet[s.boat].length*(i/cuts-.5)))
    }
    boat.updateMatrix()
    const length=fleet[s.boat].length
    mask.pose(boat,enabled?length:0)
    mask.speed.value=enabled?smooth(s.speed,0,4.2):-1
    wash.visible=false
    if(!enabled||s.boat==='cat16')return
    const m=boat.matrix.elements,vertical=Math.max(.42,m[5])
    const x0=m[12]-cx,z0=m[14]-cz
    // Height above a point on the heeled boat, sampled on the displaced
    // triangles. The tide is already present on both sides of this equation.
    function head(x:number,y:number,z:number){
      const h=surface(x0+m[0]*x+m[4]*y+m[8]*z,z0+m[2]*x+m[6]*y+m[10]*z)
      return h===undefined?-1:h-(m[13]+m[1]*x+m[5]*y+m[9]*z)
    }
    const power=smooth(s.speed,0,4.2),t=s.time
    let live=false
    for(let side=0;side<2;side++){
      const sign=2*side-1
      for(let i=0;i<=cuts;i++){
        const {w,y,crown}=frames[i],z=length*(i/cuts-.5),k=side*band+i*rows
        const h=head(sign*w,y,z)
        const flow=z*(hull==='ilca'?1.35:.85)-t*.97+side*.34
        // The wet margin precedes shipping water. Spray starts only after
        // overtopping. Clear dry neighbours so the mesh cannot bridge gaps.
        const damp=smooth(h,-.024,.022)*smooth(w,.045,.17)
        if(!damp){
          pressure[k/rows]=0
          for(let j=0;j<rows;j++){
            p.setXYZ(k+j,sign*w,y,z)
            c.setXYZW(k+j,0,0,0,0)
            uv.setXY(k+j,0,flow)
          }
          continue
        }
        live=true
        const depth=Math.max(0,h/vertical)
        const ripple=Math.sin(flow*6.4+.77*Math.sin(2.35*z-t*2.4))
        const broken=.76+.154*ripple+.093*Math.sin(flow*15.4-.81*z)
        const room=hull==='ilca'?.42*w:hull==='oceanis'?.3*w:.29*w
        const run=Math.min(room,.055+depth*1.85+.08*power*damp)*broken
        // Start at the actual wave above this rail and taper down onto
        // the cambered deck. World up expressed in the boat's frame is
        // the second row of its rotation, the inverse of the cut above.
        const wet=Math.max(0,h)
        const foam=smooth(h,0,.115)*(.52+.48*power)
        pressure[k/rows]=foam*damp
        for(let j=0;j<rows;j++){
          const a=reach[j],f=Math.max(0,a)
          const x=w-(j?run*a:a*damp)
          const floor=y+crown*Math.max(0,1-(x/w)**2)
          const crest=j===2?foam*(.016+.009*ripple):0
          const rise=wet*(1-f)**2+crest
          p.setXYZ(k+j,sign*x+m[1]*rise,floor+.006+m[5]*rise,z+m[9]*rise)
          const bright=tint[j]*(.43+.57*foam)
          c.setXYZW(k+j,bright,bright+.026,bright+.038,opacity[j]*damp)
          uv.setXY(k+j,.055+.88*f,flow+.09*ripple*f)
        }
      }
    }
    if(!live)return
    // The world gravity vector in boat coordinates. A deterministic phase
    // keeps drops, foam and the deck locked together during a paused replay.
    for(const a of seeds){
      const base=a.side*band+a.slot*rows+2,k=a.k
      const powerAtLip=pressure[(base-2)/rows]
      const v=.59+1.06*a.rise
      const age=(t*4.905/v+a.phase)%1,dt=age*v/4.905,fall=4.905*dt*dt
      const x=p.getX(base)+(1-2*a.side)*dt*(.28+.51*a.size)-m[1]*fall
      const y=p.getY(base)+v*dt-m[5]*fall
      const z=p.getZ(base)+dt*s.speed*(.13+.38*a.phase)-m[9]*fall
      const r=(.003+.007*a.size)*(.6+.4*power),stretch=(v-9.81*dt)*r*1.7
      p.setXYZ(k,x,y,z)
      p.setXYZ(k+1,x-r,y,z)
      p.setXYZ(k+2,x,y+stretch,z+r)
      p.setXYZ(k+3,x+r,y,z)
      p.setXYZ(k+4,x,y-stretch,z-r)
      const alpha=powerAtLip*Math.min(1,age*8,4*(1-age))
      c.setW(k,alpha)
    }
    p.needsUpdate=c.needsUpdate=uv.needsUpdate=true
    wash.visible=true
  }
  return {seal:mask.seal,reflection:mask.reflection,update}
}
