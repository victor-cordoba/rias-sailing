import * as T from 'three/webgpu'
import {Fn,If,float,positionWorld,reflectVector,mix,smoothstep,uniform,vec2,vec3,vec4} from 'three/tsl'
import type {Flow} from './shader-node.ts'
import {foamLight} from './daylight.ts'
import {rande,halfSpan} from './navigation.ts'
import {dolphinPlan} from './bridge-light.ts'
import {dolphinCrown} from './rande-balizas-site.ts'
import {portalTop} from './rande-elevacion.ts'

const a=rande.bearing*Math.PI/180,s=Math.sin(a),c=Math.cos(a)

// Standard quality has no planar reflection pass. The shoreline strip is
// sampled at the horizon and cannot represent a bridge with sky underneath.
// Look for its silhouette along the actual outgoing ray of each wave facet.
export function bridgeExposure(x:number,z:number,quality:number,fog:number,chop:number){
  if(quality<=1||quality>2)return 0
  const range=Math.hypot(x-rande.x,z-rande.z)
  const local=1-T.MathUtils.smoothstep(range,1550,2000)
  const rough=T.MathUtils.smoothstep(chop,.25,1.6)
  return local*(.96-.39*rough)*Math.exp(-((range*fog)**2))
}

export function randeImage(){
  const active=uniform(0)
  const update=(x:number,z:number,quality:number,fog:number,chop:number)=>{
    active.value=bridgeExposure(x,z,quality,fog,chop)
  }
  const sample=Fn(()=>{
    const image=vec4(0).toVar()
    If(active.greaterThan(0),()=>{
      const ray=reflectVector.toVar(),dy=ray.y.max(.006)
      const east=positionWorld.x.sub(rande.x),south=positionWorld.z.sub(rande.z)
      const u=east.mul(s).sub(south.mul(c)),v=east.mul(c).add(south.mul(s))
      const du=ray.x.mul(s).sub(ray.z.mul(c)).toVar(),dv=ray.x.mul(c).add(ray.z.mul(s)).toVar()
      const height=positionWorld.y
      // Same horizontal curves and grades as approach(). One correction
      // of the intersection suffices on the slopes of the access spans.
      const t0=height.negate().add(47.3).div(dy)
      const u0=u.add(t0.mul(du))
      const rise=u0.negate().sub(347).max(0).mul(.033).sub(u0.sub(347).max(0).mul(.0275))
      const t=t0.add(rise.div(dy)).toVar(),x=u.add(t.mul(du)).toVar(),z=v.add(t.mul(dv)).toVar()
      const north=vec2(x.add(347),z.add(680)).length().sub(680).abs()
      const southRamp=vec2(x.sub(650),z.sub(900)).length().sub(900).abs()
      const road=x.lessThan(-347).select(north,x.greaterThan(650).select(southRamp,z.abs()))
      const slope=dv.abs().div(dy).min(6),edge=slope.mul(.26).add(.65)
      const width=(r:Flow)=>smoothstep(edge.negate(),edge,r.sub(road))
      const web=width(slope.mul(1.22).add(11.73))
      const boxes=width(slope.mul(1.28).add(21.55)).sub(width(slope.mul(-1.28).add(14.45)))
      const deck=web.add(boxes).min(1).mul(smoothstep(771,779,x.abs()).oneMinus())
      // Project each pylon into the horizontal plane normal to the ray.
      // The opening between legs remains visible along the bridge axis.
      const len=vec2(du,dv).length().max(.001).toVar(),along=du.div(len).toVar(),across=dv.div(len).toVar()
      const aua=along.abs().toVar(),ava=across.abs().toVar()
      // At the waterline the nearest face of a foundation can be
      // metres ahead of its centre, particularly when rounding a corner.
      const inv=(n:Flow)=>n.lessThan(0).select(n.min(-.0001),n.max(.0001)).reciprocal()
      const iu=inv(du),iv=inv(dv),pz=v.negate().mul(iv),rz=iv.abs().mul(17.5)
      const farZ=pz.add(rz),nearZ=pz.sub(rz).max(0)
      const topEdge=height.negate().add(4.9).div(dy)
      const pier=(centre:number)=>{
        const delta=u.sub(centre)
        const march=delta.mul(along).add(v.mul(across)).negate()
        const elevation=height.add(march.mul(dy).div(len))
        const offset=delta.mul(across).sub(v.mul(along)).abs()
        const px=delta.negate().mul(iu),rx=iu.abs().mul(11.5)
        const visible=px.add(rx).min(farZ).min(topEdge).sub(px.sub(rx).max(nearZ))
        const foot=smoothstep(-.36,.36,visible)
        const thickness=ava.mul(4.5).add(aua.mul(2.5))
        const opening=offset.sub(aua.mul(11.8)).abs()
        const shaft=smoothstep(-.55,.55,thickness.sub(opening))
        const top=smoothstep(portalTop-1,portalTop+1,elevation).oneMinus()
        const header=smoothstep(39.1,40.7,elevation).mul(smoothstep(44.2,45.9,elevation).oneMinus())
          .mul(smoothstep(-.55,.55,ava.mul(4).add(aua.mul(13)).sub(offset)))
        return foot.max(shaft.mul(top).max(header).mul(smoothstep(0,2,march)))
      }
      // Clip the ray to the exposed height of the four dolphins. Test the
      // swept box before the exact octagons. The sea already supplies both
      // the moving origin and the facet normal, including tide and wakes.
      const {feet,half,cut,bx,bz}=dolphinPlan
      const q=vec2(du,dv).mul(height.negate().add(dolphinCrown).mul(.5).div(dy)).toVar()
      const mid=vec2(u,v).add(q).toVar()
      const gap=mid.sub(vec2(bx.mid,bz.mid)).abs().sub(vec2(bx.span,bz.span)).abs().sub(q.abs()).toVar()
      const concrete=float(0).toVar()
      If(gap.x.lessThan(bx.radius).and(gap.y.lessThan(bz.radius))
        .and(ray.y.greaterThan(.002)).and(height.lessThan(dolphinCrown)),()=>{
        // One lane per cap. The segment and the polygon must overlap on
        // the four face axes and the perpendicular to the ray.
        const sites=(key:keyof typeof feet[number])=>vec4(new T.Vector4().fromArray(feet.map(f=>f[key])))
        const wide=sites('wide'),shift=sites('shift')
        const dx=vec4(mid.x).sub(sites('x')).toVar(),dz=vec4(mid.y).sub(sites('z')).toVar()
        const xEdge=vec4(q.x.abs().add(half)).sub(dx.abs())
        const zEdge=wide.add(q.y.abs()).sub(dz.abs())
        const diag=wide.add(half-cut)
        const plus=diag.add(q.x.add(q.y).abs()).sub(dx.add(dz).sub(shift).abs())
        const minus=diag.add(q.x.sub(q.y).abs()).sub(dx.sub(dz).sub(shift).abs())
        const narrow=across.clamp(aua.negate(),aua)
        const radius=wide.mul(aua).add(ava.mul(half)).sub(narrow.abs().mul(cut))
        const side=radius.sub(dx.mul(across).sub(dz.mul(along)).sub(shift.mul(narrow)).abs())
        const d=xEdge.min(zEdge).min(side).min(plus.min(minus).mul(Math.SQRT1_2)).toVar()
        concrete.assign(smoothstep(-.16,.16,d.x.max(d.y).max(d.z.max(d.w))))
      })
      const posts=pier(-halfSpan).max(pier(halfSpan)).max(concrete)
      const visible=deck.max(posts).mul(active).mul(smoothstep(.002,.018,ray.y))
      const highlight=mix(vec3(.012,.019,.024),vec3(.255,.256,.235),posts)
      image.assign(vec4(highlight.mul(foamLight),visible))
    })
    return image
  })
  return {sample,update}
}
