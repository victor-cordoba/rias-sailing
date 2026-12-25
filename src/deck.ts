import {dryTub,dryWell} from './dry-well.ts'
import {edgeStrip} from './soft-edge.ts'
import {cockpit,cockpitTub,sheetBag,traveller} from './j80-cockpit.ts'
import {coamings} from './j80-coaming.ts'
import {tillerHandle,pivot as rudder} from './j80-tiller.ts'
import {j80Rig,rigSide} from './j80-shrouds.ts'
import {lifebuoy} from './lifebuoy.ts'
import {guards} from './guards.ts'
import {kiteTackle,kiteWheels} from './kite-sheets.ts'
import {lines,cord,winch,drumPivot,sheetTurnsKey,type Reach} from './ropework.ts'
import {blockFeet} from './sheet-blocks.ts'
import {sheaves,turnOf} from './sheaves.ts'
import {drum} from './sheet-route.ts'
import {station} from './hull.ts'
import {cockpitSole} from './teak.ts'
import {joinery} from './deck-hardware.ts'
import * as T from 'three/webgpu'

type Point=[number,number,number]

// Only the four playable sailboats need rounded edges at arm's length.
// Traffic, coastline and the arcade share the lighter geometry.
export function deckBatch(parent:T.Group,metalness:number,roughness:number,arc=0){
  return batch(parent,metalness,roughness,arc,true)
}

