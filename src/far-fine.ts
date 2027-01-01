import * as T from 'three/webgpu'
import {attribute,cameraViewMatrix,materialColor,max,mix,normalLocal,normalView,positionLocal,positionView,positionViewDirection,smoothstep,texture,uniform,vec2,vec3,vec4} from 'three/tsl'
import {decode,type Grid} from './height-field.ts'
import {landTile} from './land-cover.ts'
import {photoTile} from './martino-land.ts'
import {skyShare} from './daylight.ts'
import {stamped} from './assets.ts'
import {geodata,type Far} from './world.ts'

// Islets and stretches of coast whose relief is worth 2 m: they are drawn and
// collided with from their own grid (scripts/mapas/islotes.py), and the
// general relief gives way under them.
type Field={base:Grid,patches:Grid[],height:(x:number,z:number)=>number,peak:number}
export type FinePlace={name:string,
  /** An islet stands alone in the sea; a stretch is let into its fine grid. */
  islet:boolean,
  /** Colour of the bare rock, light and dark of its stains, linear. */
  pale:readonly [number,number,number],warm:readonly [number,number,number],
  /** How much of the gentle ground is sand or bare earth. */
  sand?:boolean,
  /** Undergrowth of a pine wood between the trees, in place of bare earth. */
  wood?:boolean,
  /** A rock with hardly a plant on it. */
  bare?:boolean,
  /** A whole island: near by it is drawn in squares, each with its detail. */
  squares?:boolean}
export type FineLand={place:FinePlace,grid:Grid,host?:Grid}

/** Puts the fine grids in charge of their rectangles. */
export function fineField(field:Field,places:readonly {place:FinePlace,grid:Grid}[]){
  const lands:FineLand[]=[]
  for(const {place,grid} of places){
    const inside=(x:number,z:number)=>grid.contains(x,z)
    if(place.islet){
      for(let i=0;i<grid.width;i++)if(grid.surface[i]>0||grid.surface[(grid.rows-1)*grid.width+i]>0)throw Error('El islote toca su borde: '+place.name)
      // Nothing of the general relief may show beside the fine shoreline.
      for(const g of [field.base,...field.patches])for(let j=0;j<g.rows;j++)for(let i=0;i<g.width;i++)
        if(inside(g.x0+i*g.step,g.z0+j*g.step))g.surface[j*g.width+i]=-2
      lands.push({place,grid})
      continue
    }
    const host=field.patches.find(p=>inside(grid.x0,grid.z0)&&p.contains(grid.x0,grid.z0)&&p.contains(grid.east,grid.south))
    if(!host||[grid.x0,grid.z0,grid.east,grid.south].some(n=>n%8))throw Error('Tramo fuera de su relieve: '+place.name)
    for(let j=0;j<grid.rows;j++)for(let i=0;i<grid.width;i++){
      const d=grid.step*Math.min(i,j,grid.width-1-i,grid.rows-1-j)
      if(d>=24)continue
      const t=d/24,w=t*t*(3-2*t),k=j*grid.width+i
      grid.surface[k]=host.sample(grid.x0+i*grid.step,grid.z0+j*grid.step)*(1-w)+grid.surface[k]*w
    }
    lands.push({place,grid,host})
  }
  function height(x:number,z:number){
    for(const l of lands)if(l.grid.contains(x,z))return Math.max(0,l.grid.sample(x,z))
    return field.height(x,z)
  }
  return {lands,height,peak:Math.max(field.peak,...lands.map(l=>l.grid.peak)),
    /** True where a cell of the 8 m relief is already drawn finer. */
    cut:(x:number,z:number)=>lands.some(l=>l.host&&l.grid.contains(x,z))}
}

export async function loadFine(far:Far,field:Field){
  const list=await Promise.all((far.fine??[]).map(async place=>{
    const r=await fetch(stamped(geodata+'fino-'+place.name+'.bin'))
    if(!r.ok)throw Error('Sin el relieve de '+place.name+' ('+r.status+')')
    return {place,grid:await decode(new Uint8Array(await r.arrayBuffer()))}
  }))
  return fineField(field,list)
}

