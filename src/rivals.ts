import {moonlit} from './daylight.ts'
import {winchZ} from './sheet-route.ts'
import {j80Rig,j80Boom,supportJ80,rigSide} from './j80-shrouds.ts'
import * as T from 'three/webgpu'
import {makeWake} from './wake.ts'
import {raceCrew} from './race-crew.ts'
import {shapeCloth} from './cloth-shape.ts'
import {batch} from './deck.ts'
import {hullGeometry,station} from './hull.ts'
import {cuts,headsailAngle} from './player-boat.ts'
import {apparent,loadRatio,rad} from './sim.ts'
import {kiteGrid,kiteShape,spritTip} from './kite.ts'
import {spritAxis} from './kite-trim.ts'
import {takeSea} from './seaway.ts'
import {countdown,markGate,pins,type Regatta,type Rival} from './regatta.ts'

// Build once, on first use. Share the player's cloth textures. All three
// crews have their own sheet tension, heading, heel and sail deformation.
function fittings(){
  const parent=new T.Group(),rig=batch(parent,.08,.46)
  const white=0xecece2,glass=0x183342,steel=0x8a9da6
  rig.box(0,.81,-.72,1.25,.30,1.63,white)
  rig.box(0,.996,-.72,1.32,.08,1.69,white)
  rig.box(0,.845,.106,.65,.25,.029,glass)
  rig.box(0,1.055,-.13,.69,.04,.52,glass)
  rig.box(0,.70,1.61,1.22,.08,2.46,0x93613b)
  rig.box(0,.69,-2.08,.54,.052,.61,glass)
  rig.rod([0,.65,-.65],[0,10,-.65],.065,steel)
  rig.rod([0,.85,-3.84],[0,8.2,-.65],.008,steel)
  rig.rod([0,.70,3.57],[0,9.9,-.65],.008,steel)
  rig.rod([0,.79,-3.6],[0,.79,-4.21],.055,glass)
  for(const side of [-1,1]){
    rig.box(side*.775,.706,1.29,.306,.093,2.4,white)
    rig.box(side*.629,.868,-.74,.015,.10,1.19,glass)
    rig.box(side*.96,.767,1.42,.10,.21,2.31,white)
    rig.disc(side*.779,.75,winchZ,.084,.18,steel)
    const tip=rigSide(j80Rig.tip,side)
    rig.rod(j80Rig.root,tip,j80Rig.spreader,steel)
    rig.rod(rigSide(j80Rig.foot,side),tip,j80Rig.wire,steel)
    rig.rod(tip,rigSide(j80Rig.head,side),j80Rig.wire,steel)
    let prev:[number,number,number]|undefined
    for(const z of [-3.42,-2.4,-1.05,.24,1.91,3.77]){
      const {beam,sheer}=station(z),x=side*(beam*.974-.063)
      const top:[number,number,number]=[x,sheer+.564,z]
      rig.rod([x,sheer,z],top,.011,steel)
      if(prev)rig.rod(prev,top,.005,steel)
      prev=top
    }
  }
  rig.finish()
  const item=parent.children[0] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
  item.material.dispose()
  return item.geometry
}

