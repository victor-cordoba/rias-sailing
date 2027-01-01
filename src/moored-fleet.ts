// Third-party boats for harbours and anchorages (scripts/modelos/amarrados,
// credits in ASSETS.md). Each kind is one file with one texture and three
// meshes: whole alongside, simplified across a basin, a skin from afar. The
// boats stay where the harbours put them; what changes is which mesh draws
// each one, chosen again when the eye moves or turns. Illustrative berths.
import * as T from 'three/webgpu'
import {attribute,mix,texture,vec3} from 'three/tsl'
import {fleetGeometry} from './hull.ts'
import {model} from './models.ts'
import {sheetOf} from './photo-pack.ts'

// Length of the file and how far it reaches under the waterline, in metres.
const kinds={
  velero:[11.2,.75],'velero-regata':[9.6,.75],catamaran:[12.6,.75],motora:[14.5,.75],'lancha-clasica':[12,.75],
  'lancha-rapida':[9.6,.62],'lancha-consola':[6.2,.75],'lancha-cabina':[5.9,.75],semirrigida:[6.6,.5],
  'pesquero-bajura':[8.2,.75],'pesquero-rojo':[9.6,.75],'pesquero-azul':[11,.75],'pesquero-blanco':[12.5,.75],arrastrero:[24,.75],
  bateeiro:[16,.55],remolcador:[28,.75],chalana:[4.2,.16],bote:[6.8,.5],pasaje:[14,.75],yate:[28,.75],ferry:[150,.75],
  mercante:[108,.75],portacontenedores:[120,.75],'ferry-rapido':[84,.75],'yate-grande':[62,.75],
  'catamaran-pasaje':[26,.75]
} as const
export type Craft=keyof typeof kinds
export const crafts=Object.keys(kinds) as Craft[]
/** What a harbour asks for; `moorable` turns it into a boat of that length. */
export type Role='vela'|'motor'|'pesca'|'barca'|'bateeiro'|'pasaje'|'yate'|'remolcador'|'ferry'|'seco'|'playa'
/** Brush of a site: a boat at its origin, bow towards -v. `y` is the ground
 *  under a boat ashore; afloat it is left out. */
export type Moor=(role:Role|Craft,length:number,tone:number,y?:number)=>void

/** Model for a role, by length. The same tone always gives the same boat. */
export function craftFor(role:Role|Craft,length:number,tone:number):Craft{
  const i=Math.abs(Math.round(tone)),of=(...list:Craft[])=>list[i%list.length]
  switch(role){
    case 'vela':return of('velero','velero-regata','velero')
    case 'motor':return length>19?'yate':length>11.4?of('motora','lancha-clasica','motora'):
      length>7?of('lancha-rapida','motora','lancha-clasica','lancha-cabina','lancha-rapida'):
      length>5?of('lancha-cabina','lancha-consola','semirrigida','lancha-consola'):of('semirrigida','chalana','lancha-consola')
    case 'pesca':return length>17?'arrastrero':length>12.6?of('pesquero-blanco','pesquero-azul'):
      length>9?of('pesquero-rojo','pesquero-azul','pesquero-blanco'):of('pesquero-bajura','pesquero-rojo')
    case 'barca':return length>6.4?of('bote','pesquero-bajura','lancha-cabina','pesquero-bajura'):
      length>5?of('bote','lancha-consola','chalana','lancha-cabina','bote'):of('chalana','bote','chalana')
    // Whole below the waterline, so they can stand on a slip.
    case 'seco':return length>8?of('motora','lancha-rapida','motora'):length>5.4?of('bote','lancha-rapida','bote'):of('chalana','bote')
    // The beach of Portlligat.
    case 'playa':return of('bote','bote','chalana')
    default:return role
  }
}

// Linear reflectance over the white areas of each texture.
type Tint=readonly [number,number,number]
const white:Tint=[1.1,1.1,1.08],cream:Tint=[1.05,.98,.84],navy:Tint=[.05,.1,.24],blue:Tint=[.06,.22,.5],red:Tint=[.62,.06,.04],
  green:Tint=[.05,.3,.16],teal:Tint=[.06,.4,.42],sky:Tint=[.35,.66,.9],grey:Tint=[.5,.54,.57],dark:Tint=[.07,.08,.09],orange:Tint=[.9,.26,.04],wine:Tint=[.28,.04,.06]
const yachts=[white,white,cream,white,navy,white,grey,white,wine,white,white],working=[red,blue,green,white,teal,blue,red,navy,orange,green]
const coats:Partial<Record<Craft,readonly Tint[]>>={
  'pesquero-bajura':[white,teal,sky,white,green,cream,red],'pesquero-rojo':working,'pesquero-azul':working,'pesquero-blanco':working,
  arrastrero:working,bateeiro:[blue,white,green,teal,white,red,sky],remolcador:[red,blue],ferry:[navy,teal],
  'lancha-rapida':[navy,red,dark,blue,grey],'lancha-clasica':[navy,white,green,cream,grey,wine],semirrigida:[grey,dark,white,grey,orange],
  chalana:[white,green,sky,red,teal,cream,blue],bote:[sky,white,green,cream,red,blue],pasaje:[blue,teal,orange],
  mercante:[blue,white,red,navy,green,grey],portacontenedores:[red,navy,blue],'ferry-rapido':[navy,white,teal],
  'catamaran-pasaje':[blue,teal,red,navy]
}

