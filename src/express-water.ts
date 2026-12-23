import * as T from 'three/webgpu'
import {Fn,attribute,cameraPosition,float,mix,positionLocal,positionWorld,select,smoothstep,texture,uniform,vec2,vec3} from 'three/tsl'
import {foamTile} from './express-foam.ts'
import {rippleTexture} from './ocean.ts'
import {moonRay} from './express-sky.ts'
import {beacons} from './express-beach.ts'
import {flareLight} from './express-scenery.ts'
import {cargoLamps,freeSide,freighterHull,goal,pierX,type Run} from './express.ts'

type F=ReturnType<typeof float>
type V2=ReturnType<typeof vec2>
type V3=ReturnType<typeof vec3>

// The same four trains as nightWater, which floats every hull. The phase is
// a*x+b*z+w*t, so the slope comes with the height at no extra cost.
export const swell=[
  [.119,.28,.41,-2,0],[.086,.64,-.23,1.36,0],[.041,1.45,.83,-3,Math.PI/2],[.022,2.68,-1.82,4,0]
] as const
// Metres per tile, turn, weight and drift of the wind ripples.
const trains=[[13.7,.31,.62,.9],[4.1,-.72,.52,.61],[1.27,1.23,.36,.37]] as const

// Every colour of the night sea is a reflection: clouds, moon, black
// hillsides, quay lamps and ship. Resolve the reflected ray per pixel and
// let the slopes of the ripples tear those lights into streaks.
export function nightOptics(sky:T.Texture){
  const {ripples,detail}=rippleTexture(),bubbles=foamTile()
  detail.dispose()
  const clock=uniform(0),boat=uniform(new T.Vector4()),craft=uniform(new T.Vector4())
  const stage=uniform(new T.Vector2())
  const phase=(p:V2,i:number)=>p.x.mul(swell[i][1]).add(p.y.mul(swell[i][2])).add(clock.mul(swell[i][3])).add(swell[i][4])
  const height=(p:V2)=>swell.map((w,i)=>phase(p,i).sin().mul(w[0])).reduce((a,b)=>a.add(b) as typeof a)
  const material=new T.MeshBasicNodeMaterial()
  // The grid recentres on the boat. Keep the waves fixed to the world.
  material.positionNode=vec3(positionLocal.x,height(positionLocal.xz.add(stage) as unknown as V2),positionLocal.z)
  const hash=(n:F)=>n.mul(12.9898).sin().mul(43758.547).fract()

  material.colorNode=Fn(()=>{
    const p=positionWorld.xz as V2,ray=positionWorld.sub(cameraPosition),range=ray.length().toVar()
    const view=ray.div(range).toVar()
    const calm=smoothstep(20,420,range).toVar()
    // Slope of the swell, plus three ripple scales that fade into gloss.
    const slope=vec2(0,0).toVar()
    swell.forEach((w,i)=>slope.addAssign(vec2(w[1],w[2]).mul(phase(p,i).cos().mul(w[0]))))
    const gust=texture(bubbles,p.mul(.0071).add(vec2(clock.mul(.004),0))).b.mul(1.3).add(.34).toVar()
    trains.forEach(([span,turn,weight,drift],i)=>{
      const c=Math.cos(turn),n=Math.sin(turn)
      const u=vec2(p.x.mul(c).sub(p.y.mul(n)),p.x.mul(n).add(p.y.mul(c))).div(span)
        .add(vec2(clock.mul(drift/span),clock.mul(-.37*drift/span)))
      const r=texture(ripples,u).xy.mul(2).sub(1)
      const near=i===2?smoothstep(7,46,range).oneMinus():float(1)
      slope.addAssign(vec2(r.x.mul(c).add(r.y.mul(n)),r.y.mul(c).sub(r.x.mul(n))).mul(near.mul(weight)).mul(gust))
    })
    slope.mulAssign(calm.mul(.62).oneMinus())
    const normal=vec3(slope.x.negate(),1,slope.y.negate()).normalize().toVar()
    const facing=normal.dot(view.negate()).max(.02).toVar()
    // Rough water never becomes a full mirror at the horizon.
    const fresnel=facing.oneMinus().pow(5).mul(mix(float(.94),float(.6),calm)).add(.022).toVar()
    const ricochet=view.sub(normal.mul(view.dot(normal).mul(2))).toVar()
    ricochet.y.assign(ricochet.y.abs().add(.012))
    const r=ricochet.normalize().toVar()

    // Baked clouds. The level is explicit, since the seam of the dome would
    // otherwise pick the smallest mip in a vertical line.
    const dome=vec2(r.z.atan(r.x.negate()).div(2*Math.PI),r.y.clamp(0,1).acos().div(Math.PI*.5+.075).oneMinus())
    const light=texture(sky,dome).level(calm.mul(1.6).add(2.2)).rgb.toVar()

    // Follow the ray to whichever bank it meets.
    const shore=attribute('shore','vec4')
    const east=r.x.greaterThan(0)
    const edge=select(east,shore.y,shore.x) as unknown as F,lit=(select(east,shore.w,shore.z) as unknown as F).toVar()
    const gap=edge.sub(p.x).abs().toVar(),flat=r.x.abs().max(.004)
    const travel=gap.div(flat).min(1400).toVar()
    const high=r.y.mul(travel).toVar(),far=p.y.add(r.z.mul(travel)).toVar()
    const crest=texture(bubbles,vec2(far.div(610),edge.div(900).add(select(east,float(.3),float(.7)) as unknown as F))).b
    const ridge=crest.mul(76).add(9).add(lit.mul(-6))
    const hidden=smoothstep(ridge.mul(.82),ridge.mul(1.12),high).oneMinus().mul(smoothstep(900,1400,travel).oneMinus()).toVar()
    light.assign(mix(light,vec3(.0045,.0085,.0105),hidden.mul(.94)))
    // Street lamps every 32 m and the irregular windows above them.
    const blur=calm.mul(5).add(1)
    const town=smoothstep(.4,.56,lit).mul(hidden).toVar()
    const lane=far.add(16).div(32).fract().sub(.5).abs().sub(.5).abs().mul(32)
    const lamp=lane.div(blur.mul(1.25)).pow(2).negate().exp().mul(high.sub(6.7).div(blur.mul(1.3)).pow(2).negate().exp())
    const cell=vec2(far.div(3.1).floor(),high.div(2.9).floor())
    const window=smoothstep(.71,.74,hash(cell.x.add(cell.y.mul(37)) as unknown as F))
      .mul(smoothstep(2.9,4,high)).mul(smoothstep(11,15,high).oneMinus())
    light.addAssign(vec3(3.4,1.75,.62).mul(lamp).mul(town).div(blur.sqrt()))
    light.addAssign(vec3(.5,.27,.1).mul(window).mul(town).mul(calm.oneMinus().mul(.75).add(.25)))
    // The freighter is a dark wall with seven deck lamps.
    const wall=freeSide,to=float(wall).sub(p.x).div(r.x.min(-.004)).toVar()
    const along=p.y.add(r.z.mul(to)).add(freighterHull.distance).toVar(),rise=r.y.mul(to).toVar()
    const hull=smoothstep(freighterHull.halfLength-1,freighterHull.halfLength,along.abs()).oneMinus()
      .mul(smoothstep(5.1,5.7,rise).oneMinus()).mul(select(east,float(0),float(1)) as unknown as F)
      .mul(smoothstep(wall,wall+.3,p.x)).toVar()
    const pitch=cargoLamps[1]-cargoLamps[0]
    const berth=along.sub(cargoLamps[0]).div(pitch).add(.5).fract().sub(.5).mul(pitch)
    const deck=berth.div(blur.mul(.85)).pow(2).negate().exp().mul(rise.sub(4.1).div(blur).pow(2).negate().exp())
    light.assign(mix(light,vec3(.034,.022,.014),hull))
    light.addAssign(vec3(3.2,1.7,.6).mul(deck).mul(hull))

    // Both flares of the final beach leave a red path towards the boat.
    const shoreZ=-goal-beacons[0][1],ahead=float(shoreZ).sub(p.y).div(r.z.min(-.004)).toVar()
    const offset=p.x.add(r.x.mul(ahead)).sub(pierX).abs().sub(beacons[1][0])
    const haze=blur.mul(.9).add(ahead.mul(.012))
    const flame=offset.div(haze).pow(2).negate().exp().mul(r.y.mul(ahead).sub(1.8).div(haze.mul(1.6)).pow(2).negate().exp())
    light.addAssign(vec3(4.6,.42,.2).mul(flame).mul(flareLight).mul(smoothstep(0,4,ahead)).mul(smoothstep(520,900,ahead).oneMinus())
      .mul(smoothstep(goal-900,goal-700,boat.y)))

    // The disc itself, spread by facets too small to see at that distance.
    const aim=r.dot(vec3(moonRay.x,moonRay.y,moonRay.z)).max(0).toVar()
    const free=hidden.mul(.93).oneMinus().mul(hull.oneMinus())
    const glint=aim.pow(mix(float(1500),float(260),calm)).mul(mix(float(34),float(9),calm)).add(aim.pow(38).mul(.17))
    light.addAssign(vec3(.70,.86,1).mul(glint).mul(free))

    // What little light comes back from below, a touch greener on a crest.
    const crestLight=smoothstep(-.12,.24,positionWorld.y)
    const depth=mix(vec3(.0014,.0062,.0095),vec3(.004,.019,.023),crestLight)
    const colour=mix(depth,light,fresnel).toVar()

    // Wake. boat: x, distance, steer, speed. craft: scale, stern, landing.
    const tail=p.y.add(boat.y).toVar()
    const scale=craft.x,speed=smoothstep(2,68,boat.w),turbo=smoothstep(94,360,boat.w)
    const leapt=p.y.negate().max(0).mul(Math.PI/270).sin().max(0).pow(2).mul(boat.w).div(152)
    const wet=speed.mul(smoothstep(.12,craft.w,leapt).oneMinus()).mul(smoothstep(0,.06,tail)).mul(smoothstep(46,58,tail).oneMinus())
    const axis=boat.x.sub(boat.z.mul(tail).mul(.268))
    const warp=texture(bubbles,p.mul(.083)).b.sub(.5).toVar()
    const lateral=p.x.sub(axis).abs().add(warp.mul(1.5).mul(smoothstep(0,9,tail))).toVar()
    const rim=scale.mul(1.78).add(tail.mul(turbo.mul(-.083).add(.305)))
    const lip=smoothstep(.05,scale.mul(.9).add(tail.max(0).mul(.055)),lateral.sub(rim).abs()).oneMinus()
      .mul(smoothstep(.08,1.24,tail)).mul(smoothstep(5,turbo.mul(8).add(29),tail).oneMinus()).mul(craft.z.mul(.35).add(.92))
    const spread=scale.mul(1.51).add(tail.sub(craft.y).max(0).mul(.092))
    const prop=smoothstep(spread.mul(.3),spread.mul(1.42),lateral).oneMinus()
      .mul(smoothstep(craft.y.sub(.36),craft.y.add(.62),tail)).mul(smoothstep(craft.y.add(3),turbo.mul(16).add(42),tail).oneMinus())
    // Whitecaps on the highest crests and lace along the foot of the rocks.
    const bank=p.x.sub(shore.x).min(shore.y.sub(p.x)),lamps=shore.z.max(shore.w)
    const cap=smoothstep(.185,.262,positionWorld.y.add(warp.mul(.07))).mul(.42)
    const surf=smoothstep(.2,2.7,bank.add(warp.mul(2.6))).oneMinus().mul(lamps.oneMinus()).mul(smoothstep(-.13,.15,positionWorld.y)).mul(.72)
    const cover=wet.mul(lip.mul(1.05).add(prop.mul(1.18))).add(cap.add(surf).mul(smoothstep(60,230,range).oneMinus())).toVar()
    const fine=texture(bubbles,p.mul(.41)),wide=texture(bubbles,p.yx.mul(vec2(.127,-.113)))
    const lace=fine.g.mul(.42).add(fine.r.mul(.34)).add(wide.r.mul(.42)).add(wide.g.mul(.14))
    const froth=smoothstep(cover.mul(.98).oneMinus(),cover.mul(.98).oneMinus().add(.46),lace).mul(smoothstep(.015,.2,cover)).toVar()
    // Aerated water under the foam glows faintly before it turns white.
    colour.addAssign(vec3(.012,.05,.058).mul(cover.min(1)).mul(froth.oneMinus()))
    const lampOnFoam=smoothstep(26,2,gap).mul(lamps).mul(.12)
    const white=vec3(.25,.33,.39).add(vec3(1,.56,.24).mul(lampOnFoam)).mul(lace.mul(.8).add(.42))
      .mul(normal.dot(vec3(moonRay.x,.75,moonRay.z).normalize()).mul(.6).add(.52))
    colour.assign(mix(colour,white,froth.mul(.93)))
    return colour as unknown as V3
  })()
  function update(s:Run,t:number,x:number,z:number){
    clock.value=t
    stage.value.set(x,z)
    boat.value.set(s.x,s.distance,s.steer,s.speed)
    craft.value.set(s.jet?.53:1,s.jet?2.03:6.015,s.landing,s.jet?.52:1.03)
  }
  return {material,update,dispose(){
    material.dispose()
    ripples.dispose()
    bubbles.dispose()
  }}
}
