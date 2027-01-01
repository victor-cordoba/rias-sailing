/// <reference types="vite/client" />
import {far,geodata,world} from './world.ts'
import {loadFar} from './far-land.ts'
import {region} from './martino-field.ts'
import {isleTiles} from './coast-tiles.ts'
import {sheets,span as tileSpan,tileAt,tileCorner,tileKey,vigo,type Extent,type Sheet} from './sheets.ts'
import {stamped} from './assets.ts'
import {loadOrtho,tileName} from './ortho-tile.ts'
import {groundGrain} from './ground-grain.ts'
import {landCover,landPhoto,landTile} from './land-cover.ts'
import {bayMap,heathColour,inRegion,martinoLand,shoreLevel} from './martino-land.ts'
import {bentNormal,rockFace} from './rock-face.ts'
import {capes} from './coast-rocks.ts'
import {strandMap} from './strand.ts'
import {groundContact} from './ground-shade.ts'
import {randeContact} from './rande-contacto.ts'
import toralla from './toralla.b64?raw'
import {torallaSand} from './toralla-site.ts'
import {vaoSand,vaoDune} from './vao-site.ts'
import {samilSand} from './samil-site.ts'
import {alcabreSand,breakwater} from './alcabre-site.ts'
import {monterrealSand} from './monterreal.ts'
import * as T from 'three/webgpu'
import {reliefShade} from './relief'
import {beachWeights} from './sand-profile'
import {ridgeScreen} from './ridge'
import type {Photo} from './chart-view'
import {positionView,abs,max,float,fract,fwidth,normalLocal,attribute,materialColor,mix,positionLocal,positionWorld,smoothstep,texture,uniform,uv as texcoord,vec2,vec3} from 'three/tsl'
import {fractureMap,stoneMap} from './granite'
import {heath,grade} from './rodas-cover'
import {noise} from './noise'
import {market} from './cangas'
import encoded from './vigo.b64?raw'
import archipelago from './cies.b64?raw'
import alcabre from './alcabre.b64?raw'
import monterreal from './baiona.b64?raw'
import headlands from './cabos.b64?raw'
import harbours from './harbours.b64?raw'
import {coastField,joinSheets,sheetField,type Grid} from './height-field'
import {PhotoLoader,packed,sheetOf,show,type Sheet as Photograph} from './photo-pack.ts'

// Equirectangular local grid shared by rendering and chart queries.
// Coordinates in metres, east +x, south +z. Each map has its own origin.
const metresPerDegree = 111195
const {lat:originLat,lon:originLon}=world.origin
const lonScale = metresPerDegree * Math.cos(originLat * Math.PI / 180)
export function localPoint(lat: number, lon: number) {
  return { x: (lon - originLon) * lonScale, z: (originLat - lat) * metresPerDegree }
}
export function geographicPoint(x: number, z: number) {
  return { lat: originLat - z / metresPerDegree, lon: originLon + x / lonScale }
}

// Express each UV in the final image's own frame before rendering. Works
// whether the map arrives before the 8 m surface or afterwards, on both APIs.
function localUV(g:T.BufferGeometry,west:number,north:number){
  const xyz=g.getAttribute('position'),uv=g.getAttribute('uv')
  for(let i=0;i<xyz.count;i++)
    uv.setXY(i,(xyz.getX(i)-west)/4096,1-(xyz.getZ(i)-north)/4096)
  uv.needsUpdate=true
}

const waterDatum=()=>uniform(0)

// One north-up texture shared between the parent mesh and the 8 m
// inserts. Local metres survive late swaps of the photographic atlas.
function slopeLight(base:Grid){
  const {width,rows,x0,z0,step}=base
  const field=new T.DataTexture(reliefShade(base),width,rows,T.RedFormat)
  field.magFilter=field.minFilter=T.LinearFilter
  field.unpackAlignment=1
  field.needsUpdate=true
  const x=positionLocal.x.sub(x0).div(step).add(.5).div(width)
  const z=positionLocal.z.sub(z0).div(step).add(.5).div(rows)
  const shade=texture(field,vec2(x,z)).r
  return mix(1,shade,smoothstep(520,1380,positionView.length()))
}

const anchoredLight=(gain:ReturnType<typeof slopeLight>,contact:ReturnType<typeof groundContact>)=>gain.mul(contact)
type LightGain=ReturnType<typeof slopeLight>|ReturnType<typeof anchoredLight>

// Photographed heath and weathered granite over a whole island. Rock comes
// out on the steep faces, along edges broken by two sizes of joints.
function islandCover(wall:ReturnType<typeof float>){
  const q=positionLocal,roca=landTile('roca')
  const turned=vec2(q.x.mul(.8).add(q.z.mul(.6)),q.z.mul(.8).sub(q.x.mul(.6)))
  const joints=texture(roca,turned.div(331)).b.sub(.5).mul(.7).add(texture(roca,q.xz.div(97)).b.sub(.5).mul(.6))
  const crag=smoothstep(.05,.21,normalLocal.y.oneMinus().add(joints.mul(.42))).mul(.95).add(wall.mul(.3)).clamp(0,1)
  // Grey where the rain washes it, ochre with lichen and black in the runs.
  const {tint,bend,mass,blotch}=rockFace('granito',{broad:27,fine:5.1,dip:.22,lean:true})
  const grey=mix(vec3(.255,.232,.20),vec3(.335,.255,.165),smoothstep(.48,.68,blotch))
    .mul(mix(vec3(.46,.45,.44),vec3(1.05),smoothstep(.30,.54,mass))).mul(mix(tint.dot(vec3(.33)).mul(vec3(1.04,1,.94)),tint,.4)).mul(1.16)
  return {colour:mix(heathColour(),grey,crag),push:bend.mul(crag)}
}

