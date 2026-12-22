import * as T from 'three/webgpu'
import type {waterOptics} from './water-optics'
import {Fn,If,normalView,output,positionViewDirection,positionWorld,reflectVector,
  mix,smoothstep,uniform,vec3,vec4} from 'three/tsl'
import {landing,market,marketSun,marketSideSun,shed} from './cangas.ts'

// Local, analytic light transport for the quay and market buildings.
// The solar ray and the reflected view ray meet the same vertical planes.
// This only affects shading, never water elevation or collision geometry.
export function marketLight(material:T.MeshStandardNodeMaterial,optics?:ReturnType<typeof waterOptics>,cinematic=false){
  const strength=uniform(0),solar=uniform(new T.Vector3())
  const sideSun=uniform(new T.Vector3())
  const ca=Math.cos(market.angle),sa=Math.sin(market.angle)
  const front=shed.centre+shed.width*.5
  material.outputNode=Fn(()=>{
    const rgb=output.rgb.toVar()
    if(optics){
      const light=optics.sample(cinematic).toVar()
      rgb.assign(mix(rgb,light.rgb,light.a))
    }
    If(strength.greaterThan(0),()=>{
      const east=positionWorld.x.sub(market.x),south=positionWorld.z.sub(market.z)
      const u=east.mul(ca).sub(south.mul(sa)),v=east.mul(sa).add(south.mul(ca))
      const y=positionWorld.y
      const zone=strength.mul(smoothstep(242,386,u.abs().max(v.abs())).oneMinus())
      const outFront=smoothstep(landing.edge-.4,landing.edge+.1,u)
      const outSide=smoothstep(landing.half-.4,landing.half+.1,v.abs())
      const end=v.sign()
      const cross=v.abs().sub(landing.half)
      const toEnd=v.abs().sub(shed.half)
      const nearShed=(p:typeof u)=>p.sub(shed.centre).abs().min(p.sub(shed.rear).abs())
      const shadow=(plane:number,half:number,top:number)=>{
        const d=u.sub(plane)
        const side=v.add(d.mul(solar.x)).abs()
        const h=y.add(d.mul(solar.y))
        return smoothstep(half-1,half+1,side).oneMinus().mul(smoothstep(top-.4,top+.4,h).oneMinus())
      }
      const wall=shadow(landing.edge,landing.half,landing.top)
      const roof=shadow(shed.centre,shed.half+1,shed.ridge)
        .max(shadow(front,shed.half,shed.eaves))
      const frontShade=wall.max(roof).mul(solar.z).mul(outFront)
      // One sunward return. Its silhouette stops at the actual width of
      // the quay and at the eaves of each of the two buildings.
      const endWall=smoothstep(landing.edge-1,landing.edge+1,u.add(cross.mul(sideSun.x)).abs()).oneMinus()
        .mul(smoothstep(landing.top-.4,landing.top+.4,y.add(cross.mul(sideSun.y))).oneMinus())
      const endRoof=smoothstep(shed.width/2-.6,shed.width/2+.6,nearShed(u.add(toEnd.mul(sideSun.x)))).oneMinus()
        .mul(smoothstep(shed.eaves-.4,shed.eaves+.4,y.add(toEnd.mul(sideSun.y))).oneMinus())
      const sideShade=endWall.max(endRoof).mul(outSide).mul(end.mul(sideSun.z).max(0))
      const shade=frontShade.max(sideShade).mul(zone)
      rgb.assign(mix(rgb,rgb.mul(.68).min(vec3(.052,.096,.124)),shade))

      if(cinematic)return
      // Use the perturbed normal of the water, including the small ripples.
      const ray=reflectVector
      const toward=ray.z.mul(sa).sub(ray.x.mul(ca))
      const dv=ray.x.mul(sa).add(ray.z.mul(ca))
      const inv=toward.max(.01).reciprocal()
      const along=dv.mul(inv)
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
      const facing=smoothstep(.01,.09,toward).mul(outFront)
      // Project the same reflected ray onto the two short walls. Reject
      // back-facing rays before combining masks, including at the corners.
      const inward=dv.mul(end).negate()
      const facingEnd=smoothstep(.01,.09,inward).mul(outSide)
      const t=inward.max(.01).reciprocal()
      const across=t.mul(toward),rise=t.mul(ray.y)
      const lateral=smoothstep(landing.edge-.6,landing.edge+.6,u.sub(cross.mul(across)).abs()).oneMinus()
        .mul(smoothstep(landing.top-.28,landing.top+.28,y.add(cross.mul(rise))).oneMinus())
      const offset=nearShed(u.sub(toEnd.mul(across)))
      const height=y.add(toEnd.mul(rise))
      const gable=smoothstep(shed.width/2-.4,shed.width/2+.4,offset).oneMinus()
        .mul(smoothstep(landing.top,landing.top+.18,height))
        .mul(smoothstep(shed.eaves-.24,shed.eaves+.24,height).oneMinus()).mul(facingEnd)
      const panel=offset.min(offset.sub(shed.endPitch).abs())
      const glazed=smoothstep(shed.endWidth/2-.18,shed.endWidth/2+.18,panel).oneMinus()
        .mul(smoothstep(shed.endSill,shed.endSill+.18,height))
        .mul(smoothstep(shed.endHead-.18,shed.endHead+.18,height).oneMinus())
      const endColour=mix(vec3(.24,.28,.275),vec3(.048,.073,.087),glazed)
      const stone=quay.mask.mul(facing).max(lateral.mul(facingEnd))
      const reflection=mix(mix(facade,endColour,gable),vec3(.054,.066,.061),stone)
      const fresnel=normalView.dot(positionViewDirection).abs().min(1).oneMinus().pow(5).mul(.98).add(.02)
      const visible=stone.max(facadeMask.mul(facing)).max(gable).mul(smoothstep(0,.007,ray.y))
      const amount=visible.mul(zone).mul(fresnel).mul(.79)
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
    const side=marketSideSun(sun)
    if(side)sideSun.value.set(side.across,side.rise,contrast*side.side)
    else sideSun.value.set(0,0,0)
    const p=marketSun(sun)
    if(p)solar.value.set(p.along,p.rise,contrast)
    else solar.value.set(0,0,0)
  }
}