/** How far each vertex lies under the ground around it, by two box blurs.
 *  `l` is the length of its normal before it is made one. */
export function clefts({width:w,rows:h,surface:y}:Grid){
  const sum=new Float64Array((w+1)*(h+1))
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)sum[(j+1)*(w+1)+i+1]=y[j*w+i]+sum[j*(w+1)+i+1]+sum[(j+1)*(w+1)+i]-sum[j*(w+1)+i]
  const mean=(i:number,j:number,r:number)=>{
    const a=Math.max(0,i-r),b=Math.min(w,i+r+1),c=Math.max(0,j-r),d=Math.min(h,j+r+1)
    return (sum[d*(w+1)+b]-sum[c*(w+1)+b]-sum[d*(w+1)+a]+sum[c*(w+1)+a])/((b-a)*(d-c))
  }
  // On a wall the ground around is half up and half down: measure along
  // its normal, not in height.
  return (i:number,j:number,l:number)=>{
    const k=j*w+i
    return Math.max(-1,Math.min(1,((mean(i,j,2)-y[k])/3.2+(mean(i,j,6)-y[k])/9)/l*1.5))
  }
}

/** Vertices of the dry ground only, with the light lost in each cleft. */
export function fineGeometry(g:Grid){
  const {width:w,rows:h,step,surface:y}=g,n=w*h,id=new Int32Array(n).fill(-1)
  let count=0
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    let wet=true
    for(let b=Math.max(0,j-4);b<=Math.min(h-1,j+4)&&wet;b+=1)for(let a=Math.max(0,i-4);a<=Math.min(w-1,i+4);a++)if(y[b*w+a]>0){wet=false;break}
    if(!wet)id[j*w+i]=count++
  }
  const sunken=clefts(g)
  const pos=new Float32Array(3*count),nor=new Float32Array(3*count),uv=new Float32Array(2*count),cleft=new Float32Array(count)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=j*w+i,q=id[k]
    if(q<0)continue
    const dx=(y[k+Number(i<w-1)]-y[k-Number(i>0)])/(2*step),dz=(y[k+(j<h-1?w:0)]-y[k-(j>0?w:0)])/(2*step),l=Math.hypot(dx,1,dz)
    pos.set([g.x0+i*step,y[k],g.z0+j*step],3*q)
    nor.set([-dx/l,1/l,-dz/l],3*q)
    uv.set([i/(w-1),1-j/(h-1)],2*q)
    cleft[q]=sunken(i,j,l)
  }
  // A window of cells may be drawn coarser than its neighbour: then its rim
  // keeps every vertex, in a fan, and no gap opens between them.
  const indices=(d:number,at?:{i:number,j:number,size:number})=>{
    const list:number[]=[]
    const tri=(a:number,b:number,c:number)=>{if((y[a]>0||y[b]>0||y[c]>0)&&id[a]>=0&&id[b]>=0&&id[c]>=0)list.push(id[a],id[b],id[c])}
    const i0=at?.i??0,j0=at?.j??0,i1=at?Math.min(w-1,i0+at.size):w-1,j1=at?Math.min(h-1,j0+at.size):h-1
    for(let j=j0;j+d<=j1;j+=d)for(let i=i0;i+d<=i1;i+=d){
      const a=j*w+i,b=a+d,c=a+d*w,e=c+d
      if(at&&d>1&&(i===i0||j===j0||i+d===i1||j+d===j1)){
        const mid=(a+e)/2,side=(p:number,by:number,rim:boolean)=>{
          for(let n=0,s=rim?1:d;n<d;n+=s)tri(mid,p+by*n,p+by*(n+s))
        }
        side(a,w,i===i0);side(c,1,j+d===j1);side(e,-w,i+d===i1);side(b,-1,j===j0)
        continue
      }
      // The shorter diagonal keeps the edges of the rock from sawing.
      if(Math.abs(y[a]-y[e])<Math.abs(y[b]-y[c])){tri(a,c,e);tri(a,e,b)}else{tri(a,c,b);tri(b,c,e)}
    }
    return new T.Uint32BufferAttribute(list,1)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(pos,3))
  geometry.setAttribute('normal',new T.BufferAttribute(nor,3))
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
  geometry.setAttribute('cleft',new T.BufferAttribute(cleft,1))
  return {geometry,indices}
}