// The ground of San Martiño ends in plain heath along the edges of its box.
// Rock comes back over the next hundred metres, along a broken line.
function besideMartino(){
  const q=positionLocal,cx=(region.x0+region.east)/2,cz=(region.z0+region.south)/2
  const out=vec2(q.x.sub(cx).abs().sub((region.east-region.x0)/2),q.z.sub(cz).abs().sub((region.south-region.z0)/2)).max(0).length()
  return smoothstep(8,120,out.add(texture(landTile('roca'),q.xz.div(83)).b.sub(.5).mul(90))).oneMinus()
}
// The Cíes, on every side of the seams between their fine grids and tiles.
function isleCover(photo:ReturnType<typeof landCover>['colour']){
  const strand=smoothstep(.30,.46,materialColor.rgb.dot(vec3(.3,.6,.1))).mul(smoothstep(5,9,positionLocal.y).oneMinus())
    .mul(smoothstep(.97,.99,normalLocal.y))
  // Woods and heath are dark on the photograph, and hide the rock below.
  const light=materialColor.rgb.dot(vec3(.3,.6,.1))
  const {colour,push}=islandCover(smoothstep(.10,.34,light).oneMinus().mul(-2.4).sub(.55).sub(besideMartino().mul(3.5)))
  return {colour:mix(colour,photo,strand),push:push.mul(strand.oneMinus())}
}

// Ons, Onza and Sálvora have no photographed ground of their own. Their
// survey tells heath from grass and bare granite: it gives the hue and the
// scans only the grain. One brown for the whole island looked like a model.
function openIsle(photo:ReturnType<typeof landCover>['colour'],datum:ReturnType<typeof waterDatum>){
  const q=positionLocal,light=materialColor.rgb.dot(vec3(.3,.6,.1)),scrub=heathColour()
  const ragged=texture(landTile('roca'),q.xz.div(61)).b.sub(.5)
  const strand=smoothstep(.34,.48,light).mul(smoothstep(5,9,q.y).oneMinus()).mul(smoothstep(.97,.99,normalLocal.y))
  // Pale ground is granite where it slopes or near the swell, dry grass on top.
  const pale=smoothstep(.20,.33,light.add(ragged.mul(.10))),foot=smoothstep(4,11,q.y.add(ragged.mul(9))).oneMinus()
  const {colour,push}=islandCover(pale.mul(2.1).add(foot.mul(1.6)).sub(.7))
  const grain=scrub.dot(vec3(.3,.6,.1)).div(light.mul(.95).add(.46)).mul(10.5).clamp(.35,1.9)
  const turf=mix(vec3(light),materialColor.rgb,1.12).max(.004).mul(vec3(.72,.71,.56)).mul(grain)
  const bare=smoothstep(.05,.21,normalLocal.y.oneMinus().add(ragged.mul(.3))).max(pale.mul(.75)).max(foot.mul(.9))
  const tide=smoothstep(.4,2,q.y.sub(datum).add(ragged.mul(.8))).oneMinus()
  const ground=mix(turf,colour.mul(light.mul(1.5).add(.62).min(1.25)),bare).mul(tide.mul(.5).oneMinus())
  return {colour:mix(ground,photo,strand),push:push.mul(bare).mul(strand.oneMinus())}
}

// Weight of the exposed capes, fading towards towns and farmland.
// Flat pale ground near the water is a beach and stays as photographed.
function capeCover(photo:ReturnType<typeof landCover>['colour'],datum:ReturnType<typeof waterDatum>,cliffs=false){
  const q=positionLocal
  let inside:ReturnType<typeof float>=float(0)
  for(const [west,north,east,south,fade] of capes){
    const edge=q.x.sub(west).min(float(east).sub(q.x)).min(q.z.sub(north)).min(float(south).sub(q.z))
    inside=inside.max(smoothstep(0,fade,edge)) as typeof inside
  }
  const pale=smoothstep(.30,.46,materialColor.rgb.dot(vec3(.3,.6,.1)))
  const strand=pale.mul(smoothstep(6,11,q.y).oneMinus()).mul(smoothstep(.985,.996,normalLocal.y))
  // Swell keeps the foot of the slope bare, and the tide keeps it dark.
  const ragged=texture(landTile('roca'),q.xz.div(61)).b.sub(.5).mul(9)
  const foot=smoothstep(3,8,q.y.add(ragged)).oneMinus()
  const tide=smoothstep(.5,2.1,q.y.sub(datum).add(ragged.mul(.12))).oneMinus()
  const {colour,push}=islandCover(foot.mul(3.3)),cover=colour.mul(tide.mul(.5).oneMinus())
  // South of the heath the photograph has pines and paths. Only the swept
  // foot and the steep faces, where it stretches, turn to rock.
  if(cliffs)inside=inside.max(foot).max(smoothstep(.09,.2,normalLocal.y.oneMinus())) as typeof inside
  const weight=inside.mul(strand.oneMinus())
  return {colour:mix(photo,cover,weight),push:push.mul(weight)}
}

// Towns and beaches along the ría. The photograph ends in a pale smear at
// the tide line: granite takes the sloping foot, wet at the bottom, and
// the open sand keeps its own colour. Flat quays are left alone.
function shoreCover(photo:ReturnType<typeof landCover>['colour'],datum:ReturnType<typeof waterDatum>,port=false,streets=false){
  const q=positionLocal,light=materialColor.rgb.dot(vec3(.3,.6,.1))
  // Every town pixel runs this: two samples of rock, never the full granite.
  const broad=texture(landTile('roca'),q.xz.div(61)).b,fine=texture(landTile('roca'),q.xz.div(13)).b
  const ragged=broad.sub(.5).mul(5)
  const rise=normalLocal.y.oneMinus()
  const lawn=smoothstep(-.004,.022,materialColor.g.sub(max(materialColor.r,materialColor.b)))
  const {broad:stain,grain}=groundGrain()
  const sand=smoothstep(.27,.36,light.add(stain.r.mul(.10))).mul(smoothstep(.012,.03,rise).oneMinus())
  const foot=smoothstep(4.5,10,q.y.add(ragged)).oneMinus().mul(smoothstep(.0012,.006,rise)).mul(lawn.oneMinus())
  const tide=smoothstep(.4,1.9,q.y.sub(datum).add(ragged.mul(.16))).oneMinus()
  const stone=vec3(.47,.375,.275).mul(broad.mul(.9).add(.42)).mul(fine.mul(1.05).add(.38)).mul(tide.mul(.6).oneMinus())
  // Flown at noon, the photograph is paler than the fields seen from a boat.
  const grey=photo.dot(vec3(.3,.6,.1)),deep=mix(vec3(grey),photo,1.22).max(.004).mul(mix(.60,.86,smoothstep(.25,.6,light)))
    .mul(mix(grain.b,grain.g,lawn).mul(1.4).add(1))
  if(port){
    // Between the quays of Vigo the edge is rubble mound, not a beach:
    // grey blocks with dark gaps, green and wet at the bottom.
    const block=texture(landTile('roca'),q.xz.add(q.y).div(4.7)).b
    const gap=smoothstep(.30,.52,block.mul(.7).add(fine.mul(.3)))
    const mound=vec3(.19,.18,.16).mul(gap.mul(.85).add(.15)).mul(broad.mul(.7).add(.6)).mul(mix(vec3(1),vec3(.38,.42,.33),tide))
    const low=smoothstep(1.9,3.1,q.y.add(ragged.mul(.2))).oneMinus()
    // Streets and aprons are level; only the bank between them and the sea is stone.
    return mix(deep,mound,max(foot.mul(smoothstep(.006,.02,rise)),low))
  }
  // Behind the wall of Baiona there is a town, not a bank of the shore.
  // Its steep ground is held by granite walls in courses.
  if(streets){
    const course=smoothstep(.02,.09,fract(q.y.div(.7))),joint=mix(course,float(1),smoothstep(.1,.45,fwidth(q.y.div(.7))))
    const wall=vec3(.37,.335,.28).mul(fine.mul(.8).add(.5)).mul(broad.mul(.5).add(.72)).mul(joint.mul(.35).add(.65))
    const ground=mix(deep.mul(fine.mul(.5).add(.75)),wall,smoothstep(.035,.075,rise).mul(smoothstep(18,26,q.y).oneMinus()))
    return mix(ground,stone,smoothstep(1.2,2.6,q.y).oneMinus())
  }
  return mix(mix(deep,photo.mul(grain.r.mul(.5).add(.94)),sand),stone,foot.mul(sand.oneMinus()))
}

