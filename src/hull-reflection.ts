import * as T from 'three/webgpu'
import {Fn,If,float,mix,normalView,positionViewDirection,positionWorld,reflectVector,
  smoothstep,texture,uniform,vec2,vec3,vec4} from 'three/tsl'
import {foamLight} from './daylight.ts'
import {station} from './lines-plan.ts'

// The J/80 has no dinghy footwell. Use the spare BA channels in its deck
// mask for d(half beam)/dz and the rise from the keel to the chine.
export function flank(z:number){
  const lo=Math.max(-4,z-.05),hi=Math.min(4,z+.05)
  const slope=(station(hi).beam-station(lo).beam)/(hi-lo)
  return {taper:(1+slope)*.5,rise:(.06-station(z).bottom)*2}
}

const axis=()=>uniform(new T.Vector3())
type Axis=ReturnType<typeof axis>

// Read the deck mask with the same rigid inverse as the water cutout.
// Everything is measured from the actual displaced fragment. A high side
// therefore exposes the dark bilge and the low side loses its freeboard.
export function hullLight(plan:T.DataTexture,centre:Axis,x:Axis,y:Axis,z:Axis){
  const speed=uniform(-1)
  const scale=(plan.image.width-1)/(plan.image.width*8)
  function reflection(cinematic:boolean){
    const solar=uniform(new T.Vector4())
    const light=Fn(()=>{
      const gain=vec3(0).toVar(),through=float(1).toVar()
      const p=positionWorld.sub(centre)
      If(speed.greaterThanEqual(0).and(solar.w.greaterThan(0)).and(p.dot(p).lessThan(36)),()=>{
        const lateral=p.dot(x),height=p.dot(y),aft=p.dot(z)
        const frame=texture(plan,vec2(aft.mul(scale).add(.5),.5)).level(float(0))
        const beam=frame.r.mul(2/.985),sheer=frame.g.mul(2).add(.024)
        const taper=frame.b.mul(2).sub(1),rise=frame.a.mul(.5).max(.02)
        const chine=beam.mul(aft.mul(.055/4).add(.84))
        const flare=beam.mul(.968).sub(chine).div(sheer.mul(.56).sub(.06).max(.1))
        const high=height.sub(.06)
        const depth=high.min(0).div(rise)
        const width=chine.mul(depth.mul(depth).oneMinus().max(0).sqrt())
          .add(flare.mul(high.max(0)).min(beam.sub(chine)))
        const gap=lateral.abs().sub(width).max(0)
        const length=smoothstep(3.7,4,aft.abs()).oneMinus().mul(smoothstep(.02,.18,beam))
        const wet=length.mul(smoothstep(-.03,.1,high.add(rise))).mul(smoothstep(0,.1,sheer.sub(height)))
        // The hull hides the sky at the seam. A little farther out, air
        // entrained under the bow wash scatters light through green water.
        const seam=smoothstep(0,.24,gap).oneMinus().mul(wet)
        through.assign(seam.mul(.46).oneMinus())
        const wash=smoothstep(.01,.22,gap).mul(smoothstep(.22,.94,gap).oneMinus())
          .mul(wet).mul(speed).mul(smoothstep(-3.8,-2.5,aft))
          .mul(smoothstep(.25,3.95,aft).mul(.44).oneMinus())
        gain.assign(vec3(.004,.047,.044).mul(wash).mul(foamLight).mul(reflectVector.y.max(0).add(.35)))
        if(cinematic)return // The mirrored camera already sees the boat.

        // Intersect the reflected ray with the tangent of the flared,
        // tapering topside. Reject misses past the ends or above the rail.
        const ray=reflectVector,side=lateral.sign()
        const inward=ray.dot(x).mul(side).negate().add(ray.dot(y).mul(flare)).add(ray.dot(z).mul(taper))
        const offset=lateral.abs().sub(chine).sub(high.mul(flare))
        const distance=offset.max(0).div(inward.max(.035))
        const hit=height.add(distance.mul(ray.dot(y)))
        const end=aft.add(distance.mul(ray.dot(z)))
        const rail=sheer.sub(hit)
        const visible=length.mul(smoothstep(.01,.15,inward)).mul(smoothstep(.005,.08,ray.y))
          .mul(smoothstep(-.09,0,offset)).mul(smoothstep(2.2,3.7,distance).oneMinus())
          .mul(smoothstep(3.65,4,end.abs()).oneMinus()).mul(smoothstep(-.035,.035,rail))
          .mul(smoothstep(-.19,.02,hit))
        const stripe=smoothstep(.026,.055,rail).mul(smoothstep(.092,.126,rail).oneMinus())
        const ivory=smoothstep(.06,.115,hit).mul(stripe.oneMinus())
        const incidence=solar.xyz.dot(x).mul(side).sub(solar.xyz.dot(y).mul(flare))
          .sub(solar.xyz.dot(z).mul(taper)).clamp(0,1)
        const paint=mix(vec3(.019,.048,.069),vec3(.43,.47,.49),ivory)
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
  return {reflection,speed}
}
