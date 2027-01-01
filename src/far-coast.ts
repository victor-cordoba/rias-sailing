import * as T from 'three/webgpu'
import {homes} from './homes.ts'
import {coastRocks} from './coast-rocks.ts'
import {scrub} from './far-scrub.ts'
import {stoneMap,outcrop} from './granite.ts'
import {fleetGeometry} from './hull.ts'
import {outfit} from './moored.ts'
import {fittings,freeboard,pierGeometry,pontoonGeometries,pontoonMaterial,pontoonRange,walkway,type PontoonKind} from './pontoon.ts'
import {stamped} from './assets.ts'
import {lighthouses} from './far-lights.ts'
import {monuments} from './far-monuments.ts'
import {places} from './far-places.ts'
import {cadaques,inQuarter} from './cadaques.ts'
import {creusNorte} from './creus-norte.ts'
import {loadTown,town} from './eivissa-town.ts'
import {port} from './eivissa-port.ts'
import {santAntoni} from './antoni.ts'
import {edgeObstacles,legObstacles,legsOf,moor,mooredObstacles,type Moored,type Work} from './far-works.ts'
import {formentera} from './formentera.ts'
import {berths,besideFerry,cleared,siteObstacles} from './formentera-site.ts'
import {far as chosen,geodata,type Far} from './world.ts'
import type {Obstacle} from './navigation.ts'
import type {Skyline} from './coast-light.ts'
import type {Hidden} from './ridge.ts'

type Height=(x:number,z:number)=>number
export const worksOf=async():Promise<Work[]>=>{
  if(chosen?.id==='eivissa')await loadTown()
  try{
    const r=await fetch(stamped(geodata+'obras.json'))
    if(!r.ok)throw Error(String(r.status))
    return await r.json() as Work[]
  }catch{console.warn('Sin muelles en este mapa');return []}
}

/** Buildings, rocks, piers, lights and moored boats of a map away from the
 *  Rías. Same contract as `buildPort`. */