// Ground under a photograph of 0.75 m to the pixel. It decides what grows
// where and how light it is; the scans add what one sees from a boat.
function surveyCover(datum:ReturnType<typeof waterDatum>){
  const p=positionLocal,photo=materialColor.rgb,light=photo.dot(vec3(.3,.6,.1))
  const joints=texture(landTile('roca'),p.xz.div(23)).b,crowns=texture(landTile('monte'),p.xz.div(41)).b
  const ragged=joints.sub(.5).mul(5)
  const grass=smoothstep(-.012,.03,photo.g.sub(max(photo.r,photo.b)))
  const pale=smoothstep(.34,.5,light),flat=smoothstep(.95,.99,normalLocal.y)
  const foot=smoothstep(4,9,p.y.add(ragged)).oneMinus()
  const wet=smoothstep(.9,3.3,p.y.sub(datum).add(ragged.mul(.4))).oneMinus()
  // The survey was flown at noon: bring back the depth of its colours.
  const lawn=mix(vec3(light),photo,1.5).max(.01).mul(vec3(.62,.66,.44)).mul(crowns.mul(1.5).add(.3))
  const path=photo.mul(vec3(.66,.62,.55)).mul(joints.mul(.7).add(.65))
  const outcrop=islandCover(foot.mul(3.3)),crag=outcrop.colour.mul(light.mul(1.5).add(.5).min(1.15))
  const bare=mix(crag,path,max(pale.mul(.8),flat).mul(foot.mul(.85).oneMinus()))
  const turf=grass.mul(foot.mul(.6).oneMinus()),ground=mix(bare,lawn,turf).mul(wet.mul(.62).oneMinus())
  const grain=joints.mul(.24).add(crowns.mul(.16)).add(.8)
  const damp=smoothstep(.15,1.3,p.y.sub(datum).add(ragged.mul(.05))).oneMinus()
  const beach=mix(vec3(.70,.63,.50),vec3(.33,.30,.24),damp).mul(grain)
  const strand=attribute('strand','float')
  return {colour:mix(ground,beach,strand),wet,push:outcrop.push.mul(turf.max(strand).max(flat.mul(.8)).oneMinus())}
}

/** Colour and relief of a bare coast over the plain cover of its photograph. */
function finish(m:T.MeshStandardNodeMaterial,cover:ReturnType<typeof landCover>,coast:ReturnType<typeof isleCover>,light:LightGain){
  m.colorNode=coast.colour.mul(light)
  m.normalNode=bentNormal(cover.push.mul(.55).add(coast.push))
}

