import * as T from 'three/webgpu'
import {cameraViewMatrix,materialColor,max,mix,normalLocal,normalView,positionLocal,positionViewDirection,smoothstep,texture,vec2,vec3,vec4} from 'three/tsl'

// The orthophoto stops at a few metres per pixel. Close to the shore the
// crowns of the scrub and the joints of the granite come from two seamless
// tiles (scripts/costa/suelo.py): slope in red and green, shade in blue.
// Their mipmaps average to a flat, neutral tone, so the photo takes over
// with distance and no pattern repeats on the skyline.
const tiles=new Map<string,T.Texture>()
export function landTile(name:'monte'|'roca'){
  let map=tiles.get(name)
  if(!map){
    // A neutral pixel stands in until the file lands.
    map=new T.TextureLoader().load('./geodata/'+name+'.webp')
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=4
    tiles.set(name,map)
  }
  return map
}

export function landCover(photo:typeof materialColor.rgb){
  const p=positionLocal,n=normalLocal
  const light=photo.dot(vec3(.25,.6,.15))
  // Dark, never bluish pixels are scrub and wood; roofs, roads and sand stay.
  const green=smoothstep(.19,.34,light).oneMinus()
    .mul(smoothstep(-.012,.012,photo.g.sub(max(photo.r.mul(.93),photo.b))))
  const steep=smoothstep(.10,.30,n.y.oneMinus())
  const crowns=texture(landTile('monte'),p.xz.div(83))
  const groves=texture(landTile('monte'),vec2(p.x.mul(.8).add(p.z.mul(.6)),p.z.mul(.8).sub(p.x.mul(.6))).div(391))
  const side=smoothstep(.35,.65,n.x.abs().div(n.x.abs().add(n.z.abs()).add(.001)))
  const along=mix(p.x,p.z,side)
  const rock=texture(landTile('roca'),vec2(along.add(p.y.mul(.21)),p.y.mul(1.18)).div(31))
  const crag=texture(landTile('roca'),vec2(along.sub(p.y.mul(.37)),p.y).div(137))
  const wood=green.mul(steep.mul(.75).oneMinus())
  const canopy=crowns.b.mul(1.55).add(.18).mul(groves.b.mul(.9).add(.52))
  const stone=rock.b.mul(1.3).add(.38).mul(crag.b.mul(1.5).add(.28))
  const tint=mix(vec3(1),vec3(.90,1.04,.70),wood)
  const colour=photo.mul(tint).mul(mix(1,canopy,wood)).mul(mix(1,stone,steep))
  // Tilt the shading normal by both reliefs in world axes.
  const leaf=crowns.rg.mul(2).sub(1).mul(.95).add(groves.rg.mul(2).sub(1).mul(.6)).mul(wood)
  const face=rock.rg.mul(2).sub(1).mul(1.1).add(crag.rg.mul(2).sub(1).mul(1.2)).mul(steep)
  const push=vec3(leaf.x.add(face.x.mul(side.oneMinus())),face.y.negate(),leaf.y.add(face.x.mul(side)))
  // Never let it turn away from the eye: that leaves a white rim at sunset.
  const bent=normalView.add(cameraViewMatrix.mul(vec4(push,0)).xyz).normalize()
  const normal=bent.add(positionViewDirection.mul(bent.dot(positionViewDirection).oneMinus().sub(.85).max(0))).normalize()
  return {colour,normal}
}
