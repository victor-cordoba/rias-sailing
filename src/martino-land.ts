import * as T from 'three/webgpu'
import {attribute,float,fract,floor,materialColor,mix,normalLocal,positionLocal,positionWorld,sin,smoothstep,texture,uniform,vec2,vec3,vec4} from 'three/tsl'
import type {Grid} from './height-field.ts'
import {bay,darkBoulder,inRegion,martinoField,region,type MartinoField} from './martino-field.ts'
import {landImage} from './land-cover.ts'
import {bubbles} from './bubbles.ts'

// Beach clock and tide, shared by the sand, the rocks and the shallows.
export const swash=uniform(0),shoreLevel=uniform(0)
type Scalar=ReturnType<typeof float>

const maps=new Map<string,T.Texture>()
export function photoTile(name:'arena'|'granito'|'matorral'){
  let map=maps.get(name)
  if(!map){
    map=landImage('martino-'+name)
    map.colorSpace=T.SRGBColorSpace
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=8
    maps.set(name,map)
  }
  return map
}

let current:{height:Grid,field:MartinoField}|undefined
export function fieldFor(p:Grid){
  if(current?.height!==p)current={height:p,field:martinoField((x,z)=>p.contains(x,z)?Math.max(0,p.sample(x,z)):0)}
  return current!.field
}

// Warm light that sand and rock throw back into the shaded faces.
export const bounce=vec3(.24,.185,.125)

// Irregular patches for stains and edges: the photographed scrub read twice,
// blurred, at sizes without a common period.
export function mottle(at:ReturnType<typeof vec2>|T.Node){
  const map=photoTile('matorral'),q=vec2(at as never)
  const big=texture(map,q.div(47)).bias(float(3.2)).g,small=texture(map,vec2(q.y,q.x.negate()).div(17.3)).bias(float(2.4)).g
  return smoothstep(.055,.24,big.mul(.55).add(small.mul(.45)))
}

// Granite from three upright projections of the photographed slabs. A large
// and a small copy cross, so that no crack repeats at a constant distance.
export function graniteColour(wet=true){
  const p=positionWorld,n=normalLocal.abs()
  const map=photoTile('granito')
  const side=smoothstep(.35,.65,n.x.div(n.x.add(n.z).add(.001)))
  const top=smoothstep(.55,.88,n.y)
  const at=(size:number,lean:number)=>mix(
    mix(texture(map,vec2(p.x.add(p.y.mul(lean)),p.y).div(size)).rgb,texture(map,vec2(p.z.sub(p.y.mul(lean)),p.y).div(size)).rgb,side),
    texture(map,vec2(p.x.mul(.8).add(p.z.mul(.6)),p.z.mul(.8).sub(p.x.mul(.6))).div(size)).rgb,top)
  const fine=at(4.6,.22),broad=at(23,-.31)
  const stain=mottle(p.xz.add(p.y.mul(.7)))
  const grey=fine.mul(broad.dot(vec3(.33)).mul(3.1).add(.36))
  // Orange lichen on the dry shoulders, never where the swell washes.
  const spot=mottle(p.xz.mul(vec2(.8,1)).add(p.y.mul(.5)).mul(2.3))
  const high=p.y.sub(shoreLevel)
  const lichen=smoothstep(.72,1.02,stain.add(spot.mul(.5))).mul(smoothstep(1.9,3.4,high)).mul(smoothstep(.05,.45,normalLocal.y)).mul(smoothstep(14,26,high).oneMinus())
  const pale=mix(grey,grey.dot(vec3(.33)).mul(vec3(1.02,.92,.78)),.4).mul(mix(.46,.86,stain))
  const dry=mix(pale,grey.dot(vec3(.33)).mul(vec3(1.95,1.08,.46)),lichen.mul(.45))
  if(!wet)return {colour:dry,damp:float(0) as Scalar}
  // Dark belt of the tides with a green foot.
  const damp=smoothstep(.25,1.55,high.add(stain.mul(.8)).sub(.3)).oneMinus()
  const moss=smoothstep(-.1,.75,high.add(spot.mul(.3))).oneMinus()
  return {colour:mix(dry.mul(mix(1,.34,damp)),grey.mul(vec3(.42,.44,.16)),moss.mul(.7)),damp}
}

