import * as T from 'three/webgpu'
import {homes} from './homes.ts'
import {coastRocks} from './coast-rocks.ts'
import {scrub} from './far-scrub.ts'
import {stoneMap,outcrop} from './granite.ts'
import {mooredFleet} from './moored-fleet.ts'
import {beachPeople,within} from './beach-people.ts'
import {tidy} from './calas-vida.ts'
import {berthing} from './norte/berthing.ts'
import {fittings,freeboard,pierGeometry,pontoonGeometries,pontoonMaterial,pontoonRange,walkway,type PontoonKind} from './pontoon.ts'
import {stamped} from './assets.ts'
import {lighthouses} from './far-lights.ts'
import {monuments} from './far-monuments.ts'
import {places} from './far-places.ts'
import {cadaques,inQuarter} from './cadaques.ts'
import {calas} from './calas.ts'
import {inCove} from './calas-site.ts'
import {creusNorte} from './creus-norte.ts'
import {creusFrontera} from './creus-frontera.ts'
import {creusSur} from './creus-sur.ts'
import {southBeaches} from './creus-sur-vida.ts'
import {borderLife} from './creus-frontera-vida.ts'
import {beachLife} from './rias-vida.ts'
import {creusPueblos} from './creus-pueblos.ts'
import {coleraPort,inTown} from './creus-pueblos-site.ts'
import {creusVias} from './creus-vias.ts'
import {costaBrava} from './brava.ts'
import {beaches as bravaSands,inBrava,jetties as bravaJetties} from './brava-site.ts'
import {costaBravaSur} from './brava-sur.ts'
import {beaches as surSands,inBravaSur,jetties as surJetties,paved} from './brava-sur-site.ts'
import {inBoxes,loadFront} from './litoral.ts'
import {costaMaresme} from './maresme.ts'
import {beaches as maresmeSands} from './maresme-playas.ts'
import {towns as maresmeTowns} from './maresme-site.ts'
import {costaBarcelona} from './barcelona.ts'
import {beaches as citySands} from './barcelona-playas.ts'
import {costaGarraf} from './garraf.ts'
import {beaches as garrafSands} from './garraf-playas.ts'
import {towns as garrafTowns} from './garraf-site.ts'
import {costaDaurada} from './daurada.ts'
import {beaches as dauradaSands} from './daurada-playas.ts'
import {towns as dauradaTowns} from './daurada-site.ts'
import {costaDauradaSur} from './dauradasur.ts'
import {beaches as dauradasurSands} from './dauradasur-playas.ts'
import {towns as dauradasurTowns} from './dauradasur-site.ts'
import {deltaEbre,farmObstacles} from './delta.ts'
import {beaches as deltaSands} from './delta-playas.ts'
import {towns as deltaTowns} from './delta-site.ts'
import {oil,ownWork,towns as cityTowns} from './barcelona-site.ts'
import {loadTown,town} from './eivissa-town.ts'
import {port} from './eivissa-port.ts'
import {santAntoni} from './antoni.ts'
import {edgeObstacles,legObstacles,legsOf,moor,mooredObstacles,type Work} from './far-works.ts'
import {norteEste} from './norte-este.ts'
import {poniente} from './poniente.ts'
import {tramuntana} from './tramuntana.ts'
import {levanteMigjorn} from './levante.ts'
import {llauts,quays as jetties} from './levante-site.ts'
import {formentera} from './formentera.ts'
import {south} from './sur.ts'
import {berths,besideFerry,cleared,fastShip,ferries,siteObstacles} from './formentera-site.ts'
import {far as chosen,geodata,type Far} from './world.ts'
import type {Obstacle} from './navigation.ts'
import type {Skyline} from './coast-light.ts'
import type {Hidden} from './ridge.ts'

