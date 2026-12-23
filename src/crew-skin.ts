import * as T from 'three/webgpu'
import {attribute,float,normalView,texture,uv,vec2,vec3} from 'three/tsl'

// Close-up detail for the crew: pores and weave repeat over the body at their
// real size, and skin takes light in its own way. Everything is generated here.
const SIZE=256
// Metres covered by one repeat of the pores and of the weave.
const PORES=.034,WEAVE=.030

function wrap(field:Float32Array,x:number,y:number){
  const m=SIZE-1
  return field[(y&m)*SIZE+(x&m)]
}

// Skin is a net of shallow furrows around small raised cells.
function pores(){
  const cells=26,step=SIZE/cells,points:number[]=[]
  let seed=7
  const next=()=>(seed=seed*16807%2147483647)/2147483647
  for(let i=0;i<cells*cells;i++)points.push(((i%cells)+.12+.76*next())*step,(Math.floor(i/cells)+.12+.76*next())*step)
  const field=new Float32Array(SIZE*SIZE)
  for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
    const cx=Math.floor(x/step),cy=Math.floor(y/step)
    let near=1e9,second=1e9
    for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
      const k=((cy+j+cells)%cells)*cells+(cx+i+cells)%cells
      let dx=Math.abs(points[2*k]-x),dy=Math.abs(points[2*k+1]-y)
      dx=Math.min(dx,SIZE-dx)
      dy=Math.min(dy,SIZE-dy)
      const d=Math.hypot(dx,dy)
      if(d<near){second=near;near=d}
      else if(d<second)second=d
    }
    const edge=Math.min(1,(second-near)/(step*.42))
    field[y*SIZE+x]=edge*(2-edge)
  }
  return field
}

// A plain weave: threads pass over and under each other.
function weave(){
  const threads=32,field=new Float32Array(SIZE*SIZE)
  for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
    const u=x*threads/SIZE,v=y*threads/SIZE,over=(Math.floor(u)+Math.floor(v))%2===0
    const across=Math.sin(Math.PI*(u%1)),along=Math.sin(Math.PI*(v%1))
    field[y*SIZE+x]=over?across*(.55+.45*along):along*(.55+.45*across)
  }
  return field
}

function detailMap(){
  const data=new Uint8Array(SIZE*SIZE*4)
  for(const [channel,field,gain] of [[0,pores(),.62],[2,weave(),.80]] as const)
    for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
      const i=4*(y*SIZE+x)+channel
      data[i]=127.5*(1+Math.max(-1,Math.min(1,gain*(wrap(field,x-1,y)-wrap(field,x+1,y)))))
      data[i+1]=127.5*(1+Math.max(-1,Math.min(1,gain*(wrap(field,x,y-1)-wrap(field,x,y+1)))))
    }
  const map=new T.DataTexture(data,SIZE,SIZE)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.generateMipmaps=true
  map.anisotropy=4
  map.needsUpdate=true
  return map
}
let shared:T.DataTexture|undefined

// `weft` holds texels per metre of each piece over 2540: positive on skin,
// negative on cloth and zero on hair, eyes and hard parts.
export function surfaceDetail(tall=1,atlas=2048){
  shared??=detailMap()
  const weft=attribute('weft','vec4').w
  const skin=weft.greaterThan(.01).select(float(1),float(0))
  // A full -127 marks polished pieces: brass, and mirrored lenses.
  const metal=weft.lessThan(-.98).select(float(1),float(0))
  const cloth=weft.lessThan(-.01).select(float(1),float(0)).sub(metal)
  const metres=float(atlas/2540).div(weft.abs().max(.05))
  // A map with a second square below for the head is twice as tall.
  const at=uv().mul(vec2(1,tall))
  const pore=texture(shared,at.mul(metres.div(PORES))).rg.mul(2).sub(1)
  const thread=texture(shared,at.mul(metres.div(WEAVE))).ba.mul(2).sub(1)
  return {skin,cloth,metal,slope:pore.mul(skin).mul(.42).add(thread.mul(cloth).mul(.34)) as unknown as ReturnType<typeof vec2>}
}

type Shade=ReturnType<typeof float>
type Direct=Parameters<InstanceType<typeof T.PhysicalLightingModel>['direct']>

// Light bleeds a little past the edge of the shadow on skin, red the furthest.
class CrewLighting extends T.PhysicalLightingModel{
  private readonly skin:Shade
  constructor(skin:Shade){
    super()
    this.skin=skin
  }
  direct(input:Direct[0],builder:Direct[1]){
    super.direct(input,builder)
    const {lightDirection,lightColor,reflectedLight}=input as unknown as {
      lightDirection:ReturnType<typeof vec3>,lightColor:ReturnType<typeof vec3>,
      reflectedLight:{directDiffuse:{addAssign(node:unknown):void}}}
    const facing=normalView.dot(lightDirection),reach=vec3(.34,.12,.06)
    const soft=vec3(facing).add(reach).div(reach.add(1)).clamp(0,1)
    const bleed=soft.mul(soft).sub(vec3(facing.clamp(0,1))).max(0).mul(this.skin)
    reflectedLight.directDiffuse.addAssign(bleed.mul(lightColor).mul(T.TSL.diffuseColor.rgb).mul(1/Math.PI))
  }
}

export class CrewMaterial extends T.MeshStandardNodeMaterial{
  skinNode:Shade=float(0) as Shade
  setupLightingModel(){
    return new CrewLighting(this.skinNode)
  }
}
