import * as T from 'three/webgpu'
import {stoneMap} from './granite'
import {coveCover} from './nosa'
import {groundCover,type Cover} from './rodas-cover'
import {bounds} from './terrain'
import {stands,type Woodlot} from './woodlots'
import {baionaWoods} from './baiona-land.ts'
import {cangasSlopes} from './cangas.ts'

// One cutout for a stand of pines and scrub. Gaps between branches survive
// up close. Mipmaps merge smaller tufts into a broken skyline at a distance.
function foliage(low=false){
  const c=document.createElement('canvas')
  c.width=c.height=256
  const ink=c.getContext('2d')!
  let seed=3377
  function random(){
    seed=Math.imul(1664525,seed)+1013904223|0
    return (seed>>>0)/4294967296
  }
  function tuft(x:number,y:number,r:number,b:number){
    for(let i=0;i<78;i++){
      const a=2*Math.PI*random(),d=r*Math.sqrt(random())
      const offset=Math.sin(a)*d*.69
      const v=Math.round(b+random()*52-offset*.92)
      ink.fillStyle='rgb('+Math.round(v*.81)+','+v+','+Math.round(v*.67)+')'
      const size=(.075+random()*.25)*r
      ink.beginPath()
      ink.ellipse(x+Math.cos(a)*d,y+offset,size,size*.7,a,0,2*Math.PI)
      ink.fill()
    }
  }
  if(low){
    // Low woody tufts behind the lagoon and bent blades on the dune.
    for(let j=0;j<120;j++){
      const x=16+224*random(),r=10+random()*24
      const y=155+random()*88-97*Math.sin(x/256*Math.PI)
      tuft(x,y,r,114+random()*60)
      for(let i=0;i<9;i++){
        const u=x+(random()-.5)*r,v=y-r*(.4+random()*.85)
        ink.strokeStyle='rgba(248,246,212,.72)'
        ink.lineWidth=.8+random()
        ink.beginPath();ink.moveTo(u,y+5)
        ink.quadraticCurveTo(u-2,v+7,u+3+random()*16,v)
        ink.stroke()
      }
    }
    for(let i=0;i<126;i++)tuft(13+230*random(),165+random()*90,12+random()*23,80+random()*66)
  }else for(const [x,top,w] of [[53,97,35],[196,84,39],[89,63,45],[152,34,39]]){
    ink.strokeStyle='#50493a'
    ink.lineWidth=2.8
    ink.beginPath()
    ink.moveTo(x-7,255);ink.lineTo(x,top)
    ink.stroke()
    for(let j=0;j<29;j++){
      const t=j/29,u=x+(random()-.5)*w*1.8*(1-t*.47),v=top+(1-t)*w*1.32
      ink.lineWidth=1
      ink.beginPath()
      ink.moveTo(x-2,v+24);ink.lineTo(u,v)
      ink.stroke()
      tuft(u,v,w*(.26+random()*.38),59+45*t)
    }
  }
  if(!low)for(let j=0;j<55;j++)tuft(26+204*random(),223-random()*77,17+random()*21,47+random()*49)
  if(low){
    // Break up the edges of the canopy around the exposed rock.
    ink.globalCompositeOperation='destination-in'
    ink.beginPath()
    for(let j=0;j<=84;j++){
      const a=j*2*Math.PI/84
      const radius=.86+random()*.13
      ink.lineTo(128+127*Math.cos(a)*radius,164+91*Math.sin(a)*radius)
    }
    ink.fillStyle='#fff'
    ink.fill()
  }
  // Darker understory, without filling holes between the branches.
  const shade=ink.createLinearGradient(0,0,0,256)
  shade.addColorStop(0,'rgba(13,23,20,0)')
  shade.addColorStop(.52,'rgba(13,23,20,.035)')
  shade.addColorStop(1,'rgba(13,23,20,.4)')
  ink.globalCompositeOperation='source-atop'
  ink.fillStyle=shade
  ink.fillRect(0,0,256,256)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  const material=new T.MeshStandardMaterial({map,alphaTest:.35,roughness:1})
  if(low){
    // A tilted canopy closes the top even when observed normal to a
    // cliff. Map the tuft down onto two lobed rings around the crown.
    const points=[.03,.98,-.04],uv=[.5,.39],indices:number[]=[]
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4
      for(let ring=0;ring<2;ring++){
        const r=ring?.54+.06*Math.cos(3*a):.29+.04*Math.sin(5*a)
        const u=r*Math.cos(a),v=r*Math.sin(a)
        points.push(u,ring?.03:.74+.12*Math.sin(3*a),v*.86)
        uv.push(.5+u*.91,.39+v*.66)
      }
      const j=1+2*i,k=1+2*((i+1)%8)
      indices.push(0,k,j, j,k,j+1, j+1,k,k+1)
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    return {geometry,material}
  }
  // Crossed planes with outward, upward-facing normals on both sides.
  const points:number[]=[],normals:number[]=[],uv:number[]=[],indices:number[]=[]
  for(let a=0;a<4;a++){
    const u=Math.cos(a*Math.PI/2),v=Math.sin(a*Math.PI/2)
    for(const [x,y] of [[-.5,0],[.5,0],[-.5,1],[.5,1]]){
      points.push(x*u,y,x*v)
      const normal=new T.Vector3(.83*x*u-.66*v,.23+.72*y,.83*x*v+.66*u).normalize()
      normals.push(normal.x,normal.y,normal.z)
      uv.push(x+.5,y)
    }
    const k=a*4
    indices.push(k,k+1,k+2,k+2,k+1,k+3)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices)
  return {geometry,material}
}

