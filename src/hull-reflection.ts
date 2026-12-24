import * as T from 'three/webgpu'
import {Fn,If,float,mix,normalView,positionViewDirection,positionWorld,reflectVector,
  smoothstep,texture,uniform,vec2,vec3,vec4} from 'three/tsl'
import {foamLight} from './daylight.ts'
import {station,unraked} from './lines-plan.ts'
import {fleet,type BoatId} from './fleet.ts'
import {contactSection} from './sections.ts'
import {catFrame,patin,keelAt,catFlank} from './cat-lines.ts'

// The J/80 has no dinghy footwell. Use the spare BA channels in its deck
// mask for d(half beam)/dz and the rise from the keel to the chine.
export function flank(z:number){
  const lo=Math.max(-4,z-.05),hi=Math.min(4,z+.05)
  const slope=(station(hi).beam-station(lo).beam)/(hi-lo)
  return {taper:(1+slope)*.5,rise:(.06-station(unraked(z)).bottom)*2}
}

// The second scan line stores half-width at the chine, its height,
// the derivative along the boat and the distance down to the keel.
// On a catamaran use the actual asymmetric skin all the way to the lip.
export function writeHullOptics(out:Uint8Array,id:BoatId){
  const n=out.length/4,half=fleet[id].length/2
  function frame(z:number){
    if(id!=='cat16')return contactSection(id,z)
    const {w,edge,bottom}=catFrame(z)
    return {width:w,chine:edge,bottom}
  }
  for(let i=0;i<n;i++){
    const z=half*(2*i/(n-1)-1),lo=Math.max(-half,z-.05),hi=Math.min(half,z+.05)
    const {width,chine,bottom}=frame(z)
    const slope=(frame(hi).width-frame(lo).width)/(hi-lo)
    out[4*i]=Math.round(width*127.5)
    out[4*i+1]=Math.round(chine*510)
    out[4*i+2]=Math.round((slope+1)*127.5)
    out[4*i+3]=Math.round((chine-bottom)*340)
  }
}

const axis=()=>uniform(new T.Vector3())
type Axis=ReturnType<typeof axis>