export type Berthed={craft:Craft,x:number,z:number,y:number,turn:number,length:number,paint:Tint,roll:number,dry:boolean}
type Stock={levels:T.InstancedMesh[][]}
/** The paint of a model at its own size and at half: see `focus`. */
type Coat={skin:{value:T.Texture},sharp:T.Texture,soft:T.Texture}
// Reach of the first two meshes in boat lengths, and how many at once.
const reach=[5.5,30,230],most=[10,80,360]
// The whole texture goes to the card within the first distance and leaves it
// beyond the second, in boat lengths. Nobody can tell from there, and a
// harbour with every model in it takes a third of the memory.
const focus=[9,15]

function halved(map:T.Texture){
  const from=map.image as ImageBitmap,canvas=document.createElement('canvas')
  canvas.width=from.width/2;canvas.height=from.height/2
  const pen=canvas.getContext('2d')!
  pen.imageSmoothingQuality='high'
  pen.drawImage(from,0,0,canvas.width,canvas.height)
  const soft=map.clone()
  soft.source=new T.Source(canvas)
  soft.needsUpdate=true
  return soft
}

// The file packs positions as 16-bit fractions: unpack them, in metres.
export function metres(mesh:T.Mesh){
  const geometry=mesh.geometry.clone(),packed=geometry.getAttribute('position')
  const wide=new T.BufferAttribute(new Float32Array(packed.count*3),3),p=new T.Vector3()
  for(let i=0;i<packed.count;i++)wide.setXYZ(i,...p.fromBufferAttribute(packed,i).applyMatrix4(mesh.matrixWorld).toArray())
  geometry.setAttribute('position',wide)
  return geometry
}

