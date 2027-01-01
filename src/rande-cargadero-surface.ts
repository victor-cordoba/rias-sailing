import * as T from 'three/webgpu'
import {cameraViewMatrix,materialColor,mix,normalView,normalWorld,positionView,positionWorld,select,
  smoothstep,texture,uniform,vec2,vec3,vec4} from 'three/tsl'
import {PhotoLoader} from './photo-pack.ts'
import {cargoFrame} from './rande-cargadero.ts'
import {caissons,pierAngle,shoe,startPier} from './rande-cargadero-site.ts'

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
  const n=normalWorld,face=n.dot(shore)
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
    return {normal:normalView.add(view).normalize(),rough:data.b}
  }

  const stone=texture(maps.hormigon,surface.div(2)).rgb
  const grainStone=relief(maps['hormigon-relieve'],2)
  const wash=texture(maps.lavado,surface.div(vec2(5.82,7.65))).rgb
  const stain=texture(maps.lavado,surface.div(vec2(19.4,12.1))).g
  const speckle=wash.g.sub(.136).mul(1.78).add(stone.g.sub(.2).mul(1.24))
  // The tide moves wet sheen. Paint, leaching, salt and the maximum
  // growth band are marks on the stone, fixed to the datum.
  const wet=smoothstep(.02,.83,y.sub(level).add(speckle)).oneMinus()
  const algae=smoothstep(.83,1.51,y.add(speckle)).oneMinus()
  const salt=smoothstep(.12,.37,speckle.add(y.sub(1.49)).abs()).oneMinus()
  const course=u.div(caissons[1]).floor()
  const along=u.sub(course.mul(caissons[1])).div(shoe.length)
  const front=smoothstep(.89,.99,face).mul(smoothstep(9.24,9.4,w))
    .mul(smoothstep(9.58,9.77,w).oneMinus()).mul(smoothstep(4.04,4.22,y).oneMinus())
    .mul(smoothstep(1.08,1.7,y.add(speckle)))
  const atlas=texture(letters(),vec2(along,y.sub(1.24).div(3.15).clamp(0,1).add(course).div(3))).r
  const remains=smoothstep(.046,.28,wash.r.mul(.61).add(stain.mul(.39)))
  const paint=vec3(.45,.86,.288).add(vec3(2.7,2.23,1.48).mul(atlas).mul(remains))
  const tone=mix(vec3(1.19,1.16,1.05),paint,front.mul(remains.mul(.69).add(.28)))
  const mottling=stone.mul(3.1).add(vec3(.38,.42,.44)).mul(wash.mul(.92).add(.78)).mul(stain.mul(1.3).add(.78))
  const dry=tone.mul(mottling).add(salt.mul(.23))
  const weather=mix(dry,dry.mul(vec3(.34,.48,.34)),algae).mul(wet.mul(.46).oneMinus())
  const near=smoothstep(680,2110,distance).oneMinus()
  masonry.colorNode=materialColor.rgb.mul(mix(vec3(1),weather,near))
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
function loadPhotos(level:Tide,apply:(paint:ReturnType<typeof weathered>)=>void){
  const maps={} as Maps
  let remaining=names.length
  for(const key of names){
    const colour=!key.endsWith('-relieve')
    const loader=new PhotoLoader({colour})
    const map=loader.load('./geodata/coto-'+key+'.webp',()=>{
      if(--remaining===0)apply(weathered(maps,level))
    })
    if(colour)map.colorSpace=T.SRGBColorSpace
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=4
    maps[key]=map
  }
}

export function loadingPier(level=tide()){
  const plain={masonry:new T.MeshStandardMaterial({roughness:.85}),iron:new T.MeshStandardMaterial({roughness:.74,metalness:.17})}
  const lod=cargoFrame(plain)
  if(typeof document==='undefined')return lod
  const advance=lod.update.bind(lod)
  lod.update=camera=>{
    advance(camera)
    if(lod.getCurrentLevel()>1)return
    lod.update=advance
    loadPhotos(level,paint=>{
      for(const {object} of lod.levels.slice(0,2))for(const mesh of object.children){
        if(mesh instanceof T.InstancedMesh)mesh.material=mesh.material===plain.masonry?paint.masonry:paint.iron
      }
    })
  }
  return lod
}
