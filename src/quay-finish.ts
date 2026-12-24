import * as T from 'three/webgpu'
import {attribute,materialColor,mix,normalGeometry,normalWorldGeometry,positionWorld,smoothstep,texture,uniform,uv,varying,vec2,vec3} from 'three/tsl'
import {skyShare} from './daylight.ts'
import {landTile} from './land-cover.ts'
import {noise} from './noise.ts'

// Original procedural finishes in linear space. One tile for a stretch of
// dressed stone, one for rubber pads and one for sectional steel shutters.
function tile(w:number,h:number,paint:(x:number,y:number)=>number[]){
  const bytes=new Uint8ClampedArray(w*h*4)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const [r,g,b]=paint(i,j)
    const k=(j*w+i)*4
    bytes[k]=r
    bytes[k+1]=g
    bytes[k+2]=b
    bytes[k+3]=255
  }
  const map=new T.DataTexture(new Uint8Array(bytes.buffer),w,h)
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.anisotropy=2
  map.needsUpdate=true
  return map
}

// 12 m × 6 m. Red stores reflectance, green the mineral runs and blue
// the irregular edge of the spray. Offset the courses without a seam.
export function masonry(){
  const map=tile(384,192,(x,y)=>{
    const row=y>>4,u=(x+Math.floor(noise(row,42)*38))%384
    const joint=Math.min(u%48,47-u%48,y%16,15-y%16)
    const stone=noise(Math.floor(u/48),row)
    const grain=noise(x,y)
    const patina=noise(x/22,y/8)
    const stain=noise(x/4,y/93)*.35+noise(x/17,y/75)*.65
    const run=Math.max(0,stain-.55)*Math.min(1,y/110)
    const fleck=noise(x/1.7,y/1.7)
    const light=56+49*stone+27*patina+31*(grain-.5)-72*run-17*fleck
    const edge=joint===0?.43:y%16===1?1.41:joint===1&&fleck<.3?.66:1
    return [light*edge,run*430,85*grain+105*patina+65*stain]
  })
  map.wrapS=T.RepeatWrapping
  return map
}

// Offsets match the fender rows installed on the two local box faces.
// The other faces have no repeat. Keep one attribute per sector so the
// small return walls and the concrete dolphins never pick up stray marks.
export const padStart=8,padPitch=15,fishPitch=13
export type FenderRows={front?:number,returnHalf?:number}
export function wallGeometry(rows:readonly FenderRows[]){
  const geometry=new T.BoxGeometry()
  const band=new T.InstancedBufferAttribute(new Float32Array(3*rows.length),3)
  rows.forEach(({front=0,returnHalf=0},i)=>{
    const last=Math.max(0,Math.ceil((front-padStart)/padPitch)-1)
    band.setXYZ(i,front,last,returnHalf)
  })
  geometry.setAttribute('fenders',band)
  return geometry
}

function padShadow(){
  const row=attribute('fenders','vec3')
  const n=normalGeometry
  // BoxGeometry reverses U on the -Z and +X faces. Compute the bay
  // coordinate before interpolation and the nearest pad afterwards.
  const span=varying(vec2(uv().x.oneMinus().mul(row.x).sub(padStart),
    uv().x.sub(.5).mul(row.z).mul(2)))
  const faces=varying(vec3(n.z.negate().max(0).mul(row.x.min(1)),n.x.max(0).mul(row.z.min(1)),row.y))
  const centre=span.x.div(padPitch).add(.5).floor().max(0).min(faces.z).mul(padPitch)
  const end=span.y.div(fishPitch).round().clamp(-4,4).mul(fishPitch)
  const front=smoothstep(.26,1.13,span.x.sub(centre).abs()).oneMinus().mul(faces.x)
  const side=smoothstep(.85,2.49,span.y.sub(end).abs()).oneMinus().mul(faces.y)
  return front.add(side)
}