/** An island in squares of 192 m over the same vertices: 2 m beside the boat,
 *  4 and 8 m further on, and nothing behind the camera. */
export function fineSquares(scene:T.Scene,g:Grid,{geometry,indices,material}:ReturnType<typeof fineGeometry>&{material:T.Material},name:string){
  const size=96,position=geometry.getAttribute('position'),point=new T.Vector3()
  const list:{x:number,z:number,i:number,j:number,shown:number,meshes:Map<number,T.Mesh>}[]=[]
  for(let j=0;j<g.rows-1;j+=size)for(let i=0;i<g.width-1;i+=size)
    list.push({i,j,x:g.x0+(i+size/2)*g.step,z:g.z0+(j+size/2)*g.step,shown:0,meshes:new Map()})
  function show(s:typeof list[number],d:number){
    if(s.shown===d)return
    s.shown=d
    if(d&&!s.meshes.has(d)){
      const part=new T.BufferGeometry(),index=indices(d,{i:s.i,j:s.j,size}),box=new T.Box3()
      for(const [key,a] of Object.entries(geometry.attributes))part.setAttribute(key,a)
      part.setIndex(index)
      for(let k=0;k<index.count;k++)box.expandByPoint(point.fromBufferAttribute(position,index.getX(k)))
      part.boundingBox=box
      part.boundingSphere=box.getBoundingSphere(new T.Sphere())
      const mesh=new T.Mesh(part,material)
      mesh.name='Relieve de '+d*g.step+' m · '+name
      s.meshes.set(d,mesh)
      // An empty draw would be an error in WebGPU.
      if(index.count)scene.add(mesh)
    }
    for(const [key,mesh] of s.meshes)mesh.visible=key===d
  }
  return {list,hide(){for(const s of list)show(s,0)},update(x:number,z:number){
    for(const s of list){
      const r=size/2*g.step,d=Math.hypot(Math.max(0,Math.abs(s.x-x)-r),Math.max(0,Math.abs(s.z-z)-r))
      show(s,d<220?1:d<800?2:4)
    }
  }}
}

const datum=uniform(0)
/** Limestone: pale grey with pink and ochre stains, dark in the clefts,
 *  scrub on the ledges and a bleached foot over a thin dark waterline. */