// The replacement grid keeps the exact same atlas UVs as the parent.
// Most of the harbour is open water, so only index triangles with land.
function harbourSurface(p:Grid,material:T.MeshStandardNodeMaterial,datum:ReturnType<typeof waterDatum>,gain:LightGain,area:Extent,wild=false){
  const pos=new Float32Array(p.surface.length*3),uv=new Float32Array(p.surface.length*2)
  const triangles:number[]=[],lakePatch=p.source!=='sheet'&&p.x0===-15872
  function face(a:number,b:number,c:number){
    if(p.surface[a]>0||p.surface[b]>0||p.surface[c]>0)triangles.push(a,b,c)
  }
  for(let j=0;j<p.rows;j++)for(let i=0;i<p.width;i++){
    const k=i+j*p.width,x=p.x0+i*p.step,z=p.z0+j*p.step
    pos[3*k]=x;pos[3*k+1]=p.surface[k];pos[3*k+2]=z
    uv[2*k]=(x-area.x)/area.width
    uv[2*k+1]=1-(z-area.z)/area.depth
    // San Martiño has its own finer mesh over exactly these cells.
    if(i+1<p.width&&j+1<p.rows&&!(lakePatch&&inRegion(x+4,z+4))){
      face(k,k+p.width,k+1)
      face(k+1,k+p.width,k+p.width+1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  g.setIndex(triangles)
  g.computeVertexNormals()
  // Use elevation to grade the darker wet edge of Rande and reduce the
  // white fringe from coarse coastal pixels. Preserve the atlas elsewhere.
  const lake=p.x0===-15872
  const surface=new T.MeshStandardNodeMaterial({map:material.map,roughness:1})
  const cover=landCover(materialColor.rgb)
  surface.colorNode=cover.colour.mul(gain)
  surface.normalNode=cover.normal
  // The harbours of the north sheet carry on the ground of their tile.
  if(p.source==='sheet'){
    if(wild)finish(surface,cover,openIsle(cover.colour,datum),gain)
    else surface.colorNode=shoreCover(cover.colour,datum).mul(gain)
    const mesh=new T.Mesh(g,surface)
    mesh.name='Xunta · '+p.x0+' '+p.z0+' · 8 m'
    return mesh
  }
  // Monteagudo shares the heath and granite. Its pale beaches keep the photo.
  if(p.x0===-15904)finish(surface,cover,isleCover(cover.colour),gain)
  // Monterreal has its own photograph, 0.75 m to the pixel. Rock and lawn
  // come out of it; only the belt of the tides is ours.
  if(p.source==='xunta'){
    for(let k=0;k<p.surface.length;k++)uv.set([(pos[3*k]-p.x0)/(p.east-p.x0),1-(pos[3*k+2]-p.z0)/(p.south-p.z0)],2*k)
    const photo=landPhoto('monterreal')
    photo.colorSpace=T.SRGBColorSpace
    photo.anisotropy=4
    surface.map=photo
    const strand=new Float32Array(p.surface.length)
    for(let k=0;k<strand.length;k++)strand[k]=monterrealSand(pos[3*k],pos[3*k+2],p.surface[k])
    g.setAttribute('strand',new T.BufferAttribute(strand,1))
    const survey=surveyCover(datum)
    finish(surface,cover,survey,gain)
    surface.roughnessNode=survey.wet.mul(.5).oneMinus()
  }
  if(p.source==='cabo')finish(surface,cover,capeCover(cover.colour,datum,true),gain)
  // Smoothly bound the added rock texture to the Atlantic face, keeping
  // the original colour and mapping at the edges and in the lagoon.
  const land=(x:number,z:number)=>Math.max(0,p.sample(x,z))
  const wall=lake?new Float32Array(p.surface.length):undefined
  if(p.x0===4320||p.x0===-15872){
    const tones=new Float32Array(p.surface.length*3)
    const normals=g.getAttribute('normal')
    for(let j=0;j<p.rows;j++)for(let i=0;i<p.width;i++){
      const k=i+p.width*j
      const fade=T.MathUtils.smoothstep(p.step*Math.min(i,j,p.width-i-1,p.rows-j-1),0,64)
      const dry=T.MathUtils.smoothstep(p.surface[k],-.6,6.5)
      const inland=T.MathUtils.smoothstep(p.surface[k],8,80)
      const slope=1-Math.min(1,Math.max(0,normals.getY(k)))
      if(p.x0===-15872){
        const x=pos[3*k],z=pos[3*k+2],y=p.surface[k]
        const sand=y<7&&((x> -14468&&x< -14174&&z>1920&&z<2920)||
          (x> -14408&&x< -14272&&z>3070&&z<3140)||
          (x> -14705&&x< -14390&&Math.abs(z-x-19244)<70))
        // A dark wet fringe and olive cover above the lagoon. Keep the
        // exposed granite of steeper facets and the open beach lighter.
        const patch=.6*noise(x/26,z/34)+.4*noise(x/12,z/14)
        const grass=(1-T.MathUtils.smoothstep(slope,.04,.27))*
          T.MathUtils.smoothstep(y,2,11)*(.15+patch*.85)
        const light=sand?.83+.24*patch:(.24+dry*.55)*(.68+.55*patch)
        // Preserve the orthophoto but shade gullies and exposed ridges
        // on Illa do Faro. Estimate curvature in the actual height grid.
        let granite=1
        if(x< -14600&&z>1560&&z<3770&&y>0&&fade>0){
          const aspect=T.MathUtils.smoothstep(slope,.035,.22)
          const neighbours=(p.surface[k-1]+p.surface[k+1]+p.surface[k-p.width]+p.surface[k+p.width])*.25
          const ridge=Math.tanh((y-neighbours)*.4)
          const joint=noise((x+.26*y+.11*z)/13,(z-.44*y)/18)
          const cover=T.MathUtils.smoothstep(y,2,13)*aspect
          granite+=cover*(-.17+.42*ridge+.65*(joint-.5))
        }
        let shrub=grass
        // Atlantic granite on either side of the Lago and below the
        // lighthouse. Fade before the protected beaches and the causeway.
        const lago=Math.min(x+15088,-14680-x,z-1560,2680-z)
        const faro=Math.min(x+15712,-14680-x,z-2580,3770-z,Math.max(-15224-x,z-3280))
        const band=Math.max(lago,faro)
        if(wall&&fade>0&&band>0&&y>0){
          const m=T.MathUtils.smoothstep(band,0,52)
          const rise=grade(land,x,z)
          const cover=heath(x,z,y,rise)
          if(lago>0)shrub+=T.MathUtils.smoothstep(lago,0,52)*(cover-grass)
          wall[k]=m*(1-.87*cover)*(.55+.45*T.MathUtils.smoothstep(rise,.09,.42))
        }
        const r=light*granite*(sand?1.04:1-.42*shrub)
        const g=light*granite*(sand?.96:1-.23*shrub)
        const b=light*granite*(sand?.75:.88-.57*shrub)
        tones[3*k]=1+(r-1)*fade
        tones[3*k+1]=1+(g-1)*fade
        tones[3*k+2]=1+(b-1)*fade
        continue
      }
      const shade=(.28+.42*dry+.24*inland)*(1-.36*slope)
      tones[3*k]=1+(shade*.92-1)*fade
      tones[3*k+1]=1+(shade-1)*fade
      tones[3*k+2]=1+(shade*.83-1)*fade
    }
    g.setAttribute('color',new T.BufferAttribute(tones,3))
    surface.vertexColors=true
    if(p.x0===-15872){
      // A second set of UVs is independent of both atlas and detail UVs.
      // Include elevation in the projection to avoid vertical smearing.
      const veins=new Float32Array(p.surface.length*2)
      for(let k=0;k<p.surface.length;k++){
        const x=pos[3*k],y=p.surface[k],z=pos[3*k+2]
        const bend=wall&&wall[k]>0?(noise(x/27,z/36)-.5)*.27:0
        veins[2*k]=(x+.63*y+.31*z)/31+bend
        veins[2*k+1]=(z-.84*y-.15*x)/23-.6*bend
      }
      g.setAttribute('uv1',new T.BufferAttribute(veins,2))
      if(wall&&surface instanceof T.MeshStandardNodeMaterial){
        g.setAttribute('cliffWeight',new T.BufferAttribute(wall,1))
        const strata=fractureMap()
        const joints=texture(strata,texcoord(1)).rgb
        const weight=attribute('cliffWeight','float')
        // The wash leaves a darker, smoother fringe. It moves with the
        // selected waterline even while the camera and clock are paused.
        const dry=smoothstep(.25,1.85,positionLocal.y.sub(datum).add(joints.r.mul(.55)))
        const wet=weight.mul(dry.oneMinus())
        const wallCover=landCover(materialColor.rgb,weight)
        g.setAttribute('sandWeight',new T.BufferAttribute(beachWeights(p),1))
        const sand=attribute('sandWeight','float')
        const grain=texture(stoneMap(),texcoord(1).mul(3.2)).r.sub(.8)
        const moisture=smoothstep(.08,1.17,positionLocal.y.sub(datum).add(grain.mul(.24))).oneMinus()
        const ivory=mix(vec3(.87,.83,.77),vec3(.39,.405,.395),moisture).mul(grain.mul(.23).add(1))
        // The burnt slopes and orange crags of Illa do Faro close the view
        // from San Martiño. Same photographed heath and granite as the beach.
        const bare=islandCover(weight.sub(besideMartino().mul(3.5))),island=bare.colour.mul(wet.mul(.48).oneMinus())
        surface.colorNode=mix(island,ivory,sand).mul(gain)
        surface.roughnessNode=mix(wet.mul(.58).oneMinus(),moisture.mul(-.49).add(.91),sand)
        surface.normalNode=bentNormal(wallCover.push.mul(.55).add(bare.push.mul(sand.oneMinus())))
        surface.aoNode=mix(1,joints.r.mul(.41).add(.67),weight)
      }
    }
  }
  // On tile 4-3 the white roof pixels also fall on the exposed incline
  // behind the modelled sheds. Tone down that short slope on the 8 m mesh
  // only, without repainting the chart, moving vertices or changing UVs.
  if(p.contains(market.x,market.z)){
    const shades=new Float32Array(p.surface.length*3).fill(1)
    const c=Math.cos(market.angle),s=Math.sin(market.angle)
    for(let k=0;k<p.surface.length;k++){
      if(p.surface[k]<=3.5||p.surface[k]>14)continue
      const x=pos[3*k]-market.x,z=pos[3*k+2]-market.z
      const u=x*c-z*s,v=x*s+z*c
      const edge=Math.min(u+74,-33-u,v+83,-10-v)
      if(edge<=0)continue
      const cover=T.MathUtils.smoothstep(edge,0,11)*T.MathUtils.smoothstep(p.surface[k],3.5,5)
      const mottling=.12*noise(u/9,v/12)
      shades[3*k]=1-cover*(.84-mottling)
      shades[3*k+1]=1-cover*(.82-mottling)
      shades[3*k+2]=1-cover*(.88-mottling)
    }
    g.setAttribute('color',new T.BufferAttribute(shades,3))
    surface.vertexColors=true
  }
  if(!lake&&p.source!=='xunta'&&p.source!=='cabo'){
    // Carry the selected tide into the local patches. Feather the
    // wet sheen at LOD joins. The sand of Rodeira has its own moving wash.
    const edge=new Float32Array(p.surface.length)
    for(let j=0,k=0;j<p.rows;j++)for(let i=0;i<p.width;i++,k++){
      const border=p.step*Math.min(i,j,p.width-1-i,p.rows-1-j)
      edge[k]=T.MathUtils.smoothstep(border,0,64)
      if(pos[3*k]>-4100&&pos[3*k]<-3140&&pos[3*k+2]<-1470)edge[k]=0
    }
    g.setAttribute('shoreFade',new T.BufferAttribute(edge,1))
    const u=positionLocal.x.add(positionLocal.z.mul(.31)).add(positionLocal.y.mul(.6))
    const v=positionLocal.z.sub(positionLocal.x.mul(.14)).sub(positionLocal.y.mul(.82))
    const grit=texture(stoneMap(),vec2(u.div(17),v.div(12))).r.sub(.8)
    const rise=positionLocal.y.sub(datum).add(grit.mul(.54))
    const wet=attribute('shoreFade','float').mul(smoothstep(.06,1.42,rise).oneMinus())
    // Harbours keep the shore of the tile around them. In Vigo it is rubble.
    const isle=p.x0< -12900,town=(p.source==='mdt'||p.source==='paseo')&&!isle&&p.x0!==4320
    const coast=isle?isleCover(cover.colour):undefined
    if(coast)surface.normalNode=bentNormal(cover.push.mul(.55).add(coast.push))
    let dry:typeof cover.colour|ReturnType<typeof mix>=town?shoreCover(cover.colour,datum,p.contains(-480,560),p.source==='paseo'):coast?coast.colour:cover.colour
    if(p.contains(market.x,market.z)){
      // PNOA water pixels wrap over the landward root of the Cangas arm.
      // Give just this 8 m patch a granite footing. Do not repaint the
      // chart, lower the collision grid or move the selected tide.
      const dx=positionLocal.x.add(4768),dz=positionLocal.z.add(1618)
      const bank=smoothstep(38,60,dx.abs()).oneMinus().mul(smoothstep(28,54,dz.abs()).oneMinus())
        .mul(smoothstep(4.3,8.2,positionLocal.y).oneMinus())
      const rock=texture(stoneMap(),vec2(u,v).div(4.7)).r
      const granite=vec3(.205,.192,.163).mul(rock.mul(.92).add(.27).add(grit.mul(.73)))
      dry=mix(dry,granite,bank)
    }
    surface.colorNode=dry.mul(gain).mul(wet.mul(p.x0===4320?.21:.43).oneMinus().add(grit.mul(wet).mul(.49)))
    surface.roughnessNode=wet.mul(.48).oneMinus()
    const island=p.x0===-6528&&p.z0===4256
    if(island||p.source==='vao'||p.source==='samil'||p.contains(breakwater.x,breakwater.z)){
      const sandAt=island?torallaSand:p.source==='vao'?vaoSand:p.source==='samil'?samilSand:alcabreSand
      // Colour this same patch on both sides of the waterline. The sand
      // follows the selected datum even if the photo arrives afterwards.
      const cover=new Float32Array(p.surface.length)
      for(let k=0;k<cover.length;k++)cover[k]=edge[k]*sandAt(pos[3*k],pos[3*k+2],p.surface[k])
      g.setAttribute('coveSand',new T.BufferAttribute(cover,1))
      const sand=attribute('coveSand','float')
      const grid=p.source==='samil'?vec2(v,u):vec2(u,v)
      const scars=texture(strandMap(),grid.div(vec2(22.41,16.73)))
      const fleck=texture(strandMap(),grid.mul(.222).add(scars.g.mul(.051))).r.sub(.77)
      const pale=mix(vec3(.734,.677,.552),vec3(.32,.293,.235),wet)
      // The wash moves with the selected tide. The line of dry seaweed
      // deposited higher up the beach stays behind after the tide ebbs.
      const distance=abs(positionLocal.y.sub(1.62).add(scars.g.sub(.5).mul(.8)).add(grit.mul(.23)))
      const wrack=smoothstep(.024,.26,distance).oneMinus().mul(scars.b).mul(.84)
      const tint=fleck.mul(.66).add(grit.mul(.21)).add(scars.r.sub(.77).mul(.74)).add(.979)
      const beach=mix(pale,vec3(.126,.092,.037),wrack).mul(tint)
      if(p.source==='vao'){
        const shoots=new Float32Array(cover.length)
        for(let k=0;k<shoots.length;k++)shoots[k]=edge[k]*vaoDune(pos[3*k],pos[3*k+2],p.surface[k])
        g.setAttribute('marram',new T.BufferAttribute(shoots,1))
        const leaves=vec3(.226,.217,.092).mul(fleck.mul(.45).add(grit.mul(.78)).add(1))
        const dune=mix(beach,leaves,attribute('marram','float'))
        surface.colorNode=mix(surface.colorNode,dune.mul(gain),sand)
      }else surface.colorNode=mix(surface.colorNode,beach.mul(gain),sand)
      surface.roughnessNode=mix(surface.roughnessNode,wet.mul(-.51).add(.87).add(fleck.mul(.14)),sand)
    }
  }
  const mesh=new T.Mesh(g,surface)
  mesh.name=p.x0===-6528&&p.z0===4256?'Toralla · MDT25 a paso de 8 m':
    p.source==='vao'?'O Vao · A Fontaíña · perfil de playa sobre relieve de 32 m':
    p.source==='samil'?'Samil · perfil de playa sobre relieve de 32 m':
    p.source==='paseo'?'Baiona · frente marítimo sobre relieve de 32 m':
    p.source==='san-simon'?'San Simón · interpolación de 32 m y canal recreado':
    'MDT05 · '+p.x0+' '+p.z0+' · 8 m'
  return mesh
}

// A single surface feeds drawing, collision and the chart. Per-tile texture
// detail is optional. Navigation remains available while a new tile loads.
export const bounds:Extent=vigo

export function splashZone(rock:T.MeshStandardNodeMaterial){
  const level=waterDatum()
  const grain=texture(stoneMap()).r.sub(.8).mul(.38)
  const dry=smoothstep(.06,.94,positionWorld.y.sub(level).add(grain))
  rock.colorNode=materialColor.rgb.mul(dry.mul(.38).add(.62))
  rock.roughnessNode=dry.mul(.48).add(.37)
  return (metres:number)=>{level.value=metres}
}

async function openSheet(sheet:Sheet,loader:T.TextureLoader){
  const from=async(name:string)=>{
    const answer=await fetch(stamped('./geodata/'+name))
    if(!answer.ok)throw Error(answer.status+' '+name)
    return answer.arrayBuffer()
  }
  const [field,atlas]=await Promise.all([
    sheet.relief?Promise.all([sheet.relief,...sheet.patches].map(from)).then(([relief,...patches])=>sheetField(relief,patches)):
      coastField(encoded,[harbours,archipelago,alcabre,toralla,monterreal,headlands].join('\n')),
    loader.loadAsync('./geodata/'+sheet.atlas)
  ])
  const {x0,z0,east,south}=field.base
  if(x0!==sheet.x||z0!==sheet.z||east!==x0+sheet.width||south!==z0+sheet.depth)throw Error('El atlas y la malla no comparten extensión')
  atlas.colorSpace=T.SRGBColorSpace
  atlas.anisotropy=4
  return {...field,sheet,atlas}
}

export async function loadTerrain(scene:T.Scene,sky:T.Color):ReturnType<typeof loadFar>{
  if(far)return loadFar(scene,far,sky)
  const loader=new PhotoLoader()
  const fields=(await Promise.all(sheets.map((sheet,i)=>openSheet(sheet,loader).catch(error=>{
    // Without the first sheet there is no game. Without another, the map
    // ends where it ends.
    if(!i)throw error
    console.warn('Sin la lámina '+sheet.id)
  })))).filter(f=>f!==undefined)
  const height=joinSheets(fields),peak=Math.max(...fields.map(f=>f.peak))
  const datum=waterDatum()
  // Full photographs, handed from tile to tile. three 0.180 breaks materials
  // that share a shader when one of their textures is disposed: never do it.
  type Print={map:T.Texture,size:number,free:boolean}
  const wide=({picture,levels}:Photograph)=>levels?.[0].width??picture.width
  const prints:Print[]=[]
  function print(photo:Photograph){
    let s=prints.find(s=>s.free&&s.size===wide(photo))
    if(!s){
      s={map:prints[0].map.clone(),size:wide(photo),free:false}
      prints.push(s)
    }
    s.free=false
    show(s.map,photo)
    return s
  }
  const photos:Photo[]=fields.map(({sheet:{x,z,width,depth},atlas})=>({x,z,width,depth,image:sheetOf(atlas).picture as HTMLImageElement}))
  const tiles:Array<{cx:number,cz:number,update:(distance:number)=>void}>=[]
  let loaded=0
  const levels=new Map<string,number>()
  const span=128
  function lay({sheet,base,patches,atlas}:typeof fields[number]){
  const {width,rows,x0,z0,step,surface:meshHeights}=base
  const first=tileAt(x0,z0),corner=tileCorner('0-0')
  if(tileCorner(first).x!==x0||tileCorner(first).z!==z0)throw Error('Lámina fuera de las teselas '+sheet.id)
  const gain=slopeLight(base)
  let contact:ReturnType<typeof groundContact>|undefined
  function ground(map:T.Texture,illumination:LightGain=gain){
    const m=new T.MeshStandardNodeMaterial({map,roughness:1})
    const cover=landCover(materialColor.rgb)
    m.colorNode=cover.colour.mul(illumination)
    m.normalNode=cover.normal
    return m
  }
  const material=ground(atlas)

  // All levels retain the perimeter samples. Fan triangles connect these
  // vertices to the coarser interior without vertical gaps at LOD changes.
  function tile(col:number,row:number){
    const nx=Math.min(span,width-1-col),nz=Math.min(span,rows-1-row)
    const stride=nx+1
    const inserts=patches.filter(p=>p.x0>=x0+col*step&&p.east<=x0+(col+nx)*step&&
      p.z0>=z0+row*step&&p.south<=z0+(row+nz)*step)
    const fine:T.Mesh<T.BufferGeometry,T.MeshStandardNodeMaterial|T.MeshStandardNodeMaterial[]>[]=[]
    // San Martiño splits its ground in three materials with one photograph.
    const repaint=(map:T.Texture,fresh=false)=>{
      for(const {material} of fine)for(const m of Array.isArray(material)?material:[material]){m.map=map;if(fresh)m.needsUpdate=true}
    }
    let present=false
    for(let j=0;j<=nz&&!present;j++){
      for(let i=0;i<=nx;i++)if(meshHeights[(row+j)*width+col+i]>0){present=true;break}
    }
    if(!present)return
    const count=stride*(nz+1)
    const west=x0+col*step,north=z0+row*step
    // Once its own photograph is here, a tile counts from its own corner.
    let local=false
    const pages:T.BufferGeometry[]=[]
    // Far tiles keep only the vertices they draw. The whole grid waits for
    // the boat to come near.
    function geometryOf(points:ArrayLike<number>){
    const pos=new Float32Array(points.length*3),normals=new Float32Array(points.length*3)
    const uv=new Float32Array(points.length*2)
    for(let q=0;q<points.length;q++){
      const i=points[q]%stride,j=Math.floor(points[q]/stride)
      const u=col+i,v=row+j,k=v*width+u
      const dx=(meshHeights[k+Number(u<width-1)]-meshHeights[k-Number(u>0)])/(2*step)
      const dz=(meshHeights[k+(v<rows-1?width:0)]-meshHeights[k-(v>0?width:0)])/(2*step)
      const len=Math.hypot(dx,1,dz)
      normals[3*q]=-dx/len;normals[3*q+1]=1/len;normals[3*q+2]=-dz/len
      pos[3*q]=x0+u*step;pos[3*q+1]=meshHeights[k];pos[3*q+2]=z0+v*step
      uv[2*q]=u/(width-1);uv[2*q+1]=1-v/(rows-1)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(pos,3))
    g.setAttribute('normal',new T.BufferAttribute(normals,3))
    g.setAttribute('uv',new T.BufferAttribute(uv,2))
    if(fort){
      const pale=new Float32Array(points.length)
      for(let k=0;k<pale.length;k++)pale[k]=monterrealSand(pos[k*3],pos[k*3+2],pos[k*3+1])
      g.setAttribute('monterrealBeach',new T.BufferAttribute(pale,1))
    }
    if(local)localUV(g,west,north)
    pages.push(g)
    return g
    }
    const wet=(a:number)=>meshHeights[(row+Math.floor(a/stride))*width+col+a%stride]<=0
    function indices(d:number){
      const list:number[]=[]
      function tri(a:number,b:number,c:number){
        if(!wet(a)||!wet(b)||!wet(c))list.push(a,b,c)
      }
      for(let j=0;j<nz;j+=d)for(let i=0;i<nx;i+=d){
        if(d===1&&inserts.length){
          const x=x0+(col+i+.5)*step,z=z0+(row+j+.5)*step
          if(inserts.some(p=>p.contains(x,z)))continue
        }
        const a=j*stride+i,b=a+d,c=a+d*stride,e=c+d
        if(d===1||(i>0&&j>0&&i+d<nx&&j+d<nz)){
          tri(a,c,b);tri(b,c,e)
        }else{
          const mid=(a+e)/2
          function side(p:number,delta:number,onEdge:boolean){
            if(!onEdge){tri(mid,p,p+d*delta);return}
            for(let n=0;n<d;n++)tri(mid,p+delta*n,p+delta*(n+1))
          }
          side(a,stride,i===0);side(c,1,j+d===nz)
          side(e,-stride,i+d===nx);side(b,-1,j===0)
        }
      }
      return list
    }
    let whole:T.BufferGeometry|undefined
    function geometryAt(d:number){
      const list=indices(d)
      if(d>2){
        const seat=new Map<number,number>()
        const order=list.map(k=>{
          let n=seat.get(k)
          if(n===undefined)seat.set(k,n=seat.size)
          return n
        })
        const g=geometryOf([...seat.keys()])
        g.setIndex(new T.Uint16BufferAttribute(order,1))
        return g
      }
      whole??=geometryOf(Array.from({length:count},(_,k)=>k))
      // Each LOD owns a stable index buffer. Switching the index of a mesh
      // already rendered by the WebGL fallback could leave its old draw range
      // cached until the next material / lighting change.
      const geometry=new T.BufferGeometry()
      for(const [key,attribute] of Object.entries(whole.attributes))geometry.setAttribute(key,attribute)
      geometry.setIndex(new T.Uint16BufferAttribute(list,1))
      return geometry
    }
    const name=tileKey((west-corner.x)/tileSpan,(north-corner.z)/tileSpan),wild=sheet.wild.includes(name)
    let light:LightGain=gain
    // Only the tiles of the capes pay for the closer ground.
    const cape=['2-1','2-2','2-3','2-6','3-6'].includes(name),fort=name==='2-6',isle=wild||name==='1-3'||isleTiles.includes(name)
    // The same finish before and after the photograph of the tile arrives.
    function dress(map:T.Texture){
      const m=ground(map,light)
      if(!cape){
        // Before its photograph, a tile has no detail to tell rock from sand.
        if(isle){const cover=landCover(materialColor.rgb);finish(m,cover,wild?openIsle(cover.colour,datum):isleCover(cover.colour),light)}
        else if(map!==atlas)m.colorNode=shoreCover(landCover(materialColor.rgb).colour,datum,name==='5-3').mul(light)
        return m
      }
      const cover=landCover(materialColor.rgb),swept=capeCover(cover.colour,datum),bare=swept.colour
      finish(m,cover,swept,light)
      if(!fort)return m
      const sand=attribute('monterrealBeach','float')
      const grain=texture(stoneMap(),positionLocal.xz.mul(.19)).r.sub(.8)
      const dry=smoothstep(.08,1.21,positionLocal.y.sub(datum).add(grain.mul(.32)))
      const ivory=mix(vec3(.38,.36,.29),vec3(.76,.69,.56),dry).mul(grain.mul(.27).add(1))
      m.colorNode=mix(bare,ivory,sand).mul(light)
      m.roughnessNode=sand.mul(dry.oneMinus()).mul(.56).oneMinus()
      return m
    }
    let tileMaterial=cape||isle?dress(atlas):material
    const cx=x0+(col+nx/2)*step,cz=z0+(row+nz/2)*step
    // Preserve the narrow headlands on the horizon, even at 15 km.
    const isles=sheet===vigo&&col<=span*2&&col>=span&&row>=span*3&&row<=span*5
    const groups=new Map<number,T.Mesh<T.BufferGeometry,T.MeshStandardNodeMaterial>>()
    let level=0,requested=false,photo:{image:HTMLImageElement,near?:Print,far:T.Texture}|undefined,wanted=false,asked=false
    // A tile left behind keeps a small copy and lends its sheet to the next
    // one, so that a long passage does not pile up photographs in a phone.
    function sharpen(distance:number){
      if(!photo)return
      wanted=distance<6800
      if(wanted===!!photo.near||asked)return
      const hang=(map:T.Texture)=>{tileMaterial.map=map;repaint(map)}
      if(photo.near){
        photo.near.free=true
        photo.near=undefined
        hang(photo.far)
        return
      }
      asked=true
      void packed(photo.image).then(sheet=>{
        asked=false
        if(photo&&wanted)hang((photo.near=print(sheet)).map)
      })
    }
    function update(distance:number){
      sharpen(distance)
      // At this range the haze leaves nothing of a hill.
      if(distance>40000){
        for(const mesh of groups.values())mesh.visible=false
        level=0
        return
      }
      const d=distance<4600?1:distance<9200||isles?2:distance<24000?4:8
      if(level!==d){
        if(d===1&&light===gain&&(name==='4-4'||name==='4-5')){
          contact??=groundContact(height)
          light=anchoredLight(gain,contact)
          tileMaterial=dress(tileMaterial.map??atlas)
          for(const mesh of groups.values())mesh.material=tileMaterial
        }
        let next=groups.get(d)
        if(!next){
          next=new T.Mesh(geometryAt(d),tileMaterial)
          next.name='Terreno '+name+' · '+(d*step)+' m'
          scene.add(next)
          groups.set(d,next)
        }
        for(const mesh of groups.values())mesh.visible=mesh===next
        if(d===1&&!fine.length)for(const patch of inserts){
          const mesh=harbourSurface(patch,tileMaterial,datum,light,sheet,wild)
          if(name==='6-2'&&patch.x0===4320)randeContact(scene,patch,mesh)
          if(tileMaterial.map!==atlas)localUV(mesh.geometry,west,north)
          fine.push(mesh)
          scene.add(mesh)
          if(sheet===vigo&&patch.x0===-15872){
            const beach=martinoLand(patch,tileMaterial.map??atlas)
            if(tileMaterial.map===atlas){
              const {position,uv}=beach.geometry.attributes
              for(let i=0;i<uv.count;i++)uv.setXY(i,(position.getX(i)-bounds.x)/bounds.width,1-(position.getZ(i)-bounds.z)/bounds.depth)
            }
            bayMap(patch)
            fine.push(beach)
            scene.add(beach)
          }
        }
        for(const mesh of fine)mesh.visible=d===1
        level=d
        levels.set(name,d*step)
      }
      if(requested||distance>4900||!sheet.photos.includes(name))return
      requested=true
      void loadOrtho(loader,name).then(fresh=>{
        fresh.colorSpace=T.SRGBColorSpace
        fresh.anisotropy=4
        const sheet=sheetOf(fresh),image=sheet.picture as HTMLImageElement
        // A new tile also takes the sheet of one left behind, before the
        // graphics card hears of its own: a passage to Corrubedo would
        // otherwise pile up 12 MB for each tile on the way.
        const own=prints.some(s=>s.free&&s.size===wide(sheet))?print(sheet):{map:fresh,size:wide(sheet),free:false}
        if(!prints.includes(own))prints.push(own)
        const map=own.map
        // The two near LODs share this UV attribute.
        local=true
        for(const g of pages)localUV(g,west,north)
        tileMaterial=dress(map)
        for(const mesh of groups.values())mesh.material=tileMaterial
        for(const mesh of fine){
          localUV(mesh.geometry,west,north)
        }
        repaint(map,true)
        image.dataset.tile=tileName(name)
        const small=document.createElement('canvas')
        small.width=small.height=384
        small.getContext('2d')!.drawImage(image,0,0,384,384)
        const far=new T.CanvasTexture(small)
        far.colorSpace=T.SRGBColorSpace
        photo={image,near:own,far}
        photos.push({x:west,z:north,width:4096,depth:4096,image})
        loaded++
      },()=>console.warn('Se conserva el mosaico base en '+name))
    }
    tiles.push({cx,cz,update})
  }
  for(let j=0;j<rows-1;j+=span)for(let i=0;i<width-1;i+=span)tile(i,j)
  }
  fields.forEach(lay)
  let lastX=Infinity,lastZ=Infinity
  function updateTerrain(x:number,z:number,level:number){
    datum.value=shoreLevel.value=level
    if(Math.abs(lastX-x)+Math.abs(lastZ-z)<64)return
    lastX=x;lastZ=z
    for(const t of tiles)t.update(Math.hypot(t.cx-x,t.cz-z))
  }
  const finest=fields.flatMap(f=>f.patches)
  function detailAt(x:number,z:number){
    const tile=tileAt(x,z)
    const spacing=levels.get(tile)
    return {tile,step:spacing===32&&finest.some(p=>p.contains(x,z))?8:spacing,loaded}
  }
  function ridge(eye:T.Vector3){
    if(detailAt(eye.x,eye.z).step!==8)return
    const patch=finest.find(p=>p.contains(eye.x,eye.z))
    if(patch)return ridgeScreen(patch,eye)
  }
  return {height,peak,updateTerrain,detailAt,ridge,photos,plates:photos.slice(0,fields.length),loaded:()=>loaded}
}
