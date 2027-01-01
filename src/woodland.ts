import * as T from 'three/webgpu'
import {species,stand} from './trees.ts'
import {outcrop,stoneMap} from './granite.ts'
import {coveCover} from './nosa.ts'
import {groundCover,type Cover} from './rodas-cover.ts'
import {sheets,span,tileAt} from './sheets.ts'
import type {Photo} from './chart-view.ts'
import {groves,hillTrees,stands,type Woodlot} from './woodlots.ts'
import {readTrees} from './real-trees.ts'
import {isleTiles} from './coast-tiles.ts'
import {stamped} from './assets.ts'
import {far,galicia,geodata} from './world.ts'
import {baionaWoods} from './baiona-land.ts'
import {cangasSlopes} from './cangas.ts'
import {clearSalgueironCrown} from './cangas-salgueiron-site.ts'
import {clearAlemanCrown} from './rande-aleman-site.ts'
import {capes} from './coast-rocks.ts'
import {inRegion,region} from './martino-field.ts'
import {isleWood} from './martino-woods.ts'
import {rubble,scannedRocks} from './martino-stone.ts'

type Detail=(x:number,z:number)=>{tile:string,step:number|undefined,ground?:number}
export function woodlands(scene:T.Scene,plates:readonly Photo[],
  height:(x:number,z:number)=>number,detailAt:Detail){
  const {geometry,material}=stand()
  const canvas=document.createElement('canvas')
  const ctx=canvas.getContext('2d',{willReadFrequently:true})!
  const groups=new Map<string,Woodlot[]>()
  const trunk=new T.Matrix4(),color=new T.Color()
  const lots:{mesh:T.InstancedMesh,x:number,z:number}[]=[]
  // PNOA colour is sampled once on the overview. Canvas origin is NW.
  function sampler(west:number,north:number,east:number,south:number){
    const {x:left,z:top,width,image}=plates.find(p=>west>=p.x&&north>=p.z&&east<=p.x+p.width&&south<=p.z+p.depth)??plates[0]
    const cell=width/image.width
    const sx=Math.floor((west-left)/cell),sy=Math.floor((north-top)/cell)
    const w=canvas.width=Math.ceil((east-west)/cell)+3
    const h=canvas.height=Math.ceil((south-north)/cell)+3
    ctx.drawImage(image,sx,sy,w,h,0,0,w,h)
    const rgba=ctx.getImageData(0,0,w,h).data
    return (x:number,z:number)=>{
      const dx=Math.floor((x-left)/cell)-sx,dz=Math.floor((z-top)/cell)-sy
      const i=(dz*w+dx)*4
      return rgba[i]<<16|rgba[i+1]<<8|rgba[i+2]
    }
  }
  function sector(west:number,north:number,east:number,south:number,isles=false){
    const patches=stands([west,north,east,south],isles,height,sampler(west,north,east,south))
    for(const site of patches){
      // San Martiño plants its own pines and eucalyptus.
      if(isles&&inRegion(site.x,site.z))continue
      if(!isles)clearAlemanCrown(site,height)
      // Keep trees on the back of each island out of a narrow view
      // across the strait. Batch the two shores independently.
      const key=detailAt(site.x,site.z).tile+(isles&&site.z>4000?'/sur':'')
      if(!groups.has(key))groups.set(key,[])
      groups.get(key)!.push(site)
    }
  }
  if(galicia)sector(-15020,1090,-14110,3220,true)
  const rande:[number,number,number,number][]=!galicia?[]:[[3900,-6990,6660,-5040],[5020,-5040,7400,-3300]]
  for(const rect of rande)sector(...rect)
  // Hills of the mainland, one tile of the relief at a time.
  const closed=[...rande,...cangasSlopes,...baionaWoods,...capes]
  const vigo=sheets[0],taken=(x:number,z:number)=>galicia&&(z>=vigo.z&&x< -12600||closed.some(([west,north,east,south])=>x>west&&x<east&&z>north&&z<south))
  const hills:{mesh?:T.InstancedMesh,total:number,distant:number,x:number,z:number,east:number,south:number,trees:boolean,real?:ArrayBuffer|'asked'|'none'}[]=[]
  for(const s of sheets)for(let z=s.z;z<s.z+s.depth-1;z+=span)for(let x=s.x;x<s.x+s.width-1;x+=span)
    if(!galicia||s!==vigo||x+span> -12600)hills.push({x,z,total:-1,distant:0,east:Math.min(x+span,s.x+s.width),south:Math.min(z+span,s.z+s.depth),trees:s.trees.includes(tileAt(x,z))})
  function plant(sites:Woodlot[],key:string){
    const mesh=new T.InstancedMesh(species(geometry,sites,({x,z,h,w})=>
      h<8.4||w>h*1.75?3:Math.abs(Math.round(x*7+z*3))%3,({y,h,w})=>[y+h*.47,1.12*h/w]),material,sites.length)
    mesh.name='Arbolado · '+key
    sites.forEach(({x,z,y,h,w,tint},i)=>{
      // A stand turns to face the eye in the shader. Never inherit the
      // orientation of a boulder previously placed on the dunes of Rodas.
      trunk.makeScale(w,h*1.12,w).setPosition(x,y-h*.09,z)
      mesh.setMatrixAt(i,trunk)
      mesh.setColorAt(i,color.setHex(tint).multiplyScalar(.89+.23*Math.sin(x+z)))
    })
    mesh.computeBoundingSphere()
    scene.add(mesh)
    return mesh
  }
  function settle(){
    groups.forEach((sites,key)=>lots.push({mesh:plant(sites,key),x:sites[0].x,z:sites[0].z}))
    groups.clear()
  }
  function dress(){
    let built=false
    for(const hill of hills){
      // Una franja de roca en el centro de la tesela no dice a qué distancia está.
      const at=detailAt(hill.x+2048,hill.z+2048),step=at.ground??at.step,close=step===8||step===32
      const shown=close||step===64
      if(hill.total<0){
        // One tile per frame: no visible pause when a new shore comes near.
        if(!shown||built||hill.real==='asked')continue
        const key=tileAt(hill.x,hill.z)
        if(!hill.real&&hill.trees){
          hill.real='asked'
          void fetch(stamped(geodata+'arboles-'+key+'.bin')).then(r=>r.ok?r.arrayBuffer():Promise.reject(Error(String(r.status))))
            .then(data=>{hill.real=data},()=>{hill.real='none';console.warn('Sin arbolado en la tesela '+key)})
          continue
        }
        built=true
        const {east,south}=hill
        const measured=hill.real instanceof ArrayBuffer
          ?hillTrees(readTrees(hill.real,key,height),taken,galicia&&key==='6-2'):undefined
        if(measured&&galicia&&key==='4-3')clearSalgueironCrown(measured)
        const sites=measured?.sites??groves([hill.x,hill.z,east,south],height,sampler(hill.x,hill.z,east,south),taken)
        hill.real=undefined
        hill.total=sites.length
        hill.distant=measured?.distant??Math.ceil(hill.total/2)
        if(sites.length)hill.mesh=plant(sites,'monte '+hill.x+' '+hill.z)
      }
      if(!hill.mesh)continue
      hill.mesh.visible=shown
      hill.mesh.count=close?hill.total:hill.distant
      // count() solo suma las copas cercanas, que es lo que vigila la travesía.
    }
  }
  settle()
  // Defer the island detail until the player reaches the fine tile.
  let cover:T.Group|undefined
  function buildCover(){
    const group=new T.Group(),obj=new T.Object3D()
    group.name='Rodas y Nosa Señora · dunas, rocas y matorral'
    const {scrub,rocks}=groundCover(height)
    const cove=coveCover(height)
    scrub.push(...cove.scrub)
    rocks.push(...cove.rocks)
    function add(geometry:T.BufferGeometry,material:T.Material,sites:Cover[],rock:boolean){
      const mesh=new T.InstancedMesh(geometry,material,sites.length)
      sites.forEach(({x,y,z,w,h,yaw,tint},i)=>{
        obj.position.set(x,y-h*(rock?.21:.42),z)
        if(rock)obj.rotation.set(.23*Math.sin(x),yaw,.32*Math.cos(z))
        else obj.rotation.set(0,0,0)
        // Gorse grows as rounded clumps, never as flat shelves on the slope.
        if(rock)obj.scale.set(w,h*1.22,w*.68)
        else obj.scale.set(w*.74,h*2.1,w*.74)
        obj.updateMatrix()
        mesh.setMatrixAt(i,obj.matrix)
        mesh.setColorAt(i,color.setHex(tint).multiplyScalar(.94+.23*Math.sin(x-z)))
      })
      mesh.computeBoundingSphere()
      group.add(mesh)
    }
    // Heath and gorse reuse the broadleaf stand, squat and close together.
    add(species(geometry,scrub,()=>3,({y,h,w})=>[y+h*.63,2.1*h/(.74*w)]),material,scrub,false)
    add(outcrop(),new T.MeshStandardMaterial({roughness:.96,map:stoneMap(),vertexColors:true}),rocks,true)
    const boulders=group.children.at(-1) as T.InstancedMesh
    void scannedRocks().then(({pieces,stone})=>{
      boulders.geometry=pieces[rubble+1].clone().scale(.48,.6,.48)
      boulders.material=stone
    }).catch(()=>undefined)
    scene.add(group)
    return group
  }
  // Roots share height()'s fine triangles. Suppress crowns when the coarser
  // terrain replaces them, including transitions on either side of Rodas.
  // Monteferro crosses both a tile row and a column. Approaching from
  // Panxón can bring the eastern edge into full resolution first.
  function nearSouth([x,z,east,south]:number[]){
    return detailAt(x,z).step===32||detailAt(east,z).step===32||
      detailAt(x,south).step===32||detailAt(east,south).step===32
  }
  // San Martiño: the beach plants its own pines, and the flight gives every
  // other grove up to both capes, so the wood has no straight edge.
  let martino=false
  function wooded(){
    martino=true
    for(const key of isleTiles)void fetch(stamped('./geodata/arboles-'+key+'.bin'))
      .then(r=>r.ok?r.arrayBuffer():Promise.reject(Error(String(r.status))))
      .then(data=>{
        const sites=readTrees(data,key,height).filter(p=>p.z>4000&&!(inRegion(p.x,p.z)&&p.x<region.east-22&&p.z<region.south-22))
        if(!sites.length)return
        const mesh=isleWood(sites)
        scene.add(mesh)
        // The four parts come and go with the beach, never one by one.
        lots.push({mesh,x:-14480,z:4700})
      }).catch(()=>console.warn('Sin arbolado en la tesela '+key))
  }
  let visible=0,south=false,cangas=false
  function update(){
    visible=0
    if(galicia&&!martino&&[8,32].includes(detailAt(-14480,4700).step??0))wooded()
    if(galicia&&!cangas&&detailAt(-5320,-3200).step===32){
      for(const rect of cangasSlopes)sector(...rect)
      settle()
      cangas=true
    }
    if(galicia&&!south&&baionaWoods.some(nearSouth)){
      for(const rect of baionaWoods)sector(...rect)
      settle()
      south=true
    }
    const local=galicia&&detailAt(-14736,2264).step===8
    if(local&&!cover)cover=buildCover()
    if(cover)cover.visible=local
    for(const {mesh,x,z} of lots){
      const step=detailAt(x,z).step
      mesh.visible=step===8||step===32
      if(mesh.visible)visible+=mesh.count
    }
    dress()
  }
  return {update,count:()=>visible}
}