export function limestone(map:T.Texture,place:FinePlace,sky:T.Color){
  const m=new T.MeshStandardNodeMaterial({map,roughness:.96})
  const q=positionLocal,n=normalLocal,photo=materialColor.rgb
  const light=photo.dot(vec3(.3,.6,.1)),away=positionView.length()
  const roca=landTile('roca'),monte=landTile('monte'),slabs=photoTile('granito')
  const side=smoothstep(.35,.65,n.x.abs().div(n.x.abs().add(n.z.abs()).add(.001))),flat=smoothstep(.62,.86,n.y)
  type Coordinate=typeof q.x
  const wall=(map:T.Texture,size:number,tall:number,lean=0)=>{
    // Bent rows: no crack of the scan may line up across a whole wall.
    const at=(u:Coordinate)=>texture(map,vec2(u.add(q.y.mul(lean)).div(size),q.y.add(u.mul(.019).sin().mul(13)).add(u.mul(.061).sin().mul(5)).div(tall)))
    return mix(at(q.x),at(q.z),side)
  }
  const ground=(map:T.Texture,size:number)=>texture(map,vec2(q.x.mul(.8).add(q.z.mul(.6)),q.z.mul(.8).sub(q.x.mul(.6))).div(size))
  // Flutes run down the walls: the same scan, stretched upright.
  const flutes=wall(roca,34,120,.06).b,joints=mix(wall(roca,17,21,.3),ground(roca,19),flat).b,chips=mix(wall(roca,8.3,7.4,-.4),ground(roca,8.9),flat).b,broad=mix(wall(roca,190,240,-.2),ground(roca,170),flat).b
  const scan=mix(wall(slabs,7.5,9),ground(slabs,7.5),flat).rgb.dot(vec3(.33)).mul(4.2).add(.28)
  const grain=mix(1,scan,smoothstep(950,120,away))
  const steep=smoothstep(.84,.50,n.y)
  const stain=smoothstep(.34,.66,broad.add(flutes.sub(.5).mul(.5)))
  // Small scans repeat in rows when seen from far: larger ones take over.
  const blocks=mix(wall(roca,71,83,.55),ground(roca,67),flat).b,by=smoothstep(350,1500,away)
  const jointed=mix(joints,joints.mul(.35).add(blocks.mul(.65)),by),chipped=mix(chips,chips.mul(.2).add(.336),by)
  const rock=mix(vec3(...place.pale),vec3(...place.warm),stain)
    .mul(flutes.mul(.8).add(.72).mul(steep).add(steep.oneMinus()))
    .mul(jointed.mul(1.6).add(.20)).mul(chipped.mul(1.3).add(.46)).mul(smoothstep(.31,.18,jointed.min(chipped.add(.03))).mul(.45).oneMinus()).mul(grain)
  // Relief of the same scans as a tilt of the normal, fading far away.
  const bump=(t:ReturnType<typeof wall>,f:ReturnType<typeof ground>)=>{
    const a=t.rg.mul(2).sub(1),b=f.rg.mul(2).sub(1)
    return mix(vec3(a.x.mul(side.oneMinus()),a.y.negate(),a.x.mul(side)),vec3(b.x,0,b.y),flat)
  }
  const push=bump(wall(roca,34,120,.06),ground(roca,34)).mul(.55).add(bump(wall(roca,17,21,.3),ground(roca,19)).mul(smoothstep(2600,500,away)).mul(.5))
  const bent=normalView.add(cameraViewMatrix.mul(vec4(push,0)).xyz).normalize()
  m.normalNode=bent.add(positionViewDirection.mul(bent.dot(positionViewDirection).oneMinus().sub(.85).max(0))).normalize()
  // The photograph knows the gentle ground: its light and where scrub grows.
  // On a wall it is a smear or a shadow, so scrub follows the ledges.
  const tuft=mix(wall(monte,46,46),ground(monte,46),flat).b,small=mix(wall(monte,15,15),ground(monte,15),flat).b
  const grown=place.sand?smoothstep(.50,.20,light):smoothstep(.34,.17,light),open=steep.oneMinus()
  const ledge=smoothstep(.34,.62,n.y)
  const bush=smoothstep(.02,.16,tuft.mul(.55).add(small.mul(.45)).sub(.645).add(mix(ledge.mul(.15).sub(.015),grown.mul(.25).sub(place.sand?.05:.025),open))).mul(smoothstep(2.5,8,q.y)).mul(place.bare?.2:1)
  const leaf=mix(vec3(.060,.072,.036),vec3(.105,.108,.052),small).mul(tuft.mul(.9).add(.5))
  const dry=mix(rock,mix(rock,photo.mul(.72),.5),open)
  const high=q.y.sub(datum).add(broad.sub(.5).mul(2.2))
  const washed=smoothstep(7,1.5,high).mul(smoothstep(.1,1.1,high)).mul(.22).add(1)
  const damp=smoothstep(.1,.9,high).oneMinus()
  const shade=smoothstep(-.35,.75,attribute('cleft','float')).mul(.78).oneMinus().add(smoothstep(0,-.6,attribute('cleft','float')).mul(.10))
  const tide=mix(vec3(1),vec3(.34,.31,.24),damp)
  const stone=mix(dry.mul(washed),leaf,bush.mul(.92)).mul(shade).mul(tide)
  let colour=vec3(stone)
  if(place.sand){
    // Pale level ground by the water: dry sand, darker where it is wet.
    const level=smoothstep(.992,.972,n.y).oneMinus(),bright=smoothstep(.24,.36,light)
    const beach=level.mul(bright).mul(smoothstep(4.5,2.2,q.y))
    const earth=photo.mul(place.wood?mix(vec3(.70,.61,.48),vec3(.40,.47,.25),smoothstep(5,11,q.y).mul(smoothstep(.62,.40,light))):vec3(.70,.61,.48)).mul(ground(roca,23).b.mul(.5).add(.62))
    const soil=(place.wood?smoothstep(.66,.84,n.y):smoothstep(.86,.96,n.y)).mul(grown.oneMinus())
    const wet=smoothstep(.15,.7,q.y.sub(datum)).oneMinus()
    colour=mix(mix(colour,earth,soil.mul(place.wood?.9:.75)),mix(vec3(.74,.65,.50),vec3(.46,.38,.27),wet),beach)
  }
  m.colorNode=colour.max(.004)
  // Sunlit ground and sea warm the faces in the shade, as on the houses.
  m.emissiveNode=colour.mul(vec3(.17,.115,.055)).mul(vec3(uniform(sky)).dot(vec3(.3,.6,.1))).mul(skyShare)
  m.roughnessNode=max(damp.mul(.45).oneMinus(),.5)
  return m
}

