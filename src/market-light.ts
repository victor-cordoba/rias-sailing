import * as T from 'three/webgpu'
import {Fn,If,normalView,output,positionViewDirection,positionWorld,reflectVector,
  mix,smoothstep,uniform,vec3,vec4} from 'three/tsl'
import {landing,market,marketSun,shed} from './cangas.ts'

// Local, analytic light transport for the eastern face of the market.
// The solar ray and the reflected view ray meet the same vertical planes.
// This only affects shading, never water elevation or collision geometry.
export function marketLight(material:T.MeshStandardNodeMaterial){
  const strength=uniform(0),solar=uniform(new T.Vector3())
  const ca=Math.cos(market.angle),sa=Math.sin(market.angle)
  const front=shed.centre+shed.width*.5
  material.outputNode=Fn(()=>{
    const rgb=output.rgb.toVar()
    If(strength.greaterThan(0),()=>{
      const east=positionWorld.x.sub(market.x),south=positionWorld.z.sub(market.z)
      const u=east.mul(ca).sub(south.mul(sa)),v=east.mul(sa).add(south.mul(ca))
      const y=positionWorld.y
      // Fade towards open water and exclude the other side of the quay.
      const zone=strength.mul(smoothstep(landing.edge-.4,landing.edge+.1,u))
        .mul(smoothstep(242,386,u).oneMinus())
      const shadow=(plane:number,half:number,top:number)=>{
        const d=u.sub(plane)
        const side=v.add(d.mul(solar.x)).abs()
        const h=y.add(d.mul(solar.y))
        return smoothstep(half-1,half+1,side).oneMinus().mul(smoothstep(top-.4,top+.4,h).oneMinus())
      }
      const wall=shadow(landing.edge,landing.half,landing.top)
      const roof=shadow(shed.centre,shed.half+1,shed.ridge)
        .max(shadow(front,shed.half,shed.eaves))
      // Suppress the direct highlight as well as darkening the diffuse sea.
      const shade=wall.max(roof).mul(solar.z).mul(zone)
      rgb.assign(mix(rgb,rgb.mul(.68).min(vec3(.052,.096,.124)),shade))

      // Use the perturbed normal of the water, including the small ripples.
      const ray=reflectVector
      const toward=ray.z.mul(sa).sub(ray.x.mul(ca))
      const inv=toward.max(.05).reciprocal()
      const along=ray.x.mul(sa).add(ray.z.mul(ca)).mul(inv)
      const slope=ray.y.mul(inv)
      const face=(plane:number,half:number,top:number)=>{
        const d=u.sub(plane),side=v.add(d.mul(along)),h=y.add(d.mul(slope))
        const mask=smoothstep(half-1,half+1,side.abs()).oneMinus()
          .mul(smoothstep(top-.36,top+.36,h).oneMinus())
        return {side,h,mask}
      }
      const quay=face(landing.edge,landing.half,landing.top)
      const hall=face(front,shed.half,shed.eaves)
      // A ray can miss the front of the quay round either corner. The
      // building does not extend below the apron on those oblique views.
      const facadeMask=hall.mask.mul(smoothstep(landing.top,landing.top+.18,hall.h))
      const pillar=hall.side.div(shed.pitch).add(.5).fract().sub(.5).abs()
      const opening=smoothstep(.32,.43,pillar).oneMinus()
        .mul(smoothstep(9.2,9.5,hall.h).oneMinus().max(smoothstep(9.5,10,hall.h)))
      const facade=mix(vec3(.28,.32,.315),vec3(.058,.088,.103),opening)
      const reflection=mix(facade,vec3(.054,.066,.061),quay.mask)
      const fresnel=normalView.dot(positionViewDirection).abs().oneMinus().pow(5).mul(.98).add(.02)
      const visible=smoothstep(.06,.2,toward).mul(smoothstep(-.02,.003,ray.y))
      const amount=visible.mul(zone).mul(fresnel).mul(quay.mask.max(facadeMask)).mul(.79)
      rgb.assign(mix(rgb,reflection,amount))
    })
    // Camera response on water only. Retain dark ripples and preserve
    // chromaticity as the solar glitter approaches display white. Use
    // the same curve in all modes, even without the local reflections.
    const peak=rgb.r.max(rgb.g).max(rgb.b).max(.0001)
    const excess=peak.sub(.42).max(0)
    const mapped=peak.min(.42).add(excess.mul(.56).div(excess.add(.56)))
    return vec4(rgb.mul(mapped.div(peak)),output.a)
  })()
  return (x:number,z:number,sun:T.Vector3,contrast:number,enabled:boolean)=>{
    strength.value=enabled?1-T.MathUtils.smoothstep(Math.hypot(x-market.x,z-market.z),430,710):0
    if(!strength.value)return
    const p=marketSun(sun)
    if(p)solar.value.set(p.along,p.rise,contrast)
    else solar.value.set(0,0,0)
  }
}
