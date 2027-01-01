import * as T from 'three/webgpu'
import {distant,outcrops,rubble,scannedRocks,seat,type Stone} from './martino-stone.ts'
import {inRegion} from './martino-field.ts'
import {monterrealSand,rampart} from './monterreal.ts'
import {noise} from './noise.ts'
import {paseoEdge,paseoGrids} from './paseo-site.ts'
import {insideSalgueiron} from './cangas-salgueiron-site.ts'
import {awayFromTile,sheets,tileCorner} from './sheets.ts'
import {stamped} from './assets.ts'
import {far,galicia,geodata,world} from './world.ts'

type Height=(x:number,z:number)=>number
// Exposed coasts, in metres: west, north, east, south. The three islands,
// then the cape north of the entrance, the Estelas with Monteferro and the
// foot of the Monterreal walls, with the width of the fade at their edges.
export const isles=[[-15880,-1190,-13940,1490],[-15850,1580,-13880,5570]]
export const capes=[[-12300,-7400,-10200,-1300,300],[-12600,8400,-8600,11900,300],[-10370,12830,-9790,13560,70]]
const cell=400

function wallGap(x:number,z:number){
  let gap=Infinity
  rampart.forEach((p,i)=>{
    const q=rampart[(i+1)%rampart.length],dx=q.x-p.x,dz=q.z-p.z
    const t=Math.max(0,Math.min(1,((x-p.x)*dx+(z-p.z)*dz)/(dx*dx+dz*dz)))
    gap=Math.min(gap,Math.hypot(p.x+t*dx-x,p.z+t*dz-z))
  })
  return gap
}

// Outcrops ride on the steep faces of the relief, larger and closer where
// the slope is stronger. They are scenery: contacts stay with the relief.
export function cliffStones(height:Height,pieces:T.BufferGeometry[],cliffs=isles){
  let seed=61803
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
  const list:Stone[]=[],near=new Map<string,Stone[]>()
  const key=(x:number,z:number)=>Math.floor(x/24)+','+Math.floor(z/24)
  for(const zone of cliffs)for(let [west,north,east,south,fade]=zone,exposed=capes.includes(zone),k=0,n=(east-west)*(south-north)/(fade===70?52:240);k<n;k++){
    const x=west+random()*(east-west),z=north+random()*(south-north),a=random(),b=random(),c=random()
    const y=height(x,z)
    if(!(y>.8)||y>125||inRegion(x,z)||monterrealSand(x,z,y)>.05)continue
    const gx=(height(x+8,z)-height(x-8,z))/16,gz=(height(x,z+8)-height(x,z-8))/16,rise=Math.hypot(gx,gz)
    const patch=noise(x/61,z/53)*.6+noise(x/19,z/23)*.4
    // The coarser relief of the capes flattens the broken foot of the slope.
    const swept=fade===70,foot=exposed&&y<(swept?9:7)&&rise>(swept?.06:.09)
    if(foot?a>(swept?.3+.9*patch:.12+.5*patch):rise<.36||a>(rise-.32)*1.5*(.1+1.5*patch))continue
    const r=foot?swept?1.7+4.4*b*b:2.6+4.2*b:5+9*b*Math.min(1,rise)
    if(fade===70&&(x> -9990&&z>13250||wallGap(x,z)<r+2))continue
    let free=true
    for(let i=-1;i<2&&free;i++)for(let j=-1;j<2&&free;j++)
      for(const s of near.get(key(x+24*i,z+24*j))??[])if(Math.hypot(s.x-x,s.z-z)<(s.r+r)*.72){free=false;break}
    if(!free)continue
    if(y<6){const dry=ashore(x,z,r,height);if(dry?.x!==x||dry.z!==z)continue}
    const yaw=Math.atan2(-gx,-gz)+(random()-.5)*.7,roll=(random()-.5)*.5
    const tilt=Math.max(-.5,Math.min(.25,Math.atan(rise)-.95)),kind=distant+(c<.6?0:1)
    const stone={x,y:seat(pieces[kind],x,z,r,yaw,tilt,roll,height,.45),z,r,yaw,tilt,roll,kind,tone:.80+.3*random()}
    list.push(stone)
    const id=key(x,z);near.has(id)?near.get(id)!.push(stone):near.set(id,[stone])
  }
  return list
}

