import * as T from 'three/webgpu'
import {attribute,cameraPosition,positionWorld,smoothstep,texture,vec4} from 'three/tsl'
import {bowBurst} from './bow-burst.ts'
import type {Impact} from './seaway.ts'
import {bubbles} from './bubbles.ts'
import {foamLight} from './daylight.ts'
import {seaOrder} from './dry-well.ts'
import {patin} from './cat-lines.ts'
import {fleet,type BoatId} from './fleet.ts'
import {foamSheet} from './spindrift.ts'
import {contactSection,rail,waterline} from './sections.ts'
import {rad,type State} from './sim.ts'

// Water against the hull. The grid of the sea is half a metre wide and used
// to cut the planking like a sheet of glass. This narrow ring of the very
// same water follows the planking: it climbs where the hull sinks, slides
// back late, and never at the same height in two places.
const side=30,aft=23,loop=2*side+aft,rows=6
// Metres out of the planking, and share of the climb left there. The first
// row is buried in the hull, so that the planking itself draws the line.
const out=[-.2,0,.07,.18,.38,.72],left=[1,1,.7,.36,.12,0]
type Section=ReturnType<typeof contactSection>&{rim:ReturnType<typeof rail>}
type Water=(x:number,z:number)=>number

// Bubbles fixed to the water, in three sizes. The strength eats the pattern
// from its holes outwards: dense where it boils, a net where it thins out.
function lace(){
  const mat=new T.MeshBasicNodeMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true} as T.MeshBasicNodeMaterialParameters)
  const tone=attribute('veil','vec4'),at=positionWorld.xz.add(positionWorld.y.mul(.8))
  const near=positionWorld.sub(cameraPosition).length()
  const small=texture(bubbles(),at.div(.74)).r,mid=texture(bubbles(),at.yx.div(1.9)).r,broad=texture(bubbles(),at.div(5.3)).g
  const net=small.mul(smoothstep(9,40,near).mul(-.3).add(.5)).add(mid.mul(.62)).add(broad.sub(.5).mul(.36))
  const edge=tone.a.mul(1.18).oneMinus()
  // No cut rim: the net thins out, and a veil of fine bubbles lies under it.
  const strands=smoothstep(edge,edge.add(.72),net)
  const cover=strands.mul(.84).add(tone.a.mul(.5).mul(strands.oneMinus())).mul(smoothstep(0,.12,tone.a))
  mat.colorNode=vec4(tone.rgb.mul(foamLight).mul(net.mul(.5).add(.5).min(1)),cover.mul(.95))
  return mat
}

