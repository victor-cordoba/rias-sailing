import * as T from 'three/webgpu'
import {attribute,dot,mix,normalGeometry,normalView,normalWorldGeometry,hash,positionViewDirection,positionWorld,
  reflectVector,smoothstep,texture,uniform,uv,varying,vec2,vec3} from 'three/tsl'
import {nightfall} from './daylight.ts'
import {noise} from './noise.ts'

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
    const inset=enclosed?2:(small?8:5)+Math.floor(4*rnd())
    const lights=enclosed?3:small?2:col%3?2:3
    const sill=enclosed?6:small?(col%3===1?4:9):8,head=enclosed?33:29
    const span=pitch-2*inset,frame=col%5===0?141:230
    const streaks=Array.from({length:pitch},()=>rnd())
    for(let row=0;row<tiles;row++){
      const tint=36+54*rnd(),wall=234+17*rnd()
      const shade=rnd(),bottom=head-Math.floor((head-sill)*(shade<.56?0:shade<.94?.1+.68*rnd():1))
      const slat=149+71*rnd(),curtain=rnd()<.37?3+Math.floor(5*rnd()):0
      const crack=rnd()<.19?Math.floor(rnd()*lights):-1
      const painted=col%4===2,shutters=small&&col%4===3
      const tintBlind=rnd()<.19?.75:1
      for(let y=0;y<pitch;y++)for(let x=0;x<pitch;x++){
        const k=4*((row*pitch+y)*size+col*pitch+x)
        const edge=Math.min(x,pitch-1-x)-inset
        const grit=(rnd()-.5)*13
        const rain=streaks[x]*Math.max(0,10-y)*1.57
        let r=wall+grit-rain,g=r,b=r-3,glass=0
        if(edge>=0&&y>=sill&&y<head){
          const u=(x-inset)*lights/span,lane=Math.floor(u),bar=u-lane
          const shadow=Math.min(1,.43+.12*(head-1-y),.57+.13*(x-inset),.7+.19*edge)
          const open=lane===crack
          // Reflected roofline and curtains stay aligned with the panes.
          const sky=(y-sill)/(head-sill)
          const ridge=.32+.14*Math.sin((col+row)*7.6)+.08*(lane%2)
          const v=(open?28:tint+39*sky+(sky<ridge?-17:8)+(lane%2)*9)*shadow+grit*.25
          r=v-13;g=v+3;b=v+10;glass=open?0:234
          if(!open&&edge<curtain){
            r=137+13*Math.cos(2.9*x)+grit;g=r+2;b=r-3;glass=103
          }
          if(edge===0||bar<.083||(enclosed&&y===26)||(!enclosed&&y===head-1)){
            r=frame*shadow;g=r+1;b=r-2;glass=0
          }
          if(y>=bottom){
            r=slat*tintBlind+(y%2?8:-11)-(y===bottom?61:0)
            g=r-(painted?17:3);b=r-(painted?29:11);glass=0
          }
        }else if(edge>=-2&&y===sill-1){
          r=249;g=247;b=240
        }else if(edge>=-2&&y>=sill-3&&y<sill-1){
          r=142+grit;g=r-3;b=r-8
        }else if(shutters&&edge>=-6&&y>=sill&&y<=head){
          const v=85+grit+(y%2?10:-6)+(edge===-1?-25:0)
          r=v;g=v+20;b=v+15
        }else if(!enclosed&&edge>=-2&&y>=sill&&y<=head+1){
          r=207+grit;g=r-4;b=r-11
        }else if(y>=33){
          r=(enclosed?141:198)+(y-33)*12+grit;g=r;b=r-4
        }
        // Bake the occlusion under each transom in the atlas. The
        // softened band remains visible after reduction to one storey.
        const shade=1-(enclosed?.32:.145)*Math.max(0,(y-26)/9)**2
        bytes[k]=r*shade
        bytes[k+1]=g*shade
        bytes[k+2]=b*shade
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
  const base=smoothstep(0,.13,uv().y).mul(.39).add(.61)
  const eaves=smoothstep(.91,1,uv().y).mul(.34).oneMinus()
  const occlusion=mix(1,base.mul(eaves),layout.z)
  material.colorNode=mix(vec3(.84,.83,.8),paint.rgb,layout.z).mul(occlusion)
  // One window in three is lit after dark, each with its own bulb.
  const room=layout.xy.mul(tiles).floor(),own=varying(cells.w.add(cells.y.mul(37))).round()
  const dice=hash(room.x.add(room.y.mul(157)).add(own.mul(8191)))
  const lamps=mix(vec3(1,.53,.2),vec3(1,.8,.52),dice.mul(41).fract()).mul(smoothstep(.62,.68,dice)).mul(dice.mul(17).fract().mul(.7).add(.3))
    .mul(paint.a).mul(layout.z).mul(nightfall)
  material.roughnessNode=glass.mul(-.61).add(.84)
  material.emissiveNode=uniform(sky).mul(glass).mul(edge.mul(.38).add(.065)).mul(light).mul(occlusion).add(lamps)
  return material
}

// 24 channels of fired clay at 20 cm pitch, twelve overlapping courses.
// Keep the original tint and project metres along each of the four slopes
// so the tiles do not grow with the width of a block.
export function clayTile(){
  const n=192,bytes=new Uint8ClampedArray(n*n*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const k=4*(n*y+x),row=y>>4,u=x%8,v=y%16
    const firing=noise(x>>3,row)
    const wear=.45*noise(x/20,y/15)+.55*noise(x*.12,y*.025)
    const lip=v===15?.49:v===0?1.19:.97
    const curve=[.59,.86,1.03,1.17,1.09,.91,.85,.76][u]
    const tone=lip*curve*(143+64*firing+41*wear+27*noise(x,y))
    bytes[k]=tone
    bytes[k+1]=tone*(1.11-.25*firing)
    bytes[k+2]=tone*(1.17-.37*firing)
    bytes[k+3]=255
  }
  const map=new T.DataTexture(new Uint8Array(bytes.buffer),n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.anisotropy=2
  map.needsUpdate=true
  return map
}

export function clayRoof(){
  const material=new T.MeshStandardNodeMaterial({roughness:.81})
  const n=normalWorldGeometry
  const side=positionWorld.x.mul(n.z).sub(positionWorld.z.mul(n.x))
  const tile=varying(vec2(side,positionWorld.y).div(n.xz.length().max(.06)).div(4.8))
  material.colorNode=texture(clayTile(),tile).rgb.mul(1.16)
  return material
}