// Bake all fixed fittings within each moving group once.
export function batch(parent:T.Group,metalness:number,roughness:number,arc=0,close=false){
  const positions:number[]=[],normals:number[]=[],colors:number[]=[],indices:number[]=[]
  const pose=new T.Object3D(),v=new T.Vector3(),normal=new T.Matrix3()
  const up=new T.Vector3(0,1,0),tint=new T.Color()
  const nonSlip:number[]=[],planks:[number,number,number][]=[]
  const tread:number[]=[],panes:[number,number][]=[]
  const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,12)
  const spar=close?new T.CylinderGeometry(1,1,1,24):undefined
  const round=new T.CylinderGeometry(1,1,1,32)
  const fittings=new Map<string,T.LatheGeometry>()
  // A real turned shoulder catches a moving highlight at grazing views.
  // Keep the extra profile on the winch drums, sheaves and steel rings.
  function shoulder(r:number,length:number){
    const key=r+'-'+length.toFixed(6)
    const cached=fittings.get(key)
    if(cached)return cached
    const h=length/2,b=Math.min(.0025,.075*r,.23*length)
    const profile=[[0,-h],[r-1.3*b,-h],[r-b,-h],[r-.293*b,-h+.293*b],[r,-h+b],
      [r,h-b],[r-.293*b,h-.293*b],[r-b,h],[r-1.3*b,h],[0,h]]
    // Fine fittings can use a coarser ring while keeping the turned edge.
    const count=arc?Math.min(32,Math.max(16,4*Math.ceil(Math.PI*r/(2*arc)))):32
    const part=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),count)
    fittings.set(key,part)
    return part
  }
  const wire=new T.CylinderGeometry(1,1,1,6,1,true)
  let head:T.CylinderGeometry|undefined
  function add(shape:T.BufferGeometry,color:number){
    pose.updateMatrix()
    normal.getNormalMatrix(pose.matrix)
    tint.setHex(color)
    const offset=positions.length/3, {position:p,normal:n}=shape.attributes
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(pose.matrix)
      positions.push(v.x,v.y,v.z)
      v.fromBufferAttribute(n,i).applyNormalMatrix(normal)
      normals.push(v.x,v.y,v.z)
      colors.push(tint.r,tint.g,tint.b)
    }
    const index=shape.index!
    for(let i=0;i<index.count;i++)indices.push(offset+index.getX(i))
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,color:number,finish?:'grip'|'plank'){
    // Leave the fine slot of a screw and the registered board UVs intact.
    if(close&&!finish&&Math.min(w,h,d)>=.008&&Math.max(w,h,d)>.048){
      edgeStrip(positions,normals,indices,x,y,z,w,h,d)
      tint.setHex(color)
      for(let i=0;i<24;i++)colors.push(tint.r,tint.g,tint.b)
      return
    }
    if(finish==='grip')nonSlip.push(positions.length/3)
    if(finish==='plank')planks.push([positions.length/3,w/2,d/2])
    pose.position.set(x,y,z)
    pose.scale.set(w,h,d)
    pose.quaternion.identity()
    add(cube,color)
  }
  function rod(a:Point,b:Point,r:number,color:number){
    const start=new T.Vector3(...a),end=new T.Vector3(...b)
    pose.position.lerpVectors(start,end,.5)
    const dir=end.sub(start)
    const length=dir.length()
    pose.scale.set(r,length,r)
    pose.quaternion.setFromUnitVectors(up,dir.normalize())
    if(metalness>=.24&&r>=.025&&r<=.135&&length<.29&&length>.002){
      pose.scale.setScalar(1)
      add(shoulder(r,length),color)
    }else add(r<.009?wire:r>=.024&&r<=.135&&length<.29?round:spar&&r>=.023&&length>=.29?spar:tube,color)
  }
  function disc(x:number,y:number,z:number,r:number,h:number,color:number){
    rod([x,y,z],[x,y+h,z],r,color)
  }
  // Slotted button heads are capped, unlike the open-ended wire stock.
  function screw(x:number,y:number,z:number,r=.006){
    pose.position.set(x,y+r*.12,z)
    pose.scale.set(r,r*.35,r)
    pose.quaternion.identity()
    add(head??=new T.CylinderGeometry(.77,1,1,8),0xcbd4d4)
    box(x,y+r*.30,z,r*.23,r*.06,r*1.13,0x354047)
  }
  // Rounded moulding measured from its mounting face. Analytic normals
  // keep the long straight runs flat and the radiused edges continuous.
  // Bake the contact falloff into the skirt, leaving the top at full value.
  function panel(x:number,y:number,z:number,w:number,h:number,d:number,r:number,color:number,
    face:'top'|'grip'|'port'|'starboard'|'aft'='top',glazed=false){
    const orient=(u:number,v:number,s:number):Point=>face==='aft'?[u,-s,v]:
      face==='port'?[-v,u,s]:face==='starboard'?[v,-u,s]:[u,v,s]
    const steps=r>.025?4:2,n=4*(steps+1),bevel=Math.min(.024,.84*r,.44*h)
    const first=positions.length/3
    tint.setHex(color)
    function ring(level:number,inset:number,angle:number,shade:number){
      const start=positions.length/3
      for(let corner=0;corner<4;corner++)for(let j=0;j<=steps;j++){
        const a=(corner+j/steps)*Math.PI/2,dx=Math.cos(a),dz=Math.sin(a)
        const px=(corner===0||corner===3?1:-1)*(w/2-r)
        const pz=(corner<2?1:-1)*(d/2-r)
        const [u,v,s]=orient(px+dx*(r-inset),level,pz+dz*(r-inset))
        if(face==='grip'&&level===h)tread.push(positions.length/3)
        positions.push(x+u,y+v,z+s)
        normals.push(...orient(dx*Math.cos(angle),Math.sin(angle),dz*Math.cos(angle)))
        colors.push(tint.r*shade,tint.g*shade,tint.b*shade)
      }
      if(start!==first)for(let i=0;i<n;i++){
        const a=start+i,b=start+(i+1)%n
        indices.push(a-n,a,b-n,b-n,a,b)
      }
    }
    ring(0,0,0,.47)
    if(h>.05)ring(.026,0,0,.89)
    ring(h-bevel,0,0,.96)
    ring(h-.293*bevel,.293*bevel,Math.PI/4,1)
    ring(h,bevel,Math.PI/2,1)
    if(glazed)panes.push([first,positions.length/3])
    const cap=positions.length/3-n
    for(let i=1;i<n-1;i++)indices.push(cap,cap+i+1,cap+i)
  }
  // Join cross-sections, closed unless they are said to be open. The two end
  // rings taper into their fittings.
  let laminate:{start:number,end:number,height:(d:number)=>number}|undefined
  function loft(rings:Point[][],color:number,centre?:(d:number)=>number,open=false,glazed=false,grip=false){
    const start=positions.length/3
    const shape=new T.BufferGeometry(),faces:number[]=[]
    const n=rings[0].length
    shape.setAttribute('position',new T.Float32BufferAttribute(rings.flat(2),3))
    for(let i=0;i<rings.length-1;i++)for(let j=0;j<(open?n-1:n);j++){
      const a=i*n+j,b=i*n+(j+1)%n
      faces.push(a,a+n,b,b,a+n,b+n)
    }
    shape.setIndex(faces)
    shape.computeVertexNormals()
    pose.position.set(0,0,0)
    pose.quaternion.identity()
    pose.scale.set(1,1,1)
    add(shape,color)
    if(glazed)panes.push([start,positions.length/3])
    if(grip)for(let i=start;i<positions.length/3;i++)tread.push(i)
    if(centre)laminate={start,end:positions.length/3,height:centre}
    shape.dispose()
  }
  // Any other closed shape, centred and stretched to size.
  function solid(shape:T.BufferGeometry,x:number,y:number,z:number,w:number,h:number,d:number,color:number){
    pose.position.set(x,y,z)
    pose.quaternion.identity()
    pose.scale.set(w,h,d)
    add(shape,color)
    shape.dispose()
  }
  function finish(name=''){
    const geometry=new T.BufferGeometry()
    for(const [key,data] of [['position',positions],['normal',normals],['color',colors]] as const){
      geometry.setAttribute(key,new T.Float32BufferAttribute(data,3))
    }
    if(laminate){
      // X is the distance to the centreline of the blank in metres.
      // Y excludes the stock, bolts, foil and grip from the varnish.
      const data=new Float32Array(positions.length/3*2)
      for(let i=laminate.start;i<laminate.end;i++){
        data[2*i]=positions[3*i+1]-laminate.height(-positions[3*i+2])
        data[2*i+1]=1
      }
      geometry.setAttribute('laminate',new T.BufferAttribute(data,2))
    }
    if(nonSlip.length||tread.length){
      const grip=new Float32Array(positions.length/3)
      for(const i of tread)grip[i]=1
      for(const first of nonSlip){
        for(let i=0;i<cube.attributes.position.count;i++)if(cube.attributes.normal.getY(i)>.9)grip[first+i]=1
      }
      geometry.setAttribute('deckGrip',new T.BufferAttribute(grip,1))
    }
    if(panes.length){
      const acrylic=new Float32Array(positions.length/3)
      for(const [first,end] of panes)acrylic.fill(1,first,end)
      geometry.setAttribute('acrylic',new T.BufferAttribute(acrylic,1))
    }
    if(planks.length){
      // Coordinates in metres relative to the centre of each board.
      // The zeroed half-extents keep steel, caulk and gelcoat untouched.
      const data=new Float32Array(positions.length/3*4)
      const {position:p,normal:n}=cube.attributes
      for(const [first,halfX,halfZ] of planks){
        for(let i=0;i<p.count;i++)if(n.getY(i)>.9){
          data.set([2*p.getX(i)*halfX,2*p.getZ(i)*halfZ,halfX,halfZ],(first+i)*4)
        }
      }
      geometry.setAttribute('plank',new T.BufferAttribute(data,4))
    }
    geometry.setIndex(indices)
    const material=new T.MeshStandardMaterial({vertexColors:true,metalness,roughness})
    material.name=name
    const mesh=new T.Mesh(geometry,material)
    parent.add(mesh)
    cube.dispose()
    tube.dispose()
    spar?.dispose()
    round.dispose()
    for(const part of fittings.values())part.dispose()
    fittings.clear()
    wire.dispose()
    head?.dispose()
    return mesh
  }
  return {box,solid,rod,disc,loft,panel,screw,finish}
}