export function buildFar(scene:T.Scene,far:Far,height:Height,sky:T.Color,works:Work[],obstacles:Obstacle[]){
  obstacles.length=0
  const root=new T.Group()
  root.name=far.name+' · obras y barcos'
  scene.add(root)
  const rock=new T.MeshStandardNodeMaterial({map:stoneMap(),bumpMap:stoneMap(),bumpScale:.066,roughness:.88,vertexColors:true})
  const lights=lighthouses(scene,far,height,sky)
  const legs=legsOf(works)
  const fleet=moor(legs,far.anchorages??[],height,far.wind.from,far.starts,far.small)
  const freus=far.id==='eivissa'?formentera(scene,far,height,sky):undefined
  if(freus){
    const own=berths(height)
    fleet.splice(0,fleet.length,...fleet.filter(b=>!besideFerry(b)&&!own.some(o=>Math.hypot(o.x-b.x,o.z-b.z)<(o.size+b.size)*.4)),...own)
    obstacles.push(...siteObstacles([]))
  }
  obstacles.push(...legObstacles(legs),...edgeObstacles(works),...mooredObstacles(fleet))
  const afloat:T.Object3D[]=[]
  const block=new T.BoxGeometry(),pose=new T.Object3D(),tint=new T.Color()
  type Part={matrix:T.Matrix4,colour:number}
  function batch(parts:Part[],geometry:T.BufferGeometry,material:T.Material,parent:T.Object3D){
    if(!parts.length)return
    const mesh=new T.InstancedMesh(geometry,material,parts.length)
    parts.forEach((p,i)=>{mesh.setMatrixAt(i,p.matrix);mesh.setColorAt(i,tint.setHex(p.colour))})
    mesh.computeBoundingSphere()
    mesh.receiveShadow=true
    parent.add(mesh)
    return mesh
  }
  // Decks of boards or concrete on piles; breakwaters as rubble mounds.
  const decks:Part[]=[],floats:Part[]=[],stones:Part[]=[]
  const plain=new T.MeshStandardMaterial({roughness:.82,map:stoneMap()})
  const seed=(x:number,z:number)=>Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453)%1
  // The sea hardly rises here: low piles, and piers a metre over the water.
  const pier=1.05,bay=4.2
  const walks={...pontoonGeometries(2.3),timber:pierGeometry(true,pier,bay),concrete:pierGeometry(false,pier,bay)}
  const pieces=new Map<string,Part[]>()
  for(const l of legs){
    const yaw=Math.atan2(l.dx,l.dz)
    // Width on x, length on z, seen from the middle of the leg.
    const put=(colour:number,x:number,y:number,z:number,w:number,h:number,d:number,kind='deck')=>{
      pose.position.set(l.x+l.dx*z+l.dz*x,y,l.z+l.dz*z-l.dx*x)
      const turned=w>d&&kind in pontoonRange
      pose.rotation.set(0,yaw+(turned?Math.PI/2:0),0);pose.scale.set(turned?d:w,h,turned?w:d);pose.updateMatrix()
      const part={matrix:pose.matrix.clone(),colour}
      if(kind==='deck')decks.push(part)
      else if(kind==='fitting')floats.push(part)
      else{
        const k=[kind,l.floating&&kind!=='pile'?1:0,Math.floor(l.x/700),Math.floor(l.z/700)].join()
        pieces.has(k)?pieces.get(k)!.push(part):pieces.set(k,[part])
      }
    }
    if(l.stone){
      const top=1.9
      put(0xb9b1a2,0,top/2-1,0,l.width,top+2,l.length)
      rubble(l.x,l.z,l.dx,l.dz,l.length,l.width)
      continue
    }
    if(l.floating){walkway({put},0,0,l.width,l.length);continue}
    const wood=seed(l.x,l.z)<.45,n=Math.max(1,Math.round(l.length/bay)),step=l.length/n
    for(let i=0;i<n;i++)put([0xffffff,0xf1ede6,0xe7e4de][Math.floor(3*seed(l.x+i,l.z))],0,0,step*(i+.5)-l.length/2,l.width,1,step,wood?'timber':'concrete')
    for(let u=-l.length/2+.8;u<l.length/2;u+=bay)for(const side of l.width>1.6?[-1,1]:[0])
      put(wood?0x57493a:0x8b877d,side*(l.width/2-.25),pier/2-1.6,u,.24,pier+2.9,.24)
    if(l.length>12)fittings({put},0,0,l.width,l.length,{rise:pier-freeboard})
  }
  function rubble(x:number,z:number,dx:number,dz:number,length:number,width:number){
    for(let u=-length/2;u<length/2;u+=1.9)for(const side of [-1,1])for(const row of [0,1]){
      const h=seed(x+u*side,z+u+row*7),v=side*(width/2+.3+row*1.5+h*.6)
      pose.position.set(x+dx*u-dz*v,1.15-row*1.05+h*.35,z+dz*u+dx*v)
      pose.rotation.set(h*3,h*7+u,h*2);pose.scale.setScalar(1.05+h*.8);pose.updateMatrix()
      stones.push({matrix:pose.matrix.clone(),colour:h<.5?0x9c958a:0xb5ad9f})
    }
  }
  const stone=new T.MeshStandardMaterial({roughness:.95,map:stoneMap()})
  for(const {a,c,p} of works)if(a&&c!=='muralla'){
    // Closed plans: the crown of a breakwater, or a broad deck on its piles.
    const outline=new T.Shape()
    for(let i=0;i<p.length;i+=2)i?outline.lineTo(p[i],-p[i+1]):outline.moveTo(p[i],-p[i+1])
    const top=c==='pantalan'?1.05:2.3,g=new T.ExtrudeGeometry(outline,{depth:c==='pantalan'?.5:top+2,bevelEnabled:false})
    g.rotateX(-Math.PI/2).translate(0,c==='pantalan'?top-.5:-2,0)
    const uv=g.getAttribute('uv')
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/5,uv.getY(i)/5)
    const mesh=new T.Mesh(g,plain)
    mesh.receiveShadow=true
    root.add(mesh)
    if(c==='dique')for(const l of legsOf([{c,f:0,w:1.2,a:0,p}]))rubble(l.x,l.z,l.dx,l.dz,l.length,l.width)
  }
  batch(decks,block,plain,root)
  const rafts=batch(floats,block,plain,root)
  if(rafts)afloat.push(rafts)
  const boards:{mesh:T.InstancedMesh,range:number}[]=[]
  for(const [key,list] of pieces){
    const [kind,floating]=key.split(','),mesh=batch(list,walks[kind as keyof typeof walks],pontoonMaterial(),root)!
    mesh.name='Pantalán · '+kind
    if(floating==='1')afloat.push(mesh)
    boards.push({mesh,range:Math.min(4500,pontoonRange[kind as PontoonKind]??4500)})
  }
  // Rock of the mounds in cells, so that a distant port costs nothing.
  const cells=new Map<string,Part[]>(),mounds:T.InstancedMesh[]=[],e=new T.Vector3()
  for(const s of stones){
    e.setFromMatrixPosition(s.matrix)
    const k=Math.floor(e.x/256)+','+Math.floor(e.z/256)
    cells.has(k)?cells.get(k)!.push(s):cells.set(k,[s])
  }
  for(const list of cells.values()){
    const mesh=batch(list,outcrop(),stone,root)
    if(mesh)mounds.push(mesh)
  }

  // Moored boats, by squares of 200 m: whole near by, hull and mast far off.
  const yards=new Map<string,{x:number,z:number,boats:Moored[],near?:T.Group,far?:T.Group}>()
  for(const b of fleet){
    const i=Math.floor(b.x/200),j=Math.floor(b.z/200),k=i+','+j
    if(!yards.has(k))yards.set(k,{x:i*200+100,z:j*200+100,boats:[]})
    yards.get(k)!.boats.push(b)
  }
  const hull=fleetGeometry(),paint=new T.MeshStandardMaterial({roughness:.42,vertexColors:true}),trim=new T.MeshStandardMaterial({roughness:.6})
  const spar=new T.CylinderGeometry(.5,.5,1,7)
  const up=new T.Vector3(0,1,0),from=new T.Vector3(),to=new T.Vector3()
  function dress(boats:Moored[],fine:boolean){
    const group=new T.Group(),hulls:Part[]=[],parts:Part[]=[],spars:Part[]=[]
    for(const b of boats){
      const scale=b.size*.11,base=new T.Matrix4().compose(new T.Vector3(b.x,0,b.z),new T.Quaternion().setFromAxisAngle(up,Math.atan2(-b.dx,-b.dz)),new T.Vector3(scale,scale,1).setZ(1))
      const push=(list:Part[],colour:number)=>{pose.updateMatrix();list.push({matrix:base.clone().multiply(pose.matrix),colour})}
      const yard={
        put(colour:number,x:number,y:number,z:number,w:number,h:number,d:number){
          pose.position.set(x,y,z);pose.rotation.set(0,0,0);pose.scale.set(w,h,d);push(parts,colour)
        },
        beam(colour:number,a:[number,number,number],c:[number,number,number],w:number){
          from.set(...a);to.set(...c).sub(from)
          const l=to.length()
          pose.position.copy(from).addScaledVector(to,.5)
          pose.quaternion.setFromUnitVectors(up,to.normalize());pose.scale.set(w,l,w);push(spars,colour)
        }
      }
      pose.position.set(0,.35,0);pose.rotation.set(0,0,0);pose.scale.set(3.3,1.38,b.size)
      push(hulls,[0xf1efe8,0xf1efe8,0xe4e9ea,0x274861,0xf1efe8,0x8a3b2c][b.tone%6])
      yard.put(0xefede5,0,1.06,-.35,1.9,.44,b.size*.46)
      yard.put(0x23424a,0,1.22,-.3,1.94,.16,b.size*.34)
      yard.put(0xefede5,0,1.4,-.3,1.7,.12,b.size*.34)
      if(fine)outfit(yard,b.size,b.tone,b.sail)
      else if(b.sail)yard.beam(0xbfc6c2,[0,.4,-.84],[0,b.size*1.36+1.65,-.84],.15)
    }
    batch(hulls,hull,paint,group);batch(parts,block,trim,group);batch(spars,spar,trim,group)
    root.add(group)
    return group
  }

  const heritage=monuments(scene,far,height,works),known=places(scene,far,height,sky)
  const pueblo=far.id==='creus'?cadaques(scene,height,sky):undefined,north=far.id==='creus'?creusNorte(scene,height,sky):undefined
  const built=[...lights.pads,...heritage.pads,...known.pads,...north?.pads??[],...freus?cleared:[]],local=far.id==='eivissa'?[town(scene,height,sky,built),port(scene,height,sky,obstacles,built),santAntoni(scene,height,sky)]:[]
  const casario=homes(scene,height,sky,far.tiles,built,pueblo&&inQuarter),rocks=coastRocks(scene,height)
  // Grey heath and mastic on the schist of Creus, juniper and pine on Ibiza.
  const heath=scrub(scene,height,far.tiles,far.id==='creus'?[0xd6bf9c,0xb9a98a,0xe6cda6,0xc2ab86]:[0xc8b892,0xaba382,0xdac698,0xb5ad86])
  const skyline:Skyline[]=[...lights.skyline,...heritage.skyline,...known.skyline,...pueblo?.skyline??[],...north?.skyline??[],...freus?.skyline??[]]
  function update(x:number,z:number,magnified:boolean,level=0,_hidden?:Hidden){
    casario(x,z,magnified)
    pueblo?.update(x,z,magnified)
    rocks(x,z)
    heath(x,z,magnified)
    lights.update(x,z,magnified)
    heritage.update(x,z,magnified)
    known.update(x,z,magnified)
    north?.update(x,z,magnified)
    for(const l of local)l.update(x,z,magnified,level)
    freus?.update(x,z,magnified,level)
    for(const mesh of afloat)mesh.position.y=level
    for(const {mesh,range} of boards){
      const {center,radius}=mesh.boundingSphere!
      mesh.visible=Math.hypot(center.x-x,center.z-z)<radius+range*(magnified?3:1)
    }
    for(const m of mounds)m.visible=Math.hypot(m.boundingSphere!.center.x-x,m.boundingSphere!.center.z-z)<(magnified?5000:2400)
    let built=false
    for(const y of yards.values()){
      const d=Math.hypot(y.x-x,y.z-z)*(magnified?.35:1),close=d<330,seen=d<2100
      if(seen&&!built&&!(close?y.near:y.far)){
        built=true
        if(close)y.near=dress(y.boats,true)
        else y.far=dress(y.boats,false)
      }
      if(y.near){y.near.visible=close;y.near.position.y=level}
      if(y.far){y.far.visible=seen&&!(close&&y.near);y.far.position.y=level}
    }
  }
  return {skyline,update,rock}
}