type Height=(x:number,z:number)=>number
export const worksOf=async():Promise<Work[]>=>{
  if(chosen?.id==='eivissa')await loadTown()
  if(chosen&&['maresme','barcelona','garraf','daurada','dauradasur','delta'].includes(chosen.id))await loadFront()
  try{
    const r=await fetch(stamped(geodata+'obras.json'))
    if(!r.ok)throw Error(String(r.status))
    const works=await r.json() as Work[]
    return chosen?.id==='creus'?[...works,...coleraPort]:chosen?.id==='brava'?[...works,...bravaJetties]:chosen?.id==='bravasur'?[...works,...surJetties]:chosen?.id==='barcelona'?works.filter(w=>!ownWork(w)):works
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
  if(freus){fleet.push(...llauts);obstacles.push(...legObstacles(legsOf(jetties)),...edgeObstacles(jetties))}
  if(far.id==='barcelona')obstacles.push(...legObstacles(legsOf(oil)))
  if(far.id==='delta')obstacles.push(...farmObstacles())
  // Rows that meet at a corner: one boat to a berth, and none to hit unseen.
  const free=berthing([])
  fleet.splice(0,fleet.length,...fleet.filter(b=>free(b.x,b.z,Math.atan2(b.dx,b.dz),b.size,-1)))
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
  // Decks in squares, so that the quays behind the eye or over the horizon
  // are not drawn.
  const quays=new Map<string,Part[]>(),piers:T.InstancedMesh[]=[],at=new T.Vector3()
  for(const s of decks){
    at.setFromMatrixPosition(s.matrix)
    const k=Math.floor(at.x/1500)+','+Math.floor(at.z/1500)
    quays.has(k)?quays.get(k)!.push(s):quays.set(k,[s])
  }
  for(const list of quays.values())piers.push(batch(list,block,plain,root)!)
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
  const cells=new Map<string,Part[]>(),mounds:{near:T.InstancedMesh,far:T.InstancedMesh}[]=[],e=new T.Vector3()
  const boulder=outcrop(),pebble=outcrop(true)
  for(const s of stones){
    e.setFromMatrixPosition(s.matrix)
    const k=Math.floor(e.x/256)+','+Math.floor(e.z/256)
    cells.has(k)?cells.get(k)!.push(s):cells.set(k,[s])
  }
  for(const list of cells.values()){
    const near=batch(list,boulder,stone,root)!,far=new T.InstancedMesh(pebble,stone,list.length)
    // The same stones in the same places: both read one list.
    far.instanceMatrix=near.instanceMatrix
    far.instanceColor=near.instanceColor
    far.boundingSphere=near.boundingSphere
    far.visible=false
    root.add(far)
    mounds.push({near,far})
  }

  const moored=mooredFleet(root)
  for(const b of fleet){
    const open=far.small?.some(q=>Math.hypot(q.x-b.x,q.z-b.z)<q.r)&&!b.sail
    moored.add(b.sail?'vela':open&&b.tone%3?'barca':'motor',b.x,b.z,Math.atan2(-b.dx,-b.dz),b.size*(b.sail?1.05:1),b.tone)
  }

  if(freus){
    moored.add('ferry-rapido',fastShip.x,fastShip.z,Math.atan2(-fastShip.dx,-fastShip.dz),fastShip.length,0)
    ferries.forEach((f,i)=>moored.add('catamaran-pasaje',f.x,f.z,Math.atan2(-f.dx,-f.dz),f.size,i))
  }

  const people=beachPeople(scene,height)
  if(far.id==='creus'){southBeaches(people);borderLife(people)}
  const sands=freus?beachLife(people,height,geodata+'playas.json'):undefined
  const heritage=monuments(scene,far,height,works),known=places(scene,far,height,sky,people),sur=far.id==='eivissa'?south(scene,far,height,sky):undefined
  const pueblo=far.id==='creus'?cadaques(scene,height,sky,moored):undefined,north=far.id==='creus'?creusNorte(scene,height,sky):undefined
  const border=far.id==='creus'?creusFrontera(scene,height):undefined,estartit=far.id==='creus'?creusSur(scene,height):undefined,towns=far.id==='creus'?creusPueblos(scene,height,sky):undefined,railway=far.id==='creus'?creusVias(scene,height):undefined
  const coves=far.id==='creus'?calas(scene,height,sky):undefined
  const levante=far.id==='eivissa'?norteEste(scene,far,height,sky):undefined,west=far.id==='eivissa'?poniente(scene,height,sky,{moored,people,obstacles}):undefined,norte=far.id==='eivissa'?tramuntana(scene,height,sky,people):undefined,este=far.id==='eivissa'?levanteMigjorn(scene,height,sky,people):undefined
  const brava=far.id==='brava'?costaBrava(scene,height,sky,people,moored):far.id==='bravasur'?costaBravaSur(scene,height,sky,people,moored):far.id==='maresme'?costaMaresme(scene,far,height,sky,people,moored):far.id==='barcelona'?costaBarcelona(scene,far,height,sky,people,moored):far.id==='garraf'?costaGarraf(scene,far,height,sky,people,moored):far.id==='daurada'?costaDaurada(scene,far,height,sky,people,moored):far.id==='dauradasur'?costaDauradaSur(scene,far,height,sky,people,moored):far.id==='delta'?deltaEbre(scene,far,height,sky,people,moored):undefined,sanded=(x:number,z:number)=>(far.id==='brava'?bravaSands:far.id==='maresme'?maresmeSands:far.id==='barcelona'?citySands:far.id==='garraf'?garrafSands:far.id==='daurada'?dauradaSands:far.id==='dauradasur'?dauradasurSands:far.id==='delta'?deltaSands:surSands).some(b=>within(b.sand,x,z))||far.id==='bravasur'&&paved(x,z)
  const built=[...brava?.pads??[],...este?.pads??[],...norte?.pads??[],...west?.pads??[],...levante?.pads??[],...lights.pads,...heritage.pads,...known.pads,...sur?.pads??[],...north?.pads??[],...border?.pads??[],...estartit?.pads??[],...railway?.pads??[],...freus?cleared:[]],local=far.id==='eivissa'?[town(scene,height,sky,built),port(scene,height,sky,obstacles,built,moored),santAntoni(scene,height,sky)]:[]
  const casario=homes(scene,height,sky,far.tiles,built,pueblo&&((x,z)=>inQuarter(x,z)||inCove(x,z)||inTown(x,z))||brava&&(far.id==='brava'?inBrava:far.id==='maresme'?inBoxes(maresmeTowns):far.id==='barcelona'?inBoxes(cityTowns):far.id==='garraf'?inBoxes(garrafTowns):far.id==='daurada'?inBoxes(dauradaTowns):far.id==='dauradasur'?inBoxes(dauradasurTowns):far.id==='delta'?inBoxes(deltaTowns):inBravaSur)),rocks=coastRocks(scene,height,far.id==='eivissa'?tidy:brava?sanded:undefined)
  // Grey heath and mastic on the schist of Creus, juniper and pine on Ibiza.
  const heath=scrub(scene,height,far.tiles,far.id==='creus'?[0xd6bf9c,0xb9a98a,0xe6cda6,0xc2ab86]:[0xc8b892,0xaba382,0xdac698,0xb5ad86])
  const skyline:Skyline[]=[...brava?.skyline??[],...este?.skyline??[],...norte?.skyline??[],...west?.skyline??[],...levante?.skyline??[],...lights.skyline,...heritage.skyline,...known.skyline,...sur?.skyline??[],...pueblo?.skyline??[],...north?.skyline??[],...border?.skyline??[],...estartit?.skyline??[],...coves?.skyline??[],...freus?.skyline??[]]
  function update(x:number,z:number,magnified:boolean,level=0,_hidden?:Hidden){
    casario(x,z,magnified)
    pueblo?.update(x,z,magnified)
    rocks(x,z)
    heath(x,z,magnified)
    lights.update(x,z,magnified)
    heritage.update(x,z,magnified)
    known.update(x,z,magnified)
    sur?.update(x,z,magnified)
    north?.update(x,z,magnified)
    border?.update(x,z,magnified)
    estartit?.update(x,z,magnified)
    towns?.update(x,z,magnified)
    railway?.update(x,z,magnified)
    brava?.update(x,z,magnified)
    coves?.update(x,z,magnified,level)
    levante?.update(x,z,magnified)
    west?.update(x,z,magnified)
    norte?.update(x,z,magnified)
    este?.update(x,z,magnified)
    for(const l of local)l.update(x,z,magnified,level)
    freus?.update(x,z,magnified,level)
    for(const mesh of afloat)mesh.position.y=level
    for(const {mesh,range} of boards){
      const {center,radius}=mesh.boundingSphere!
      mesh.visible=Math.hypot(center.x-x,center.z-z)<radius+range*(magnified?3:1)
    }
    for(const m of piers)m.visible=Math.hypot(m.boundingSphere!.center.x-x,m.boundingSphere!.center.z-z)<m.boundingSphere!.radius+(magnified?16000:7000)
    for(const {near,far} of mounds){
      const {center,radius}=near.boundingSphere!,away=Math.hypot(center.x-x,center.z-z)
      near.visible=away<radius+(magnified?4500:brava?200:500)
      far.visible=!near.visible&&away<(magnified?5000:2400)
    }
  }
  return {skyline,update,rock,people,moored:{...moored,update(camera:T.PerspectiveCamera,level:number){moored.update(camera,level);sands?.(camera);people.update(camera,level)}}}
}