// One fixed wall. The wet lip changes colour and roughness at the current
// datum while the joints and the rusty drainage streaks stay in place.
export function quayFinish(){
  const level=uniform(0)
  const wall=new T.MeshStandardNodeMaterial()
  const plain=new T.MeshStandardNodeMaterial()
  const normal=normalWorldGeometry
  const along=varying(positionWorld.x.mul(normal.z).sub(positionWorld.z.mul(normal.x)))
  const blocks=masonry()
  const stone=texture(blocks,vec2(along.div(12),positionWorld.y.add(1.3).div(6)))
  // A second, longer scale interrupts the weathering without stretching
  // the stone courses or changing the waterline on the collision mesh.
  const mottling=texture(blocks,vec2(along.div(53),positionWorld.y.add(2).div(11)))
  const rise=positionWorld.y.sub(level).add(stone.b.sub(.5).mul(.66)).add(mottling.b.sub(.5).mul(1.12))
  const dry=smoothstep(.15,1.03,rise)
  const salt=smoothstep(.76,1.02,rise).mul(smoothstep(1.02,1.24,rise).oneMinus())
  const stain=mix(vec3(1,.971,.887),vec3(.68,.38,.19),stone.g.mul(.45).add(mottling.g.mul(.74)))
  const tone=mix(vec3(.15,.226,.175),stain,dry).add(salt.mul(.166))
  const shade=smoothstep(.924,1,uv().y).mul(.53).oneMinus()
  const stoneColour=materialColor.rgb.mul(stone.r).mul(tone).mul(shade).mul(mottling.b.mul(.68).add(.64))
  plain.colorNode=stoneColour
  wall.colorNode=stoneColour.mul(padShadow().mul(.65).oneMinus())
  plain.roughnessNode=wall.roughnessNode=dry.mul(.51).add(.36)
  return {wall,plain,level}
}

export function quayPad(level=uniform(0)){
  const map=tile(128,128,(x,y)=>{
    const u=x%32,edge=Math.min(u,31-u),end=Math.min(y,127-y)
    const bolt=Math.hypot(u-15.5,end-12)
    const rub=noise(x*.024,y*.098)
    const light=bolt<2?203:bolt<4?22:bolt<5?155:
      edge<2?37:edge<4?(u<16?88:248):end<4?86:137-47*noise(x*.45,y*.16)+37*noise(x,y)+93*rub
    const rust=bolt<3?34:0
    return [light+rust,light,light-rust]
  })
  const pad=new T.MeshStandardNodeMaterial({map,bumpMap:map,bumpScale:.043})
  const dry=smoothstep(.17,1.03,positionWorld.y.sub(level))
  pad.colorNode=materialColor.rgb.mul(dry.mul(.57).add(.43))
  pad.roughnessNode=dry.mul(.41).add(.33)
  return pad
}

export function shutter(){
  const map=tile(128,128,(x,y)=>{
    const u=Math.min(x,127-x)
    const shadow=Math.min(1,.41+.064*u,.29+.027*(127-y),.57+.04*y)
    const panel=y%12
    const light=(panel<2?123:panel===2?245:216-17*noise(x/5,y/49))*shadow
    const rust=Math.max(0,noise(x/2,y/33)-.48)*Math.max(0,1-y/53)
    const scuff=noise(x*.19,y*.53)*27+noise(x*.43,y*.037)*14
    const tone=light-scuff
    return [tone+35*rust,tone-98*rust,tone-161*rust]
  })
  return new T.MeshStandardMaterial({map,roughness:.72,metalness:.09})
}

/** Painted walls of the working port. Dust and rain streaks on the coat, and
 *  the warm light of the apron on upright faces, which otherwise see only sky. */
export function portPaint(sky:T.Color){
  const material=new T.MeshStandardNodeMaterial({roughness:.85})
  const p=positionWorld,n=normalWorldGeometry,upright=smoothstep(.3,.8,n.y.abs()).oneMinus()
  const along=p.x.add(p.z)
  const broad=texture(landTile('roca'),vec2(along,p.y.mul(.7)).div(23)).b
  const streak=texture(landTile('roca'),vec2(along.div(8),p.y.div(70))).b
  const worn=mix(vec3(1),vec3(.80,.68,.56),smoothstep(.50,.82,streak).mul(.55))
  const coat=mix(vec3(1),worn.mul(broad.mul(.42).add(.78)).mul(vec3(1.04,.99,.91)),upright)
  material.colorNode=materialColor.rgb.mul(coat)
  material.emissiveNode=coat.mul(vec3(.085,.062,.033)).mul(vec3(uniform(sky)).dot(vec3(.3,.6,.1))).mul(upright).mul(skyShare)
  return material
}
