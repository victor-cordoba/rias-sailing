import * as T from 'three/webgpu'
import {cameraViewMatrix,materialColor,mix,normalViewGeometry,normalWorldGeometry,positionView,positionWorld,select,
  smoothstep,texture,uniform,vec2,vec3,vec4} from 'three/tsl'
import {PhotoLoader} from './photo-pack.ts'
import {sunward,sunShare} from './daylight.ts'
import {alemanFrame} from './rande-aleman.ts'
import {cargoFrame} from './rande-cargadero.ts'
import {berthWidth,caissons,pierAngle,pierLength,shoe,spanFloor,startPier,track} from './rande-cargadero-site.ts'

const names=['hormigon','hormigon-relieve','lavado','acero','acero-relieve'] as const
type Maps=Record<typeof names[number],T.Texture>
type Tide=ReturnType<typeof tide>
function tide(){return uniform(0)}

// The ghost of the 2014 lettering stays on the landward face of each
// caisson. A single mask on the concrete avoids a second coplanar surface.
function letters(){
  if(typeof document==='undefined')return new T.Texture()
  const canvas=document.createElement('canvas')
  canvas.width=768
  canvas.height=288
  const draw=canvas.getContext('2d')!
  draw.fillStyle='black'
  draw.fillRect(0,0,768,288)
  draw.font='bold 78px sans-serif'
  draw.fillStyle='white'
  draw.textAlign='center'
  for(const [i,s] of ['MINERO SIDERURGICA','DE PONFERRADA S.A.','COTO WAGNER'].entries()){
    const width=685/s.length
    for(let j=0;j<s.length;j++)draw.fillText(s[j],41+(j+.5)*width,268-96*i,width*.79)
  }
  const map=new T.CanvasTexture(canvas)
  map.anisotropy=4
  return map
}