export function hullLap(parent:T.Object3D,seal?:(material:T.MeshBasicNodeMaterial)=>void){
  const count=2*loop*rows,geometry=new T.BufferGeometry(),froth=new T.BufferGeometry()
  const buffer=(size:number)=>new T.BufferAttribute(new Float32Array(count*size),size).setUsage(T.DynamicDrawUsage)
  const pos=buffer(3),normal=buffer(3),tone=buffer(3),film=buffer(3),veil=buffer(4)
  ;(tone.array as Float32Array).fill(1)
  const faces:number[]=[]
  for(let hull=0;hull<2;hull++)for(let i=0;i<loop-1;i++)for(let j=0;j<rows-1;j++){
    const k=hull*loop*rows+i*rows+j
    faces.push(k,k+rows,k+1,k+1,k+rows,k+rows+1)
  }
  const half=faces.length/2
  geometry.setIndex(faces);froth.setIndex(faces)
  geometry.setAttribute('position',pos)
  geometry.setAttribute('normal',normal)
  geometry.setAttribute('color',tone)
  froth.setAttribute('position',film)
  froth.setAttribute('veil',veil)
  foamSheet(froth)
  const sea=new T.Mesh<T.BufferGeometry,T.Material>(geometry)
  const paint=lace()
  seal?.(paint)
  const foam=new T.Mesh(froth,paint)
  sea.name='Agua contra el casco';foam.name='Espuma contra el casco'
  sea.frustumCulled=foam.frustumCulled=false
  sea.receiveShadow=true
  // Like the main surface, wait for the invisible cockpit cover.
  sea.renderOrder=seaOrder
  sea.visible=false
  sea.add(foam)
  parent.add(sea)
  const bursts=[0,1].map(()=>bowBurst(parent,false,true))

  let boat:BoatId|undefined,sections:Section[]=[],last=-1
  const origin=new T.Vector3(),attitude=new T.Quaternion(),axes=new T.Matrix4()
  let datum=NaN
  const climb=new Float32Array(2*loop),sunk=new Float32Array(2*loop),next=new Float32Array(loop)
  // Reused on every frame: contact point, outward direction, height, lift.
  const px=new Float32Array(loop),pz=new Float32Array(loop),nx=new Float32Array(loop),nz=new Float32Array(loop)
  const lift=new Float32Array(loop),dry=new Float32Array(loop),ground=new Float32Array(loop),white=new Float32Array(loop)

  function clear(){
    if(sea.visible)for(const burst of bursts)burst([],0,1,0,()=>0,()=>0)
    sea.visible=false;last=-1
  }
  // packet: strength of the foam born at the stem that passes a station.
  function draw(s:State,cx:number,cz:number,surface:(x:number,z:number)=>number|undefined,level:number,
    pose:T.Object3D,material:T.Material,packet:(ahead:number)=>number,sterns:readonly Impact[]=[]){
    if(s.capsize||s.grounded)return clear()
    const length=fleet[s.boat].length,scale=length/8,cat=s.boat==='cat16'
    if(boat!==s.boat){
      boat=s.boat;last=-1
      const end=cat?.44:.497
      sections=Array.from({length:side},(_,i)=>{
        const z=length*(-.488+(end+.488)*i/(side-1))
        return {...contactSection(s.boat,z),rim:rail(s.boat,z)}
      })
    }
    const dt=last<0?0:s.time-last,fresh=last<0||dt<0||dt>1
    // The tide slider moves the water and the boat even while paused.
    if(dt===0&&!fresh&&sea.visible&&sea.material===material&&datum===level&&
      origin.equals(pose.position)&&attitude.equals(pose.quaternion)&&sea.position.x===cx&&sea.position.z===cz)return
    datum=level
    origin.copy(pose.position)
    attitude.copy(pose.quaternion)
    const m=axes.makeRotationFromQuaternion(attitude).elements
    if(fresh){climb.fill(0)}
    last=s.time
    sea.visible=true
    sea.material=material
    sea.position.set(cx,0,cz)
    const h=s.heading*rad,ry=pose.rotation.y,dx=-Math.sin(ry),dz=-Math.cos(ry)
    const pitch=Math.sin(pose.rotation.x),lean=-Math.sin(pose.rotation.z),angle=pose.rotation.z
    const way=Math.min(1,s.speed/3.2),t=s.time
    const water:Water=(x,z)=>surface(x-cx,z-cz)??level
    geometry.setDrawRange(0,cat?2*half:half)
    froth.setDrawRange(0,cat?2*half:half)
    for(let hull=0;hull<(cat?2:1);hull++){
      const shift=cat?(hull?patin:-patin):0
      const ox=pose.position.x-shift*Math.cos(angle)*dz,oz=pose.position.z+shift*Math.cos(angle)*dx
      const oy=pose.position.y+shift*Math.sin(angle)
      const wide=cat?.55:scale
      const width=(q:Section,sign:number)=>{
        const along=-q.z,x=ox+along*dx-sign*q.width*dz,z=oz+along*dz+sign*q.width*dx
        return waterline(q,water(x,z)-oy-along*pitch,sign*lean)
      }
      const tail=sections[side-1],port=width(tail,-1),starboard=width(tail,1)
      bursts[hull](sterns,t,wide,shift*Math.cos(angle),water,(_,sign)=>sign<0?port:starboard)
      for(let i=0;i<loop;i++){
        // Down the port side, across the transom, and up to the bow again.
        const onPort=i<side,onStern=!onPort&&i<side+aft
        const q=onPort?sections[i]:onStern?tail:sections[loop-1-i]
        const along=-q.z,f=onStern?(i-side+1)/(aft+1):0
        const w=onPort?-width(q,-1):onStern?-port+f*(port+starboard):width(q,1)
        // The corners of the transom look outwards between its two faces.
        const edge=onStern?Math.abs(2*f-1)**4*.8:0
        const a=onStern?1:.12,b=onStern?(2*f-1)*edge:onPort?-1:1,d=Math.hypot(a,b)
        const back=onStern||(!cat&&along<-.49*length)?-a/d:along>.42*length?.5:0
        nx[i]=back*dx-b/d*dz;nz[i]=back*dz+b/d*dx
        px[i]=ox+along*dx-w*dz;pz[i]=oz+along*dz+w*dx
        const y=water(px[i],pz[i]);ground[i]=y
        const deep=y-oy-along*pitch+w*lean,k=hull*loop+i
        // Dry planking has no water to climb on. Once a breaker crosses
        // the rim the film on deck takes over, not a second raised shelf
        // of water. Sample the same point on the moving shell as that film.
        let exposed=1
        if(!onStern&&!cat){
          const x=(onPort?-1:1)*q.rim.w,y=q.rim.y,z=q.z
          const height=origin.y+m[1]*x+m[5]*y+m[9]*z
          const level=water(origin.x+m[0]*x+m[4]*y+m[8]*z,origin.z+m[2]*x+m[6]*y+m[10]*z)
          exposed=1-T.MathUtils.smoothstep(level-height,-.054,.022)
        }
        const wet=onStern?T.MathUtils.smoothstep(deep-Math.max(-.2,tail.bottom),-.03,.1)*Math.min(1,(port+starboard)*3):
          T.MathUtils.smoothstep(Math.abs(w),.01,.1*wide)*exposed
        dry[i]=1-wet
        // World-fixed ripples: the hull runs through them, so they travel
        // aft along the planking and change shape on the way.
        const u=px[i]/wide,v=pz[i]/wide
        const long=Math.sin(1.9*u+1.3*v-1.7*t)+.8*Math.sin(-1.1*u+2.6*v+1.1*t+1.7)
        const fine=(Math.sin(3.7*u-2.9*v-2.3*t+1.6*long)+.7*Math.sin(3.1*u+4.6*v+1.9*t-1.9*long))*(.6+.4*Math.sin(.7*u-.9*v+.8*t))
        const curl=onStern?.55*Math.sin(8.3*u+6.1*v-3.7*t+1.3*long)+.45*Math.sin(-6.7*u+9.9*v+4.3*t+2*fine):0
        const rough=.5+.28*long+.14*fine+.16*curl
        const rate=fresh||!dt?0:(deep-sunk[k])/dt
        sunk[k]=deep
        // Sinking planking pushes water up. It falls back by its own weight.
        const push=Math.max(0,Math.min(2.2,rate))*(.35+1.1*Math.max(0,rough))*(onStern?1.25:1)
        climb[k]+=(1.35*push-climb[k]*(rate<0?3.1:1.9))*Math.min(.1,dt||0)
        climb[k]=Math.max(0,Math.min(.42*wide,climb[k]))
        const chop=Math.min(1.4,.35+.65*s.chop)
        const still=wide*(.018+.03*chop*(.35+.65*way)*Math.max(0,.75+.62*long*.5+.3*fine))
        const stem=onStern?0:way*way*.085*wide*Math.exp(-(.46*length-along)/(.11*length))
        const run=onStern?0:packet(along)
        lift[i]=wet*(still+stem+climb[k]*(.68+.26*fine+.2*curl)+.035*wide*way*Math.max(0,run-.7))
        // White where it is thrown up, where it falls back and at the stern.
        const breaking=climb[k]/wide*4.6+Math.max(0,rate)*.24
        white[i]=wet*Math.min(1,way*(onStern?.3+.24*rough:.13+.3*Math.min(1.5,run)*(1-.45*(.5-along/length)))+
          breaking*(.45+.75*Math.max(0,rough)))
      }
      // Water has no steps: every point leans on its neighbours.
      for(let i=0;i<loop;i++)next[i]=.25*(climb[hull*loop+Math.max(0,i-1)]+climb[hull*loop+Math.min(loop-1,i+1)])+.5*climb[hull*loop+i]
      const blend=Math.min(1,(dt||0)*7)
      for(let i=0;i<loop;i++)climb[hull*loop+i]+=blend*(next[i]-climb[hull*loop+i])
      for(let i=0;i<loop;i++){
        const a=Math.max(0,i-1),b=Math.min(loop-1,i+1)
        const ux=px[b]-px[a],uz=pz[b]-pz[a],run=Math.hypot(ux,uz)||1
        const top=.25*lift[a]+.5*lift[i]+.25*lift[b],swing=T.MathUtils.clamp((lift[b]-lift[a])/Math.max(.12,run),-.7,.7)
        // The higher it climbs, the further out it takes the water.
        const stern=i>=side&&i<side+aft
        const spread=wide*(stern?1.25:.8)*(1+2.4*Math.min(.3,top/wide))
        for(let j=0;j<rows;j++){
          const k=(hull*loop+i)*rows+j,r=out[j]*spread
          const x=px[i]+nx[i]*r,z=pz[i]+nz[i]*r
          const base=j<2?ground[i]:water(x,z)
          const y=base+top*left[j]+(j===rows-1?-.02:.004)-.03*dry[i]
          pos.setXYZ(k,x-cx,y,z-cz)
          const fall=j===0?0:T.MathUtils.clamp(top*(left[j-1]-left[Math.min(rows-1,j+1)])/((out[Math.min(rows-1,j+1)]-out[j-1])*spread),0,.8)
          normal.setXYZ(k,nx[i]*fall-ux/run*swing*left[j],1,nz[i]*fall-uz/run*swing*left[j])
          film.setXYZ(k,x-cx+nx[i]*.006,y+.012,z-cz+nz[i]*.006)
          // Lumps and holes, so that the foam is torn by the water and not
          // by the edge of the ring.
          const u=(px[i]*dx+pz[i]*dz)/wide,v=(nx[i]*(x-px[i])+nz[i]*(z-pz[i])+(px[i]*dz-pz[i]*dx))/wide
          const lump=.72+.34*Math.sin(4.7*u+3.1*v-2.6*t+1.4*Math.sin(3.3*v-1.7*t))+.24*Math.sin(9.1*v-5.2*u+3.3*t)
          const share=(stern?[.9,.8,.74,.62,.46,0]:[.9,.8,.66,.46,.2,0])[j]
          veil.setXYZW(k,.86,.94,.95,Math.max(0,Math.min(.8,white[i]*share*Math.max(.12,lump))))
        }
      }
    }
    pos.needsUpdate=normal.needsUpdate=film.needsUpdate=veil.needsUpdate=true
  }
  return {draw,clear}
}