// Heath, bracken and litter. The orthophoto only sets the broad tone.
export function heathColour(){
  const q=positionLocal,scrub=photoTile('matorral')
  const facing=normalLocal.abs(),side=smoothstep(.35,.65,facing.x.div(facing.x.add(facing.z).add(.001)))
  const wall=smoothstep(.62,.80,facing.y).oneMinus()
  const upright=(s:number)=>mix(texture(scrub,vec2(q.x.mul(.8).add(q.z.mul(.6)),q.z.mul(.8).sub(q.x.mul(.6))).div(s)).rgb,mix(texture(scrub,vec2(q.x,q.y).div(s)).rgb,texture(scrub,vec2(q.z,q.y).div(s)).rgb,side),wall)
  const near=upright(9.4),far=upright(41).dot(vec3(.33)).mul(6.4).add(.32)
  const patch=texture(bubbles(),q.xz.div(67)).g.mul(.6).add(texture(bubbles(),q.xz.div(19)).g.mul(.4))
  const light=materialColor.rgb.dot(vec3(.3,.6,.1))
  return near.mul(far).mul(mix(vec3(.60,.45,.36),vec3(.40,.42,.32),smoothstep(.34,.62,patch))).mul(light.mul(.95).add(.46))
}

// One tensor grid: 2.67 m on the strand and its rocky ends, 8 m elsewhere.
function axis(a:number,b:number,from:number,to:number,fine:number){
  const list:number[]=[]
  for(let v=a;v<=b;v+=8)for(let i=0;i<(v>=from&&v<to?fine:1);i++)list.push(v+8*i/fine)
  return list
}

