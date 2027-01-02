import * as T from 'three/webgpu'
import type {Flow} from './shader-node.ts'
import {Fn,If,float,mix,positionWorld,smoothstep,texture,uniform,vec2,vec3,vec4} from 'three/tsl'
import {bubbles} from './bubbles.ts'
import {rippleTile} from './ripple-tile.ts'
import {bay} from './martino-field.ts'
import {bayTexture,photoTile} from './martino-land.ts'
import {chartArea,useSounder} from './shoals.ts'
import {away,sheets,type Sheet} from './sheets.ts'
import {far,galicia,geodata} from './world.ts'
import {stamped} from './assets.ts'
import {PhotoLoader} from './photo-pack.ts'

// Depth, kind of bottom and distance to the shore for the whole ría, made by
// scripts/mar/fondo.py from EMODnet and the relief of the game. It colours the
// water and tells the anchor what it finds below. It is not a sounding.
// Each sheet of the map brings its own, and the water reads a window of them
// as large as the first: a long passage costs no more memory than Vigo.
const first=sheets[0],cell=16
const frame={x:first.x,z:first.z}
const corner=uniform(new T.Vector2(frame.x,frame.z)),window=vec2(first.width,first.depth)
const maps=new Map<Sheet,HTMLImageElement|'asked'>()

// Open sea until the file arrives, or for good if it never does.
const chart=new T.DataTexture(new Uint8Array([255,190,255,255]),1,1)
chart.needsUpdate=true
let map:T.Texture=chart
// Scanned rocks seen from above, 34 m to a side, by scripts/mar/rocas.py.
// R: stone and its shade. G: root of the height over 1.8 m. B: weed.
const bare=new T.DataTexture(new Uint8Array([128,0,128,255]),1,1)
bare.needsUpdate=true
let reef:T.Texture=bare
// Harbours and other shut water of the coast from Blanes to the Sénia, where
// no bottom is seen: 32 m a pixel over the whole map, which is one sheet.
const haze=far?.water
const open=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1)
open.needsUpdate=true
let shut:T.Texture=open
const loadMap=(sheet:Sheet)=>new T.TextureLoader().loadAsync(geodata+sheet.seabed)
const ready=(sheet:Sheet)=>{const m=maps.get(sheet);return m==='asked'?undefined:m}
export async function prepareSeabed(){
  maps.set(first,'asked')
  try{
    const image=await loadMap(first)
    image.flipY=false
    image.generateMipmaps=false
    image.magFilter=image.minFilter=T.LinearFilter
    image.needsUpdate=true
    map=image
    maps.set(first,image.image as HTMLImageElement)
    sound()
  }catch{console.warn('Sin mapa del fondo: el agua se dibuja como mar abierto')}
  try{
    const image=await new PhotoLoader({colour:false}).loadAsync('./geodata/arrecife.webp')
    image.wrapS=image.wrapT=T.RepeatWrapping
    image.anisotropy=4
    image.needsUpdate=true
    reef=image
  }catch{console.warn('Sin rocas en el fondo')}
  if(haze!==undefined)try{
    const image=await new T.TextureLoader().loadAsync(stamped(geodata+'turbia.png'))
    image.flipY=false
    image.generateMipmaps=false
    image.magFilter=image.minFilter=T.LinearFilter
    image.needsUpdate=true
    shut=image
  }catch{console.warn('Sin agua de puerto: se dibuja como la de fuera')}
}

/** Fetches the map of a sheet before the boat gets there and, when the edge
 *  of the window comes near, draws it again around the boat. */
