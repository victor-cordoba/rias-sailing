import * as T from 'three/webgpu'
import {distant,scannedRocks,seat,type Stone} from './martino-stone.ts'
import {inRegion} from './martino-field.ts'
import {noise} from './noise.ts'

type Height=(x:number,z:number)=>number
// Bare faces of the three islands, in metres: west, north, east, south.
const cliffs=[[-15880,-1190,-13940,1490],[-15850,1580,-13880,5570]]
const cell=400

// Outcrops ride on the steep faces of the relief, larger and closer where
// the slope is stronger. They are scenery: contacts stay with the relief.
export function cliffStones(height:Height,pieces:T.BufferGeometry[]){
  let seed=61803
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
  const list:Stone[]=[],near=new Map<string,Stone[]>()
  const key=(x:number,z:number)=>Math.floor(x/24)+','+Math.floor(z/24)
  for(const [west,north,east,south] of cliffs)for(let k=0;k<26000;k++){
    const x=west+random()*(east-west),z=north+random()*(south-north),a=random(),b=random(),c=random()
    const y=height(x,z)
    if(!(y>.8)||y>125||inRegion(x,z))continue
    const gx=(height(x+8,z)-height(x-8,z))/16,gz=(height(x,z+8)-height(x,z-8))/16,rise=Math.hypot(gx,gz)
    const patch=noise(x/61,z/53)*.6+noise(x/19,z/23)*.4
    if(rise<.36||a>(rise-.32)*1.5*(.1+1.5*patch))continue
    const r=5+9*b*Math.min(1,rise)
    let free=true
    for(let i=-1;i<2&&free;i++)for(let j=-1;j<2&&free;j++)
      for(const s of near.get(key(x+24*i,z+24*j))??[])if(Math.hypot(s.x-x,s.z-z)<(s.r+r)*.72){free=false;break}
    if(!free)continue
    const yaw=Math.atan2(-gx,-gz)+(random()-.5)*.7,roll=(random()-.5)*.5
    const tilt=Math.max(-.5,Math.min(.25,Math.atan(rise)-.95)),kind=distant+(c<.6?0:1)
    const stone={x,y:seat(pieces[kind],x,z,r,yaw,tilt,roll,height,.45),z,r,yaw,tilt,roll,kind,tone:.80+.3*random()}
    list.push(stone)
    const id=key(x,z);near.has(id)?near.get(id)!.push(stone):near.set(id,[stone])
  }
  return list
}

export function coastRocks(scene:T.Scene,height:Height){
  const lots:{mesh:T.InstancedMesh,x:number,z:number}[]=[]
  void scannedRocks().then(({pieces,stone})=>{
    const groups=new Map<string,Stone[]>()
    for(const s of cliffStones(height,pieces)){
      const id=[Math.floor(s.x/cell),Math.floor(s.z/cell),s.kind].join()
      groups.has(id)?groups.get(id)!.push(s):groups.set(id,[s])
    }
    const o=new T.Object3D(),c=new T.Color()
    o.rotation.order='YXZ'
    for(const sites of groups.values()){
      const mesh=new T.InstancedMesh(pieces[sites[0].kind],stone,sites.length)
      mesh.name='Cíes · afloramientos'
      sites.forEach((s,i)=>{
        o.position.set(s.x,s.y,s.z);o.rotation.set(s.tilt,s.yaw,s.roll);o.scale.setScalar(s.r);o.updateMatrix()
        mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,c.setScalar(s.tone))
      })
      mesh.computeBoundingSphere()
      mesh.visible=false
      scene.add(mesh)
      lots.push({mesh,x:mesh.boundingSphere!.center.x,z:mesh.boundingSphere!.center.z})
    }
  }).catch(()=>console.warn('Las Cíes se muestran sin afloramientos'))
  return (x:number,z:number)=>{
    for(const l of lots)l.mesh.visible=Math.hypot(l.x-x,l.z-z)<900
  }
}
