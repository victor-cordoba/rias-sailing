import {homes} from './homes.ts'
import {sheets} from './sheets.ts'
import {zones} from './norte/zones.ts'
import {buildCoruxo,beachBoulder} from './coruxo.ts'
import {carrierHull,hullCoating,parkedCar} from './ro-ro.ts'
import {buildVao} from './vao.ts'
import {duneGrass} from './dune-grass.ts'
import {registerToralla} from './toralla.ts'
import {registerLagares,lagaresPads} from './lagares.ts'
import {lagaresHeadroom} from './lagares-site.ts'
import {tower} from './toralla-site.ts'
import {buildSamil} from './samil.ts'
import {samilPads} from './samil-leisure.ts'
import {buildPanxon,panxonPads} from './panxon.ts'
import {buildAldan,aldanPads} from './aldan.ts'
import {buildAlcabre} from './alcabre.ts'
import {buildBouzas} from './bouzas.ts'
import {carrier} from './bouzas-site.ts'
import {registerSimon} from './simon.ts'
import {crossing} from './simon-site.ts'
import {bridgeMasonry} from './simon-bridge.ts'
import {districtFooting} from './district-footing.ts'
import {clayRoof,frontageGeometry,frontageMaterial} from './frontage.ts'
import {buildGuixar,guixarFrame,guixarFenders} from './guixar.ts'
import {buildMonterreal} from './monterreal.ts'
import {pintaSections,createPinta} from './pinta.ts'
import {varadoiro} from './gamelas.ts'
import {pintaPier,buildBaiona} from './baiona.ts'
import {buildBaionaLand} from './baiona-land.ts'
import {buildCanido} from './canido.ts'
import {buildNautico} from './nautico.ts'
import {paseo} from './paseo.ts'
import {monterrealWalls} from './monterreal-walls.ts'
import type {Obstacle} from './navigation.ts'
import type {Sections,WaterShape} from './hull-contact.ts'
import {outcrop,stoneMap} from './granite.ts'
import {feederStations,feederHull,freightPanels} from './coaster.ts'
import {berthFrames,fleetGeometry} from './hull.ts'
import {noise} from './noise.ts'
import type {Hidden} from './ridge'
import {dikeCangas,cangasHead,market,landing,shed,marketHillside} from './cangas.ts'
import {abutment,marketDetails,promenadeDetails,streetBase} from './cangas-front.ts'
import {northArm,platform,approaches,rampSet,promenadeRow,plot} from './cangas-marina.ts'
import {buildCangasQuay} from './cangas-quay.ts'
import {domaio} from './domaio.ts'
import {quayFinish,quayPad,shutter,wallGeometry,padStart,padPitch,fishPitch,type FenderRows,portPaint} from './quay-finish.ts'
import {crown,species} from './trees.ts'
import {industrialRoof,quayStone,stationSign,windowLight} from './quay-detail.ts'
import {innerArm,outerArm,promenade} from './harbour-arms.ts'
import {buildBerbes,inWorkingPort} from './berbes.ts'
import {portModels,trawlerBerths} from './port-models.ts'
import {front} from './waterfront.ts'
import {buildOldWaterfront,inOldWaterfront,vigoPoint} from './vigo-front.ts'
import {outfit} from './moored.ts'
import {pontoonGeometries,pontoonKinds,pontoonMaterial,pontoonRange,walkway,type PontoonKind} from './pontoon.ts'
import {berths,reserved,sternDistance} from './marina.ts'
import {carracido} from './nosa.ts'
import {quayRodas,lightCies,causeway} from './rodas.ts'
import type {Skyline} from './coast-light.ts'
import {rande} from './navigation.ts'
import {bridgePoint,randeRafts} from './rafts.ts'
import * as T from 'three/webgpu'

// Original procedural scenery, NOT surveyed footprints. Local metres, +X east,
// +Z south from 42.244 N, 8.728 W. Replace each group as verified data arrives.
export const portObstacles:Obstacle[] = []

type Point = [number,number,number]
type Kind = 'ledge'|'slab'|'cobble'|'grass'|'carrier'|'car'|'arcade'|'wall'|'pad'|'shutter'|'gable'|'fitting'|'hip'|'balcony'|'cargo'|'coaster'|'pane'|'box'|'hull'|'tree'|'facade'|'house'|'gallery'|'rock'|'rubble'|'ashlar'|'crown'|PontoonKind
type Instance = FenderRows & {matrix:T.Matrix4,color:number,floating:boolean,storeys?:number}

// Hard eaves and four sloping clay faces. Keep the base at Y=0 for
// the masonry cornice. The same roof is instanced over the old town.
function hippedRoof(){
  const a=[-.5,0,-.5],b=[.5,0,-.5],c=[.5,0,.5],d=[-.5,0,.5]
  const u=[-.27,1,0],v=[.27,1,0]
  const g=new T.BufferGeometry()
  const points=[a,u,b,b,u,v,b,v,c,d,c,u,u,c,v,d,u,a]
  g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
  g.computeVertexNormals()
  return g
}