/** Boats run aground on the relief, not on the stones. Move a stone inland
 *  until hardly any of it stands over open water; undefined if it cannot. */
export function ashore(x:number,z:number,r:number,height:Height){
  for(let k=0;k<12;k++){
    let dx=0,dz=0,wet=0
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,c=Math.cos(a),s=Math.sin(a)
      if(!(height(x+c*r*.8,z+s*r*.8)>0)){wet++;dx-=c;dz-=s}
    }
    if(!wet)return {x,z}
    const l=Math.hypot(dx,dz)
    if(l<.1)return
    x+=dx/l*1.5;z+=dz/l*1.5
  }
}

// The rocks of the other shores stand where the 2 m relief of the Xunta is
// rough (scripts/costa/relieve/rocas.py): 5 bytes for place and radius.
export type Ground=(x:number,z:number)=>readonly [number,number,number]|undefined
/** A stone takes the tone of its coast, lighter or darker with the ground the
 *  photograph shows around it: none stands out on a pale slope. */
export function groundTint(seen:readonly [number,number,number],creus=false):[number,number,number]{
  const light=.3*seen[0]+.6*seen[1]+.1*seen[2],base=creus?[.60,.55,.50]:[1.22,1.04,.84]
  const gain=Math.max(.62,Math.min(1.3,.45+light*1.9))
  return base.map((b,i)=>gain*b*(.7+.3*Math.max(.7,Math.min(1.35,seen[i]/Math.max(light,.02))))) as [number,number,number]
}
export function shoreStones(data:ArrayBuffer,key:string,height:Height,pieces:T.BufferGeometry[],ground?:Ground,tidy?:(x:number,z:number)=>boolean){
  const view=new DataView(data),n=view.getUint32(4,true),list:Stone[]=[]
  if(view.getUint32(0)!==0x52434131||view.byteLength!==8+5*n)throw Error('Rocas de la tesela '+key)
  const {x:x0,z:z0}=tileCorner(key)
  for(let i=0;i<n;i++){
    const o=8+5*i;let x=x0+view.getUint16(o,true)/10,z=z0+view.getUint16(o+2,true)/10;const r=view.getUint8(o+4)/10*(galicia?1:.72)
    const exposed=(x:number,z:number)=>galicia&&capes.some(([west,north,east,south])=>x>west&&x<east&&z>north&&z<south)
    // Outcrops with relief of their own need no stones on top.
    if(exposed(x,z)||far?.crags?.some(c=>x>c.x&&x<c.x+c.w&&z>c.z&&z<c.z+c.d)||far?.sands?.some(([a,b,q])=>Math.hypot(a-x,b-z)<q))continue
    // A rock awash is welcome, one adrift is not.
    if(!(Math.max(height(x,z),height(x+9,z),height(x-9,z),height(x,z+9),height(x,z-9))>.2))continue
    const dry=ashore(x,z,r,height)
    // The capes lay their own stones: none is pushed in from their edge.
    if(!dry||exposed(dry.x,dry.z)||galicia&&paseoEdge(dry.x,dry.z).inland>-12&&paseoGrids.some(g=>x>g.x0&&x<g.east&&z>g.z0&&z<g.south))continue
    x=dry.x;z=dry.z
    if(tidy?.(x,z))continue
    if(galicia&&key==='4-3'&&insideSalgueiron(x,z))continue
    // Away from Galicia the walls are photographed rock already: loose
    // stones gather at the foot and on the flats, never halfway up.
    if(!galicia&&(height(x,z)>7||Math.hypot(height(x+5,z)-height(x-5,z),height(x,z+5)-height(x,z-5))>4.2))continue
    const a=Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453)%1,b=a*7919%1,c=a*104729%1
    // The outcrops are sheets for the long slopes of Galicia. On the low
    // coasts of the other maps their edges show: whole boulders instead.
    const kind=r<2.2?rubble+(a<.5?0:1):galicia?distant+(a<.6?0:1):outcrops+Math.floor(a*4),yaw=6.283*b,tilt=-.25+.4*c,roll=(a-.5)*.5
    const seen=galicia?undefined:ground?.(x,z)
    list.push({x,y:seat(pieces[kind],x,z,r,yaw,tilt,roll,height,galicia?.5:.26),z,r,yaw,tilt,roll,kind,tone:galicia?.72+.3*b:.88+.24*b,
      tint:galicia?undefined:groundTint(seen??[.3,.28,.25],far?.id==='creus')})
  }
  return list
}