export function martinoLand(p:Grid,photo:T.Texture){
  const f=fieldFor(p)
  const xs=axis(region.x0,region.east,-14760,-14240,3),zs=axis(region.z0,region.south,4480,4920,3)
  const w=xs.length,h=zs.length
  const pos=new Float32Array(w*h*3),cover=new Float32Array(w*h*4),uv=new Float32Array(w*h*2)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const n=j*w+i,x=xs[i],z=zs[j]
    pos[3*n]=x;pos[3*n+1]=f.surface(x,z,p.sample(x,z));pos[3*n+2]=z
    cover[4*n]=f.sand(x,z);cover[4*n+1]=f.rock(x,z)
    cover[4*n+2]=Math.min(20,Math.max(-20,-f.offshore(x,z)))
    const edge=Math.min(x-region.x0,region.east-x,z-region.z0,region.south-z)
    cover[4*n+3]=T.MathUtils.smoothstep(edge,0,90)
    uv[2*n]=(x+17920)/4096;uv[2*n+1]=1-(z-1536)/4096
  }
  const index:number[]=[]
  const y=(n:number)=>pos[3*n+1]
  for(let j=0;j+1<h;j++)for(let i=0;i+1<w;i++){
    const a=j*w+i,b=a+1,c=a+w,d=c+1
    if(Math.max(y(a),y(b),y(c),y(d))<-1.1)continue
    // Shorter diagonal in height: keeps the ledges of the rock sharp.
    if(Math.abs(y(a)-y(d))<Math.abs(y(b)-y(c)))index.push(a,c,d,a,d,b)
    else index.push(a,c,b,b,c,d)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  g.setAttribute('cover',new T.BufferAttribute(cover,4))
  g.setIndex(index)
  g.computeVertexNormals()
  const material=new T.MeshStandardNodeMaterial({map:photo,roughness:1})
  const q=positionLocal,c=attribute('cover','vec4'),high=q.y.sub(shoreLevel)
  const heath=heathColour()
  const stone=graniteColour()
  const grit=mottle(q.xz.mul(3.1))
  const patch=mottle(q.xz)
  const boulder=smoothstep(.30,.86,c.y.mul(.8).add(grit.sub(.4).mul(.55)).add(patch.sub(.5).mul(.7)).add(.04))
  let colour=mix(heath,stone.colour,boulder)
  // Sand: ripples blown along the strand, a firm belt under the wrack line
  // and the dark band that the last wave has just left.
  const s=q.x.add(q.z).mul(Math.SQRT1_2),d=q.x.sub(q.z).mul(Math.SQRT1_2)
  const ripples=texture(photoTile('arena'),vec2(s,d).div(2.33)).rgb
  const wide=texture(photoTile('arena'),vec2(d.mul(.9).add(s.mul(.43)),s.mul(.9).sub(d.mul(.43))).div(13.7)).g
  const mean=vec3(.595,.454,.320)
  const drift=texture(bubbles(),vec2(s,d).div(vec2(31,9))).g.sub(.5)
  const wander=drift.mul(.34).add(sin(s.mul(.21)).mul(.05)).add(sin(s.mul(.53).add(1.7)).mul(.03))
  const firm=smoothstep(1.32,1.52,high.add(wander)).oneMinus()
  const loose=ripples.div(mean).sub(1).mul(1.25).add(1)
  const relief=mix(loose,vec3(loose.g.sub(1).mul(.35).add(1)),firm).mul(wide.div(.454).sub(1).mul(.7).add(1))
  const dry=mix(vec3(.60,.462,.312),vec3(.44,.315,.195),firm).mul(relief)
  // Run-up of each wave, in metres of height over the still water.
  const phase=swash.mul(.62)
  const reach=sin(phase.add(s.mul(.041))).mul(.085).add(sin(phase.mul(1.73).add(s.mul(.093))).mul(.045)).add(sin(s.mul(.29).add(phase.mul(.31))).mul(.028)).add(sin(s.mul(.83)).mul(.011)).add(.15)
  const film=smoothstep(-.004,.012,reach.sub(high))
  const damp=smoothstep(.27,.50,high.add(wander.mul(.42))).oneMinus()
  const soaked=mix(dry,vec3(.30,.215,.135).mul(relief.mul(.4).add(.6)),damp)
  const lace=texture(bubbles(),vec2(s,d).div(1.9)).r
  const lip=smoothstep(.0,.020,reach.sub(high)).mul(smoothstep(.022,.062,reach.sub(high)).oneMinus())
  const trail=smoothstep(.42,.72,lace).mul(film).mul(smoothstep(.03,.20,reach.sub(high)).oneMinus()).mul(.5)
  // Shells and dry weed left along the last high water.
  // One random speck per hand-sized cell, thinned out by the drift.
  const cell=vec2(s,d).div(.34),id=floor(cell)
  const dice=(k:number)=>fract(sin(id.x.mod(389).mul(12.9898+k).add(id.y.mod(397).mul(78.233-k))).mul(43758.547))
  const spot=fract(cell).sub(vec2(dice(1.7),dice(3.1)).mul(.6).add(.2))
  const bits=smoothstep(.10,.20,spot.mul(vec2(1,1.7)).length()).oneMinus().mul(smoothstep(.62,.66,dice(5.3).add(drift.mul(.5))))
  const line=smoothstep(.02,.24,high.add(wander).sub(1.38).abs()).oneMinus()
  const littered=mix(soaked,vec3(.11,.075,.045),bits.mul(line).mul(.75))
  // The swash scours a damp, shaded ring around the lone boulder.
  const ring=smoothstep(.55,1.75,q.xz.sub(vec2(...darkBoulder)).length().add(grit.sub(.4).mul(.3))).oneMinus()
  const strand=mix(littered.mul(ring.mul(.72).oneMinus()),vec3(.86,.89,.88),lip.mul(lace.mul(.6).add(.5)).max(trail).clamp(0,1))
  colour=mix(colour,strand,smoothstep(.35,.65,c.x.add(grit.sub(.4).mul(.25))))
  // Outside the bay the island keeps the palette of its photograph.
  const old=heathColour()
  material.colorNode=vec4(mix(old,colour,c.w),1)
  material.emissiveNode=stone.colour.mul(bounce).mul(boulder).mul(c.x.oneMinus()).mul(c.w)
  material.roughnessNode=mix(mix(float(1),float(.55),stone.damp.mul(boulder)),mix(mix(float(.95),float(.34),damp),float(.07),film),c.x)
  const mesh=new T.Mesh(g,material)
  mesh.name='San Martiño · arenal, rocas y monte'
  return mesh
}