// Original 8 m dayboat study, dimensions in local metres. Forward is -Z.
// The existing deck ends at Y=.66, cockpit floor at .407 and boom at 1.66.
export function buildDeck(boat:T.Group,tiller:T.Group,boom:T.Group){
  const deck=deckBatch(boat,.02,.37), metal=deckBatch(boat,.46,.28,.013), helm=deckBatch(tiller,.12,.43)
  const ivory=0xf1f0eb
  const inox=0xc1cdd1, alloy=0x63727c, rubber=0x263237
  cockpitTub(deck,metal)
  cockpitSole(boat,tiller)
  const running=lines(boat),tails=lines(boat),turns:Record<string,Reach>={}
  // The stock, foil and forward-facing tiller share one vertical pivot.
  // The blade trails the stock, so tiller and trailing edge move oppositely.
  // Two gudgeons on the transom carry the pintle of the hung rudder.
  for(const y of [.2,.62]){
    metal.box(0,y,4.012,.11,.034,.03,inox)
    for(const x of [-.036,.036])metal.box(x,y,rudder[2]-.012,.012,.03,.07,inox)
  }
  helm.disc(0,-.72,0,.012,.76,inox)
  helm.disc(0,-.075,0,.058,.123,inox)
  helm.disc(0,.048,0,.042,.016,alloy)
  helm.disc(0,.064,0,.024,.006,inox)
  // Original tapered rudder, with a rounded nose and a thin trailing edge.
  const sections=[
    [.8,.15,.027,-.022],[.5,.2,.029,-.022],[.02,.3,.032,-.022],[-.12,.36,.034,-.04],
    [-.23,.39,.034,-.077],[-.36,.46,.037,-.086],
    [-1.22,.34,.027,.024],[-1.30,.29,.025,.044],
    [-1.34,.20,.017,.086],[-1.36,.002,.001,.18]
  ]
  helm.loft(sections.map(([level,chord,thick,lead])=>
    Array.from({length:20},(_,i):Point=>{
      const a=i*Math.PI/10,f=(1-Math.cos(a))*.5
      return [-thick*Math.sin(a)*(1.32-.92*f),level-tiller.position.y,lead+chord*f]
    })),0x243f52)

  tillerHandle(helm)

  joinery(deck,metal)
  boat.add(coamings())
  metal.disc(0,1.036,-.65,.127,.042,alloy)
  metal.disc(0,1.078,-.65,.088,.074,inox)

  // Hard black anodising is duller than steel and does not mirror the sky.
  const anodised=deckBatch(boat,.3,.5,.013)
  for(const side of [-1,1]){
    // Winches, vueltas de cabo y drizas reenviadas a la bañera.
    const x=side*.779, rope=side<0?0xb64a38:0x23608b
    const wz=drum(false,side)[2]
    deck.disc(x,.765,wz,.112,.035,ivory)
    // Black anodised drums, as fitted to the class boats.
    anodised.disc(x,.8,wz,.094,.019,0x1c2023)
    anodised.disc(x,.819,wz,.072,.01,0x2a2f33)
    anodised.disc(x,.829,wz,.067,.116,0x1c2023)
    blockFeet(metal,false,side)
    const crown=deckBatch(drumPivot(boat,drum(false,side),side),.3,.5,.013)
    turns[sheetTurnsKey(side)]=winch(anodised,tails,drum(false,side),.067,[],rope,3,true,crown)
    crown.finish('Corona de winche J/80')
    const halyard=side<0?0xd1ac58:0x729585
    const top=rigSide(j80Rig.halyard,side),lead=rigSide(j80Rig.lead,side)
    metal.rod([side*.04,top[1],-.69],top,.012,inox)
    // A fork at the mast foot supports the axle on both sides of the
    // halyard. Keep the turning point on the rope, outside the wheel.
    const cx=lead[0]+side*.036,cy=lead[1],cz=lead[2]
    metal.panel(cx,1.036,cz,.034,.049,.079,.012,alloy)
    deck.rod([cx,cy,cz-.009],[cx,cy,cz+.009],.027,rubber)
    metal.rod([cx,cy,cz-.036],[cx,cy,cz+.036],.008,inox)
    for(const sign of [-1,1]){
      const p=cz+sign*.026
      metal.rod([cx,1.083,p],[cx,cy,p],.008,alloy)
      metal.rod([cx,cy,cz+sign*.009],[cx,cy,cz+sign*.0108],.033,inox)
    }
    running.run([top,lead,
      [side*.113,1.121,lead[2]],[side*.141,1.109,lead[2]+.007],[side*.44,1.067,-.48],
      [side*.44,1.067,.1],[side*.44,1.063,.14],[side*.441,1.031,.17],
      [side*.45,.979,.175],[side*.465,.935,.172],[side*.48,.905,.155]],halyard)
    sheetBag(deck,metal,side)
    for(let i=0;i<3;i++){
      const x=side*(.52+.013*i)
      const bight:Point[]=[]
      for(let j=0;j<=16;j++){
        const t=j*Math.PI/16
        bight.push([x+side*(.032-.041*Math.cos(t)),.939+(.078-.009*i)*Math.sin(t),
          .162+.014*i-.009*Math.cos(2*t+i)])
      }
      running.run(bight,halyard)
    }
    // The cheek plates straddle the halyard, with the sheave inside
    // the turn and 7 mm to the centre of the rope on both tangents.
    const pivot=side*.4065
    for(const y of [1.036,1.083])metal.panel(side*.419,y,-.47,.085,.014,.09,.019,alloy)
    metal.disc(pivot,1.05,-.46325,.0265,.033,rubber)
    metal.screw(pivot,1.097,-.46325,.009)

    // Cruceta barrida, obenquillo y cadenotes. El cable principal flexa.
    const tip=rigSide(j80Rig.tip,side),inner=rigSide(j80Rig.inner,side)
    const foot=rigSide(j80Rig.foot,side)
    metal.rod(j80Rig.root,tip,j80Rig.spreader,alloy)
    metal.rod(inner,tip,.0055,inox)
    metal.panel(inner[0],.653,inner[2],.063,.06,.145,.021,alloy)
    metal.panel(foot[0],foot[1],foot[2],.081,.032,.157,.022,inox)
    metal.disc(foot[0],foot[1]+.032,foot[2],.029,.058,alloy)
    for(const d of [-.056,.056]){
      metal.screw(foot[0],foot[1]+.032,foot[2]+d,.009)
      metal.screw(inner[0],.713,inner[2]+d)
    }

    // Moulded toe rail tracks all the stations including the raked stem.
    // One continuous sweep replaces the overlapping end caps at each joint.
    metal.loft(Array.from({length:67},(_,i)=>{
      const z=-4+Math.max(0,Math.min(i-1,64))*.125,{beam,sheer}=station(z)
      const r=i===0||i===66?.0001:.016
      return Array.from({length:10},(_,j):Point=>{
        const t=j*Math.PI/5
        return [side*beam*.974+r*Math.sin(t),sheer+.011+r*Math.cos(t),z]
      })
    }),alloy)
    guards(metal,side,false)
    for(const z of [-3.13,3.49]){
      const {beam,sheer}=station(z),x=side*(beam-.17)
      metal.box(x,sheer+.016,z,.10,.032,.255,alloy)
      for(const d of [-.055,.055])metal.disc(x,sheer+.03,z+d,.022,.055,inox)
      metal.rod([x,sheer+.088,z-.145],[x,sheer+.088,z+.145],.018,inox)
    }
    metal.box(side*.7,.49,4.006,.183,.13,.034,alloy)
    deck.box(side*.7,.491,4.024,.141,.088,.014,rubber)
    // Fairleads at the rear corners and the low backstay chainplate.
    // The bridle spreads to the quarters and leaves the tiller its swing.
    metal.disc(side*.75,.702,3.9,.048,.04,inox)
    metal.rod([side*.75,.74,3.9],[0,1.12,3.57],.008,inox)
  }
  lifebuoy(deck,metal,false)
  metal.rod([-.888,.711,3.985],[.888,.711,3.985],.017,alloy)
  // Fixed centre car, cam cleat and the tail of the mainsheet.
  const sheet=0xe8ad4a,tz=traveller.z,ty=traveller.drop
  metal.box(0,.77+ty,tz,1.16,.047,.056,alloy)
  metal.box(0,.799+ty,tz,1.16,.011,.062,inox)
  for(const x of [-.553,.553])deck.box(x,.782+ty,tz,.05,.08,.087,rubber)
  metal.box(0,.817+ty,tz,.125,.027,.083,rubber)
  metal.disc(0,.83+ty,tz,.032,.025,inox)
  metal.box(.26,.769+ty,tz+.06,.15,.053,.115,alloy)
  for(const z of [tz+.028,tz+.092]){
    metal.disc(.259,.796+ty,z,.026,.032,rubber)
    metal.disc(.259,.828+ty,z,.014,.006,inox)
  }
  const tail:Point[]=[[.202,.811+ty,tz+.06],[.34,.811+ty,tz+.06],[.405,.49,tz+.115],[.43,.44,tz+.15],[.439,.422,tz+.176]]
  for(let i=0;i<=90;i++){
    const a=i*Math.PI/15
    tail.push([.342+.103*Math.cos(a),cockpit.sole+.008+i*.00045,tz+.176+.13*Math.sin(a)])
  }
  running.run(tail,sheet)
  kiteTackle(deck,metal,running)
  kiteWheels.build(boat)
  running.finish()
  Object.assign(tails.finish('Chicotes de las escotas').userData,turns)

  // Two swivelling blocks, one on the boom and one on the traveller.
  const upper=new T.Group(),lower=new T.Group()
  boat.add(upper,lower)
  lower.position.set(0,.855+ty,tz)
  const collar=deckBatch(boom,.42,.27)
  const boomZ=tz-boom.position.z
  collar.rod([0,0,boomZ-.04],[0,0,boomZ+.04],.069,inox)
  collar.disc(0,-.097,boomZ,.023,.034,alloy)
  collar.finish()
  for(const [group,sign] of [[lower,1],[upper,-1]] as const){
    const block=deckBatch(group,.22,.38)
    const y=.095*sign
    block.rod([0,0,0],[0,y,0],.014,inox)
    // Each line turns around a grooved wheel, not through its axle.
    function wheel(x:number){
      // The wheel itself is drawn by `sheaves`, so that it can turn. Open
      // cheeks leave its face in view: a hub cap and one strap per side.
      block.rod([x-.016,y,0],[x+.016,y,0],.009,inox)
      for(const side of [-1,1]){
        const edge=x+.012*side
        block.rod([edge,y,0],[edge,.045*sign,0],.008,alloy)
        block.rod([edge-.002,y,0],[edge+.002,y,0],.017,alloy)
      }
      const rim=(i:number):Point=>[x,y-.038*sign*Math.sin(i*Math.PI/12),.038*Math.cos(i*Math.PI/12)]
      for(let i=0;i<12;i++)block.rod(rim(i),rim(i+1),.006,sheet)
    }
    if(group===upper){
      wheel(-.026);wheel(.026)
      block.rod([-.038,-.045,0],[.038,-.045,0],.008,inox)
    }else{
      wheel(0)
      block.rod([0,.058,0],[-.026,y,-.038],.012,inox)
      block.rod([0,.058,0],[.064,y,.038],.009,inox)
      block.rod([.064,y,.02],[.064,y,.056],.009,inox)
      const exit=(i:number):Point=>[.064-.038*Math.cos(i*Math.PI/12),y-.038*Math.sin(i*Math.PI/12),.038]
      for(let i=0;i<6;i++)block.rod(exit(i),exit(i+1),.006,sheet)
    }
    block.finish()
  }
  anodised.finish('Winches J/80')
  const fixed=[deck.finish(),metal.finish('Inox J/80')]
  dryWell(boat,fixed,{door:cockpit.door,sill:cockpit.sill,top:.965,face:.09,roof:-.12})
  dryTub(boat,Array.from({length:13},(_,i)=>{
    const z=cockpit.front+.03+(cockpit.aft-cockpit.front-.06)*i/12
    return [z,.63,station(z).sheer-.004] as const
  }))
  helm.finish()

  // Four falls and the lead to the cleat share a single dynamic draw.
  const divisions=8
  const rope=new T.InstancedMesh(new T.CylinderGeometry(.006,.006,1,7,1,true),
    cord(sheet,2),4*divisions+1)
  rope.instanceMatrix.setUsage(T.DynamicDrawUsage)
  rope.frustumCulled=false
  boat.add(rope)
  const axis=new T.Vector3(0,1,0),direction=new T.Vector3(),pose=new T.Object3D()
  const start=new T.Vector3(),end=new T.Vector3(),p=new T.Vector3(),q=new T.Vector3()
  const runs=[[-.026,-.026,-.038],[0,-.026,.038],[0,.026,-.038],[.026,.026,.038]]
  // The rope runs over the two wheels of the boom, the wheel of the car
  // and the turning wheel towards the cleat, in that order from the becket.
  const wheels=sheaves(boat,4,'Roldanas de la mayor J/80'),hub=new T.Vector3(),pin=new T.Vector3()
  const order:[T.Group,number,number,number][]=[[upper,-.026,-.095,0],[lower,0,.095,0],[upper,.026,-.095,0],[lower,.064,.095,.038]]
  const braid=rope.material as T.MeshStandardMaterial
  function segment(i:number,flip=false){
    pose.position.lerpVectors(p,q,.5)
    if(flip)direction.subVectors(p,q)
    else direction.subVectors(q,p)
    pose.scale.set(1,direction.length()+.001,1)
    pose.quaternion.setFromUnitVectors(axis,direction.normalize())
    pose.updateMatrix()
    rope.setMatrixAt(i,pose.matrix)
  }
  return (load:number)=>{
    // Work in hull coordinates. Heel and pitch are applied once by the parent.
    upper.position.set(0,-.097,boomZ).applyQuaternion(boom.quaternion).add(boom.position)
    direction.subVectors(upper.position,lower.position).normalize()
    lower.quaternion.setFromUnitVectors(axis,direction)
    upper.quaternion.copy(lower.quaternion)
    const vertical=direction.y
    const slack=.11*Math.max(0,1-5*load)**2
    let index=0
    for(const [a,b,z] of runs){
      start.set(a,.095,z).applyQuaternion(lower.quaternion).add(lower.position)
      end.set(b,-.095,z).applyQuaternion(upper.quaternion).add(upper.position)
      p.copy(start)
      for(let i=1;i<=divisions;i++){
        const t=i/divisions
        q.lerpVectors(start,end,t)
        const sag=slack*4*t*(1-t)
        q.y-=sag
        q.z+=Math.sign(z)*vertical**4*sag*.35
        // Falls going down are laid the other way round, so that one
        // texture offset makes the rope run up one fall and down the next.
        segment(index++,z>0)
        p.copy(q)
      }
    }
    p.set(.064,.057,.038).applyQuaternion(lower.quaternion).add(lower.position)
    q.set(.202,.811+ty,tz+.06)
    segment(index)
    // Easing the boom pays out one length of the gap per fall. Each wheel
    // turns by the rope that has passed over it, with no stored state.
    const gap=upper.position.distanceTo(lower.position)
    for(let i=0;i<4;i++){
      const [group,x,y,z]=order[i]
      hub.set(x,y,z).applyQuaternion(group.quaternion).add(group.position)
      pin.set(i===3?0:1,0,i===3?1:0).applyQuaternion(group.quaternion)
      wheels.set(i,hub,pin,.032,(i%2?-1:1)*turnOf((i+1)*gap,.032),.018)
    }
    const run=(2*gap/.075)%1
    braid.map!.offset.y=run
    braid.bumpMap!.offset.y=run
    rope.instanceMatrix.needsUpdate=true
  }
}