type Detail=(x:number,z:number)=>{tile:string,step:number|undefined}
export function woodlands(scene:T.Scene,atlas:HTMLImageElement,
  height:(x:number,z:number)=>number,detailAt:Detail){
  const {geometry,material}=foliage()
  const canvas=document.createElement('canvas')
  const ctx=canvas.getContext('2d',{willReadFrequently:true})!
  const groups=new Map<string,Woodlot[]>()
  const obj=new T.Object3D(),color=new T.Color()
  const lots:{mesh:T.InstancedMesh,x:number,z:number}[]=[]
  // PNOA colour is sampled once on the 16 m base layer. Canvas origin is NW.
  function sector(west:number,north:number,east:number,south:number,isles=false){
    const sx=Math.floor((west-bounds.x)/16),sy=Math.floor((north-bounds.z)/16)
    const w=canvas.width=Math.ceil((east-west)/16)+3
    const h=canvas.height=Math.ceil((south-north)/16)+3
    ctx.drawImage(atlas,sx,sy,w,h,0,0,w,h)
    const rgba=ctx.getImageData(0,0,w,h).data
    const patches=stands([west,north,east,south],isles,height,(x,z)=>{
      const dx=Math.floor((x-bounds.x)/16)-sx,dz=Math.floor((z-bounds.z)/16)-sy
      const i=(dz*w+dx)*4
      return rgba[i]<<16|rgba[i+1]<<8|rgba[i+2]
    })
    for(const site of patches){
      // Keep trees on the back of each island out of a narrow view
      // across the strait. Batch the two shores independently.
      const key=detailAt(site.x,site.z).tile+(isles&&site.z>4000?'/sur':'')
      if(!groups.has(key))groups.set(key,[])
      groups.get(key)!.push(site)
    }
  }
  sector(-15020,1090,-14110,3220,true)
  sector(-15160,4120,-13880,5536,true)
  sector(3900,-6990,6660,-5040)
  sector(5020,-5040,7400,-3300)
  function plant(sites:Woodlot[],key:string){
    const mesh=new T.InstancedMesh(geometry,material,sites.length)
    mesh.name='Arbolado · '+key
    sites.forEach(({x,z,y,h,w,yaw,tint},i)=>{
      obj.position.set(x,y-h*.23,z)
      obj.scale.set(w,h*1.23,w)
      obj.rotation.y=yaw
      obj.updateMatrix()
      mesh.setMatrixAt(i,obj.matrix)
      mesh.setColorAt(i,color.setHex(tint).multiplyScalar(.89+.23*Math.sin(x+z)))
    })
    mesh.computeBoundingSphere()
    scene.add(mesh)
    lots.push({mesh,x:sites[0].x,z:sites[0].z})
  }
  groups.forEach(plant)
  groups.clear()
  // Defer the island detail until the player reaches the fine tile.
  let cover:T.Group|undefined
  function buildCover(){
    const group=new T.Group()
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
        else{
          // Keep the base of the shrub on the actual sloping triangle.
          const r=.36*w
          const sx=(height(x+r,z)-height(x-r,z))/(2*r)
          const sz=(height(x,z+r)-height(x,z-r))/(2*r)
          obj.rotation.set(-Math.atan(sz),yaw,Math.atan(sx),'ZXY')
        }
        obj.scale.set(w,h*1.22,w*(rock?.68:1))
        obj.updateMatrix()
        mesh.setMatrixAt(i,obj.matrix)
        mesh.setColorAt(i,color.setHex(tint).multiplyScalar(.94+.23*Math.sin(x-z)))
      })
      mesh.computeBoundingSphere()
      group.add(mesh)
    }
    const grass=foliage(true)
    add(grass.geometry,grass.material,scrub,false)
    add(new T.DodecahedronGeometry(.58),new T.MeshStandardMaterial({roughness:.96,map:stoneMap()}),rocks,true)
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
  let visible=0,south=false,cangas=false
  function update(){
    visible=0
    if(!cangas&&detailAt(-5320,-3200).step===32){
      for(const rect of cangasSlopes)sector(...rect)
      groups.forEach(plant)
      groups.clear()
      cangas=true
    }
    if(!south&&baionaWoods.some(nearSouth)){
      for(const rect of baionaWoods)sector(...rect)
      groups.forEach(plant)
      groups.clear()
      south=true
    }
    const local=detailAt(-14736,2264).step===8
    if(local&&!cover)cover=buildCover()
    if(cover)cover.visible=local
    for(const {mesh,x,z} of lots){
      const step=detailAt(x,z).step
      mesh.visible=step===8||step===32
      if(mesh.visible)visible+=mesh.count
    }
  }
  return {update,count:()=>visible}
}