// Read the deck mask with the same rigid inverse as the water cutout.
// Everything is measured from the actual displaced fragment. A high side
// therefore exposes the dark bilge and the low side loses its freeboard.
export function hullLight(plan:T.DataTexture,centre:Axis,x:Axis,y:Axis,z:Axis){
  const speed=uniform(-1)
  const scale=uniform(0),half=uniform(0),spacing=uniform(0)
  const size=uniform(new T.Vector3())
  function dimensions(id:BoatId){
    const length=fleet[id].length
    scale.value=(plan.image.width-1)/(plan.image.width*length)
    half.value=length/2
    spacing.value=id==='cat16'?patin:0
    // Conversion from the deck mask to the moulded beam, the first
    // shoulder above the chine, and the width of the wash.
    if(id==='cat16')size.value.set(2/.974,1,.58)
    else if(id==='ilca')size.value.set(2/.979,.98,.68)
    else if(id==='oceanis')size.value.set(2/.981,.49,1.17)
    else size.value.set(2/.985,.56,1)
  }
  function reflection(cinematic:boolean){
    const solar=uniform(new T.Vector4())
    const light=Fn(()=>{
      const gain=vec3(0).toVar(),through=float(1).toVar()
      const p=positionWorld.sub(centre)
      If(speed.greaterThanEqual(0).and(solar.w.greaterThan(0)).and(p.dot(p).lessThan(36)),()=>{
        const lateral=p.dot(x),height=p.dot(y),aft=p.dot(z)
        const u=aft.mul(scale).add(.5)
        const frame=texture(plan,vec2(u,.25)).level(float(0))
        const skin=texture(plan,vec2(u,.75)).level(float(0))
        const beam=frame.r.mul(size.x),sheer=frame.g.mul(2).add(.024)
        const chine=skin.r.mul(2),high=height.sub(skin.g.mul(.5))
        const taper=skin.b.mul(2).sub(1),rise=skin.a.mul(.75).max(.015)
        const depth=high.min(0).div(rise)
        const section=depth.mul(depth).oneMinus().max(0)
        const flare=beam.mul(.968).sub(chine).div(sheer.mul(size.y).sub(skin.g.mul(.5)).max(.035)).max(0)
        const width=chine.mul(section.sqrt()).add(flare.mul(high.max(0)).min(beam.sub(chine))).toVar()
        const across=lateral.abs().toVar(),side=lateral.sign().toVar()
        const outer=float(1).toVar(),shoulder=chine.toVar()
        If(spacing.greaterThan(0),()=>{
          // Work about each keel, not the midpoint between the two hulls.
          // Invert catSkin on the appropriate flank of each float.
          const local=lateral.abs().sub(spacing).sub(chine.mul(keelAt))
          const outward=local.greaterThanEqual(0)
          outer.assign(outward.select(float(1),float(0)))
          across.assign(local.abs())
          side.assign(lateral.sign().mul(local.sign()))
          shoulder.assign(chine.mul(outward.select(float(1-keelAt),float(1+keelAt))))
          const vee=depth.abs().pow(outward.select(float(catFlank[1][1]),float(catFlank[0][1]))).oneMinus().max(0)
          width.assign(shoulder.mul(vee.pow(outward.select(float(1/catFlank[1][0]),float(1/catFlank[0][0])))))
        })
        const gap=across.sub(width).max(0).div(size.z)
        const run=aft.div(half)
        const length=smoothstep(.925,1,run.abs()).oneMinus().mul(smoothstep(.015,.115,beam))
        const wet=length.mul(smoothstep(-.024,.071,high.add(rise))).mul(smoothstep(0,.062,sheer.sub(height)))
        // The hull hides the sky at the seam. A little farther out, air
        // entrained under the bow wash scatters light through green water.
        const seam=smoothstep(0,.24,gap).oneMinus().mul(wet)
        through.assign(seam.mul(.46).oneMinus())
        const wash=smoothstep(.01,.22,gap).mul(smoothstep(.22,.94,gap).oneMinus())
          .mul(wet).mul(speed).mul(smoothstep(-.95,-.625,run))
          .mul(smoothstep(.06,.99,run).mul(.44).oneMinus())
        gain.assign(vec3(.004,.047,.044).mul(wash).mul(foamLight).mul(reflectVector.y.max(0).add(.35)))
        if(cinematic)return // The mirrored camera already sees the boat.

        // Intersect the reflected ray with the tangent of the flared,
        // tapering topside. Reject misses past the ends or above the rail.
        const ray=reflectVector
        const inward=ray.dot(x).mul(side).negate().add(ray.dot(y).mul(flare)).add(ray.dot(z).mul(taper))
        const offset=across.sub(shoulder).sub(high.mul(flare))
        const distance=offset.max(0).div(inward.max(.035))
        const hit=height.add(distance.mul(ray.dot(y)))
        const end=aft.add(distance.mul(ray.dot(z)))
        const rail=sheer.sub(hit)
        const visible=length.mul(smoothstep(.01,.15,inward)).mul(smoothstep(.005,.08,ray.y))
          .mul(smoothstep(-.09,0,offset)).mul(smoothstep(2.2,3.7,distance).oneMinus())
          .mul(smoothstep(.91,1,end.abs().div(half)).oneMinus()).mul(smoothstep(-.035,.035,rail))
          .mul(smoothstep(-.19,.02,hit))
        // Exposed freeboard differs sharply between models. Small craft
        // have an ivory bottom. The cruiser has two dark hull windows.
        const stripe=smoothstep(.026,.055,rail).mul(smoothstep(.092,.126,rail).oneMinus())
        const ivory=smoothstep(.06,.115,hit).mul(stripe.oneMinus()).toVar()
        const dark=vec3(.019,.048,.069).toVar()
        If(half.lessThan(3),()=>{
          ivory.assign(float(1))
          If(spacing.greaterThan(0),()=>{
            const band=smoothstep(.03,.06,rail).mul(smoothstep(.2,.26,rail).oneMinus())
            ivory.subAssign(band.mul(outer).mul(smoothstep(.01,.18,end)).mul(smoothstep(2.25,2.38,end).oneMinus()))
            dark.assign(mix(vec3(.026,.29,.34),dark,smoothstep(.62,.72,end)))
          })
        }).ElseIf(half.greaterThan(4.5),()=>{
          const ports=smoothstep(.095,.14,hit.sub(.686).abs()).oneMinus()
            .mul(smoothstep(.36,.446,end.add(2.775).abs()).oneMinus()
              .add(smoothstep(.524,.61,end.add(.535).abs()).oneMinus()))
          const cove=smoothstep(.006,.027,rail.sub(.15).abs()).oneMinus()
          ivory.assign(smoothstep(.125,.164,hit).mul(ports.oneMinus()).mul(cove.oneMinus()))
          dark.assign(mix(dark,vec3(.28,.025,.024),cove))
        })
        const incidence=solar.xyz.dot(x).mul(side).sub(solar.xyz.dot(y).mul(flare))
          .sub(solar.xyz.dot(z).mul(taper)).clamp(0,1)
        const paint=mix(dark,vec3(.43,.47,.49),ivory)
          .mul(foamLight).mul(incidence.mul(solar.w).mul(1.5).add(.82))
        const facing=normalView.dot(positionViewDirection).abs().min(1).oneMinus()
        const fresnel=facing.pow(5).mul(.979).add(.021)
        const spread=facing.pow(3).mul(.109).mul(fresnel.oneMinus())
        const amount=visible.mul(fresnel.add(spread))
        through.mulAssign(amount.oneMinus())
        gain.addAssign(paint.mul(amount))
      })
      return vec4(gain,through)
    })()
    function update(sun:T.Vector3,contrast:number,enabled:boolean){
      solar.value.set(sun.x,sun.y,sun.z,enabled?contrast:0)
    }
    return {light,update}
  }
  return {reflection,speed,dimensions}
}