function panels(parent:T.Group,teams:Rival[],map:T.Texture|null,cut:number[]){
  const columns=13,rows=19,count=columns*rows,total=teams.length*count
  const geo=new T.BufferGeometry(),indices:number[]=[],uv:number[]=[],colours:number[]=[]
  const pos=new T.BufferAttribute(new Float32Array(total*3),3).setUsage(T.DynamicDrawUsage)
  teams.forEach((team,k)=>{
    const colour=new T.Color(team.color)
    for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
      const a=k*count+j*columns+i
      uv.push(i/(columns-1),1-j/(rows-1))
      if(j===3||j===4||j===rows-1)colours.push(colour.r,colour.g,colour.b)
      else colours.push(1,1,1)
      if(j===rows-1||i===columns-1)continue
      if(j)indices.push(a,a+columns,a+1)
      indices.push(a+columns,a+columns+1,a+1)
    }
  })
  geo.setIndex(indices)
  geo.setAttribute('position',pos)
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({map,vertexColors:true,side:T.DoubleSide,roughness:.86}))
  mesh.frustumCulled=false
  mesh.name=cut[4]?'Foques de regata':'Mayores de regata'
  parent.add(mesh)
  const p=new T.Vector3(),grid=new T.BufferAttribute(new Float32Array(count*3),3)
  return {
    move(k:number,frame:T.Matrix4,angle:number,load:number,t:number){
      shapeCloth(grid,cut[2],cut[3],cut[4]??0,angle,load,t,cut[5]??0,columns,rows)
      // Distant rigging stays instanced. Support each panel on the
      // undeformed wire before baking it into the shared race mesh.
      if(!cut[4])supportJ80(grid,angle,load,columns,rows,false)
      for(let i=0;i<count;i++){
        p.fromBufferAttribute(grid,i).applyMatrix4(frame)
        pos.setXYZ(k*count+i,p.x,p.y,p.z)
      }
    },
    finish(){pos.needsUpdate=true;geo.computeVertexNormals()}
  }
}

// One spinnaker per crew in a single mesh, in the colours of the team. It
// takes the shape of the player's sail, without its drawing or its sheets.
function kites(parent:T.Group,teams:Rival[]){
  const {columns,rows}=kiteGrid,count=columns*rows
  const geo=new T.BufferGeometry(),indices:number[]=[],colours:number[]=[]
  const pos=new T.BufferAttribute(new Float32Array(teams.length*count*3),3).setUsage(T.DynamicDrawUsage)
  teams.forEach((team,k)=>{
    const colour=new T.Color(team.color)
    for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
      const a=k*count+j*columns+i,v=j/(rows-1)
      // Coloured head and foot, and a white belly with one stripe.
      if(v<.3||v>.84||v>.52&&v<.6)colours.push(colour.r,colour.g,colour.b)
      else colours.push(.96,.96,.94)
      if(j<rows-1&&i<columns-1)indices.push(a,a+columns,a+1,a+columns,a+columns+1,a+1)
    }
  })
  geo.setIndex(indices)
  geo.setAttribute('position',pos)
  geo.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.6}))
  mesh.frustumCulled=false
  mesh.name='Spinnakers de regata'
  mesh.visible=false
  parent.add(mesh)
  const grid=new Float32Array(count*3),p=new T.Vector3(),flying=teams.map(()=>false)
  return {
    move(k:number,frame:T.Matrix4,s:Rival['s'],angle:number){
      // Below decks until the sprit is out, as on the player's boat.
      const up=s.kite.hoist>.2
      if(!up&&!flying[k])return
      flying[k]=up
      if(up)kiteShape(grid,s.kite,angle,s.time)
      else grid.fill(0)
      for(let i=0;i<count;i++){
        p.fromArray(grid,3*i).applyMatrix4(frame)
        pos.setXYZ(k*count+i,p.x,p.y,p.z)
      }
      pos.needsUpdate=true
    },
    finish(){
      mesh.visible=flying.some(Boolean)
      if(mesh.visible)geo.computeVertexNormals()
    }
  }
}