export function buildPort(scene:T.Scene,height:(x:number,z:number)=>number,sky=new T.Color(0x79a9c8)){
  const skyline:Skyline[]=[]
  // Bodies modelled one by one. The seeded districts only shade the water:
  // what one sees there comes from homes.ts, building by building.
  const built:{x:number,z:number,r:number}[]=[]
  let traced=false
  const port=new T.Group()
  port.name='Ría de Vigo · recreación portuaria aproximada'
  scene.add(port)
  portObstacles.length=0
  let seed=728244
  function rnd(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return seed/4294967296
  }
  const pick=(colors:number[])=>colors[Math.floor(rnd()*colors.length)]
  const white=0xedece4,stone=0xbab5aa,steel=0x56646a,glass=0x3f626f
  const walls=[0xe8dfce,0xe9e7e0,0xf2ece0,0xcbbdaf,0xbab4ad,0xdbc5ac,0xc0bdba]
  const clay=[0x975946,0xa75e43,0xbb7352,0x804d41]
  const leaf=[0xd2ddc4,0xe3dfc9,0xf0e4b6,0xbed3ca,0xb5cac2]
  const box=new T.BoxGeometry()
  const hull=fleetGeometry()
  const boulder=outcrop()
  const panels=freightPanels()
  const roof=industrialRoof()
  const foliage=crown(),leaves=foliage.material
  const walks=pontoonMaterial(),modelled=new Set<string>(pontoonKinds)
  const geometries={...pontoonGeometries(),ledge:beachBoulder(28),slab:beachBoulder(3),cobble:beachBoulder(5),grass:duneGrass(),carrier:carrierHull(),car:parkedCar(),arcade:bridgeMasonry(),wall:box,pad:box,shutter:box,gable:roof.geometry,fitting:box,hip:hippedRoof(),balcony:box,cargo:panels.box,coaster:feederHull(),pane:box,rubble:boulder,crown:foliage.geometry,ashlar:box,box,hull,rock:boulder,tree:foliage.geometry}
  const matte=new T.MeshStandardMaterial({roughness:.85})
  const rock=new T.MeshStandardNodeMaterial({map:stoneMap(),bumpMap:stoneMap(),
    bumpScale:.066,roughness:.82,vertexColors:true,color:new T.Color().setScalar(1.38)})
  const finish=quayFinish()
  const coated=new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.08})
  const plated=new T.MeshStandardMaterial({vertexColors:true,map:hullCoating(),roughness:.51,metalness:.13})
  const materials={boards:walks,cap:walks,finger:walks,pile:walks,cleat:walks,pedestal:walks,ledge:rock,slab:rock,cobble:rock,grass:new T.MeshStandardMaterial({vertexColors:true,roughness:.98,side:T.DoubleSide}),carrier:plated,car:coated,arcade:finish.plain,wall:finish.wall,pad:quayPad(finish.level),shutter:shutter(),gable:roof.material,fitting:new T.MeshStandardMaterial({roughness:.46,metalness:.12}),hip:clayRoof(),balcony:matte,cargo:panels.material,coaster:new T.MeshStandardMaterial({vertexColors:true,roughness:.53,metalness:.11}),pane:windowLight(sky),crown:leaves,ashlar:quayStone(),rock,rubble:rock,box:portPaint(sky),hull:new T.MeshStandardMaterial({vertexColors:true,roughness:.37,metalness:.025}),facade:frontageMaterial('facade',sky),gallery:frontageMaterial('gallery',sky),house:frontageMaterial('house',sky),tree:leaves}
  const batches: Record<Kind,Instance[]>={boards:[],cap:[],finger:[],pile:[],cleat:[],pedestal:[],ledge:[],slab:[],cobble:[],grass:[],carrier:[],car:[],arcade:[],wall:[],pad:[],shutter:[],gable:[],fitting:[],hip:[],balcony:[],cargo:[],coaster:[],pane:[],crown:[],ashlar:[],rock:[],rubble:[],box:[],hull:[],facade:[],gallery:[],house:[],tree:[]}
  const pose=new T.Object3D()
  const up=new T.Vector3(0,1,0)
  // A reserved berth still draws its boat from the seeded sequence, so the
  // rest of the fleet does not change, but leaves nothing in the water.
  let hush=false
  // The zones of the north run twice. The survey, at the start, leaves their
  // solids and their skyline; the drawing waits until the boat comes near.
  let pass:'whole'|'survey'|'draw'='whole'
  function add(kind:Kind,color:number,floating=false,storeys?:number){
    if(hush||pass==='survey')return
    pose.updateMatrix()
    batches[kind].push({matrix:pose.matrix.clone(),color,floating,storeys})
  }
  function area(x0:number,z0:number,a:number,floating=false){
    // The two urban approaches use continuous masonry at metre scale.
    const dressed=(x0> -350&&x0<660&&z0> -50&&z0<490)||
      (x0> -4900&&x0< -4250&&z0> -1900&&z0< -1290)
    const ca=Math.cos(a),sa=Math.sin(a)
    const at=(x:number,z:number)=>({x:x0+x*ca+z*sa,z:z0-x*sa+z*ca})
    function put(color:number,x:number,y:number,z:number,w:number,h:number,d:number,kind:Kind='box',storeys?:number){
      const q=at(x,z)
      if(pass!=='draw'&&(kind==='pane'||kind==='facade'||kind==='gallery'||kind==='house'||kind==='box'||kind==='wall')&&h>=3&&w>=6&&d>=5){
        skyline.push({x:q.x,z:q.z,top:y+h/2,radius:Math.sqrt(w*d)*.53,color})
        if(!traced)built.push({x:q.x,z:q.z,r:Math.sqrt(w*d)*.53})
      }
      if(traced)return
      pose.position.set(q.x,y,q.z)
      pose.rotation.set(0,kind==='tree'||kind==='grass'?a+Math.PI*noise(q.x/7,q.z/7):a,0)
      // The pieces of a pontoon are modelled lengthwise, along Z.
      if(kind==='cargo'?w<d:w>d&&modelled.has(kind)){
        pose.rotation.y+=Math.PI/2
        pose.scale.set(d,h,w)
      }else pose.scale.set(w,h,d)
      // The tide lifts the walkway, never the piles that hold it.
      add(kind,color,floating&&kind!=='pile',storeys)
    }
    function beam(col:number,b:Point,e:Point,width:number,kind:Kind='box'){
      const start=at(b[0],b[2]),end=at(e[0],e[2])
      const v=new T.Vector3(end.x-start.x,e[1]-b[1],end.z-start.z)
      pose.position.set((start.x+end.x)/2,(b[1]+e[1])/2,(start.z+end.z)/2)
      pose.scale.set(width,v.length(),width)
      pose.quaternion.setFromUnitVectors(up,v.normalize())
      add(kind,col,floating)
    }
    // Pitch the local deck around its transverse axis before yaw. The
    // road meets both surveyed banks without a staircase or new meshes.
    function slope(col:number,x:number,z:number,width:number,thickness:number,run:number,h0:number,h1:number){
      const q=at(x,z),pitch=Math.atan2(h0-h1,run)
      pose.position.set(q.x,(h0+h1)/2,q.z)
      pose.rotation.set(pitch,a,0,'YXZ')
      pose.scale.set(width,thickness,Math.hypot(h1-h0,run))
      add('box',col,floating)
    }
    function solid(x:number,z:number,w:number,d:number,sections?:Sections){
      // The circles still feed the broad water mask. The chart and narrow
      // contact phase use a single oriented contour shared by the chain.
      const hull:WaterShape={...at(x,z),dx:-sa,dz:-ca,reach:.5*Math.hypot(w,d),
        sections:sections??[[-d/2,w/2,0],[d/2,w/2,0]]}
      const radius=Math.min(w,d)*.5
      const count=hush||pass==='draw'?0:Math.ceil(Math.max(w,d)/(2*radius))
      for(let i=0;i<count;i++){
        const delta=count===1?0:(i/(count-1)-.5)*Math.abs(w-d)
        portObstacles.push({...at(x+(w>d?delta:0),z+(w>d?0:delta)),radius,hull})
      }
    }
    function quay(x:number,z:number,w:number,d:number,top=2.8,returnPads=false){
      solid(x,z,w,d)
      put(dressed?0xe9e6da:0x6a6962,x,(top-3)/2,z,w,top+3,d,dressed?'wall':'box')
      if(dressed){
        const wall=batches.wall[batches.wall.length-1]
        if(w>30)wall.front=w
        if(returnPads)wall.returnHalf=d/2
      }
      put(stone,x,top+.09,z,w+.3,.18,d+.3)
      // The remaining sites use the original moving strip. The new walls
      // change reflectance in place, with a single datum for both ports.
      if(!dressed)area(x0,z0,a,true).put(0x494d43,x,.12,z,w+.08,.83,d+.08)
      if(w>30){
        for(let i=padStart;i<w;i+=padPitch){
          put(0x313a3b,x-w/2+i,top*.51,z-d/2-.2,.72,top,.42,dressed?'pad':'box')
          put(steel,x-w/2+i,top+.48,z-d/2+1,.55,.65,.6)
        }
      }
    }
    function facing(width:number,edge:number,top:number){
      // Dressed quays already have a continuous face on the solid itself.
      if(dressed)return
      const tiles=Math.max(1,Math.round(width/10)),w=width/tiles
      for(let i=0;i<tiles;i++){
        // Under the coping and behind the wet band (which protrudes 40 mm).
        put(i%3?0xf8f6ef:0xe9e9e4,(i+.5)*w-width/2,(top-1.3)/2,edge-.014,w,top+1.28,.028,'ashlar')
      }
    }
    return {put,beam,solid,at,quay,facing,slope}
  }

  // Inshore end to seaward end. The hull, chain of collision discs and
  // timber surface all share the local pier frame.
  function pontoon(x:number,z:number,angle:number,length:number,gap:number){
    const berth=area(x,z,angle,true)
    const occupied:number[]=[]
    berth.solid(0,-length/2,2.8,length)
    // The piles stand between berths; those next to the quay hang from it.
    walkway(berth,0,-length/2,2.8,length,{root:1,clear:x>=0?5:20,piles:gap*2})
    for(let d=5;d<length-3;d+=gap){
      for(const side of [-1,1]){
        if(rnd()<.28)continue
        const size=7+rnd()*3
        const base=berth.at(side*(2.1+size/2),-sternDistance(x,side,d))
        const boat=area(base.x,base.z,angle+side*Math.PI/2,true)
        const bow=boat.at(0,-size/2),stern=boat.at(0,size/2)
        if([base,bow,stern].some(q=>height(q.x,q.z)!==0))continue
        occupied.push(side*d)
        hush=reserved(x,side,d)
        boat.solid(0,0,3.3,size,berthFrames.map(([z,w])=>[z*size,w*3.3,.86]))
        boat.put(pick([white,white,0xdde5e5,0xc8d1cd,0x254862]),0,.35,0,3.3,1.38,size,'hull')
        boat.put(white,0,1.06,-.35,2,.48,size*.48)
        boat.put(0x23424a,0,1.29,-.3,2.04,.2,size*.35,'pane')
        boat.put(white,0,1.46,-.3,2.15,.16,size*.38)
        const sail=rnd()>.23
        const cover=sail?pick([0x22506a,0x2e4552,0xa89580]):0
        outfit(boat,size,Math.round(cover+size*10),sail)
        hush=false
      }
    }
    // Fill vacant slots after the seeded fleet, without changing the
    // random sequence used for other districts and their collisions.
    for(const slot of berths.get(x)??[]){
      if(occupied.some(d=>Math.abs(slot-d)<4)||reserved(x,Math.sign(slot),Math.abs(slot)))continue
      const size=x===507&&slot===11.4?7:9
      const side=Math.sign(slot)
      const base=berth.at(side*(2.1+size/2),-Math.abs(slot))
      const boat=area(base.x,base.z,angle+side*Math.PI/2,true)
      const tone=Math.round(x+Math.abs(slot)*10+(slot<0?2:0))
      const clear=[-1.65,0,1.65].every(u=>[-size/2,0,size/2].every(v=>{
        const p=boat.at(u,v)
        return height(p.x,p.z)===0
      }))
      if(!clear)continue
      occupied.push(slot)
      boat.solid(0,0,3.3,size,berthFrames.map(([z,w])=>[z*size,w*3.3,.86]))
      boat.put(tone%7===0?0x1b3947:0xe8e8df,0,.32,0,3.3,1.38,size,'hull')
      boat.put(white,0,1.09,-.23,2.11,.51,size*.44)
      boat.put(0x253746,0,1.27,-.17,2.16,.23,size*.35,'pane')
      boat.put(white,0,1.44,-.23,2.19,.12,size*.44)
      outfit(boat,size,tone,true)
    }
  }

  // The PNOA edges are approximate. The blocks, lamps and riprap are
  // illustrative. Use one continuous collision strip along each arm.
  function breakwater(ax:number,az:number,bx:number,bz:number,rock:boolean){
    const span=Math.hypot(bx-ax,bz-az)
    const arm=area((ax+bx)/2,(az+bz)/2,Math.atan2(az-bz,bx-ax))
    const top=rock?3.32:2.12,width=rock?6.2:5.8
    arm.quay(0,0,span,width,top)
    if(!rock)arm.facing(span,-width/2,top)
    for(const side of [-1,1]){
      const z=side*(width/2-.28)
      arm.put(white,0,top+1.23,z,span,.083,.09)
      arm.put(white,0,top+.75,z,span,.057,.07)
      for(let x=-span/2;x<span/2;x+=3.6)arm.put(white,x,top+.72,z,.078,1.16,.078)
      if(!rock)continue
      // The outer apron slopes away into the water, with a darker wet foot.
      arm.solid(0,side*4.65,span,4.4)
      arm.put(0x393c37,0,.72,side*3.64,span,2.29,1.18)
      arm.put(0x282e29,0,.04,side*4.59,span,1.38,1.32)
      // Drainage gaps, coping and a third rail. Wet armour is darker
      // towards the toe. Use the existing rock instances and random stream.
      arm.put(0xb9b9af,0,top+.17,side*3.01,span,.31,.54)
      arm.put(white,0,top+.43,z,span,.075,.075)
      for(let x=6-span/2;x<span/2;x+=9){
        arm.put(0x434542,x,top+.17,side*3.284,.063,.31,.02)
      }
      for(let i=0;i<3;i++)for(let x=-span/2;x<span/2;x+=1.96){
        const size=2.14+rnd()*1.23
        const q=arm.at(x+rnd()*.66,side*(3.4+i*1.09+rnd()*.37))
        // Keep the upper stones below the promenade. Break the regular
        // courses with fractured blocks at the foot of the armour.
        const chip=noise(x*2.8+side*65,i*3.1+az)
        pose.position.set(q.x,1.79-i*.94+rnd()*.43+.19*chip,q.z)
        pose.rotation.set(rnd(),rnd()*3,rnd())
        pose.scale.set(size,1.58+rnd()*.92,size*(.74+.24*chip))
        add('rock',i===2?pick([0x232820,0x333330,0x393c34]):i===1?
          pick([0x47493f,0x333431,0x656255,0x5a544b]):pick([0x675e55,0x5b554f,0x96907c,0x454542]))
        if(chip<.65||x>span/2-24){
          const face=arm.at(x+.82,side*(4.36+i*.99))
          pose.position.set(face.x,1.97-.91*i+chip*.72,face.z)
          pose.rotation.set(chip*3.2,x*.84,2.46-chip)
          pose.scale.set(1.21+.72*chip,.91+.79*chip,1.45)
          add('rubble',i===2?0x454638:chip<.24?0x8e8678:0x373734)
        }
      }
    }
    for(let x=12-span/2;x<span/2;x+=46){
      arm.put(steel,x,top+3.8,-2,.113,7.6,.113)
      arm.put(steel,x,top+.49,-2,.21,1.02,.21)
      arm.beam(steel,[x,top+7.56,-2],[x,top+7.91,-1.26],.084)
      arm.put(0x354445,x,top+7.91,-1.07,.31,.16,.62)
      arm.put(white,x,top+7.83,-1.07,.26,.059,.51)
    }
  }

  // Local image coordinates in public/geodata/5-3.webp, 4 m per pixel.
  // The quay follows the outer edge between (315,750) and (429,665).
  // Footprints and heights inferred visually, not an engineering survey.
  const tile=(u:number,v:number,a:number)=>{
    const q=vigoPoint(u,v)
    return area(q.x,q.z,a)
  }
  const waterfront=area(front.x,front.z,front.angle)
  const {put:station,beam:girder}=waterfront
  const granite=0xbcb5a6,trim=0xe3ddce,shadow=0x344750,navy=0x223f74,railing=0xe4e6e2
  waterfront.quay(0,28,556,56,4.2)
  // Cover the gaps between the wide discs of the apron right at its lip.
  waterfront.solid(0,1.2,554,2.4)
  waterfront.solid(276.8,28,2.4,56)
  for(let i=0;i<6;i++){
    station(0x454c4c,278.28,2.19,5+9*i,.73,3.45,1.52,'pad')
    station(0xbba05f,277,4.6,5+9*i,.74,.66,.7)
  }
  station(0x9e9382,0,3.89,-.16,549,.44,.43)
  station(0x7a746a,0,1.06,-.12,549,.13,.33)
  waterfront.facing(556,0,4.2)
  // The return walls are seen end-on from Marina and the ferry.
  for(const side of [-1,1]){
    const tip=waterfront.at(side*278,28)
    area(tip.x,tip.z,front.angle-side*Math.PI/2).facing(56,0,4.2)
    for(const d of [-.4,.4])station(0xc89a42,side*278.39,2.21,27.5+d,.11,4.77,.11)
    for(let i=0;i<15;i++)station(0xa3a398,side*278.39,.11+.31*i,27.5,.092,.09,.79)
    for(const d of [1,3.4])for(const f of [-.4,.4])station(steel,side*278.2,d,27.5+f,.44,.12,.12)
  }
  waterfront.quay(-23,116,115,120,4.17)

  // Granite blocks, shadowed fenders, ladders and slender quay lights.
  for(let x=-263;x<275;x+=29){
    station(0x42494a,x,2.26,-.52,1.72,3.33,.9,'pad')
    station(0x797365,x+9,2.45,-.09,.15,3.52,.2)
    station(0xc29d40,x+2,4.65,1.1,.95,.68,.8)
  }
  for(let x=-252;x<273;x+=63){
    station(steel,x,10.93,9,.23,13.1,.23)
    station(steel,x,17.4,9,2.46,.17,.26)
    for(const side of [-1,1])station(white,x+side*1.07,17.55,9,.65,.27,.47)
  }
  for(const x of [-185,-114,108,211]){
    for(const d of [-.41,.41])station(0xc79942,x+d,2.23,-.21,.11,4.8,.11)
    for(let i=0;i<10;i++)station(steel,x,.28+i*.44,-.23,.84,.1,.13)
  }

  // Estación Marítima. Recessed galleries between the central portal and
  // projecting end bays. Side windows remain visible on the ferry approach.
  const axis=-23
  station(granite,axis,10.8,39,124,12.94,29)
  station(navy,axis,13.77,39,124.1,6.9,29.1)
  station(shadow,axis,7.05,24.36,121,4.35,.36)
  station(0x284049,axis,13.12,24.31,121,5.36,.45,'pane')
  for(const y of [6.6,8.23,11.9,14.42])station(0x796f60,axis,y,23.96,119,.11,.23)
  for(let i=-10;i<=10;i++){
    const x=axis+5.5*i
    station(granite,x,6.95,23.56,.88,5.27,1.95)
    station(navy,x,13.37,23.56,.88,7.55,1.95)
    station(granite,x,5.09,23.29,1.34,1.43,2.66)
    station(navy,x,16.34,23.74,1.38,.53,2.57)
    station(steel,x+2.75,13.26,23.93,.18,5.74,.25)
    // Chamfered heads turn each ground bay into a granite arch.
    if(i<10)for(const side of [-1,1]){
      const u=x+2.75+side*2.31
      station(granite,u-side*.25,8.75,24.1,.5,.95,.5)
      station(granite,u-side*.72,9.02,24.1,.5,.42,.5)
    }
  }
  // White rails along the terrace that overhangs the quay.
  for(const y of [10.72,11.26])station(railing,axis,y,22.08,121,.06,.06,'balcony')
  for(let x=axis-60;x<=axis+60;x+=2.5)station(railing,x,10.7,22.08,.07,1.12,.07,'balcony')
  station(trim,axis,9.87,23.7,125,.58,3.39)
  station(trim,axis,17.37,39,127,.72,33)
  // Narrow soffits and the dark return below the granite cornices.
  for(const y of [9.42,16.76])station(0x615e54,axis,y,22.93,121,.33,1.65,'balcony')
  for(const side of [-1,1]){
    const end=axis+side*57.5
    station(granite,end,11.64,38,13,14.68,33)
    station(navy,end,14.62,38,13.1,8.7,33.1)
    station(trim,end,19.08,38,14.4,.54,34.25)
    station(0x7a7063,end,18.61,38,13.41,.39,33.91,'balcony')
    station(0x938a7a,end,4.78,38,13.55,.92,33.59,'balcony')
    station(trim,end+side*6.61,9.74,38,.41,.24,33.34,'balcony')
    for(let n=0;n<4;n++){
      station(0x263b43,end-4.5+3*n,13.45,21.37,1.94,6,.35,'pane')
      station(steel,end-4.5+3*n,13.45,21.11,2.05,.19,.26)
      for(let k=0;k<2;k++){
        const y=7.17+k*6,z=26+7.81*n
        station(0x504c42,end+side*6.54,y,z,.11,4.05,4.79,'balcony')
        station(0x243840,end+side*6.51,y,z,.32,3.71,4.31,'pane')
        station(0x897f6f,end+side*6.68,y+1.1,z,.15,.11,4.41)
        station(trim,end+side*6.73,y-1.92,z,.51,.21,4.62)
        for(const d of [-.72,.72])station(0x877f74,end+side*6.7,y,z+d,.119,3.8,.091)
      }
    }
  }
  station(granite,axis,12.51,36,25.9,16.44,37)
  station(navy,axis,18.6,36,26,4.2,37.1)
  station(shadow,axis,10.12,17.24,21.9,10.98,.65)
  station(trim,axis,20.85,36,27,.57,38.46)
  station(0x8b8071,axis,20.43,36,26.32,.28,37.69,'balcony')
  for(let i=-2;i<=2;i++)station(trim,axis+i*5.46,10.42,16.72,1,12.12,1.56)
  for(let i=-1;i<=1;i++)station(steel,axis+7*i,25,35,.16,8,.16)
  // Glazed control room over the south-west bay, with its walkway.
  {
    const u=axis-57.5,y=19.35
    station(navy,u,y+.6,31,9.6,1.2,10.6)
    station(0x2c4a58,u,y+2.3,31,9.3,2.2,10.3,'pane')
    for(const [dx,dz] of [[-1,-1],[1,-1],[-1,1],[1,1],[0,-1],[0,1]])station(navy,u+dx*4.7,y+2.3,31+dz*5.2,.3,2.2,.3)
    station(navy,u,y+3.75,31,10.8,.7,11.8)
    station(railing,u,y+4.25,31,10.9,.12,11.9,'balcony')
    for(const side of [-1,1]){
      station(railing,u,y+1.1,31+side*6.6,12.6,.06,.06,'balcony')
      station(railing,u+side*6.3,y+1.1,31,.06,.06,13.2,'balcony')
    }
    station(0x9aa0a0,u,y+.05,31,12.7,.14,13.3,'balcony')
    station(steel,u+2,y+7,33,.14,6,.14)
  }
  // Raised lettering on the seaward lintel. The façade faces local -Z.
  // A projecting pale lintel and dark raised letters on the central bay.
  station(0xd8ceba,axis,18.18,17.36,17.4,4.02,.2)
  station(0xb6ad9b,axis,20.22,17.09,18.3,.21,.82)
  const sign=stationSign(),centre=waterfront.at(axis,17.24)
  sign.position.set(centre.x,18.23,centre.z)
  sign.rotation.y=front.angle+Math.PI
  port.add(sign)

  // Set the entrance back behind the gallery and support the original
  // columns. Two banks of doors and high transom windows break up the bay.
  for(let i=-2;i<2;i++){
    const x=axis+(i+.5)*5.46
    station(0x1d2d33,x,7.27,17.02,4.19,5.79,.27)
    station(0x668088,x,8.94,16.83,3.88,.78,.1)
    station(0xb4aea0,x,8.48,16.75,3.99,.09,.16)
    station(0x373f41,x,4.52,16.52,4.32,.21,.96)
    for(const sign of [-1,1]){
      const u=x+sign*.98
      station(sign<0?0x445762:0x526974,u,6.52,16.83,1.88,3.73,.12)
      station(0xafa384,u-sign*.77,6.11,16.71,.069,.87,.081)
    }
    for(let j=0;j<3;j++){
      const u=x+(j-1)*1.39
      station([0x456474,0x4f6772,0x6c797d][(i+j+4)%3],u,12.92,16.99,1.31,4.73,.25)
      station(0x7c7d75,u,13.84,16.83,1.36,.075,.17)
    }
    station(0xe2ded0,x,10.15,16.81,4.73,.4,1.14)
  }

  // A Laxe. Repeated glazing mullions, roof pergola and elevated access.
  waterfront.quay(-31,197,169,42,4.14)
  station(0x948d7d,-31,11.04,197,154,13.47,41)
  station(0x172f32,-31,13.23,176.26,154,9.54,.98,'pane')
  station(0x697476,-31,18.37,197,157,1.09,43)
  for(let x=-105;x<=46;x+=4.5){
    station(0x424948,x,13.23,175.44,.23,9.71,1.11)
    station(0x18262a,x+2.25,13.23,175.64,.113,9.55,.47)
  }
  for(const side of [-1,1]){
    const end=-31+side*77.21
    station(0x182e31,end,13.23,197,.43,9.54,41,'pane')
    for(let j=0;j<=9;j++)station(0x2a3537,end+side*.39,13.23,176.6+4.44*j,.53,9.65,.29)
    for(let i=0;i<5;i++)station(0x303639,end+side*.48,8.9+2.1*i,197,.35,.23,42)
  }
  station(0x293334,-31,9.06,175.42,155,.66,1.67)
  for(let i=0;i<15;i++)station(steel,-84+i*8,19.53,198,1.67,1.42,29)
  station(steel,axis,11.57,115,7.45,1.15,123)
  for(const side of [-1,1]){
    const x=axis+side*3.6
    station(trim,x,13.03,115,.2,.2,123)
    for(let j=0;j<12;j++){
      const z=54+j*10
      girder(steel,[x,11.8,z],[x,13.05,z+5],.19)
      girder(steel,[x,13.05,z+5],[x,11.8,z+10],.19)
    }
  }
  for(let z=63;z<173;z+=26)station(granite,axis,7.68,z,2.42,6.96,2.55)

  // A Laxe's recessed glass, stepped rooftop and walkway towards the old town.
  for(let i=0;i<5;i++)station(0x2a3b41,-31,10.44+i*1.73,175.13,154,.22,.36)
  station(0x1f3839,-58,20.8,191,31,5.1,21,'pane')
  station(0x354040,-58,23.56,191,31.82,.42,21.72)
  for(let j=-5;j<=5;j++)station(0x738285,-58+j*2.98,20.83,180.43,.17,4.95,.27,'balcony')
  for(const side of [-1,1])for(let j=0;j<7;j++){
    station(0x617274,-58+side*15.53,20.83,181.9+3*j,.24,4.95,.16,'balcony')
  }
  // Roof sign on an open steel trestle, facing the inlet. The viewpoint
  // looks along local +Z, so lettering advances towards negative X.
  const lettering=(a:number,b:number,c:number,d:number)=>{
    girder(0x242f35,[-49-a,24.21+b,182],[-49-c,24.21+d,182],.41)
  }
  for(const x of [0,6.73]){
    lettering(x,0,x+1.15,3.05)
    lettering(x+1.15,3.05,x+2.3,0)
    lettering(x+.34,1.05,x+1.96,1.05)
  }
  lettering(4,3,4,0);lettering(4,0,6,0)
  lettering(9.65,3,11.96,0);lettering(9.65,0,11.96,3)
  lettering(12.92,0,12.92,3)
  for(const y of [0,1.5,3])lettering(12.92,y,y===1.5?14.49:14.96,y)
  station(steel,-56.5,23.98,182,16,.22,.45)
  for(const x of [-49,-56,-64])girder(steel,[x,23.64,185],[x,24.18,182],.18)
  station(0x425f60,25,20.9,190,13,6.5,18)
  for(let i=0;i<9;i++)station(0x325355,19+i*1.5,23.9+i*.44,190,1.51,.8+i*.88,18.1)
  // The footbridge meets the real slope at d≈258 m. Stop at the
  // abutment instead of burying another 30 m of handrail in the hill.
  station(0x374f58,-72,13.7,237.5,6,1.22,43)
  for(const s of [-1,1]){
    for(const y of [14.68,15.38])station(steel,-72+s*2.9,y,237.5,.098,.1,43)
    for(let i=0;i<=20;i++)station(steel,-72+s*2.9,14.85,216+i*2.15,.092,1.11,.092)
    station(steel,-72+s*2.9,14.06,237.5,.16,.41,43)
  }
  for(const z of [229,250])station(granite,-72,8.74,z,1.67,9.3,2.1)
  buildOldWaterfront(area,height)

  function streetTree(site:ReturnType<typeof area>,x:number,y:number,z:number,index:number){
    const size=5.2+.46*Math.cos(index*13)
    const q=site.at(x,z)
    site.put(0x584b38,x,y+1.68,z,.27,3.46,.26)
    for(let j=0;j<3;j++){
      const a=index*1.79+j*Math.PI/3
      const u=Math.cos(a),v=Math.sin(a)
      site.beam(0x544330,[x,y+2.15,z],[x+u*1.2,y+3.76,z+v*1.2],.136)
      pose.position.set(q.x+u*.21,y+3.87+.24*Math.cos(j+index),q.z+v*.27)
      pose.rotation.set(0,a,.14*Math.cos(a),'YXZ')
      pose.scale.set(size,size*(.86+.09*Math.sin(a)),1)
      add('crown',[0xfffee9,0xe1e9de,0xf2f2e7][(index+j)%3])
    }
  }

  // Pollarded trees along the promenade. Leave the raised walkway clear.
  for(let i=0;i<14;i++){
    const x=-101+i*11.4
    if(Math.abs(x-axis)<9)continue
    const z=161+Math.sin(i*.84)*.64
    const q=waterfront.at(x,z)
    const y=Math.max(height(q.x,q.z),4.38)
    streetTree(waterfront,x,y,z,i)
  }

  // Four mooring dolphins and the narrow access walkway beyond the quay.
  // The same dimensions feed the obstacle layer. PNOA crop in GEODATA.md.
  const extension=area(180,96,Math.atan2(87,112))
  extension.put(0x697475,71,3.8,0,142,.62,1.79)
  extension.solid(71,0,142,1.8)
  for(const z of [-.8,.8]){
    extension.put(white,71,5.08,z,142,.086,.08)
    for(let x=0;x<142;x+=4)extension.put(white,x,4.55,z,.098,1.1,.098)
  }
  for(const x of [0,47,94,141]){
    extension.solid(x,0,6.4,6.4)
    extension.put(0xcfcdc3,x,.4,0,5.4,6.6,5.4,'wall')
    extension.put(0xc4bcaa,x,3.62,0,6.4,1.14,6.4)
    extension.put(0x42484a,x,1.69,-3,3.86,4.02,.75,'pad')
    extension.put(0xbd8633,x,4.57,-1.92,.9,.77,.92)
    // Galvanised rungs on the return, fender straps and mooring horns.
    // All hardware is recessed within the original 6.4 m coping.
    extension.put(0x624928,x,4.26,-1.92,1.74,.15,1.23,'balcony')
    extension.put(0xe5ac47,x,4.88,-1.92,1.56,.21,1.08,'balcony')
    extension.put(0x645d51,x,3.09,0,6.34,.21,6.36,'balcony')
    for(const sign of [-1,1]){
      extension.put(0xad7c34,x+sign*2.24,2.18,-2.81,.23,2.56,.39,'balcony')
      extension.put(0xd6a847,x+3.11,1.86,1.4+sign*.35,.11,4.5,.11,'balcony')
      const z=2.88*sign
      for(const y of [4.66,5.15])extension.put(white,x,y,z,6.39,.083,.09,'balcony')
      for(const k of [-1,0,1])extension.put(white,x+k*2.99,4.7,z,.11,1.02,.11,'balcony')
    }
    for(let j=0;j<13;j++)extension.put(steel,x+3.09,.31*j,1.4,.12,.09,.79,'balcony')
    if(x===141)continue
    // The three walkway spans sit above the tide and connect the caps.
    for(const z of [-.74,.74]){
      extension.put(0x364449,x+23.5,2.46,z,40.8,.18,.18,'balcony')
      for(let j=0;j<14;j++){
        const a=x+3.12+j*2.91
        extension.beam(steel,[a,j%2?2.46:3.55,z],[a+2.91,j%2?3.55:2.46,z],.145,'balcony')
      }
    }
  }
  // Three inner pontoons west of the club, fitted independently of the east marina.
  pontoon(127,332,.70,68,6.4)
  pontoon(163,317,.70,68,6.4)
  pontoon(195,293,.61,64,6.4)
  // The west apron meets the landward root of the curved arm.
  const walk=area(promenade.centre.x,promenade.centre.z,promenade.angle)
  const span=promenade.length
  walk.quay(0,4,span,8,3.35)
  walk.solid(0,1.1,span,2.2)
  walk.facing(span,0,3.35)
  for(const y of [4.11,4.61])walk.put(steel,0,y,.44,span,.073,.086)
  for(let i=0;i<=40;i++)walk.put(steel,span*(i/40-.5),4.07,.44,.083,1.11,.083)
  for(let i=0;i<9;i++){
    const x=-54+13.5*i
    walk.put(steel,x,6.58,3.9,.12,6.1,.12)
    walk.put(steel,x,9.58,3.49,.21,.17,1.06)
    walk.put(white,x,9.47,3.11,.29,.12,.47)
    const u=x+4.34
    streetTree(walk,u,3.53,5.6,i)
    walk.put(0x564134,x,4.01,2.77,2.57,.14,.66)
    for(const s of [-1,1])walk.put(steel,x+s,3.77,2.77,.12,.52,.6)
  }
  // The Náutico is open to the west. The eastern end joins the quay.
  breakwater(outerArm.x,outerArm.z,outerArm.endX,outerArm.endZ,false)
  const head=area(outerArm.x,outerArm.z,0)
  // Low inner protection of the clubhouse. The gap between the two
  // heads is the opening. Do not bridge it with a single collision disc.
  for(let i=1;i<innerArm.length;i++){
    const a=innerArm[i-1],b=innerArm[i],span=Math.hypot(a.x-b.x,a.z-b.z)
    const wall=area((a.x+b.x)/2,(a.z+b.z)/2,Math.atan2(a.z-b.z,b.x-a.x))
    wall.quay(0,0,span+.34,4.2,1.85)
    wall.facing(span,-2.1,1.85)
    wall.put(0x92918b,0,2.14,-1.74,span+.33,.48,.54)
    wall.put(0xe1ddc8,0,2.4,-1.74,span+.42,.096,.58)
    for(let x=1-span/2;x<span/2;x+=3.7){
      wall.put(0x515456,x,1.28,-2.12,.05,1.55,.07)
      wall.put(0x293331,x,.94,2.18,.43,1.71,.29)
    }
    if(i===innerArm.length-1){
      for(const z of [-.42,.42])wall.put(steel,span/2+.32,1.42,z,.083,2.79,.083)
      for(let n=0;n<7;n++)wall.put(steel,span/2+.34,.15+n*.38,.048,.088,.084,.86)
      wall.put(0x454442,span/2-1,2.21,.18,.54,.62,.54)
      wall.put(0xc49849,span/2-1,2.52,.18,.84,.19,.69)
    }
  }
  head.put(white,0,4.1,0,1.55,3.9,1.55)
  head.put(0x9e4538,0,6.1,0,1.77,.38,1.77)
  for(const [x,z,length] of [[482,279,76],[507,280,69],[536,279,61],[571,278,48]]){
    pontoon(x,z,-.065,length,6.4)
  }
  const club=tile(471.5,710,.035)
  club.quay(0,10,124,79,3.78)
  club.quay(147,9,170,25,3.8)
  club.quay(254,-14,67,72,3.8)
  // The clubhouse itself is drawn in nautico.ts, on the same mole.
  {
    const q=vigoPoint(471.5,710)
    buildNautico(area,q.x+6,q.z-6,.035,3.87)
  }
  function crane(x:number,z:number,a:number,scale:number,offset=0){
    const {put,beam}=area(x,z,a)
    const s=scale
    const orange=0xb95a36,cream=0xefe3c6
    for(const side of [-1,1]){
      const w=side*8*s
      for(const f of [-1,1]){
        beam(orange,[w,3+offset,f*10*s],[w,27*s,f*4*s],2.2*s)
        put(steel,w,4+offset,f*10*s,3*s,2,6*s)
      }
      put(orange,w,29*s,-9*s,1.6*s,2.5*s,72*s)
      beam(orange,[w,28*s,-1*s],[w,49*s,3*s],1.75*s)
      beam(cream,[w,49*s,3*s],[w,30*s,-42*s],.48*s)
      beam(cream,[w,49*s,3*s],[w,30*s,26*s],.48*s)
      beam(cream,[w,49*s,3*s],[w,30*s,-20*s],.43*s)
    }
    put(orange,0,49*s,3*s,18*s,1.8*s,2*s)
    put(orange,0,27*s,0,18*s,2.3*s,12*s)
    put(cream,0,32*s,19*s,17*s,5*s,10*s)
    put(glass,0,27*s,-22*s,4*s,3*s,5*s)
    for(const side of [-1,1])put(steel,side*1.3*s,22*s,-22*s,.13*s,8*s,.13*s)
    put(0xcb944a,0,18*s,-22*s,6*s,1.15*s,3*s)
  }

  // Guixar. The container apron is behind the western edge (750,458) to
  // (745,638). End the rigid collider before the turn along the south side.
  const rail=guixarFrame.angle
  const guixar=area(guixarFrame.x,guixarFrame.z,rail)
  guixar.solid(0,70,guixarFrame.length,guixarFrame.width)
  for(const {u,v,width,depth} of guixarFenders)guixar.solid(u,v,width,depth)
  buildGuixar(guixar,area(guixarFrame.x,guixarFrame.z,rail,true))
  const freight=[0x783e36,0x35616c,0x994c36,0x888d87,0x284953,0x9a693c]
  // Illustrative 120 m feeder at Guixar, on the seaward side of crane 4.
  // Hull, cargo and bridge follow the same tide as the moored yachts.
  const mooring=guixar.at(134,-22)
  const ship=area(mooring.x,mooring.z,rail+Math.PI/2,true)
  const blue=0x273b45,oxide=0x843f32
  ship.solid(0,0,24,120,feederStations.map(([z,w,h])=>[z,w,h]))
  ship.put(white,0,0,0,1,1,1,'coaster')
  for(let z=-48;z<=48;z+=16)skyline.push({...ship.at(0,z),top:6.7,radius:12,color:blue})
  // Forward bulwark, hawse openings and aft winches at their fairleads.
  for(const side of [-1,1]){
    const lip=[[.05,8.27,-60],[2.56,8,-58],[5.91,7.61,-55],[8.24,7.3,-52],
      [9.9,7,-49],[10.89,6.85,-46],[11.49,6.75,-43],[11.86,6.75,-39]]
    for(let i=1;i<lip.length;i++){
      const [x,y,z]=lip[i-1],[u,v,w]=lip[i]
      ship.beam(white,[side*x,y,z],[side*u,v,w],.137)
      ship.beam(blue,[side*x,y+.64,z],[side*u,v+.64,w],.29)
      ship.beam(steel,[side*u,v,w],[side*u,v+.71,w],.096)
    }
    ship.put(0x0e1c21,side*8.02,5.48,-52,.68,.96,1.11)
    ship.put(steel,side*4.7,7.97,-50,1.8,1.2,2.34)
    ship.put(steel,side*7.55,7.53,55,1.9,1.27,2.41)
    for(let j=0;j<7;j++){
      ship.put(white,side*11.94,1.47+j*.42,29,.12,.109,j%2?.39:.64)
      ship.put(steel,side*10.92,7.31,-34+j*10,.91,1,1.65)
    }
    for(let i=0;i<4;i++){
      const z=31+i*6
      ship.put(steel,side*9.38,8.37,z,.84,3.44,.69)
      ship.beam(steel,[side*11.16,6.88,z],[side*9.4,10.04,z],.16)
    }
  }
  ship.put(white,0,10.3,-53.55,.32,6.16,.31)
  ship.put(steel,0,12.38,-53.55,3.87,.15,.27)
  ship.put(white,0,13.53,-53.55,.51,.21,.39)
  for(let row=0;row<6;row++)for(let bay=0;bay<8;bay++){
    const count=2+(3*row+bay*7)%5%3
    for(let tier=0;tier<count;tier++){
      const color=freight[(bay*3+row+tier*5)%freight.length]
      ship.put(color,(bay-3.5)*2.53,8.12+tier*2.64,row*12.62-40,2.44,2.59,12.16,'cargo')
    }
  }
  ship.put(white,0,12.2,41,15.5,11.2,11.2)
  for(let floor=0;floor<3;floor++){
    const y=9.68+floor*3.24
    ship.put(0xacb8b2,0,y-.97,41,16.57,.21,12.08)
    for(const side of [-1,1]){
      for(let j=0;j<5;j++)ship.put(0x20353a,side*7.78,y,36.97+j*2.18,.14,1.06,1.24,'pane')
      ship.put(steel,side*8.17,y+.09,41,.068,.095,12.18)
    }
    for(let j=0;j<6;j++)ship.put(0x253f41,-5.92+j*2.38,y,46.63,1.24,1.06,.15,'pane')
  }
  ship.put(white,0,18.5,39,22.8,1.48,7.4)
  ship.put(0x23404c,0,19.92,39,21.4,1.43,6.55,'pane')
  ship.put(white,0,20.89,39,22,.54,7.01)
  for(let i=-5;i<=5;i++)ship.put(white,i*1.91,19.9,35.69,.15,1.52,.2)
  ship.put(oxide,0,15.7,49,5.2,6.6,5.4)
  ship.put(blue,0,19.5,49,5.25,1.4,5.5)
  ship.put(steel,0,24.4,39,.45,7.4,.45)
  ship.put(white,0,26.3,39,5.2,.38,.42)
  for(const side of [-1,1]){
    ship.put(0xd46533,side*9.2,12,44,2.2,2.3,6.1)
    ship.put(white,side*11.7,7.75,3,.12,.14,101)
    for(let i=0;i<26;i++)ship.put(white,side*11.7,7.23,i*4-47,.085,1.04,.085)
  }
  for(let i=0;i<42;i++)for(let row=0;row<7;row++){
    const stack=1+Math.floor(rnd()*4)
    const x=(i-20.5)*15
    const z=37+row*9
    for(let j=0;j<stack;j++)guixar.put(pick(freight),x,6.47+j*2.62,z,12.15,2.59,2.44,'cargo')
  }
  // In the browser the shipyard cranes are the models of port-models.ts.
  buildBerbes(area,typeof document==='undefined'?crane:()=>{})
  for(const b of trawlerBerths)area(b.x,b.z,b.yaw,true).solid(0,0,b.beam,b.length)
  const models=portModels(port)

  // Cangas. PNOA crop of the Work JPEG, checked against the terrain.
  // The entrance is north of the eastern head, not south of the marina.
  seed=41219
  for(const {a,b} of dikeCangas)breakwater(a.x,a.z,b.x,b.z,true)
  for(const {x,y,z,a,b} of abutment(height)){
    pose.position.set(x,y,z)
    pose.rotation.set(b,a*4.6,1.18*b-.5)
    pose.scale.set(1.73+a,.89+.68*b,1.62+b)
    add('rubble',y<.9?0x363932:a<.4?0x847b69:b<.49?0x4e4941:0x686156)
  }
  // Broader platform inside the bend, on top of the retained dry patch.
  const elbow=area(-4484,-1627,Math.atan2(211,156))
  elbow.quay(0,0,51,36,3.91)
  elbow.solid(-25,0,2,36)
  elbow.put(0xe3ded2,0,4.27,-17.1,50,.44,.5)
  for(let x=-21;x<24;x+=6)elbow.put(steel,x,4.48,-15,.57,.72,.62)
  const beacon=area(cangasHead.x,cangasHead.z,0)
  // A granite footing closes the overhang at the exact end of the dike.
  // Share its footprint with the simulated chart and hull contacts.
  beacon.solid(0,0,5.98,5.98)
  beacon.put(0x5b5c56,0,1.18,0,4.21,4.39,4.21,'ashlar')
  for(let i=0;i<13;i++){
    const a=i*2*Math.PI/13
    const q=beacon.at(2.24*Math.sin(a),2.24*Math.cos(a))
    pose.position.set(q.x,.96+.46*Math.sin(6.4*a),q.z)
    pose.rotation.set(.19*Math.cos(a),a,.24*Math.sin(4*a))
    pose.scale.set(1.68,3.18,1.65)
    add('rock',i%3?0x51554f:0x7c7363)
  }
  beacon.put(white,0,5.47,0,2.12,4.04,2.12)
  beacon.put(0x446a59,0,7.85,0,2.28,1.08,2.28)
  // The head is a visual aid only. No real light characteristic is assigned.
  beacon.put(0xc9c5b8,0,3.49,0,4.42,.37,4.42)
  beacon.put(steel,0,8.51,0,2.92,.23,2.92)
  beacon.put(0xb8dfb5,0,8.87,0,.61,.58,.61)
  beacon.put(0x28433d,0,9.21,0,.71,.11,.71)
  beacon.put(steel,0,9.48,0,.075,.53,.075)
  for(const x of [-.24,.24])beacon.put(steel,x,6.49,1.18,.05,5.73,.076)
  for(let j=0;j<18;j++)beacon.put(steel,0,3.97+j*.304,1.22,.54,.052,.076)
  for(const s of [-1,1]){
    beacon.put(white,1.34*s,9.29,0,.08,.08,2.77)
    beacon.put(white,0,9.29,s*1.34,2.77,.08,.08)
    for(const t of [-1,1])beacon.put(white,s*1.34,8.98,t*1.34,.081,.75,.081)
  }
  const terminal=area(-4596,-1808,Math.PI)
  terminal.quay(0,0,235,29,3.3)
  // The shed stands 10 m west of the middle of the mole, under a pale
  // blue roof, as in the 2023 photograph.
  const shedAt=10
  terminal.put(white,shedAt,5.92,0,55,4.92,19)
  terminal.put(0x647e88,shedAt,8.54,0,59,.61,23)
  terminal.put(0x9fc0d6,shedAt,8.91,0,59.32,.17,23.37)
  for(const side of [-1,1]){
    terminal.put(0x244149,shedAt,6.31,side*9.65,53,2.8,.42,'pane')
    terminal.put(0x394752,shedAt,8.14,side*10.5,58.6,.24,2.28)
    terminal.put(0x506470,shedAt,7.73,side*10.1,54,.19,.56)
    for(let i=0;i<9;i++){
      const u=shedAt-26+i*6.5
      terminal.put(white,u,5.87,side*10,.38,4.9,.55)
      if(i===8)break
      for(let j=1;j<=3;j++)terminal.put(steel,u+j*1.625,6.2,side*9.88,.086,3.02,.123,'balcony')
      if(i===1||i===5){
        terminal.put(0x345464,u+3.25,5.34,side*10.64,4.4,3.72,1.76,'pane')
        terminal.put(0x527c89,u+3.25,7.27,side*10.68,5.15,.27,2.41)
        for(const s of [-1,1])terminal.put(white,u+3.25+s*1.95,5.36,side*11.57,.22,3.77,.28)
      }
    }
  }
  // Platform and collision chain follow the same shortened north arm.
  const north=area(northArm.x,northArm.z,northArm.angle)
  north.quay(0,0,northArm.length,northArm.width,3.04)
  north.quay(platform.u,platform.v,platform.size,platform.size,3.16)
  north.put(0xebe9df,-53,5.18,3,8.3,3.69,8.86)
  north.put(0x607484,-53,7.07,3,9.1,.25,9.51)
  north.put(0x395967,-53,5.83,3,8.38,.93,8.92,'pane')
  for(const u of [-62,-53,-44])north.put(steel,u,3.56,-9,.51,.54,.51)
  const west=area(-4708,-1704,Math.PI/2)
  west.quay(0,0,182,31)
  for(const pier of approaches)pontoon(pier.x,pier.z,pier.angle,pier.length,pier.gap)
  const ramps=rampSet(port,box,matte)
  buildCangasQuay(area,height,(x,y,z,index)=>streetTree(area(x,z,0),0,y,0,index))

  // Western apron at Cangas. Two parallel sheds on the white footprint.
  const fish=area(market.x,market.z,market.angle)
  fish.quay(0,0,2*landing.edge,2*landing.half,landing.top,true)
  fish.solid(52,0,2,132)
  fish.solid(0,65,106,2)
  fish.solid(0,-65,106,2)
  area(market.x,market.z,market.angle-Math.PI/2).facing(132,-53,3.5)
  fish.facing(106,-66,3.5)
  area(market.x,market.z,market.angle+Math.PI).facing(106,-66,3.5)
  fish.put(0xddd8c6,53.12,3.52,0,.44,.33,132)
  for(let j=-5;j<=5;j++){
    const z=j*11.54
    fish.put(0x303a3c,50.9,3.87,z,.88,.39,.94)
    fish.put(0x44494b,50.9,4.19,z,.35,.58,.42)
    fish.put(0x383c41,50.9,4.47,z,.57,.16,.85)
  }
  for(const z of [-32.5,32.5]){
    for(const d of [-.34,.34])fish.put(0xd0a33e,53.48,2.17,z+d,.094,4.65,.094)
    for(let j=0;j<13;j++)fish.put(steel,53.48,.12+.32*j,z,.097,.082,.72)
  }
  for(const u of [shed.rear,shed.centre]){
    fish.put(0xd6d4c8,u,8.08,0,shed.width,9.23,2*shed.half)
    // Reuse the standing seams of the shipyard material. The ridge and
    // the eaves follow the section used by the water reflection.
    const centre=fish.at(u,0)
    area(centre.x,centre.z,market.angle+Math.PI/2)
      .put(0xf8f7f2,0,shed.eaves,0,86,shed.ridge-shed.eaves,34.15,'gable')
    fish.put(0xa5aca7,u,shed.ridge,0,.52,.27,86.16,'balcony')
    for(const side of [-1,1]){
      fish.put(0x596465,u+16.65*side,12.35,0,.49,.73,84,'balcony')
      fish.put(0x989e95,u+17.07*side,12.66,0,.47,.35,86,'balcony')
      const end=side*shed.half
      for(let n=-1;n<=1;n++){
        const x=u+n*shed.endPitch,w=shed.endWidth,h=shed.endHead-shed.endSill
        fish.put(shadow,x,(shed.endSill+shed.endHead)/2,end+side*.08,w,h,.24)
        // Clerestory over a sectional door, with one part-raised shutter.
        const lift=n===0&&side===1?1.68:.12
        fish.put(n===1?0x677b80:0x939a96,x,6.35+lift/2,end+side*.24,w-.38,5.06-lift,.12,'shutter')
        for(let y=4.22+lift;y<8.85;y+=.56)fish.put(steel,x,y,end+side*.31,w-.44,.061,.065)
        fish.put(stone,x,9.1,end+side*.21,w+.16,.21,.36)
        for(let i=-1;i<=1;i++)fish.put(trim,x+i*1.61,9.88,end+side*.16,.075,1.38,.18)
        for(const d of [-1,1]){
          fish.put(steel,x+d*w/2,7.07,end+side*.14,.18,6.96,.29)
          fish.put(0xc39542,x+d*(w/2+.26),4.23,end+side*.83,.23,1.18,.23)
        }
        fish.put(steel,x,11.16,end+side*.33,1.91,.31,.73)
        fish.put(white,x,11.02,end+side*.46,1.62,.11,.57)
      }
    }
    for(let n=-5;n<=5;n++){
      const v=n*shed.pitch
      fish.put(n%3?0x415963:0x516a71,u+16.56,10.37,v,.44,2.17,5.71,'pane')
      for(const d of [-1.44,0,1.44])fish.put(0xc7c4b9,u+16.84,10.37,v+d,.14,2.19,.088)
      fish.put(0x989d97,u+16.65,4.28,v,.31,1.24,7.32)
      if(u>0){
        // Deep door reveals, sectional shutters, light and steel brackets.
        const x=u+16.9
        fish.put(shadow,x,6.39,v,.25,5.42,5.44)
        const lift=n===-2||n===3?2.25:0
        fish.put(n%3?0x979f9c:0x627f87,x+.15,6.3+lift/2,v,.17,5.12-lift,5.06,'shutter')
        for(let h=4.15+lift;h<8.86;h+=.48)fish.put(0x586466,x+.24,h,v,.052,.05,5.02)
        fish.put(0xd6d5c7,x+.94,9.18,v,2.74,.21,6.48)
        fish.put(0x525a5e,x+1,9.03,v,2.7,.13,6.41)
        fish.put(0x404a48,x+.36,8.74,v,.22,.41,5.42,'balcony')
        if(lift){
          // Stacked fish boxes inside the shaded openings.
          for(let j=0;j<3;j++){
            const z=v-1.56+j*1.11
            for(let i=0;i<2+(j%2);i++){
              const y=3.94+.42*i
              fish.put(j===0?0x37636a:0x9a7445,x+.65,y,z,.72,.36,.94,'balcony')
              fish.put(j===0?0x578d97:0xd0a967,x+.65,y+.15,z,.79,.09,.99,'balcony')
            }
          }
        }
        for(const d of [-2.77,2.77]){
          fish.beam(steel,[x+.12,7.72,v+d],[x+2.26,9.02,v+d],.14)
          fish.put(0xd69a40,x+.6,4.31,v+d,.24,1.36,.24)
          fish.put(0x323939,x+.6,4.58,v+d,.26,.27,.26)
        }
      }
      fish.put(white,u+16.85,8.21,n*shed.pitch-3.64,.76,9,.77)
    }
  }
  for(let j=-4;j<=4;j++){
    fish.put(0x333d3c,53.46,1.78,j*fishPitch,1.15,3.64,2)
    fish.put(0x3b4344,54,1.72,j*fishPitch,.31,3.26,1.64,'pad')
  }
  marketDetails(fish.put)
  for(const z of [-49,49]){
    fish.put(steel,44,9.95,z,.28,12.56,.28)
    fish.put(0xb6b8b5,44,16.38,z,.86,.43,2.9)
    for(const d of [-1,0,1])fish.put(white,44.49,16.33,z+d,.17,.29,.66)
  }
  // A row of narrow façades along the promenade behind the marina. Heights,
  // individual balconies and roof colours are illustrative.
  const street=area(promenadeRow.x,promenadeRow.z,promenadeRow.angle)
  streetBase(street.put,height)
  const tones=[0xf1e4cf,0xfff8e6,0xead3b7,0xd6e1dd,0xc0b8ad,0xe0c6b9,0xebb794]
  for(let i=0;i<34;i++){
    const home=plot(i,height)
    if(!home)continue
    const {z,floor,top,toe,floors}=home
    if(toe<floor)street.put(0xc2b8a7,0,(toe+floor+.09)/2,z,16.08,floor+.09-toe,14.36,'ashlar')
    street.put(tones[(i*5+Math.floor(i/6))%tones.length],0,(floor+top)*.5,z,16,top-floor,14.34,'house',floors)
    const covered=i%7===2||i%7===3||i%7===6
    street.put(covered?0xa99888:stone,0,top+.11,z,16.74,.27,14.53)
    if(covered)street.put(clay[i%4],0,top+.24,z,16.86,1.86+i%3*.49,14.53,'hip')
    if(i%4!==1)street.put(tones[(i+2)%7],-3,top+(covered?1.43:.65),z+3.1,1.32,covered?3.01:1.42,1.65)
    const width=[10.65,6.8,11.7,8.4,9.65][i%5]
    const offset=i%5===1?1.61:i%5===3?-1.6:0
    const glassed=i%6===2||i%6===4
    const step=(top-floor)/floors
    // Vary the fronts without moving the lot line or touching the seeded
    // district layout. Shop windows face local +X towards the harbour.
    const paint=[0x466877,0x825047,0x496757,0xb2946c,0x646869][(i*7+Math.floor(i/5))%5]
    const first=floor+step
    promenadeDetails(street.put,i,z,top,first,covered)
    street.put(0x41545a,8.057,first-1.56,z,.106,2.72,13.39,'pane')
    for(let n=-2;n<=2;n++)street.put(0xb5afa1,8.17,first-1.53,z+n*3.3,.38,2.95,.34,'balcony')
    if(i%4!==2){
      const centre=z+(i%3-1)*1.77
      street.put(paint,8.78,first-.39,centre,1.69,.17,8.83,'balcony')
      street.put(paint,9.57,first-.55,centre,.12,.29,8.82,'balcony')
    }
    if(glassed)street.put(0xe9e7dd,8.44,(top+floor+step)*.5,z+offset,.93,top-floor-step,width,'gallery',floors-1)
    for(let level=1;level<floors;level++){
      const y=floor+level*step
      street.put(i%3?white:stone,8.61,y,z+offset,glassed?1.18:1.49,.24,width+.19)
      street.put(0x625f59,8.59,y-.19,z+offset,glassed?1.15:1.42,.16,width+.12,'balcony')
      if(glassed){
        if(level===1)for(const side of [-1,1]){
          street.put(white,8.55,(top+first)*.5,z+offset+side*width*.5,1.18,top-first,.25,'balcony')
        }
        continue
      }
      const shade=i%4===0?0x58746d:i%4===1?0x706763:0x486473
      const open=(i+Math.floor(i/5))%3===1
      if(open){
        for(const rail of [.39,.71])street.put(shade,9.32,y+rail,z+offset,.08,.081,width,'balcony')
      }else{
        const shadePanel=(i+level*3)%7===1?0x92958b:shade
        street.put(shadePanel,9.32,y+.65,z+offset,.08,.88,width)
        for(const sign of [-1,1])street.put(shade,8.69,y+.65,z+offset+sign*width*.5,1.33,.88,.086,'balcony')
      }
      street.put(0xd7dbd6,9.36,y+1.13,z+offset,.137,.087,width+.07,'balcony')
      for(let n=-2;n<=2;n++)street.put(white,9.361,y+.66,z+offset+n*width/4,.088,.93,.079,'balcony')
      if((i+level*3)%5===1||(i+level*7)%8===3){
        const near=z+offset+(level%2?1:-1)*width*.189
        street.put(paint,8.71,y+2.61,near,1.49,.119,width*.53,'balcony')
        street.put(paint,9.41,y+2.43,near,.104,.34,width*.53,'balcony')
      }
    }
  }

  // Small retaining wall on the rising bank behind the northern apron.
  // Use the upslope sample to cap each course, never extend into the bay.
  for(let i=0;i<9;i++){
    const v=-80+i*7.2
    const at=fish.at(-59,v),bank=fish.at(-71,v)
    const grade=height(at.x,at.z),rim=height(bank.x,bank.z)
    if(!(grade>0&&rim>5.6&&rim>grade))continue
    const top=Math.min(12,rim+.36),base=grade-2
    fish.put(i%2?0xe4ded0:0xdbd6ca,-59,(top+base)/2,v,2,top-base,7.23,'ashlar')
    fish.put(stone,-59,top,v,2.3,.36,7.31)
    for(const dz of [-2.4,0,2.4])fish.put(steel,-58.5,top+.68,v+dz,.09,1.24,.09)
    fish.put(trim,-58.5,top+1.23,v,.14,.13,7.25)
    if(i%3!==1)streetTree(fish,-71,rim,v,i+20)
  }
  // Hillside above the fish market. Keep the road open below this band.
  // No calls to rnd(): berth positions and other districts must not move.
  for(const [i,b] of marketHillside(height).entries()){
    const {x,z,angle,width:w,depth:d,base,top}=b
    const home=area(x,z,angle),wall=walls[(5*i)%walls.length]
    home.put(wall,0,(base+top)/2,0,w,top-base,d,'house',b.floors)
    home.put(white,0,top,0,w+.55,.34,d+.43)
    const rise=1.55+.31*(i%3)
    for(const side of [-1,1]){
      const q=home.at(side*w*.25,0)
      pose.position.set(q.x,top+rise*.5+.25,q.z)
      pose.rotation.set(0,angle,-side*Math.atan2(rise,w/2),'YXZ')
      pose.scale.set(Math.hypot(w/2,rise)+.64,.31,d+.58)
      add('box',clay[i%clay.length])
    }
    // Fill the gables under the two roof slopes.
    for(let j=0;j<5;j++)home.put(wall,0,top+rise*(j+.5)/5,0,w*(1-j/5),rise/5+.08,d)
    home.put(stone,1.2,top+rise,-d*.28,.87,2.43,1.09)
    home.put(steel,1.2,top+rise+1.25,-d*.28,1.07,.14,1.27)
    if(i%3!==1){
      home.put(white,w*.5+.62,top-2.9,0,1.48,.27,d*.68)
      home.put(glass,w*.5+1.26,top-2.32,0,.14,.91,d*.67)
    }
  }
  // Woodland in the dark PNOA patch behind the roofs, crossed leaf cards
  // using the same atlas as the Vigo promenade. Fixed quasi-uniform scatter.
  for(let i=0;i<104;i++){
    const a=i*2.39996,r=Math.sqrt((i+.5)/104)
    const x=-5081+39*r*Math.cos(a),z=-1493+49*r*Math.sin(a)
    const y=height(x,z)
    if(!(y>8))continue
    const size=8+2*Math.sin(i*5)+1.7*Math.sin(i*17)
    const foot=area(x,z,a)
    foot.put(0x564939,0,y+size*.29,0,.45,size*.8,.4)
    for(let j=0;j<2;j++){
      pose.position.set(x,y+size*.78+j*.31,z)
      pose.rotation.set(0,a+j*Math.PI/2,.13*Math.sin(i),'YXZ')
      pose.scale.set(size*1.2,size*1.33,1)
      add('crown',[0xbac3ae,0xd5ddcd,0xcad4dd,0xe1e1be][i%4])
    }
  }

  // Domaio. Outer corner positions from 6-2.webp, 4 metres per pixel.
  // Keep the seaward face aligned with the edge of the apron.
  const apron=area(domaio.x,domaio.z,domaio.angle)
  apron.quay(0,0,154,94,3.6)
  apron.facing(154,-47,3.6)
  apron.solid(0,-45.9,154,2.2)
  apron.solid(-75.9,-37,2.2,20)
  const quayEnd=apron.at(-77,-37)
  area(quayEnd.x,quayEnd.z,domaio.angle+Math.PI/2).facing(20,0,3.6)
  // Three shallow pitched roofs over recessed ribbed doors. The bands
  // of clerestory glass are interrupted at each frame of the bays.
  for(const x of [-40,-6,28]){
    apron.put(0xd3d3c8,x,8.4,14,32,9.6,42)
    for(const side of [-1,1]){
      const roof=apron.at(x+side*8.26,14)
      pose.position.set(roof.x,13.94,roof.z)
      pose.rotation.set(0,domaio.angle,-side*.078,'YXZ')
      pose.scale.set(16.64,.29,44.92)
      add('box',0x9da5a4)
      apron.beam(steel,[x,14.55,-8.48],[x+side*16.52,13.26,-8.48],.36)
      apron.put(steel,x+side*15.84,8.27,-7.35,.25,9.38,.28)
      apron.put(0xb2b2a8,x+side*16.02,5.29,14,.19,3.04,42)
      for(let k=0;k<7;k++){
        apron.put(0x547079,x+side*16.12,11.52,-4+6*k,.24,1.57,5.59)
        apron.put(steel,x+side*16.21,8.41,-6.78+6*k,.25,9.34,.19)
      }
    }
    apron.put(0xced6d2,x,14.61,14,.59,.21,45.2)
    apron.put(0x797f7a,x,12.98,-7.62,32.5,.25,1.24)
    for(let n=-1;n<=1;n++){
      const u=x+n*9
      apron.put(shadow,u,6.83,-7.06,6.77,6.32,.36)
      apron.put(x===28?0x5a6f74:0x445159,u,6.83,-7.27,6.27,5.94,.1)
      for(let j=0;j<12;j++)apron.put(0x737a76,u,4.11+.46*j,-7.34,6.27,.061,.053)
      apron.put(0x36474a,u,11.54,-7.11,7.16,1.78,.25)
      for(let k=-2;k<=2;k++){
        apron.put(k===n?0x93a6a8:0x718c95,u+k*1.36,11.54,-7.28,1.27,1.51,.13)
      }
      apron.put(steel,u,10.19,-7.85,7.4,.19,1.76)
      for(const d of [-3.47,3.47]){
        apron.put(0xe0af42,u+d,4.39,-8.29,.31,1.28,.32)
        apron.put(0x363836,u+d,4.57,-8.29,.32,.24,.33)
      }
    }
    for(let k=-6;k<=6;k++){
      const u=x+2.25*k
      apron.put(0x8d9490,u,13.21,-7.33,.088,.23,.18)
    }
  }
  for(const x of [-67,-21,24,65]){
    apron.put(steel,x,10.48,-38,.17,13.42,.17)
    apron.put(0x8a9391,x,17.09,-38,2.65,.29,.43)
    for(const side of [-1,1])apron.put(white,x+side*.87,16.91,-38,.69,.19,.68)
    for(const d of [-.43,.43])apron.put(0xb08a4c,x+d,2.01,-47.18,.105,4.35,.11)
    for(let k=0;k<10;k++)apron.put(steel,x,.3+k*.36,-47.23,.88,.087,.12)
  }
  // A sample of the real layout. Floating beams, lashings and timber
  // cross members use the same frame as the chart's collision discs.
  for(const {x,z,angle} of randeRafts){
    if(height(x,z)!==0)continue
    const bed=area(x,z,angle,true)
    bed.solid(0,0,24,19)
    for(const u of [-9.6,0,9.6]){
      for(const v of [-6.5,6.5]){
        bed.put(0x3b3832,u,.06,v,2.4,1.44,4.64)
        bed.put(0x884c2f,u,.64,v,2.23,.45,4.5)
      }
      bed.put(0x4a372a,u,.98,0,.7,.34,19)
    }
    for(let n=-5;n<=5;n++)bed.put(n%2?0x95816b:0x76604b,0,1.24,n*1.86,24,.23,.42)
    for(const u of [-11.5,11.5])bed.put(0x605040,u,1.46,0,.38,.32,19)
  }

  // Distritos y masas arbóreas de contexto. El DSM puede incluir cubiertas
  // y copas. Enterrar parte de la base evita duplicar su altura completa.
  function district(cx:number,cz:number,sx:number,sz:number,angle:number,dense:boolean){
    const {put:emit,at}=area(cx,cz,angle)
    const gap=dense?38:58
    for(let x=-sx;x<sx;x+=gap)for(let z=-sz;z<sz;z+=gap){
      if(rnd()>(dense ? .81 : .46))continue
      const xx=x+rnd()*7,zz=z+rnd()*7
      const q=at(xx,zz),ground=height(q.x,q.z)
      if(!(ground>3 && ground<(dense?195:138)))continue
      if(q.z>-2060&&q.z<-1512&&Math.abs(q.x+4788+.13*(q.z+1788))<24)continue
      if(q.x>-4110&&q.x<-3130&&q.z>-2220&&ground<7)continue
      if(Math.hypot(q.x-108,q.z-1284)<208)continue
      if(q.x>-240&&q.x<650&&q.z<510&&q.z>0)continue
      if(q.x>1400&&q.x<1650&&q.z<110&&q.z>-780)continue
      // Still evaluate every seeded choice at replaced plots, preserving
      // the buildings, vegetation and obstacle positions in other sectors.
      const replaced=(dense&&inOldWaterfront(q.x,q.z))||inWorkingPort(q.x,q.z)
      const w=dense?21+rnd()*11:12+rnd()*8
      const depth=dense?18+rnd()*11:11+rnd()*5
      const low=q.x<220&&q.x>-630&&q.z<910
      const floors=dense?(low?3+Math.floor(rnd()*4):4+Math.floor(rnd()*7)):2+Math.floor(rnd()*3)
      const h=floors*3.05
      const base=Math.max(1,ground-.19*h)
      const foot=replaced?undefined:districtFooting(height,q.x,q.z,angle,w,depth,base,h)
      const put=foot===undefined?()=>{}:emit
      if(foot!==undefined&&foot<base){
        put(0xd3cbbc,xx,(foot+base+.08)/2,zz,w+.12,base+.08-foot,depth+.12,'ashlar')
      }
      const gallery=dense&&floors>=5&&Math.sin(q.x*.24+q.z*.14)>.27
      put(pick(walls),xx,base+h/2,zz,w,h,depth,gallery?'gallery':dense?'facade':'house',floors)
      put(dense&&rnd()>.45?stone:pick(clay),xx,base+h+.38,zz,w+.6,.8,depth+.6)
      if(dense&&rnd()<.21){
        put(0x3e4e4b,xx+w*.39,base+h*.51,zz-depth*.5,1.45,h,.4)
        for(let m=1;m<floors;m++)put(trim,xx,base+3.05*m,zz-depth*.5,w+.42,.36,1.91)
      }
      if(dense && rnd()<.67)put(stone,xx,base+h+2,zz,8,3,7)
      // Front rows facing the water have inset galleries, rails and
      // cornices. No new random draws in the seeded district layout.
      if(dense&&q.z<850&&ground<84&&h>11&&(gallery||Math.sin(q.x*.018-q.z*.12)>.05)){
        const face=zz-depth*.5
        const half=w*.31,off=xx+Math.sin(q.x)*w*.092
        const railTone=gallery?0x748084:0x82786d
        for(let j=1;j<floors;j++){
          const y=base+j*3.05
          put(0xb4ab9d,off,y,face-.49,2*half,.24,1.21,'balcony')
          put(railTone,off,y+.7,face-1.034,2*half,.69,.105,'balcony')
          put(0xd9d6c9,off,y+1.12,face-1.05,2*half,.083,.137,'balcony')
        }
        for(const side of [-1,1])put(stone,off+side*half,base+h*.51,face-.47,.33,h,1.36,'balcony')
        put(trim,xx,base+h,face-.213,w+.53,.25,1.62,'balcony')
        if(q.x%13>5){
          put(steel,xx+2,base+h+3.66,zz-2,.096,5.32,.1,'balcony')
          put(steel,xx+2,base+h+5.98,zz-2,1.19,.082,.1,'balcony')
        }
      }
    }
  }
  traced=true
  district(140,1110,976,644,.28,true)    // Vigo
  district(1762,526,662,409,.28,true)    // Guixar
  district(-1360,1640,630,452,.34,false) // Bouzas
  district(-4530,-2260,1075,585,-.1,false) // Cangas
  district(-3090,-2010,422,263,-.18,false) // Rodeira
  district(-568,-4404,1420,595,.21,false) // Moaña
  // The white sheds at Domaio leave the northern wooded spur open.
  // The opposite bank has two distinct inhabited bands above the road.
  // PNOA crop coordinates indicate settlement areas, not cadastral plots.
  function village(u:number,v:number,width:number,depth:number,angle:number){
    const site=bridgePoint(u,v)
    const street=area(site.x,site.z,angle)
    for(let a=-width/2;a<width/2;a+=37)for(let b=-depth/2;b<depth/2;b+=37){
      if(rnd()<.45)continue
      const c=street.at(a+10*rnd(),b+10*rnd())
      const ground=height(c.x,c.z)
      if(!(ground>9&&ground<171))continue
      if(Math.abs(c.z-rande.z)<820&&Math.abs(c.x-rande.x+(c.z-rande.z)*.093)<52)continue
      const az=angle+(rnd()-.5)*.55,home=area(c.x,c.z,az)
      const w=10+7*rnd(),d=8+4*rnd()
      let low=ground,high=ground
      for(const x of [-w/2,w/2])for(const z of [-d/2,d/2]){
        const q=home.at(x,z),y=height(q.x,q.z)
        low=Math.min(y,low)
        high=Math.max(y,high)
      }
      if(low<4||high-low>6)continue
      const top=ground+(rnd()>.74?9.5:6.5)
      home.put(pick(walls),0,(top+low-1)/2,0,w,top-low+1,d,'house')
      const roof=pick(clay),slope=.36,half=(d/2+.6)
      home.put(stone,0,top+.14,0,w+.45,.32,d+.35)
      for(const side of [-1,1]){
        const q=home.at(0,side*half/2)
        pose.position.set(q.x,top+.25+half*Math.tan(slope)/2,q.z)
        pose.rotation.set(slope*side,az,0,'YXZ')
        pose.scale.set(w+1.16,.4,half/Math.cos(slope)+.2)
        add('box',roof)
      }
      home.put(white,w*.24,top+1.7,1.24,.84,3,.83)
      if(rnd()>.55)home.put(stone,0,top-3.06,-d/2-.59,w*.78,.41,1.58)
    }
  }
  village(493,657,395,236,.63)
  village(590,566,374,174,.46)
  village(121,332,362,89,.24)
  traced=false
  // Narrow two-section industrial jetty to the east. Height and trusses
  // are scenic. The footprint participates in the same contacts as the chart.
  function jetty(a:number,b:number,c:number,d:number){
    const p=bridgePoint(a,b),q=bridgePoint(c,d)
    const span=Math.hypot(q.x-p.x,q.z-p.z)
    const t=area((p.x+q.x)/2,(p.z+q.z)/2,Math.atan2(p.z-q.z,q.x-p.x))
    t.solid(0,0,span,6.6)
    t.put(0x6b5141,0,6,0,span,1.2,6.4)
    const n=Math.ceil(span/14)
    for(const side of [-1,1]){
      const z=side*2.66
      t.put(0x904e31,0,8.54,z,span,.32,.32)
      for(let i=0;i<=n;i++){
        const x=span*(i/n-.5)
        t.put(0x554b41,x,2.47,z,.89,7.58,.89)
        t.put(0x322f28,x,.15,z,1.03,1.72,1.03)
        t.put(0x9a654d,x,7.52,z,.31,2.1,.31)
        if(i===n)continue
        t.beam(0x704632,[x,6.46,z],[x+span/n/2,8.51,z],.25)
        t.beam(0x704632,[x+span/n/2,8.51,z],[x+span/n,6.46,z],.25)
      }
    }
  }
  jetty(544,466,579,450)
  jetty(579,450,587,475)

  const city=area(0,0,0)
  function grove(cx:number,cz:number,rx:number,rz:number,count:number){
    for(let i=0;i<count;i++){
      const a=rnd()*Math.PI*2,r=Math.sqrt(rnd())
      const x=cx+Math.cos(a)*r*rx,z=cz+Math.sin(a)*r*rz
      const y=height(x,z)
      if(!(y>8))continue
      const size=8+rnd()*12
      city.put(pick(leaf),x,y+size*.19,z,size*.86,size,size*.92,'tree')
    }
  }
  grove(108,1284,208,242,482) // Monte do Castro
  grove(-4280,-3340,1590,722,560)
  grove(-2217,-2556,887,648,386)
  grove(2550,-5335,950,1300,415)

  // Break up exposed slopes just above the wet edge, without placing
  // decorative rocks in navigable water or across the two quays.
  function bank(x0:number,z0:number,x1:number,z1:number){
    for(let u=x0;u<x1;u+=3.75)for(let v=z0;v<z1;v+=4.6){
      const x=u+rnd()*3,z=v+rnd()*3,y=height(x,z)
      if(!(y>1&&y<15))continue
      const samples=[height(x-4,z),height(x+4,z),height(x,z-4),height(x,z+4)]
      if(Math.min(...samples)<.12||Math.max(...samples)-Math.min(...samples)<1.1)continue
      if(y>7){
        if(rnd()<.63)continue
        const d=2.2+rnd()*4
        city.put(pick(leaf),x,y+.4,z,d,.63*d,d,'tree')
      }else{
        const size=2.4+3.6*rnd()
        pose.position.set(x,y-.47,z)
        pose.rotation.set(rnd()*.54,Math.PI*rnd(),rnd()*.48)
        pose.scale.set(size,1.6+rnd()*2.7,size*.86)
        add('rock',pick([0x695e53,0x857663,0x555650,0x887f71,0x635f58]))
      }
    }
  }
  bank(5100,-5870,6160,-5110)
  bank(5130,-4720,6040,-4030)
  bank(6300,-4930,6550,-4580)

  // The landing follows the dark edge visible on PNOA. Its deck height,
  // railing, mooring posts and the low building are scenic approximations.
  {
    const {x,z,dx,dz,width}=quayRodas
    const length=Math.hypot(dx,dz),jetty=area(x,z,Math.atan2(dx,dz))
    jetty.quay(0,length/2,width,length,3.7)
    for(const side of [-1,1]){
      for(let i=6;i<length;i+=6){
        jetty.put(0x363b3a,side*(width/2+.17),1.66,i,.44,4,.68)
        jetty.put(0x283739,side*5.5,4.12,i,.44,.58,.44)
        jetty.put(0x57605a,side*5.5,4.46,i,.7,.12,.55)
        if(i>=length-10)continue
        jetty.put(steel,side*2.6,4.42,i,.105,1.16,.105)
        for(const y of [4.48,5])jetty.put(0xbbc4c0,side*2.6,y,i+3,.1,.1,6.08)
      }
      for(const i of [25,59,85]){
        jetty.put(steel,side*4,6.38,i,.17,5,.17)
        jetty.put(0xf7edce,side*4,8.93,i,.54,.28,.54)
      }
    }
    jetty.put(0xf7f5e8,0,4.15,length-.5,width,.46,.42)
    const house=area(-14096,1868,.11)
    const ground=height(-14096,1868)
    house.put(white,0,ground+1.6,0,17,4.8,26)
    house.put(0x915140,0,ground+4.04,0,18,.78,27)
    house.put(glass,0,ground+2.15,13.1,14,1.75,.25)
    house.put(0xe2dcca,0,ground+3.4,15,17,.26,4.4)
    for(let i=-8;i<=8;i+=4)house.put(stone,i,ground+1.47,16.85,.28,3.65,.28)
  }

  // Cíes beacon. Original silhouette positioned on the summit above the
  // switchbacks in the orthophoto. Heights and details are illustrative.
  {
    const {x,z}=lightCies,h=height(x,z),site=area(x,z,-.17)
    site.put(0x99887a,0,h-1.85,0,21,5,17)
    site.put(0xf6f1e1,0,h+2.1,0,17,3.5,12)
    site.put(0xae7456,0,h+4,0,17.5,.45,12.6)
    for(let i=-6;i<=6;i+=3){
      for(const side of [-1,1])site.put(0x37464a,i,h+2.3,side*6.03,1.2,1.76,.13)
    }
    const tier=(r:number,y:number,height:number,c:number)=>{
      for(let i=0;i<4;i++)area(x,z,i*Math.PI/4).put(c,0,h+y,0,2*r,height,.83*r)
    }
    tier(2.1,7.34,6.4,0xf8f6ed)
    tier(2.74,10.6,.38,0x606869)
    tier(1.59,11.76,2.1,0x31434b)
    tier(1.82,12.9,.33,0x293537)
    tier(1.23,13.25,.41,0x293537)
    site.put(steel,0,h+14,0,.14,1.3,.14)
  }

  // Granite causeway between the two northern islands. The walking
  // surface, contact chain and prism bearing share the measured axis.
  {
    const {x,z,dx,dz,width}=causeway
    const site=area(x,z,Math.atan2(dx,dz))
    const span=Math.hypot(dx,dz)
    site.solid(0,span/2,width,span)
    site.put(0x625d53,0,.65,span/2,width,4.1,span)
    site.put(0xd6cbb2,0,2.79,span/2,width+.1,.2,span)
    for(const side of [-1,1]){
      site.put(0x434942,side*width*.5,.29,span/2,.15,.74,span)
      for(let i=0;i<60;i++){
        const t=(i+.5)*span/60
        site.put(pick([0x867e70,0xa89f8f,0xb3aa9b,0x978c7d]),side*2.32,2.72,t,.52,.62,span/60-.035)
        for(const row of [0,1]){
          const u=side*(2.6+row*.96+rnd()*.4)
          const v=t+.54*rnd()
          const p=site.at(u,v)
          const footing=height(p.x,p.z)
          if(!(footing>0&&footing<2.5))continue
          const r=1.25+rnd()*.94
          site.put(pick([0x746f62,0x8c857b,0x59534c]),u,footing+.38-row*.32,v,r,r,2.68,'rock')
        }
      }
    }
  }

  // Peirao de Carracido. The orthophoto defines the axis. The crown,
  // blocks, wet face, edge stones and mooring fittings are illustrative.
  {
    const {x,z,dx,dz,width}=carracido
    const pier=area(x,z,Math.atan2(dx,dz))
    const span=Math.hypot(dx,dz),half=width/2
    pier.quay(0,span/2,width,span,2.26)
    for(const sign of [-1,1]){
      for(let course=0;course<4;course++){
        const y=.64+.465*course
        let u=0
        while(u<span){
          const length=Math.min(span-u,1.28+rnd()*1.18)
          if(length>.045){
            const c=course===0?pick([0x625e50,0x635f54,0x767266]):
              pick([0xa39c8a,0x928b7e,0x9d988c,0xb7b09e])
            pier.put(c,sign*half,y,u+length/2,.13+rnd()*.07,.445,length-.035)
          }
          u+=length
        }
      }
      for(let u=6;u<span;u+=9){
        pier.put(0x3b4240,sign*(half-.44),2.62,u,.28,.41,.36)
        pier.put(0x535953,sign*(half-.44),2.84,u,.39,.12,.48)
      }
    }
    // Narrow steel ladder and separate rungs at the seaward head.
    for(const sign of [-1,1])pier.put(steel,sign*.33,1.43,span+.19,.079,3.84,.11)
    for(let i=0;i<9;i++)pier.put(steel,0,.16+.29*i,span+.19,.7,.062,.08)
  }

  // Vegetation suggested by the dark bands on PNOA 4-3. Local placement,
  // size and species are scenic. Keep the district seed and contacts intact.
  const cangasHomes=skyline.filter(b=>b.x< -4820&&b.x> -5330&&b.z< -1330&&b.z> -2230)
  function foliageAt(x:number,z:number,w:number,h:number,angle:number,low=false){
    const y=height(x,z),r=w*.39
    if(!(y>(low?4:13)))return
    if([height(x-r,z),height(x+r,z),height(x,z-r),height(x,z+r)]
      .some(a=>!(a>3.4)||Math.abs(a-y)>h*.72))return
    if(cangasHomes.some(b=>(b.x-x)**2+(b.z-z)**2<(b.radius+r)**2))return
    const tone=noise(x/21,z/29)
    const tint=tone<.3?0xe5dec5:tone<.62?0xc7d3cd:0xe7ddc5
    if(!low)city.put(0x574a43,x,y+h*.19,z,.24,h*.78,.24)
    for(let side=0;side<2;side++){
      pose.position.set(x,y+h*(low ? .22 : .52),z)
      pose.rotation.set(0,angle+side*Math.PI/2,.14*Math.sin(x+z),'YXZ')
      pose.scale.set(w,h*(side?1.25:1.41),1)
      add('crown',tint)
    }
  }
  // Low growth in the narrow gap between the rear wall and the quay.
  for(let i=0;i<84;i++){
    const v=-69+49*((i*.618034)%1),u=-56+11*((i+.5)/84)
    const {x,z}=fish.at(u,v)
    foliageAt(x,z,2.7+1.6*Math.sin(i*3.82)**2,1.45+.9*Math.cos(i*4.11)**2,i*2.39996,true)
  }
  // Keep the lower road and the residential strip clear. Break the upper
  // canopy into groups with gaps, preserving the silhouette of the houses.
  for(let i=0;i<1140;i++){
    // Jitter the sequence in both axes to break the diagonal lines seen
    // through the binoculars. Keep the edges of the PNOA band fixed.
    const x=-5173+161*((i*.618034)%1)+14*(noise(i,817)-.5)
    const z=-2133+584*(i+.5)/1140+14*(noise(539,i)-.5)
    const grove=noise(x/61,z/55)
    const edge=Math.min(x+5180,-5005-x,z+2140,-1542-z)
    if(grove<.32||noise(x/13,z/15)<.25+.48*Math.max(0,1-edge/37))continue
    const h=5.2+7*grove+2*Math.sin(i)
    foliageAt(x,z,h*1.19,h,i*2.39996)
  }
  for(let i=0;i<90;i++){
    const x=-4976+93*((i*.618034)%1),z=-1470+86*(i+.5)/90
    if(noise(x/16,z/18)>.41)foliageAt(x,z,7.2,3.1+1.4*Math.cos(i),i*2.39996,true)
  }

  buildMonterreal(area,height)
  buildBaiona(area,pontoon)
  buildCanido(area)
  const gamelas=varadoiro(port,height)
  const pinta=createPinta()
  const dock=area(pintaPier.x,pintaPier.z,pintaPier.angle,true)
  dock.solid(0,0,6.6,22.8,pintaSections)
  pinta.position.set(pintaPier.x,0,pintaPier.z)
  pinta.rotation.y=pintaPier.angle
  port.add(pinta)

  const cargo=area(carrier.x,carrier.z,carrier.angle)
  for(let z=-75;z<=75;z+=15)skyline.push({...cargo.at(0,z),top:28.66,radius:15.6,color:z< -54?0xccd0cc:0xb7bebc})
  const buildIsles=registerSimon(area)

  const color=new T.Color()
  // Keep local matrices and collision envelopes immutable. Offset entire
  // batches together so a moored boat retains its mast and fittings.
  const floaters:T.InstancedMesh[]=[]
  const detail:{mesh:T.InstancedMesh,x:number,z:number,radius:number,range:number}[]=[]
  const kinds=Object.keys(batches) as Kind[]
  // Crowns face the eye in the shader, so their own turn is dropped.
  const root=new T.Vector3(),size=new T.Vector3(),still=new T.Quaternion()
  function upright(part:Instance){
    part.matrix.decompose(root,new T.Quaternion(),size)
    const w=Math.max(size.x,size.z)
    part.matrix.compose(root,still,size.set(w,size.y,w))
    return {x:root.x,z:root.z}
  }
  function upload(kind:Kind,limit=Infinity,districtName='Puerto',cells=0){
    // Don't send the marina and forest of the opposite shore to the GPU
    // when looking away from them. One batch per material and sector.
    const groups=new Map<string,Instance[]>()
    for(const part of batches[kind]){
      const m=part.matrix.elements
      const cell=kind==='fitting'||kind==='cleat'?180:kind==='balcony'?760:5000
      const sector=cells&&kind!=='cleat'?Math.floor(m[12]/cells)+','+Math.floor(m[14]/cells):districtName!=='Puerto'&&kind!=='cleat'?districtName:Math.floor((m[12]+2500)/cell)+','+Math.floor((m[14]+2700)/cell)
      const key=sector+(part.floating?'/float':'')
      if(!groups.has(key))groups.set(key,[])
      groups.get(key)!.push(part)
    }
    for(const list of groups.values()){
      const geometry=kind==='wall'?wallGeometry(list):kind==='house'||kind==='facade'||kind==='gallery'?
        frontageGeometry(list,kind):kind==='tree'||kind==='crown'?
        species(geometries[kind],list.map(upright),({x,z})=>Math.abs(Math.round(x+z))%2):geometries[kind]
      const mesh=new T.InstancedMesh(geometry,materials[kind],list.length)
      if(list[0].floating)floaters.push(mesh)
      mesh.name=districtName+' · '+kind
      list.forEach(({matrix,color:tint},i)=>{
        mesh.setMatrixAt(i,matrix)
        mesh.setColorAt(i,color.setHex(tint))
      })
      mesh.computeBoundingSphere()
      port.add(mesh)
      const {center,radius}=mesh.boundingSphere!
      const range=kind in pontoonRange?pontoonRange[kind as PontoonKind]:kind==='fitting'?150:(kind==='balcony'||kind==='car')?1160:kind==='rubble'?810:kind==='rock'?4200:kind==='tree'?8500:kind==='hull'?6600:Infinity
      detail.push({mesh,x:center.x,z:center.z,radius,range:Math.min(range,limit)})
    }
    batches[kind].length=0
  }
  for(const kind of kinds)upload(kind)
  // Bouzas straddles the x = −2500 grid line. Sharing the city batches
  // would stretch their culling spheres across the channel to Cangas.
  const updateLines=buildBouzas(area,height,port)
  for(const kind of kinds)upload(kind,4400,'Bouzas')
  const detailToralla=registerToralla(area)
  const spanFrom=portObstacles.length
  const detailLagares=registerLagares(area)
  // The deck is a span and the two piers stay solid. `clear` is read by the
  // rig contact: until it exists here, the deck stops the hull as well.
  for(const o of portObstacles.slice(spanFrom))if(o.radius>1)(o as Obstacle&{clear?:number}).clear=lagaresHeadroom
  for(const kind of kinds)upload(kind,8200,'Torre de Toralla')
  buildAlcabre(area,height)
  for(const kind of kinds)upload(kind,3100,'Alcabre')
  buildPanxon(area,height)
  // The monument and the belfry stand above the skyline from the whole bay.
  for(const kind of kinds)upload(kind,kind==='box'||kind==='hull'?6400:2600,'Panxón')
  // Rafts, quays and boats of the ría de Aldán, north of the Costa da Vela.
  buildAldan(area,height)
  for(const kind of kinds)upload(kind,kind==='box'||kind==='hull'?5600:2600,'Aldán')
  // Keep the new scenery off the initial Vigo frame, including binoculars.
  // No contacts or floating pieces are added by these inland batches.
  let fort:T.Mesh|undefined
  // The Parador and its walls have their own plans in monterreal.ts.
  for(const [x,z,r] of [[-10070,13130,150],[-10040,13300,150],[-9930,13180,110],[-9850,13230,110]])built.push({x,z,r})
  built.push(...samilPads,...panxonPads,...lagaresPads,...aldanPads)
  pass='survey'
  for(const zone of zones){
    zone.works?.(area,height)
    portObstacles.push(...zone.rocks??[])
    built.push(...zone.pads)
  }
  pass='whole'
  const pending=new Set(zones.filter(zone=>zone.works))
  const casario=homes(scene,height,sky,sheets.flatMap(s=>s.homes),built)
  let seafront:ReturnType<typeof paseo>|undefined
  let baionaBuilt=false,islesBuilt=false,samilBuilt=false,torallaBuilt=false,vaoBuilt=false,coruxoBuilt=false
  function update(x:number,z:number,magnified:boolean,level=0,hidden?:Hidden){
    if(!baionaBuilt&&Math.hypot(x+9850,z-12000)<10500){
      buildBaionaLand(area,height)
      fort=monterrealWalls(height)
      scene.add(fort)
      seafront=paseo()
      scene.add(seafront.root)
      for(const kind of kinds)upload(kind,2400)
      baionaBuilt=true
    }
    if(!islesBuilt&&Math.hypot(x-crossing.x,z-crossing.z)<10100){
      buildIsles(height)
      for(const kind of kinds)upload(kind,3120)
      islesBuilt=true
    }
    if(!samilBuilt&&Math.hypot(x+3900,z-3776)<3580){
      buildSamil(area,height)
      detailLagares(height)
      for(const kind of kinds)upload(kind,902,'Samil')
      samilBuilt=true
    }
    if(!torallaBuilt&&Math.hypot(x-tower.x,z-tower.z)<(magnified?6970:3180)){
      detailToralla(height)
      // The deck, houses and canopy frame the tower from Samil, even
      // with the naked eye. Delay panes, stonework and rails until closer.
      for(const kind of kinds){
        const profile=kind==='box'||kind==='wall'||kind==='house'||kind==='hip'||kind==='tree'
        upload(kind,profile?2040:1330,'Toralla')
      }
      torallaBuilt=true
    }
    if(!vaoBuilt&&Math.hypot(x+5312,z-5232)<(magnified?4350:1740)){
      buildVao(area,height)
      for(const kind of kinds)upload(kind,kind==='grass'?156:1180,'O Vao')
      vaoBuilt=true
    }
    // Wait for both hillside terrain tiles. Avoid revealing suspended
    // foundations on the coarser triangles when sailing away again.
    const inland=Math.max(Math.hypot(x+3584,z-3584),Math.hypot(x+3584,z-7680))<4470
    if(inland&&!coruxoBuilt){
      buildCoruxo(area,height)
      for(const kind of kinds)upload(kind,kind==='balcony'||kind==='pane'?1160:2900,'Coruxo')
      coruxoBuilt=true
    }
    for(const zone of pending)if(Math.hypot(x-zone.x,z-zone.z)<zone.reach*(magnified?2:1)){
      pass='draw'
      zone.works!(area,height)
      pass='whole'
      for(const kind of kinds)upload(kind,kind==='balcony'||kind==='pane'||kind==='car'?1160:4200,zone.name,1600)
      pending.delete(zone)
    }
    gamelas(x,z,magnified,inland)
    updateLines(x,z,magnified,level)
    finish.level.value=level
    ramps(x,z,magnified,level)
    pinta.visible=Math.hypot(pintaPier.x-x,pintaPier.z-z)<(magnified?5400:2200)
    pinta.position.y=level
    casario(x,z,magnified)
    seafront?.update(x,z,magnified)
    if(fort)fort.visible=Math.hypot(x+10100,z-13200)<(magnified?9000:4200)
    for(const mesh of floaters)mesh.position.y=level
    models(x,z,magnified,level)
    for(const p of detail){
      const r=p.radius+p.range*(magnified?3:1)
      const mesh=p.mesh
      mesh.visible=(p.x-x)**2+(p.z-z)**2<r*r&&(inland||!mesh.name.startsWith('Coruxo · '))
      if(mesh.visible&&hidden&&p.x+p.radius>x+2900){
        // Stable world-space instance matrices. Only floating batches
        // translate, and their actual offset is part of the test.
        if(!mesh.boundingBox)mesh.computeBoundingBox()
        if(hidden(mesh.boundingBox!,mesh.position.y))mesh.visible=false
      }
    }
  }
  return {skyline,update,rock}
}
