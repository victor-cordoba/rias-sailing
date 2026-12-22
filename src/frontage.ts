import * as T from 'three/webgpu'
import {attribute,dot,mix,normalGeometry,normalView,positionViewDirection,
  reflectVector,smoothstep,texture,uniform,uv,varying,vec2,vec3} from 'three/tsl'

type Style='house'|'facade'|'gallery'
type Block={matrix:T.Matrix4,storeys?:number}
const tiles=12,pitch=36

// Local dimensions before rotation. The narrow returns of a projecting
// gallery are solid. A corner can have different bay counts on either side.
// The address selects a whole-cell offset without advancing the port RNG.
export function frontageGrid({matrix,storeys}:Block,style:Style){
  const m=matrix.elements
  const width=Math.hypot(m[0],m[2]),depth=Math.hypot(m[8],m[10])
  const hash=Math.imul(Math.round(m[12]*10),73856093)^Math.imul(Math.round(m[14]*10),19349663)
  const offset=(hash>>>0)%(tiles*tiles)
  const bay=(style==='gallery'?2.48:style==='house'?3.08:3.35)+((hash>>>12)%7-3)*.093
  const count=(span:number)=>span<1.6?0:Math.max(1,Math.round(span/bay))
  return {across:count(width),along:count(depth),floors:storeys??Math.max(1,Math.round(m[5]/3.14)),offset}
}

// One layout per instance, one geometry per existing sector. Sharing the
// attribute across sectors would make Baiona overwrite Vigo on first entry.
export function frontageGeometry(parts:readonly Block[],style:Style){
  const g=new T.BoxGeometry()
  const grid=new T.InstancedBufferAttribute(new Float32Array(parts.length*4),4)
  parts.forEach((part,i)=>{
    const {across,along,floors,offset}=frontageGrid(part,style)
    grid.setXYZW(i,across,floors,along,offset)
  })
  g.setAttribute('frontage',grid)
  return g
}

// RGB is diffuse sRGB, A is a glass mask, never opacity. Each tile is one
// storey and one bay, bottom up. Blinds and curtains occlude the reflection.
// Mipmaps integrate both the millwork and the fraction of exposed glass.
export function frontageAtlas(style:Style){
  const size=tiles*pitch,bytes=new Uint8ClampedArray(size*size*4)
  let seed=style==='house'?2423:style==='facade'?5137:8039
  function rnd(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return seed/4294967296
  }
  const enclosed=style==='gallery',small=style==='house'
  for(let col=0;col<tiles;col++){
    const inset=enclosed?2:(small?9:6)+Math.floor(3*rnd())
    const lights=enclosed?3:small?2:col%3?2:3
    const sill=enclosed?6:small?9:8,head=enclosed?33:29
    const span=pitch-2*inset,frame=col%5===0?141:230
    const streaks=Array.from({length:pitch},()=>rnd())
    for(let row=0;row<tiles;row++){
      const tint=51+43*rnd(),wall=238+11*rnd()
      const shade=rnd(),bottom=head-Math.floor((head-sill)*(shade<.56?0:shade<.94?.1+.68*rnd():1))
      const slat=149+71*rnd(),curtain=rnd()<.37?3+Math.floor(5*rnd()):0
      const crack=rnd()<.19?Math.floor(rnd()*lights):-1
      for(let y=0;y<pitch;y++)for(let x=0;x<pitch;x++){
        const k=4*((row*pitch+y)*size+col*pitch+x)
        const edge=Math.min(x,pitch-1-x)-inset
        const grit=(rnd()-.5)*13
        const rain=streaks[x]*Math.max(0,7-y)
        let r=wall+grit-rain,g=r,b=r-3,glass=0
        if(edge>=0&&y>=sill&&y<head){
          const u=(x-inset)*lights/span,lane=Math.floor(u),bar=u-lane
          const shadow=Math.min(1,.55+.16*(head-1-y),.69+.15*(x-inset))
          const open=lane===crack
          const sky=22*(y-sill)/(head-sill)
          const v=(open?37:tint+sky+(lane%2)*8)*shadow+grit*.25
          r=v-13;g=v+3;b=v+10;glass=open?0:234
          if(!open&&edge<curtain){
            r=137+13*Math.cos(2.9*x)+grit;g=r+2;b=r-3;glass=103
          }
          if(edge===0||bar<.083||(enclosed&&y===26)||(!enclosed&&y===head-1)){
            r=frame*shadow;g=r+1;b=r-2;glass=0
          }
          if(y>=bottom){
            r=slat+(y%2?4:-6)-(y===bottom?51:0);g=r-3;b=r-11;glass=0
          }
        }else if(edge>=-2&&y===sill-1){
          r=249;g=247;b=240
        }else if(edge>=-2&&y>=sill-3&&y<sill-1){
          r=142+grit;g=r-3;b=r-8
        }else if(!enclosed&&edge>=-2&&y>=sill&&y<=head+1){
          r=207+grit;g=r-4;b=r-11
        }else if(y>=33){
          r=(enclosed?141:198)+(y-33)*12+grit;g=r;b=r-4
        }
        bytes[k]=r
        bytes[k+1]=g
        bytes[k+2]=b
        bytes[k+3]=glass
      }
    }
  }
  const map=new T.DataTexture(new Uint8Array(bytes.buffer),size,size)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.anisotropy=2
  map.needsUpdate=true
  return map
}

export function frontageMaterial(style:Style,sky:T.Color){
  const material=new T.MeshStandardNodeMaterial()
  const cells=attribute('frontage','vec4')
  const n=normalGeometry
  const cols=mix(cells.x,cells.z,n.x.abs())
  const start=vec2(cells.w.mod(tiles),cells.w.div(tiles).floor())
  const shift=vec2(n.x.mul(3),n.z.mul(2))
  // Interpolate unwrapped coordinates. Fract in the fragment stage
  // would force the coarsest mip at the edge of every window.
  const at=uv().mul(vec2(cols,cells.y)).add(start).add(shift).div(tiles)
  const layout=varying(vec3(at,n.y.abs().oneMinus().mul(cols.min(1))))
  const paint=texture(frontageAtlas(style),layout.xy)
  const glass=paint.a.mul(layout.z)
  const edge=dot(normalView,positionViewDirection).abs().min(1).oneMinus().pow(4)
  const light=smoothstep(-.07,.16,reflectVector.y).mul(.76).add(.24)
  material.colorNode=mix(vec3(.84,.83,.8),paint.rgb,layout.z)
  material.roughnessNode=glass.mul(-.61).add(.84)
  material.emissiveNode=uniform(sky).mul(glass).mul(edge.mul(.38).add(.075)).mul(light)
  return material
}