/** Draws the fine lands; each is built on the first approach. */
export function drawFine(scene:T.Scene,lands:readonly FineLand[],sky:T.Color){
  const loader=new T.TextureLoader()
  const sites=lands.map(({place,grid,host})=>{
    const cx=(grid.x0+grid.east)/2,cz=(grid.z0+grid.south)/2
    return {place,grid,host,cx,cz,level:0,levels:new Map<number,T.Mesh>(),squares:undefined as undefined|ReturnType<typeof fineSquares>,
      built:undefined as undefined|ReturnType<typeof fineGeometry>&{material:T.Material}}
  })
  function update(x:number,z:number,level:number,near:(x:number,z:number)=>boolean){
    datum.value=level
    for(const s of sites){
      const {grid}=s,reach=Math.hypot(Math.max(grid.x0-x,0,x-grid.east),Math.max(grid.z0-z,0,z-grid.south))
      // A stretch of coast shows only while its tile draws the 8 m relief.
      const shown=s.host?near(s.cx,s.cz):reach<26000
      const close=!!s.place.squares&&shown&&reach<4200
      const d=!shown||close?0:reach<800?1:reach<4200?2:4
      if(!close)s.squares?.hide()
      if(d!==s.level)for(const m of s.levels.values())m.visible=false
      if(d===s.level&&!close)continue
      s.level=d
      if(!d&&!close)continue
      if(!s.built){
        const map=loader.load(stamped(geodata+'fino-'+s.place.name+'.webp'))
        map.colorSpace=T.SRGBColorSpace
        map.anisotropy=8
        s.built={...fineGeometry(grid),material:limestone(map,s.place,sky)}
      }
      if(close){(s.squares??=fineSquares(scene,s.grid,s.built,s.place.name)).update(x,z);continue}
      let mesh=s.levels.get(d)
      if(!mesh){
        const g=new T.BufferGeometry()
        for(const [key,a] of Object.entries(s.built.geometry.attributes))g.setAttribute(key,a)
        g.setIndex(s.built.indices(d))
        mesh=new T.Mesh(g,s.built.material)
        mesh.name='Relieve de '+d*grid.step+' m · '+s.place.name
        s.levels.set(d,mesh)
        scene.add(mesh)
      }
      mesh.visible=true
    }
  }
  return {update}
}