// Depth of the bay for the sea shader. R: metres/12 under a square root,
// G: weed and slabs, B: weight of the bay against the open sea.
let chart:T.DataTexture|undefined
export function bayMap(p:Grid){
  const f=fieldFor(p),n=320,data=new Uint8Array(n*n*4)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=bay.x0+(i+.5)*bay.size/n,z=bay.z0+(j+.5)*bay.size/n,o=4*(j*n+i)
    const off=f.offshore(x,z)
    const depth=off>0?f.seabed(x,z):0
    const edge=Math.min(i,j,n-1-i,n-1-j)/n*bay.size
    data[o]=Math.round(255*Math.sqrt(Math.min(1,Math.max(0,depth)/12)))
    data[o+1]=Math.round(255*f.weed(x,z))
    data[o+2]=Math.round(255*T.MathUtils.smoothstep(edge,0,110)*(1-T.MathUtils.smoothstep(off,210,330)))
    data[o+3]=255
  }
  const map=bayTexture()
  map.image={data,width:n,height:n}
  map.needsUpdate=true
  return map
}
export function bayTexture(){
  if(!chart){
    chart=new T.DataTexture(new Uint8Array(320*320*4),320,320)
    chart.magFilter=T.LinearFilter
    chart.minFilter=T.LinearFilter
    chart.needsUpdate=true
  }
  return chart
}

// Colour of the water over pale sand: Beer-Lambert on the way down and up,
// plus the light that the water itself scatters back.
export function shallows(open:ReturnType<typeof vec3>,slope:ReturnType<typeof vec2>,span:Scalar){
  const metres=positionWorld.xz
  const at=metres.sub(vec2(bay.x0,bay.z0)).div(bay.size)
  const inside=smoothstep(.0,.002,at.x.min(at.y).min(at.x.oneMinus()).min(at.y.oneMinus()))
  const raw=texture(bayTexture(),at)
  const deep=raw.r.mul(raw.r).mul(12)
  // Refraction bends the view of the bottom with the slope of the ripples.
  const seen=texture(bayTexture(),at.add(slope.mul(deep.min(3)).mul(.9/bay.size)))
  const depth=seen.r.mul(seen.r).mul(12).add(positionWorld.y).max(0)
  const floor=metres.add(slope.mul(depth.min(3)).mul(.7))
  const sand=texture(photoTile('arena'),floor.div(6.1)).g.div(.454).mul(.5).add(.5)
  const t=swash
  const a=texture(bubbles(),floor.div(5.3).add(vec2(t.mul(.021),t.mul(.013)))).r
  const b=texture(bubbles(),floor.div(4.1).sub(vec2(t.mul(.017),t.mul(.024))).add(.37)).r
  const near=smoothstep(26,120,span).oneMinus()
  const net=a.min(b).mul(near).mul(smoothstep(.1,.9,depth)).mul(smoothstep(2,6,depth).oneMinus())
  const bottom=mix(vec3(.235,.185,.122).mul(sand),vec3(.042,.044,.026),seen.g.mul(.82)).mul(net.mul(1.5).add(.92))
  const wet=mix(vec3(.27,.195,.122),bottom,smoothstep(0,.6,depth))
  const through=vec3(-.62,-.105,-.150).mul(depth).exp()
  const glow=vec3(.003,.062,.066).mul(depth.mul(-.36).exp().oneMinus())
  const colour=wet.mul(through).add(glow)
  return {colour:mix(open,colour,raw.b.mul(inside)),amount:raw.b.mul(inside),depth}
}
export {inRegion}
