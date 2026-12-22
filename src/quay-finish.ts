import * as T from 'three/webgpu'
import {materialColor,mix,normalWorldGeometry,positionWorld,smoothstep,texture,uniform,uv,vec2,vec3} from 'three/tsl'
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
    const light=61+37*stone+19*patina+22*(grain-.5)-75*run
    const edge=joint===0?.52:y%16===1?1.27:1
    return [light*edge,run*430,85*grain+105*patina+65*stain]
  })
  map.wrapS=T.RepeatWrapping
  return map
}

// One fixed wall. The wet lip changes colour and roughness at the current
// datum while the joints and the rusty drainage streaks stay in place.
export function quayFinish(){
  const level=uniform(0)
  const wall=new T.MeshStandardNodeMaterial()
  const normal=normalWorldGeometry
  const along=positionWorld.x.mul(normal.z).sub(positionWorld.z.mul(normal.x))
  const stone=texture(masonry(),vec2(along.div(12),positionWorld.y.add(1.3).div(6)))
  const rise=positionWorld.y.sub(level).add(stone.b.sub(.5).mul(.67))
  const dry=smoothstep(.15,1.03,rise)
  const salt=smoothstep(.76,1.02,rise).mul(smoothstep(1.02,1.24,rise).oneMinus())
  const stain=mix(vec3(1,.971,.887),vec3(.82,.48,.24),stone.g)
  const tone=mix(vec3(.235,.306,.217),stain,dry).add(salt.mul(.145))
  const shade=smoothstep(.917,1,uv().y).mul(.32).oneMinus()
  wall.colorNode=materialColor.rgb.mul(stone.r).mul(tone).mul(shade)
  wall.roughnessNode=dry.mul(.45).add(.42)
  return {wall,level}
}

export function quayPad(){
  const map=tile(128,128,(x,y)=>{
    const u=x%32,edge=Math.min(u,31-u),end=Math.min(y,127-y)
    const bolt=Math.hypot(u-15.5,end-12)
    const light=bolt<2?47:bolt<4?6:bolt<5?155:
      edge<2?47:edge<4?(u<16?102:248):end<4?96:198-26*noise(x*.45,y*.16)+33*noise(x,y)
    return [light,light,light]
  })
  return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.043,roughness:.67})
}

export function shutter(){
  const map=tile(128,128,(x,y)=>{
    const u=Math.min(x,127-x)
    const shadow=Math.min(1,.48+.055*u,.39+.044*(127-y))
    const panel=y%12
    const light=(panel<2?123:panel===2?245:216-17*noise(x/5,y/49))*shadow
    const rust=Math.max(0,noise(x/2,y/33)-.56)*Math.max(0,1-y/53)
    return [light+23*rust,light-85*rust,light-157*rust]
  })
  return new T.MeshStandardMaterial({map,roughness:.72,metalness:.09})
}