/** `tidy` keeps a place, such as a beach with people, without stones. */
export function coastRocks(scene:T.Scene,height:Height,tidy?:(x:number,z:number)=>boolean){
  const lots:{mesh:T.InstancedMesh,x:number,z:number}[]=[]
  const build=(zone:number[])=>void scannedRocks().then(({pieces,stone})=>place(cliffStones(height,pieces,[zone]),pieces,stone))
    .catch(()=>console.warn('La costa se muestra sin afloramientos'))
  // The photograph of the tile, 16 m to the pixel, as linear light.
  async function groundOf(key:string):Promise<Ground|undefined>{
    if(galicia)return
    const n=256,image=await new T.ImageLoader().loadAsync(geodata+key+'.webp'),canvas=document.createElement('canvas')
    canvas.width=canvas.height=n
    const pen=canvas.getContext('2d',{willReadFrequently:true})!
    pen.drawImage(image,0,0,n,n)
    const {data}=pen.getImageData(0,0,n,n),corner=tileCorner(key),linear=(v:number)=>(v/255)**2.2
    return (x,z)=>{
      const i=Math.floor((x-corner.x)/4096*n),j=Math.floor((z-corner.z)/4096*n)
      if(i<0||j<0||i>=n||j>=n)return
      const k=4*(j*n+i)
      return [linear(data[k]),linear(data[k+1]),linear(data[k+2])]
    }
  }
  const fetchShore=(key:string)=>void Promise.all([scannedRocks(),groundOf(key).catch(()=>undefined),fetch(stamped(geodata+'rocas-'+key+'.bin')).then(r=>{
    if(!r.ok)throw Error('HTTP '+r.status)
    return r.arrayBuffer()
  })]).then(([{pieces,stone},ground,data])=>place(shoreStones(data,key,height,pieces,ground,tidy),pieces,stone))
    .catch(()=>console.warn('Sin rocas en la orilla de la tesela '+key))
  function place(stones:Stone[],pieces:T.BufferGeometry[],stone:T.Material){
    const groups=new Map<string,Stone[]>()
    for(const s of stones){
      const id=[Math.floor(s.x/cell),Math.floor(s.z/cell),s.kind].join()
      groups.has(id)?groups.get(id)!.push(s):groups.set(id,[s])
    }
    const o=new T.Object3D(),c=new T.Color()
    o.rotation.order='YXZ'
    for(const sites of groups.values()){
      const mesh=new T.InstancedMesh(pieces[sites[0].kind],stone,sites.length)
      mesh.name='Costa · afloramientos'
      sites.forEach((s,i)=>{
        o.position.set(s.x,s.y,s.z);o.rotation.set(s.tilt,s.yaw,s.roll);o.scale.setScalar(s.r);o.updateMatrix()
        mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,s.tint?c.setRGB(...s.tint).multiplyScalar(s.tone):c.setScalar(s.tone))
      })
      mesh.computeBoundingSphere()
      mesh.visible=false
      scene.add(mesh)
      lots.push({mesh,x:mesh.boundingSphere!.center.x,z:mesh.boundingSphere!.center.z})
    }
  }
  // Each coast is built once, on the first approach.
  const pending=galicia?[...isles,...capes]:[],shores=sheets.flatMap(s=>s.rocks)
  return (x:number,z:number)=>{
    for(let i=shores.length-1;i>=0;i--){
      if(awayFromTile(x,z,shores[i])<1000)fetchShore(shores.splice(i,1)[0])
    }
    for(let i=pending.length-1;i>=0;i--){
      const [west,north,east,south]=pending[i]
      if(Math.hypot(Math.max(west-x,0,x-east),Math.max(north-z,0,z-south))<1300)build(pending.splice(i,1)[0])
    }
    for(const l of lots)l.mesh.visible=Math.hypot(l.x-x,l.z-z)<900
  }
}