export function followSeabed(x:number,z:number){
  for(const sheet of sheets)if(!maps.has(sheet)&&away(x,z,sheet)<9000){
    maps.set(sheet,'asked')
    void loadMap(sheet).then(t=>{maps.set(sheet,t.image as HTMLImageElement);sound();if(shown(sheet))paint()},
      ()=>console.warn('Sin mapa del fondo en la lámina '+sheet.id))
  }
  const near=6500,far={x:chartArea.x+chartArea.columns*cell,z:chartArea.z+chartArea.rows*cell}
  const slide=(at:number,from:number,size:number,low:number,high:number)=>{
    if((at-from>=near||from<=low)&&(from+size-at>=near||from+size>=high))return from
    return Math.min(high-size,Math.max(low,1024*Math.round((at-size/2)/1024)))
  }
  const west=slide(x,frame.x,first.width,chartArea.x,far.x),north=slide(z,frame.z,first.depth,chartArea.z,far.z)
  if(west===frame.x&&north===frame.z||map===chart)return
  frame.x=west;frame.z=north
  paint()
}
const shown=(s:Sheet)=>s.x<frame.x+first.width&&s.x+s.width>frame.x&&s.z<frame.z+first.depth&&s.z+s.depth>frame.z
let easel:HTMLCanvasElement|undefined
function paint(){
  if(map===chart)return
  easel??=document.createElement('canvas')
  easel.width=first.width/cell;easel.height=first.depth/cell
  const ctx=easel.getContext('2d')
  if(!ctx)return
  // Deep sand, far from any shore, where there is no map.
  ctx.fillStyle='rgb(255,190,255)'
  ctx.fillRect(0,0,easel.width,easel.height)
  for(const sheet of sheets){
    const image=ready(sheet)
    if(image&&shown(sheet))ctx.drawImage(image,(sheet.x-frame.x)/cell,(sheet.z-frame.z)/cell)
  }
  map.source=new T.Source(easel)
  map.needsUpdate=true
  corner.value.set(frame.x,frame.z)
}

// The keels read the same maps, one small square at a time.
function sound(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=64
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  if(!ctx)return
  useSounder((column,row,side)=>{
    const x=chartArea.x+column*cell,z=chartArea.z+row*cell
    const sheet=sheets.find(s=>!away(x+cell/2,z+cell/2,s)),image=sheet&&ready(sheet)
    if(!sheet||!image)return
    column=(x-sheet.x)/cell;row=(z-sheet.z)/cell
    ctx.clearRect(0,0,side,side)
    ctx.drawImage(image,column,row,side,side,0,0,side,side)
    const from=ctx.getImageData(0,0,side,side).data,to=new Uint8Array(side*side*2)
    for(let i=0;i<side*side;i++){to[2*i]=from[4*i];to[2*i+1]=from[4*i+1]}
    return to
  })
}

// One pixel at a time: the whole image would take eighteen megabytes.
let probe:CanvasRenderingContext2D|null|undefined
export function groundAt(x:number,z:number,level=0):{depth:number,bottom:'sand'|'mud'|'rock'}{
  const sheet=sheets.find(s=>!away(x,z,s)),image=sheet&&ready(sheet)
  if(!sheet||!image)return {depth:12+level,bottom:'sand'}
  if(probe===undefined){
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=1
    probe=canvas.getContext('2d',{willReadFrequently:true})
  }
  if(!probe)return {depth:12+level,bottom:'sand'}
  const u=Math.floor((x-sheet.x)/cell),v=Math.floor((z-sheet.z)/cell)
  probe.drawImage(image,u,v,1,1,0,0,1,1)
  const [root,sand]=probe.getImageData(0,0,1,1).data
  const depth=Math.max(1,(root/255)**2*40)
  return {depth:depth+level,bottom:sand<97?'rock':galicia&&x>-9000&&depth>9?'mud':'sand'}
}