type Height=(x:number,z:number)=>number
export function raceView(scene:T.Scene,teams:Rival[],mainMap:T.Texture|null,jibMap:T.Texture|null,water?:T.PlaneGeometry){
  const root=new T.Group(),{main,jib}=cuts.j80
  root.name='Regata de Vigo'
  const display=new T.Group()
  scene.add(display)
  display.add(root)
  // Like the hull instances, crew vertices use the current sea-grid origin.
  // Only the trails in display have absolute coordinates.
  const sailors=raceCrew(root,teams)
  const trails=teams.map(()=>{
    const foam=new T.Group()
    foam.name='Estela de regata'
    display.add(foam)
    return {foam,update:water?makeWake(foam,water,true):undefined}
  })
  const major=panels(root,teams,mainMap,main),front=panels(root,teams,jibMap,jib)
  const axis=new T.Vector3(0,jib[2],jib[4]).normalize()
  const pose=new T.Object3D(),spar=new T.Object3D(),world=new T.Matrix4()
  function put(geo:T.BufferGeometry,name:string,vertexColors=true){
    const m=new T.InstancedMesh(geo,new T.MeshStandardMaterial({vertexColors,roughness:.42}),teams.length)
    m.frustumCulled=false
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.name=name
    root.add(m)
    return m
  }
  const hull=put(hullGeometry(24),'Cascos de regata'),rig=put(fittings(),'Jarcia de regata')
  const boom=put(new T.CylinderGeometry(j80Rig.boom,j80Rig.boom,3.55,8).rotateX(Math.PI/2).translate(0,0,1.775),'Botavaras de regata',false)
  teams.forEach((c,i)=>boom.setColorAt(i,new T.Color(c.color)))
  const sprit=put(new T.CylinderGeometry(.043,.043,2.1,10).rotateX(Math.PI/2),'Botalones de regata',false)
  sprit.material.color.setHex(0x1f323a)
  const flown=kites(root,teams)
  const buoys=markers(root)
  function draw(race:Regatta,cx:number,cz:number,height:Height,level=0){
    root.position.set(cx,0,cz)
    for(let i=0;i<race.rivals.length;i++){
      const {s,c}=race.rivals[i],h=s.heading*rad
      const x=s.x-cx,z=s.z-cz
      const ride=takeSea(race.rivals[i],s,(u,v)=>height(u-cx,v-cz))
      pose.position.set(x,ride.y,z)
      pose.rotation.set(ride.pitch,ride.yaw-h,ride.roll-s.heel*rad,'YXZ')
      pose.updateMatrix()
      const trail=trails[i]
      trail.foam.visible=x*x+z*z<160*160
      if(trail.foam.visible)trail.update?.(s,cx,cz,height,level,pose,race.rivals[i])
      hull.setMatrixAt(i,pose.matrix)
      rig.setMatrixAt(i,pose.matrix)
      sailors(i,pose.matrix,s,c.tiller)
      const mainAngle=j80Boom(s.boom),load=loadRatio(s,c),angle=headsailAngle(mainAngle,s.jibBack)
      spar.position.set(0,main[0],main[1])
      spar.rotation.set(0,mainAngle*rad,0)
      spar.updateMatrix()
      world.multiplyMatrices(pose.matrix,spar.matrix)
      boom.setMatrixAt(i,world)
      major.move(i,world,mainAngle,load,s.time)
      spar.position.set(0,jib[0],jib[1])
      spar.quaternion.setFromAxisAngle(axis,angle*rad)
      spar.updateMatrix()
      world.multiplyMatrices(pose.matrix,spar.matrix)
      front.move(i,world,angle,load,s.time)
      spar.position.set(spritAxis[0],spritAxis[1],spritTip(s.kite.hoist)+1.05)
      spar.rotation.set(0,0,0)
      spar.updateMatrix()
      world.multiplyMatrices(pose.matrix,spar.matrix)
      sprit.setMatrixAt(i,world)
      flown.move(i,pose.matrix,s,apparent(s,c).angle)
    }
    major.finish()
    front.finish()
    flown.finish()
    for(const m of [hull,rig,boom,sprit])m.instanceMatrix.needsUpdate=true
    buoys(cx,cz,height,race)
  }
  return {root:display,draw}
}