function weathered(maps:Maps,level:Tide){
  const masonry=new T.MeshStandardNodeMaterial(),iron=new T.MeshStandardNodeMaterial()
  const c=Math.cos(pierAngle),s=Math.sin(pierAngle)
  const axis=vec3(c,0,-s),shore=vec3(s,0,c)
  const p=positionWorld.sub(vec3(startPier.x,0,startPier.z))
  const u=p.dot(axis),w=p.dot(shore),y=p.y
  const n=normalWorldGeometry,face=n.dot(shore)
  const cross=n.dot(axis).abs().greaterThan(face.abs()),horizontal=n.y.abs().greaterThan(.71)
  const surface=select(horizontal,vec2(u,w),vec2(select(cross,w,u),y))
  // World metres rather than the UVs of the unit extrusion. Each projected
  // plane has a matching basis for the two signed normal components.
  const lateral=select(horizontal,axis,select(cross,shore,axis))
  const rise=select(horizontal,shore,vec3(0,1,0))
  const distance=positionView.length()
  const grain=smoothstep(50,220,distance).oneMinus()
  function relief(map:T.Texture,scale:number){
    const data=texture(map,surface.div(scale))
    const slope=data.rg.sub(128/255).mul(grain).mul(1.56)
    const world=lateral.mul(slope.x).add(rise.mul(slope.y))
    const view=cameraViewMatrix.mul(vec4(world.sub(n.mul(n.dot(world))),0)).xyz
    return {normal:normalViewGeometry.add(view).normalize(),rough:data.b}
  }

  const stone=texture(maps.hormigon,surface.div(2)).rgb
  const grainStone=relief(maps['hormigon-relieve'],2)
  const wash=texture(maps.lavado,surface.div(vec2(5.82,7.65))).rgb
  const stain=texture(maps.lavado,surface.div(vec2(19.4,12.1)).add(.254)).g
  const leak=texture(maps.lavado,surface.mul(vec2(.29,.066)).add(vec2(.19,.48))).g
  const speckle=wash.g.sub(.136).mul(.71).add(stone.g.sub(.2).mul(1.34))
    .add(stain.sub(.143).mul(1.21)).add(leak.sub(.12).mul(.84))
  // The tide moves wet sheen. Paint, leaching, salt and the maximum
  // growth band are marks on the stone, fixed to the datum.
  const wet=smoothstep(.02,.83,y.sub(level).add(speckle)).oneMinus()
  const algae=smoothstep(.51,1.14,y.add(speckle)).oneMinus()
  const salt=smoothstep(.12,.37,speckle.add(y.sub(1.05)).abs()).oneMinus()
  const course=u.div(caissons[1]).floor()
  const along=u.sub(course.mul(caissons[1])).div(shoe.length)
  const front=smoothstep(.89,.99,face).mul(smoothstep(9.24,9.4,w))
    .mul(smoothstep(9.58,9.77,w).oneMinus()).mul(smoothstep(4.04,4.22,y).oneMinus())
    .mul(smoothstep(1.08,1.7,y.add(speckle)))
  const atlas=texture(letters(),vec2(along,y.sub(1.24).div(3.15).clamp(0,1).add(course).div(3))).r
  const remains=smoothstep(.025,.244,wash.r.mul(.53).add(stain.mul(.31)).add(leak.mul(.16)))
  const paint=vec3(.52,1.06,.28).add(vec3(3.1,2.56,1.83).mul(atlas).mul(remains))
  const tone=mix(vec3(1.19,1.16,1.05),paint,front.mul(remains.mul(.5).add(.5)))
  const mottling=stone.mul(3.1).add(vec3(.38,.42,.44)).mul(wash.mul(.92).add(.78)).mul(stain.mul(1.3).add(.78))
  // Project the actual lower chords, the diaphragms and the conveyor onto
  // the stone. These remain outside the moving boat's small shadow camera.
  const above=sunward.y.max(.09),intoU=sunward.dot(axis).div(above),intoW=sunward.dot(shore).div(above)
  const toFoot=y.negate().add(spanFloor+.22).max(0)
  const projectedU=u.add(toFoot.mul(intoU)),projectedW=w.add(toFoot.mul(intoW))
  const bay=pierLength/20
  const support=projectedU.div(bay).add(.5).fract().sub(.5).abs().mul(bay)
  const chord=projectedW.abs().sub(berthWidth/2-.22).abs()
  const below=smoothstep(.081,.31,support.min(chord)).oneMinus()
    .mul(smoothstep(5.92,6.19,projectedW.abs()).oneMinus())
    .mul(smoothstep(pierLength/2,pierLength/2+.27,projectedU.sub(pierLength/2).abs()).oneMinus())
  const toBelt=y.negate().add(track-.34).max(0)
  const belt=smoothstep(1.06,1.37,w.add(toBelt.mul(intoW)).sub(2.59).abs()).oneMinus()
    .mul(smoothstep(pierLength/2,pierLength/2+.27,u.add(toBelt.mul(intoU)).sub(pierLength/2).abs()).oneMinus())
  const shade=below.max(belt).mul(smoothstep(.025,.24,n.dot(sunward))).mul(sunShare.clamp(0,1))
  const roof=smoothstep(4.75,7.98,w.abs()).oneMinus().mul(smoothstep(3.2,7.7,y))
  const pitch=u.sub(course.mul(caissons[1])).sub(shoe.length*.5).abs()
  const under=smoothstep(1.17,2.35,pitch.sub(shoe.length*.5-1.87).abs()).oneMinus()
  const drips=under.mul(smoothstep(.6,4.15,y)).mul(smoothstep(.015,.31,leak).oneMinus())
  const dry=tone.mul(mottling).mul(mix(vec3(1),vec3(.67,.42,.25),drips)).add(salt.mul(.19))
  const weather=mix(dry,dry.mul(vec3(.34,.48,.34)),algae).mul(wet.mul(.46).oneMinus())
  const near=smoothstep(680,2110,distance).oneMinus()
  masonry.colorNode=materialColor.rgb.mul(mix(vec3(1),weather.mul(shade.mul(.7).oneMinus()),near))
  masonry.aoNode=roof.mul(.32).add(under.mul(.22).mul(smoothstep(2.8,4.27,y))).mul(near).oneMinus()
  masonry.roughnessNode=grainStone.rough.mul(wet.mul(.54).oneMinus()).clamp(.24,.98)
  masonry.normalNode=grainStone.normal

  const steel=texture(maps.acero,surface.div(1.25)).rgb
  const grainSteel=relief(maps['acero-relieve'],1.25)
  const rust=smoothstep(.013,.17,steel.r.sub(steel.b).add(stain.mul(.22)).sub(.034))
  const corrosion=mix(vec3(.98,1.05,1.12),vec3(1.08,.75,.5),rust)
  const flecks=steel.r.mul(2.25).add(.62).mul(wash.g.add(.84))
  iron.colorNode=materialColor.rgb.mul(mix(vec3(1),corrosion.mul(flecks),near))
  iron.metalnessNode=rust.mul(-.46).add(.53)
  iron.roughnessNode=grainSteel.rough.mul(.76).add(rust.mul(.18)).clamp(.31,.96)
  iron.normalNode=grainSteel.normal
  return {masonry,iron}
}

// Use the ordinary materials at a distance and while photos are in flight.
// A dropped request must not turn the cargo terminal black. Only a camera
// that actually selects a detailed LOD should request the five maps.
function loadPhotos(level:Tide,apply:(paint:ReturnType<typeof weathered>,maps:Maps)=>void){
  const maps={} as Maps
  let remaining=names.length
  for(const key of names){
    const colour=!key.endsWith('-relieve')
    const loader=new PhotoLoader({colour})
    const map=loader.load('./geodata/coto-'+key+'.webp',()=>{
      if(--remaining===0)apply(weathered(maps,level),maps)
    })
    if(colour)map.colorSpace=T.SRGBColorSpace
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=4
    maps[key]=map
  }
}

export function loadingPier(level=tide(),onMaps?:(maps:Maps)=>void){
  const plain={masonry:new T.MeshStandardMaterial({roughness:.85}),iron:new T.MeshStandardMaterial({roughness:.74,metalness:.17})}
  const lod=cargoFrame(plain)
  if(typeof document==='undefined')return lod
  const advance=lod.update.bind(lod)
  lod.update=camera=>{
    advance(camera)
    if(lod.getCurrentLevel()>1)return
    lod.update=advance
    loadPhotos(level,(paint,maps)=>{
      for(const {object} of lod.levels.slice(0,2))for(const mesh of object.children){
        if(mesh instanceof T.InstancedMesh)mesh.material=mesh.material===plain.masonry?paint.masonry:paint.iron
      }
      onMaps?.(maps)
    })
  }
  return lod
}

// Dos emplazamientos independientes. Solo el de Coto Wagner llega al mar.
export function loadingPiers(level=tide()){
  const old=alemanFrame()
  return [loadingPier(level,old.paint),old.lod] as const
}