export function mooredFleet(parent:T.Object3D){
  const boats:Berthed[]=[],stock=new Map<Craft,Stock|null>(),skins=new Map<Craft,Coat>(),closest=new Map<Craft,number>()
  const root=new T.Group(),afloat=new T.Group(),ashore=new T.Group()
  root.name='Barcos amarrados'
  root.add(afloat,ashore)
  parent.add(root)
  let stale=true

  function add(role:Role|Craft,x:number,z:number,angle:number,length:number,tone:number,y?:number){
    const craft=craftFor(role,length,tone),[own,keel]=kinds[craft],k=Math.abs(Math.round(tone)),dry=y!==undefined
    const list=coats[craft]??yachts
    boats.push({craft,x,z,y:dry?y+keel*length/own:0,turn:angle+Math.PI,length,paint:list[Math.floor(k*7/3)%list.length],
      roll:dry||length>50?0:((k*37%11)-5)*.0035,dry})
    stale=true
  }

  function prepare(craft:Craft,levels:{geometry:T.BufferGeometry,material:T.Material}[]){
    const count=[false,true].map(dry=>boats.filter(b=>b.craft===craft&&b.dry===dry).length)
    const meshes=[afloat,ashore].map((group,d)=>levels.map(({geometry,material},level)=>{
      // Zones draw their boats as one sails in: leave room for the cap.
      const size=d?Math.max(24,Math.min(60,count[d]*2)):most[level]
      const own=geometry.clone(),paint=new T.InstancedBufferAttribute(new Float32Array(size*3),3)
      paint.setUsage(T.DynamicDrawUsage)
      own.setAttribute('paint',paint)
      const mesh=new T.InstancedMesh(own,material,size)
      mesh.name='Amarrados · '+craft+' · '+level
      mesh.count=0
      mesh.visible=false
      // The list only holds what is in view.
      mesh.frustumCulled=false
      group.add(mesh)
      return mesh
    }))
    for(const list of stock.get(craft)?.levels??[])for(const old of list){
      old.removeFromParent()
      old.geometry.dispose()
      old.dispose()
    }
    stock.set(craft,{levels:meshes})
    stale=true
  }
  function fetchCraft(craft:Craft){
    stock.set(craft,null)
    if(typeof document==='undefined')return
    model('amarrados/'+craft).then(scene=>{
      const found:T.Mesh[]=[]
      scene.updateMatrixWorld(true)
      scene.traverse(o=>{if((o as T.Mesh).isMesh)found.push(o as T.Mesh)})
      const old=found[0].material as T.MeshStandardMaterial,coat=new T.MeshStandardNodeMaterial({side:T.DoubleSide})
      const map=old.map!,finish=old.roughnessMap!
      map.anisotropy=4
      // In blocks, the whole texture takes no more than half of one in plain bytes.
      const soft=sheetOf(map).levels?map:halved(map),skin=texture(soft),orm=texture(finish)
      coat.colorNode=skin.rgb.mul(mix(vec3(1),attribute('paint','vec3'),orm.r))
      coat.roughnessNode=orm.g
      coat.metalnessNode=orm.b
      coat.name='Barco amarrado'
      if(soft!==map)skins.set(craft,{skin,sharp:map,soft})
      prepare(craft,['L0','L1','L2'].map(name=>{
        const mesh=found.find(m=>m.name===name||m.parent?.name===name)!
        return {geometry:metres(mesh),material:coat}
      }))
    }).catch(()=>standIn(craft))
    // A slow network must not hide what one may hit.
    setTimeout(()=>standIn(craft),4000)
  }
  function standIn(craft:Craft){
    if(stock.get(craft))return
    const plain=new T.MeshStandardNodeMaterial({roughness:.4})
    plain.colorNode=attribute('color','vec3').mul(attribute('paint','vec3'))
    const [length]=kinds[craft],hull=fleetGeometry().rotateY(Math.PI).scale(length*.34,length*.15,length).translate(0,length*.035,0)
    prepare(craft,[0,1,2].map(()=>({geometry:hull,material:plain})))
  }

  const eye=new T.Vector3(),ahead=new T.Vector3(),lastEye=new T.Vector3(1e9,0,0),lastAhead=new T.Vector3()
  const pose=new T.Object3D(),near:{b:Berthed,far:number}[]=[]
  let lastFov=0
  /** Chooses the meshes for this camera. Cheap when nothing has moved. */
  function update(camera:T.PerspectiveCamera,level:number){
    afloat.position.y=level
    camera.getWorldPosition(eye)
    camera.getWorldDirection(ahead)
    if(!stale&&eye.distanceToSquared(lastEye)<4&&ahead.dot(lastAhead)>.9976&&Math.abs(camera.fov/camera.zoom-lastFov)<.5)return
    stale=false
    lastEye.copy(eye);lastAhead.copy(ahead);lastFov=camera.fov/camera.zoom
    const high=Math.tan(camera.fov*Math.PI/360)/camera.zoom,zoom=Math.min(1.25,high/.477)
    // Half the diagonal of the picture, plus what it may turn until next time.
    const half=Math.atan(high*Math.hypot(1,camera.aspect))+.1
    near.length=0
    closest.clear()
    for(const b of boats){
      const dx=b.x-eye.x,dz=b.z-eye.z,d=Math.hypot(dx,dz),far=d*zoom/b.length
      if(far>reach[2])continue
      if(!stock.has(b.craft))fetchCraft(b.craft)
      // Also behind the eye, so that looking around uploads nothing.
      if(far<(closest.get(b.craft)??Infinity))closest.set(b.craft,far)
      const r=b.length*1.1
      if(d>r){
        const dy=b.y+level-eye.y,l=Math.hypot(d,dy)
        if(Math.acos(Math.max(-1,Math.min(1,(dx*ahead.x+dy*ahead.y+dz*ahead.z)/l)))>half+Math.asin(Math.min(1,r/l)))continue
      }
      near.push({b,far})
    }
    near.sort((p,q)=>p.far-q.far)
    for(const [craft,{skin,sharp,soft}] of skins){
      const far=closest.get(craft)??Infinity
      if(skin.value===soft&&far<focus[0])skin.value=sharp
      else if(skin.value===sharp&&far>focus[1]){skin.value=soft;sharp.dispose()}
    }
    const all=[...stock.values()].filter(s=>s!==null)
    for(const s of all)for(const list of s.levels)for(const m of list)m.count=0
    const used=[0,0]
    for(const {b,far} of near){
      const s=stock.get(b.craft)
      if(!s)continue
      let at=far<reach[0]&&used[0]<most[0]?0:far<reach[1]&&used[1]<most[1]?1:2
      const list=s.levels[b.dry?1:0]
      while(at<2&&list[at].count>=list[at].instanceMatrix.count)at++
      const mesh=list[at]
      if(mesh.count>=mesh.instanceMatrix.count)continue
      if(at<2)used[at]++
      pose.position.set(b.x,b.y,b.z)
      pose.rotation.set(0,b.turn,b.roll,'YXZ')
      const size=b.length/kinds[b.craft][0],ocean=b.craft==='arrastrero'&&b.length>40
      // Freezer trawlers are longer for their beam than the coastal one.
      pose.scale.set(ocean?size*.6:size,ocean?size*.75:size,size)
      pose.updateMatrix()
      mesh.setMatrixAt(mesh.count,pose.matrix)
      mesh.geometry.getAttribute('paint').setXYZ(mesh.count,...b.paint)
      mesh.count++
    }
    for(const s of all)for(const list of s.levels)for(const m of list){
      m.visible=m.count>0
      if(!m.visible)continue
      m.instanceMatrix.needsUpdate=true
      m.geometry.getAttribute('paint').needsUpdate=true
    }
  }
  return {add,update,boats}
}