// Vertex and fragment lookup for the submerged camera. Use the same
// sliding chart and georeferenced reef as the water seen from above.
export function submergedChart(point:Flow){
  const uv=point.sub(corner).div(window)
  const data=texture(map,uv).level(float(0))
  const stones=texture(reef,point.div(34)).level(float(0))
  return {depth:data.r.mul(data.r).mul(40).max(1),sand:data.g,stones}
}
const read=(shift:Flow)=>texture(map,positionWorld.xz.add(shift).sub(corner).div(window))
export function coastAt(){
  const metres=positionWorld.xz
  const at=metres.sub(vec2(bay.x0,bay.z0)).div(bay.size)
  const inside=smoothstep(0,.002,at.x.min(at.y).min(at.x.oneMinus()).min(at.y.oneMinus()))
  const here=read(vec2(0,0))
  // Only the cove of San Martiño pays for its own map.
  const fine=Fn(()=>{
    const uv=vec2(at).toVar(),texel=vec4(1,0,0,0).toVar()
    If(float(inside).greaterThan(0),()=>{texel.assign(texture(bayTexture(),uv).level(float(0)))})
    return texel
  })().toVar()
  const own=galicia?fine.b.mul(inside):float(0)
  const shore=here.b.mul(255).sub(128)
  const depth=mix(here.r.mul(here.r).mul(40),fine.r.mul(fine.r).mul(12),own)
  return {at,own,shore,depth,sand:here.g,here:here.rgb}
}
// The bottom seen through the surface: light is lost on the way down and up
// again, and the water itself sends back some of its own colour. Clear and
// blue around Cíes, greener and cloudier towards San Simón.
export function seabed({at,own,here,depth:plumb}:ReturnType<typeof coastAt>,slope:Flow,range:Flow,clock:Flow,smear:Flow,lean=false){
  return Fn(()=>{
    const metres=vec2(positionWorld.xz).toVar(),tilt=vec2(slope).toVar(),deepest=float(plumb).toVar()
    const place=vec2(at).toVar(),mine=float(own).toVar(),away=float(range).toVar(),blur=float(smear).toVar()
    // The Mediterranean has hardly any plankton: clear blue all over.
    const cloudy=(galicia?smoothstep(-12500,-1500,metres.x):float(0)).toVar()
    // Sand and rivers cloud the first fathoms; offshore the sea is as blue as ever.
    const port=haze===undefined?undefined:texture(shut,metres.sub(corner).div(window)).level(float(0)).r.toVar()
    const dull=port?.max(smoothstep(12,32,deepest).oneMinus().mul(haze!)).toVar()
    const body=(dull?mix(vec3(.0022,.021,.046),vec3(.0062,.0185,.0190),dull):galicia?mix(vec3(.0028,.0195,.034),vec3(.0040,.0215,.0265),cloudy):vec3(.0022,.021,.046)).toVar()
    const light=vec3(body).toVar(),plain=vec3(here).toVar()
    // No daylight comes back from deeper bottoms, sooner in cloudy water.
    // Explicit levels let both graphics APIs skip these reads over most of
    // the ría.
    const murk=(galicia?mix(28,16,cloudy):dull?mix(40,9,dull):float(40)).toVar()
    const fit=(size:number,span:number)=>blur.mul(size/span).max(1).log2()
    If(deepest.lessThan(murk),()=>{
      // Refraction bends the view of the bottom with the slope of the waves.
      const shift=tilt.mul(deepest.min(3)).mul(.8)
      const seen=vec3(plain).toVar(),close=vec4(1,0,0,0).toVar()
      If(mine.greaterThan(0),()=>{close.assign(texture(bayTexture(),place.add(shift.div(bay.size))).level(float(0)))})
      // Past a few metres the shift is lost in the blur of the depth.
      If(deepest.lessThan(4),()=>{seen.assign(read(shift).level(float(0)).rgb)})
      const bank=seen.b.mul(255).sub(128)
      // The root is too coarse for the first metres: use the beach face there.
      const face=bank.mul(mix(.17,.045,seen.g)).add(smoothstep(.1,.6,seen.g).oneMinus().mul(1.6))
      const far=seen.r.mul(seen.r).mul(40)
      const coast=mix(face,far,smoothstep(22,60,bank))
      // The cove of San Martiño has its own finer map, estimated from photos.
      // The photos turn turquoise a few metres from the sand: it asks for more.
      const metre=close.r.mul(close.r).mul(12),inlet=metre.mul(smoothstep(.2,2.2,metre).mul(1.25).add(1.15))
      const plumbed=mix(coast,inlet,mine).add(positionWorld.y).max(0)
      // A quay drops straight to the bottom: no pale beach along its foot.
      const depth=(port?mix(plumbed,plumbed.max(2.4),port):plumbed).toVar()
      const floor=metres.add(shift)
      const broad=texture(rippleTile(),floor.div(131)).level(fit(256,131)).a
      const stones=texture(reef,floor.div(34)).level(fit(1024,34))
      // From the air the tile would repeat as a grid of dark squares. A longer
      // one, turned, takes over from the rocks, too small to be seen there.
      const aloft=smoothstep(170,330,away)
      const stretch=float(.5).toVar()
      If(aloft.greaterThan(0),()=>{stretch.assign(texture(rippleTile(),vec2(floor.x.mul(.83).sub(floor.y.mul(.557)),floor.x.mul(.557).add(floor.y.mul(.83))).div(487)).level(fit(256,487)).a)})
      const patch=mix(broad.mul(.45),broad.mul(.17).add(stretch.mul(.28)),aloft).add(stones.b.mul(.5))
      // Weed holds on to rock: thick beside the headlands, in patches on sand.
      const weed=mix(smoothstep(.42,.74,patch.add(seen.g.oneMinus().mul(.5)).sub(seen.g.mul(.14))),close.g,mine)
      const near=smoothstep(26,120,away).oneMinus()
      // Rocks thin out from the headlands towards the sand: first the rubble
      // goes, then the slabs, and only the tallest tops are left.
      const stony=mix(seen.g.oneMinus().mul(1.25),close.a,mine).add(broad.sub(.5).mul(.5)).clamp(0,1)
      const rim=stony.mul(-.95).add(1.04)
      const rock=smoothstep(rim,rim.add(.09),stones.g).mul(smoothstep(.12,.5,depth)).toVar()
      const over=stones.g.mul(stones.g).mul(1.8).mul(rock)
      const grain=float(1).toVar(),net=float(0).toVar(),gather=near.mul(smoothstep(.1,.9,depth)).mul(smoothstep(2.5,7,depth).oneMinus()).toVar()
      // Grains of sand and the net of sunlight that the ripples gather on
      // them only show through a few metres of water.
      if(!lean)If(depth.lessThan(4).and(away.lessThan(70)),()=>{
        grain.assign(mix(texture(photoTile('arena'),floor.div(6.1)).level(fit(768,6.1)).g.div(.454).mul(.5).add(.5),float(1),smoothstep(2,4,depth).max(smoothstep(35,70,away))))
      })
      If(gather.greaterThan(.004),()=>{
        const a=texture(bubbles(),floor.div(5.3).add(vec2(clock.mul(.021),clock.mul(.013)))).level(fit(256,5.3)).r
        // The saving quality makes do with one read of the net.
        if(lean){net.assign(a.mul(a).mul(1.3).mul(gather));return}
        const b=texture(bubbles(),floor.div(4.1).sub(vec2(clock.mul(.017),clock.mul(.024))).add(.37)).level(fit(256,4.1)).r
        net.assign(a.min(b).mul(gather))
      })
      const pale=dull?mix(vec3(.255,.198,.132),vec3(.185,.140,.090),smoothstep(0,.4,dull)):mix(vec3(.255,.198,.132),vec3(.205,.17,.115),cloudy)
      const bottom=mix(pale.mul(grain),vec3(.034,.040,.022),weed.mul(.86)).mul(net.mul(1.5).add(.92))
      const wet=mix(mix(bottom,mix(pale.mul(.86),vec3(.33,.236,.150),mine),smoothstep(.2,.7,seen.g).max(mine)),bottom,smoothstep(0,.6,depth))
      // Olive film on the shoulders, bare grey-brown stone below.
      const stone=mix(vec3(.105,.088,.064),vec3(.082,.086,.036),smoothstep(.35,.75,stones.b)).mul(stones.r.mul(stones.r).mul(stones.r).mul(4.6).add(.12)).mul(net.mul(1.2).add(1))
      const floorLight=mix(wet,stone,rock)
      const top=depth.sub(over).max(depth.mul(.12))
      const through=(dull?mix(vec3(-.44,-.082,-.060),vec3(-1.75,-1.05,-1.15),dull):galicia?mix(vec3(-.60,-.122,-.110),vec3(-.80,-.35,-.39),cloudy):vec3(-.44,-.082,-.060)).mul(top).exp()
      const glow=body.mul(depth.mul(dull?mix(-.16,-.9,dull):mix(-.16,-.5,cloudy)).exp().oneMinus())
      // Light scattered between pale sand and surface is what makes a cove shine.
      const shine=(galicia?vec3(.004,.047,.052):vec3(.006,.088,.105)).mul(depth.mul(galicia?-.42:-.17).exp().mul(depth.mul(-.9).exp().oneMinus())).mul(dull?dull.oneMinus().pow(2).mul(1.15):mix(1.15,.22,cloudy)).mul(weed.mul(.7).max(rock.mul(.6)).oneMinus())
      light.assign(mix(body,floorLight.mul(through).add(glow).add(shine),smoothstep(murk.mul(.6),murk,deepest).oneMinus()))
    })
    return light
  })()
}
