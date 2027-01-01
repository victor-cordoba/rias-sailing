import * as T from 'three/webgpu'
import type {Flow} from './shader-node.ts'
import {foamLight} from './daylight.ts'
import {bubbles} from './bubbles.ts'
import {rippleTile,spread,squares} from './ripple-tile.ts'
import {waveLight} from './sea-waves.ts'
import {coastAt,seabed} from './seabed.ts'
import {shipWaves} from './ship-waves.ts'
import {glintFacets} from './sea-glint.ts'
import {seaShade} from './sea-shade.ts'
import {Fn,If,attribute,cameraPosition,cameraViewMatrix,cameraWorldMatrix,dFdx,dFdy,float,int,mix,positionLocal,positionView,positionWorld,screenSize,
  cameraProjectionMatrix,smoothstep,texture,uniform,vec2,vec3,vec4} from 'three/tsl'

// Four scales of the same baked spectrum, turned against each other so
// their tiles never line up. Metres per tile, turn, share of the slope and
// drift relative to the wind ripples. World anchored, like the buoyancy.
export const trains=[
  {span:14,turn:0,weight:.58,drift:1},
  {span:4.37,turn:.61,weight:.52,drift:.71},
  {span:53,turn:-.43,weight:.40,drift:1.63},
  {span:1.37,turn:1.13,weight:.48,drift:.48}
] as const
// Seen from afar, a dozen regular waves would draw a fan of parallel lines.
// A long tile with the same steepness takes over from them.
const distant={span:233,turn:.27,weight:0,drift:2.6}

export function rippleOffset(train:{span:number,turn:number,drift:number},cx:number,cz:number,dx:number,dz:number){
  const x=cx-dx*train.drift,y=dz*train.drift-cz
  const c=Math.cos(train.turn),s=Math.sin(train.turn)
  return [((c*x-s*y)/train.span)%1,((s*x+c*y)/train.span)%1] as const
}

// Unlit decals over the sea, lit by the hour and broken into bubbles that
// stay put in the world while the boat draws away from them. As the foam
// dies it opens into strands instead of fading like smoke.
export function foamMaterial(settings:T.MeshBasicMaterialParameters&{map:T.Texture},torn:boolean|'soft'=false){
  const mat=new T.MeshBasicNodeMaterial(settings as T.MeshBasicNodeMaterialParameters)
  const paint=texture(settings.map)
  let cover:Flow=paint.a
  if(torn){
    const near=texture(bubbles(),positionWorld.xz.div(1.15)).r,wide=texture(bubbles(),positionWorld.xz.div(4.3)).r
    const net=near.mul(.56).add(wide.mul(.62))
    const density=paint.a.mul(attribute('color','vec4').a)
    // The vertex opacity is applied afterwards: divide it out of the edge.
    const edge=density.mul(2.5).min(1.05).oneMinus()
    if(torn==='soft'){
      // Foam left by a hull has no cut edge. Under the bubbles that still
      // float lies a milky veil of fine ones, and each rim thins out.
      const strands=smoothstep(edge,edge.add(.78),net)
      cover=strands.mul(.86).mul(density.add(.45).min(1)).add(density.mul(.34).mul(strands.oneMinus())).clamp(0,1)
    }else{
      const strands=smoothstep(edge,edge.add(.4),net)
      cover=strands.mul(.92).add(paint.a.mul(.16)).mul(density.add(.45).min(1)).clamp(0,1)
    }
  }
  mat.colorNode=vec4(paint.rgb.mul(foamLight),cover)
  return mat
}