function markers(root:T.Group){
  const pose=new T.Object3D(),peaks=new T.Vector3()
  function pair(colour:number){
    const g=new T.Group(),b=batch(g,.06,.48)
    const rope=0x192b32,white=0xfff6d9
    b.disc(0,-.32,0,.66,.49,rope)
    b.disc(0,.16,0,.65,.98,colour)
    b.disc(0,.47,0,.657,.13,white)
    b.disc(0,.65,0,.657,.04,white)
    b.disc(0,1.14,0,.53,.16,colour)
    b.disc(0,1.3,0,.12,.10,rope)
    b.disc(0,1.39,0,.036,1.94,white)
    b.disc(0,3.3,0,.067,.10,rope)
    b.finish()
    const part=g.children[0] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
    const m=new T.InstancedMesh(part.geometry,part.material,2)
    m.frustumCulled=false
    m.name='Balizas de regata'
    root.add(m)
    return m
  }
  const line=pair(0xe54814),marks=pair(0xffbc07)
  // Pennants stream downwind. The broken timing line is a game overlay.
  const flags=new T.BufferGeometry(),triangles:number[]=[],tone:number[]=[]
  const pos=new T.BufferAttribute(new Float32Array(4*9*2*3),3).setUsage(T.DynamicDrawUsage)
  for(let i=0;i<4;i++)for(let j=0;j<9;j++){
    const a=18*i+2*j
    if(j)triangles.push(a-2,a-1,a,a-1,a+1,a)
    const c=new T.Color(i<2?0xec5223:0xffbd06)
    for(let v=0;v<2;v++)tone.push(c.r,c.g,c.b)
  }
  flags.setIndex(triangles)
  flags.setAttribute('position',pos)
  flags.setAttribute('color',new T.Float32BufferAttribute(tone,3))
  const pennants=new T.Mesh(flags,moonlit(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
  pennants.frustumCulled=false
  const guide=new T.InstancedMesh(new T.BoxGeometry(1,1,1),moonlit(new T.MeshBasicMaterial({
    transparent:true,opacity:.77,depthWrite:false,color:0x91fce4
  })),36)
  guide.name='Puerta activa'
  guide.frustumCulled=false
  root.add(pennants,guide)
  return (cx:number,cz:number,height:Height,race:Regatta)=>{
    const t=race.rivals[0].s.time,leg=race.player.leg
    pose.scale.set(1,1,1)
    for(let i=0;i<pins.length;i++){
      const x=pins[i].x-cx,z=pins[i].z-cz,y=height(x,z)
      pose.position.set(x,y,z)
      pose.rotation.set(.08*Math.sin(1.81*t+i),0,.069*Math.cos(2.5*t+i))
      pose.updateMatrix()
      const mesh=i<2?line:marks
      mesh.setMatrixAt(i%2,pose.matrix)
      for(let j=0;j<9;j++){
        const a=j/8,f=.18*a*Math.sin(t*6-6*a+2*i)
        for(let v=0;v<2;v++){
          const p=peaks.set(-.34*a+f,3.24-v*(.69-.63*a)-.3*a,1.48*a).applyMatrix4(pose.matrix)
          pos.setXYZ(18*i+2*j+v,p.x,p.y,p.z)
        }
      }
    }
    line.instanceMatrix.needsUpdate=marks.instanceMatrix.needsUpdate=pos.needsUpdate=true
    guide.visible=leg<4
    if(!guide.visible)return
    guide.material.color.setHex(t<countdown||race.player.recall?0xffbb46:0x78fcd8)
    const gate=leg===0||leg===3
    const a=markGate(leg,gate?-35:4),b=markGate(leg,gate?35:45)
    const dx=b.x-a.x,dz=b.z-a.z
    guide.count=gate?36:21
    pose.rotation.set(0,-Math.atan2(dz,dx),0)
    pose.scale.set(1.21,.095,.42)
    for(let i=0;i<guide.count;i++){
      const u=(i+.5)/guide.count,x=a.x+dx*u-cx,z=a.z+dz*u-cz
      pose.position.set(x,height(x,z)+.105,z)
      pose.updateMatrix()
      guide.setMatrixAt(i,pose.matrix)
    }
    guide.instanceMatrix.needsUpdate=true
  }
}