// Every pixel of the sea: the slope of the waves that move the boat, the
// ripples over them, the bottom, the foam and the shade of hulls and sails.
// What a pixel cannot resolve widens the reflection instead of sparkling.
export function seaSurface(exposure:(x:number,z:number)=>number){
  const layers=[...trains,distant]
  const offsets=layers.map(()=>uniform(new T.Vector2())),variance=uniform(.02),steep=uniform(.9),breaking=uniform(0)
  const sun=uniform(new T.Vector3(0,1,0)),level=uniform(0),glow=uniform(1),clock=uniform(0)
  const waves=waveLight(exposure),shade=seaShade(),ships=shipWaves(),tile=rippleTile()
  // lean: the sea of the saving quality, for devices that cannot keep up.
  // Same waves and colours, without the finest ripples and sparkles.
  function material(look:'lean'|'balanced'|'cinematic'='balanced',fromWater?:(normal:Flow)=>Flow){
    const cinematic=look==='cinematic',plain=look==='lean'
    const mat=new T.MeshPhysicalNodeMaterial({side:T.DoubleSide,ior:1.333,roughness:.2})
    const metres=positionWorld.xz
    const eye=fromWater?cameraWorldMatrix.mul(vec4(positionView,0)).xyz.toVar():positionWorld.sub(cameraPosition)
    const range=eye.length().toVar()
    const view=eye.div(range).toVar()
    const rise=(fromWater?view.y.abs():view.y.negate()).max(.004)
    const toward=view.xz.div(view.xz.length().max(.001))
    const reach=range.mul(2).div(cameraProjectionMatrix.element(int(1)).y.mul(screenSize.y))
    // Texel size for the reads that sit behind a branch.
    const smear=reach.div(rise.sqrt())
    const coast=coastAt()
    // The wash of a beach and the lee of a wall flatten the open waves.
    const calm=mix(smoothstep(-6,34,coast.shore).mul(.88).add(.12),smoothstep(.1,4.2,coast.depth).mul(.9).add(.1),coast.own)
    const afar=smoothstep(66,310,range)
    const swell=waves.sample(metres,toward,rise,reach,calm,afar.oneMinus())
    // Averaged over a pixel longer than the tile, only its rows aligned
    // with the view would survive, as lines that run to the horizon.
    const hide=(span:number):Flow=>smoothstep(.6,3.2,reach.div(rise).div(span)).oneMinus()
    const turned=layers.map((train,i)=>{
      const c=Math.cos(train.turn),s=Math.sin(train.turn),p=vec2(positionLocal.x,positionLocal.z.negate())
      return vec2(p.x.mul(c).sub(p.y.mul(s)),p.x.mul(s).add(p.y.mul(c))).div(train.span).add(offsets[i])
    })
    // The finest tile is gone before the long one begins: one read serves both.
    // Ripples that are not read still count as roughness.
    const unread=vec4(.5,.5,1/squares,.5),beyond=range.greaterThan(64)
    // A 64 m se pasa de una baldosa de 1,37 m a otra de 233 m. Derivar
    // las UV por separado antes de elegir para que los cuatro fragmentos
    // de un bloque no midan el salto entre mapas. Conservar el sesgo de mip.
    const far=beyond.select(float(1),float(0)).toVar()
    const gradient=(axis:typeof dFdx)=>mix(axis(turned[3]),axis(turned[4]),far).mul(2**(-.8))
    const either=(plain?texture(tile,turned[4]).bias(float(-.8)):
      texture(tile,beyond.select(turned[4],turned[3])).grad(gradient(dFdx),gradient(dFdy))).toVar()
    const maps:Flow[]=[0,1,2].map(i=>texture(tile,turned[i]).bias(float(-.8)))
    maps.push(plain?unread:mix(either,unread,far),plain?either:mix(unread,either,far))
    // Cat's paws: patches of ruffled and smooth water drifting downwind,
    // from a boat length up to the streaks seen across the ría.
    const wide=texture(bubbles(),metres.div(vec2(410,290))).g
    const gust=maps[0].a.mul(.3).add(maps[2].a.mul(.45)).add(wide.mul(.5)).sub(.62)
    const ruffle=gust.mul(1.25).add(1).clamp(.35,1.8)
    let fine:Flow=vec2(0,0),mess:Flow=float(0)
    layers.forEach((train,i)=>{
      const c=Math.cos(train.turn),s=Math.sin(train.turn)
      const share=train===distant?afar.mul(steep):float(train.weight)
      const weight=share.mul(hide(train.span)).mul(i===3?smoothstep(38,64,range).oneMinus():float(1))
      const n=maps[i].xy.mul(2*spread).sub(spread).mul(weight)
      fine=fine.add(vec2(n.x.mul(c).add(n.y.mul(s)),n.x.mul(s).sub(n.y.mul(c))))
      mess=mess.add(maps[i].z.mul(squares).mul(share).mul(share).sub(n.dot(n)).max(0))
    })
    const amplitude=variance.sqrt().mul(ruffle).mul(calm.mul(.45).add(.55))
    // Wakes of the hulls nearby, uneven where the ruffled patches cross them.
    const slope=Fn(()=>{
      const sum=vec2(0,0).toVar(),blur=float(smear).toVar()
      ships.add(sum,blur,plain?2:undefined)
      // The normals of the mesh are upright, but for the lip around a hull.
      return sum.sub(attribute('normal','vec3').xz).mul(calm.mul(ruffle.mul(.45).add(.55))).add(swell.slope).add(fine.mul(amplitude))
    })().toVar()
    const blurred=swell.lost.add(mess.mul(amplitude).mul(amplitude)).add(ruffle.mul(.0005))
    const glint=plain?undefined:glintFacets(tile,trains,turned,range,rise,reach,blurred)
    const lost=glint?.lost??blurred,visible=glint?slope.add(glint.slope).toVar():slope
    // A facet turned away from the eye hides behind its neighbour.
    const mean=vec3(visible.x.negate(),1,visible.y.negate()).normalize()
    // The lower face sees the same sea mesh, ship wakes, spectrum, ripples
    // and clock. Only its optical boundary conditions differ.
    if(fromWater){
      mat.fog=false
      mat.fragmentNode=vec4(fromWater(mean),1)
      return mat
    }
    // Far off, the slopes that lean to the eye are the ones that show. They
    // mirror higher, darker sky and let more of the deep blue through.
    const tipped=blurred.sqrt().mul(smoothstep(.04,.42,rise).oneMinus()).mul(calm.mul(.5).add(.5))
    const facet=mean.sub(vec3(toward.x,0,toward.y).mul(tipped)).normalize()
    const facing=facet.dot(view).negate()
    const normal=facet.sub(view.mul(facing.sub(.03).min(0).negate())).normalize().toVar()
    // With a low sun ahead, a facet leaning to the eye loses all its light at
    // once and cuts a hard hole in the glitter. Let it graze instead.
    const lit=normal.add(sun.mul(float(.06).sub(normal.dot(sun)).max(0))).normalize()
    mat.normalNode=cameraViewMatrix.transformDirection(lit)

    const colour=seabed(coast,slope,range,float(clock),smear,plain)
    // Whitecaps: only the sharpest crests, torn by the bubbles, with a
    // thinner lace left behind on the back of the wave.
    const patch=texture(bubbles(),metres.div(17)).g
    const uneven=patch.sub(.5).mul(.34).add(maps[1].a.sub(.5).mul(.2)).sub(.03)
    const crest=smoothstep(.22,.52,swell.bend.add(uneven)).mul(breaking).mul(.86)
    const lace=smoothstep(.17,.48,swell.trail.add(uneven)).mul(breaking).mul(.66)
    // White water against the shore, as wide as the sea that reaches it.
    const rock=coast.sand.oneMinus()
    // Two patches without a common period: one alone drew a lattice of dots
    // around the breakwaters, plain to see from the air.
    const drift=vec2(metres.x.mul(.83).add(metres.y.mul(.56)),metres.y.mul(.83).sub(metres.x.mul(.56)))
    const torn=texture(bubbles(),drift.div(vec2(71,43))).g.mul(.72).add(patch.mul(.28))
    const surge=clock.mul(.83).add(coast.shore.mul(.19)).add(torn.mul(5)).sin().mul(.5).add(.5)
    const width=swell.open.mul(rock.mul(17).add(11)).add(rock.mul(1.2)).add(breaking.mul(1.2)).add(.6)
    // Solid against the stones, and only strands further out.
    const near=smoothstep(0,width,coast.shore.add(torn.sub(.5).mul(width).mul(1.1))).oneMinus()
    const wash=near.mul(near).mul(surge.mul(.55).add(.45)).mul(coast.own.oneMinus()).mul(swell.open.mul(1.2).add(coast.sand.mul(.4)).add(.12).min(1))
    // La película del casco y el mar comparten el material. En los dos
    // la atenuación es gris salvo por la cresta que toca el hormigón.
    const shadeAndWash=attribute('color','vec3'),dim=shadeAndWash.x
    const wall=shadeAndWash.y.sub(dim)
    const froth=Fn(()=>{
      const cap=float(crest).toVar(),web=float(lace).toVar(),shore=float(wash.max(wall)).toVar(),white=float(0).toVar()
      const at=vec2(metres).toVar(),blur=float(smear).toVar(),haze=smoothstep(30,160,range).toVar()
      If(cap.max(web).max(shore).greaterThan(.02),()=>{
        const read=(span:number)=>texture(bubbles(),at.div(span)).level(blur.mul(256/span).max(1).log2()).r
        const grain=(plain?read(3.1):read(3.1).mul(.55).add(read(.93).mul(.45))).mul(haze.mul(-.55).add(1)).add(haze.mul(.24))
        const over=(edge:Flow,soft:number,more:number)=>smoothstep(edge.oneMinus(),edge.oneMinus().add(soft),grain.add(edge.mul(more)))
        white.assign(over(cap,.46,0).max(over(web,.5,0).mul(.55)).max(over(shore,.55,.18).mul(smoothstep(.02,.2,shore))))
      })
      return white.clamp(0,1)
    })().toVar()

    const cosine=normal.dot(view).negate().clamp(0,1)
    const fresnel=cosine.oneMinus().pow(5).mul(.98).add(.02)
    const water=shade.apply(colour.mul(dim),view.reflect(normal),fresnel,cinematic,!plain)
    mat.colorNode=vec4(mix(water,vec3(.80,.85,.85).mul(dim),froth),1)
    // GGX width of the slopes below one pixel. Its long tails would burn half
    // the sea white around a low sun, where real slopes stop: narrow it there.
    const ahead=toward.dot(sun.xz.div(sun.xz.length().max(.001)))
    const narrow=smoothstep(.5,.93,ahead).mul(smoothstep(.35,.7,sun.y).oneMinus())
    mat.roughnessNode=mix(lost.min(.05).mul(narrow.mul(-.94).add(1.1)).sqrt().sqrt(),float(.9),froth)
    // Low sun through the thin upper part of a wave, seen against it.
    const against=view.dot(sun).max(0).pow(3).mul(1.55).add(.46)
    const top=smoothstep(.02,.75,positionWorld.y.sub(level))
    const lean=normal.xz.dot(sun.xz).negate().max(0)
    const scatter=vec3(.006,.064,.056).mul(top.mul(.5).add(lean.mul(1.1))).mul(glow).mul(against)
    mat.emissiveNode=scatter.mul(foamLight).mul(dim).mul(froth.oneMinus()).mul(smoothstep(60,620,range).oneMinus())
    return mat
  }
  function update(cx:number,cz:number,dx:number,dz:number,from:number,chop:number,time:number,light:T.Vector3,direct:number,tide:number,foam:number){
    layers.forEach((train,i)=>offsets[i].value.set(...rippleOffset(train,cx,cz,dx,dz)))
    waves.update(from,chop,time,cx,cz)
    // Slope variance grows with the wind as Cox and Munk measured from the
    // glitter. The longer waves above already carry their part.
    variance.value=.005+.018*Math.min(1.6,Math.max(0,chop))
    steep.value=.72+.2*Math.min(1.6,Math.max(0,chop))
    breaking.value=foam
    sun.value.copy(light)
    level.value=tide
    glow.value=direct
    clock.value=time%3600
  }
  return {material,update,shade,ships}
}
