import {moonlit,skyShare} from './daylight.ts'
import * as T from 'three/webgpu'
import {attribute,float,materialColor,mix,normalMap,normalWorldGeometry,positionWorld,smoothstep,texture,uv,vec3,vec4} from 'three/tsl'
import {bounce,graniteColour,mottle,shoreLevel} from './martino-land.ts'
import {darkBoulder,along,region,type MartinoField} from './martino-field.ts'
import {landPhoto} from './land-cover.ts'
import {noise} from './noise.ts'
import {house,ruins} from './martino-woods.ts'

function granite(){
  const m=new T.MeshStandardNodeMaterial({roughness:1})
  const {colour,damp}=graniteColour()
  m.colorNode=vec4(colour.mul(attribute('shade','float')).mul(materialColor.rgb),1)
  m.emissiveNode=colour.mul(attribute('shade','float')).mul(bounce).mul(skyShare)
  m.roughnessNode=damp.mul(-.42).add(float(.97))
  m.name='San Martiño · granito'
  return m
}

// Ten scanned pieces from scripts/costa/playa/escaneos.py: two outcrops
// seen from the front, four boulders, the outcrops again with few faces for
// the open cliffs, and two small boulders for rubble.
export const outcrops=2,distant=6,rubble=8
export function readRocks(buffer:ArrayBuffer){
  const head=new Uint32Array(buffer,0,1)[0],sizes=new Uint32Array(buffer,4,2*head)
  const start=4+8*head,view=new DataView(buffer)
  let at=start
  return Array.from({length:head},(_,k)=>{
    const n=sizes[2*k],m=sizes[2*k+1]
    const p=new Float32Array(3*n),q=new Float32Array(3*n),t=new Float32Array(2*n)
    for(let i=0;i<n;i++,at+=16){
      for(let j=0;j<3;j++){p[3*i+j]=view.getInt16(at+2*j,true)/16383.5;q[3*i+j]=view.getInt8(at+10+j)/127}
      for(let j=0;j<2;j++)t[2*i+j]=view.getUint16(at+6+2*j,true)/65535
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(p,3))
    g.setAttribute('normal',new T.BufferAttribute(q,3))
    g.setAttribute('uv',new T.BufferAttribute(t,2))
    g.setIndex(new T.BufferAttribute(new Uint16Array(buffer.slice(at,at+2*m)),1))
    at+=2*m;at+=(4-(at-start)%4)%4
    return g
  })
}

let skin:{map:T.Texture,relief:T.Texture}|undefined
export function rockSkin(){
  if(!skin){
    skin={map:landPhoto('martino-roca'),relief:landPhoto('martino-roca-relieve',false)}
    skin.map.colorSpace=T.SRGBColorSpace
    skin.map.anisotropy=skin.relief.anisotropy=8
  }
  return skin
}

// The scan brings its own cracks and grain. The beach adds the lichen of the
// dry shoulders, the dark belt of the tide and its green foot.
export function scannedStone(){
  const m=new T.MeshStandardNodeMaterial({roughness:1})
  const {map,relief}=rockSkin(),p=positionWorld,skin=texture(map,uv()).rgb,bump=texture(relief,uv())
  const slope=bump.xy.mul(2).sub(1)
  m.normalNode=normalMap(vec3(slope,slope.dot(slope).oneMinus().max(.04).sqrt()).mul(.5).add(.5))
  const high=p.y.sub(shoreLevel)
  const stain=mottle(p.xz.add(p.y.mul(.7))),spot=mottle(p.xz.add(p.y.mul(.5)).mul(4.1))
  const grain=skin.dot(vec3(.33))
  const up=normalWorldGeometry.y
  const lichen=smoothstep(.62,.92,stain.add(spot.mul(.34))).mul(smoothstep(1.8,3.2,high)).mul(smoothstep(.1,.6,up))
  const pale=smoothstep(.35,.75,spot.oneMinus().mul(stain)).mul(smoothstep(1.2,2.4,high)).mul(smoothstep(.2,.8,up))
  const dry=mix(mix(skin.mul(vec3(1,.93,.83)),grain.mul(vec3(1.35,1.27,1.12)),pale.mul(.55)),grain.mul(vec3(2.1,1.02,.36)),lichen.mul(.6))
  const damp=smoothstep(.3,1.5,high.add(stain.mul(.7)).sub(.25)).oneMinus()
  const moss=smoothstep(-.1,.7,high.add(spot.mul(.3))).oneMinus()
  const cavity=bump.b.mul(.85).add(.15)
  const colour=mix(dry.mul(mix(vec3(1),vec3(.40,.37,.33),damp)),grain.mul(vec3(.42,.43,.15)),moss.mul(.7)).mul(cavity).mul(materialColor.rgb)
  m.colorNode=vec4(colour,1)
  m.emissiveNode=colour.mul(bounce).mul(skyShare)
  m.roughnessNode=damp.mul(-.4).add(float(.95))
  m.name='San Martiño · roca escaneada'
  return m
}

// Height at which the given share of an outcrop stays below the slope.
const v=new T.Vector3(),turn=new T.Euler(0,0,0,'YXZ')
export function seat(g:T.BufferGeometry,x:number,z:number,r:number,yaw:number,tilt:number,roll:number,ground:(x:number,z:number)=>number,share:number){
  turn.set(tilt,yaw,roll)
  const p=g.attributes.position,gaps:number[]=[]
  for(let i=0;i<p.count;i+=9){
    v.fromBufferAttribute(p as T.BufferAttribute,i).multiplyScalar(r).applyEuler(turn)
    gaps.push(ground(x+v.x,z+v.z)-v.y)
  }
  gaps.sort((a,b)=>a-b)
  return gaps[Math.floor(gaps.length*share)]
}

// One download and one material for every coast that uses the scans.
let library:Promise<{pieces:T.BufferGeometry[],stone:T.Material}>|undefined
export function scannedRocks(){
  library??=fetch('./geodata/martino-rocas.bin').then(async r=>{
    if(!r.ok)throw Error('HTTP '+r.status)
    return {pieces:readRocks(await r.arrayBuffer()),stone:scannedStone()}
  })
  return library
}

export type Stone={x:number,y:number,z:number,r:number,yaw:number,tilt:number,roll:number,kind:number,tone:number,
  /** Linear colour of its coast, where the grey of the scans does not fit. */
  tint?:[number,number,number]}
export const jetty={x:-14419,z:4800,angle:.36,length:11}
export function martinoRocks(f:MartinoField,pieces:T.BufferGeometry[]){
  let seed=4711
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
  const list:Stone[]=[]
  const ground=(x:number,z:number)=>f.surface(x,z,f.ground(x,z))
  const heights=pieces.map(g=>{g.computeBoundingBox();return g.boundingBox!.max.y})
  function put(x:number,z:number,r:number,kind:number,sink:number){
    list.push({x,y:ground(x,z)+r*heights[kind]*(1-2*sink),z,r,yaw:random()*6.28,
      tilt:(random()-.5)*.5,roll:(random()-.5)*.5,kind,tone:.72+.42*random()})
  }
  // An outcrop faces the water and rides on the slope behind it: half of its
  // relief stays out, the rest and all of its border go underground.
  function face(x:number,z:number,r:number,kind:number){
    const gx=f.offshore(x+4,z)-f.offshore(x-4,z),gz=f.offshore(x,z+4)-f.offshore(x,z-4)
    const yaw=Math.atan2(gx,gz)+(random()-.5)*.5
    const run=(ground(x,z)-ground(x+8*Math.sin(yaw),z+8*Math.cos(yaw)))/8
    const tilt=Math.max(-.5,Math.min(.2,Math.atan(run)-.95)),roll=(random()-.5)*.25
    list.push({x,y:seat(pieces[kind],x,z,r,yaw,tilt,roll,ground,.52),z,r,yaw,tilt,roll,kind,tone:.78+.3*random()})
  }
  const taken:[number,number,number][]=[]
  const clear=(x:number,z:number,r:number)=>taken.every(t=>Math.hypot(t[0]-x,t[1]-z)>(t[2]+r)*.5)
  for(let k=0;k<9000;k++){
    const x=region.x0+40+random()*(region.east-region.x0-80),z=region.z0+40+random()*(region.south-region.z0-80)
    const a=random(),b=random(),d=f.offshore(x,z),near=Math.max(0,1-Math.hypot(x+14470,z-4740)/420)
    if(d>1||f.strand(x,z)>.4||Math.hypot(x-house.x,z-house.z)<14||Math.hypot(x-ruins.x,z-ruins.z)<9)continue
    const shore=d>-24,r=shore?4.2+4.2*b:2.4+3.2*b
    if(!shore&&(d<-120||f.rock(x,z)<.45||a>.5))continue
    if(a>.10+near||!clear(x,z,r))continue
    taken.push([x,z,r]);face(x,z,r,Math.floor(random()*outcrops))
  }
  for(let v=region.z0+40;v<region.south-40;v+=3.6)for(let u=region.x0+40;u<region.east-40;u+=3.6){
    const x=u+random()*3.6,z=v+random()*3.6,a=random(),b=random(),c=random()
    const d=f.offshore(x,z)
    if(d>7||d<-110||f.strand(x,z)>.5||Math.hypot(x-house.x,z-house.z)<8)continue
    const near=Math.max(0,1-Math.hypot(x+14470,z-4740)/360),clump=noise(x/14,z/12)
    if(d>-24){
      if(a<(.03+.16*clump)*(.25+near))put(x,z,.7+1.5*b*b+.6*clump,outcrops+Math.floor(c*4),.3)
      else if(a>1-.10*(.3+near))put(x,z,.35+.6*b,rubble+Math.floor(c*2),.25)
    }else if(f.rock(x,z)>.5?a<.10*(.3+near):along(x,z)<-60&&a<.03+.2*Math.max(0,clump-.45))
      put(x,z,.5+1.3*b*b,b>.6?outcrops+Math.floor(c*4):rubble+Math.floor(c*2),.35)
  }
  // The dark boulder of the photo, washed at its foot, and drowned rubble.
  list.push({x:darkBoulder[0],y:ground(...darkBoulder)-.2,z:darkBoulder[1],r:1.0,yaw:.5,tilt:.06,roll:-.1,kind:5,tone:.56})
  for(let i=0;i<26;i++)put(-14436+40*random(),4814+13*(random()-.4),.25+.6*random()**2,i%3?rubble+i%2:4,.3)
  // Rubble that remains on top of the old landing.
  for(let i=0;i<16;i++){
    const u=.4+random()*7.4,v=(random()-.5)*1.4,s=Math.sin(jetty.angle),c=Math.cos(jetty.angle),r=.38+.42*random(),kind=outcrops+i%4
    list.push({x:jetty.x+s*u+c*v,y:1.02+r*heights[kind]*.55,z:jetty.z-c*u+s*v,r,yaw:random()*6,tilt:.2*(random()-.5),roll:.2*(random()-.5),kind,tone:.6+.4*random()})
  }
  return list
}

export function rockField(pieces:T.BufferGeometry[],stones:Stone[],m:T.Material){
  const group=new T.Group(),o=new T.Object3D(),c=new T.Color()
  o.rotation.order='YXZ'
  pieces.forEach((g,kind)=>{
    const sites=stones.filter(s=>s.kind===kind)
    if(!sites.length)return
    const mesh=new T.InstancedMesh(g,m,sites.length)
    sites.forEach((s,i)=>{
      o.position.set(s.x,s.y,s.z);o.rotation.set(s.tilt,s.yaw,s.roll);o.scale.setScalar(s.r);o.updateMatrix()
      mesh.setMatrixAt(i,o.matrix)
      mesh.setColorAt(i,c.setScalar(s.tone))
    })
    mesh.computeBoundingSphere()
    mesh.name='San Martiño · rocas'
    // Beyond this distance the piece is smaller than a couple of pixels.
    mesh.userData.reach=kind<outcrops?1900:kind<distant?1100:600
    group.add(mesh)
  })
  return group
}

// Courses of worn ashlar. The profile gives the standing height of the wall
// along its length, so that ruined ends step down block by block.
function masonry(m:T.Material){
  const block=new T.BoxGeometry(1,1,1,2,2,2),p=block.attributes.position,v=new T.Vector3()
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i)
    const l=v.length()
    v.multiplyScalar(1-.10*Math.max(0,(l-.55)/.32)+.035*(noise(v.x*5+9,v.y*5+v.z*7+3)-.5))
    p.setXYZ(i,v.x,v.y,v.z)
  }
  block.computeVertexNormals()
  block.deleteAttribute('uv')
  block.setAttribute('shade',new T.BufferAttribute(new Float32Array(p.count).fill(1),1))
  const matrices:T.Matrix4[]=[],tones:number[]=[],o=new T.Object3D()
  let seed=1913
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
  function wall(x:number,y:number,z:number,angle:number,length:number,thick:number,course:number,profile:(u:number)=>number,rough=.03,gap?:(u:number,h:number)=>boolean){
    const ca=Math.cos(angle),sa=Math.sin(angle)
    for(let h=0,row=0;h<9;h+=course,row++){
      let u=row%2?-.3*course:0,any=false
      while(u<length){
        const w=course*(1.1+random()*1.25),mid=u+w/2
        if(mid<length&&h+course*.5<profile(mid/length)&&!gap?.(mid,h)){
          any=true
          const off=(random()-.5)*rough*2
          o.position.set(x+ca*mid-sa*off,y+h+course/2,z+sa*mid+ca*off)
          o.rotation.set((random()-.5)*rough,-angle+(random()-.5)*rough,(random()-.5)*rough)
          o.scale.set(w*1.015,course*(1.01+random()*.04),thick*(1+(random()-.5)*rough*4));o.updateMatrix()
          matrices.push(o.matrix.clone());tones.push(.62+.55*random())
        }
        u+=w
      }
      if(!any)break
    }
  }
  function build(){
    const mesh=new T.InstancedMesh(block,m,matrices.length),c=new T.Color()
    matrices.forEach((x,i)=>{mesh.setMatrixAt(i,x);mesh.setColorAt(i,c.setScalar(tones[i]))})
    mesh.computeBoundingSphere()
    mesh.name='San Martiño · sillería'
    return mesh
  }
  return {wall,build}
}

function stoneHouse(ground:number){
  const group=new T.Group(),map=landPhoto('martino-casa')
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  const w=8.6,d=7.4,h=5.5,W=1024,H=672
  const pos:number[]=[],uv:number[]=[],index:number[]=[]
  function face(a:number[],b:number[],c:number[],e:number[],box:number[]){
    const n=pos.length/3
    pos.push(...a,...b,...c,...e)
    const [u0,v0,u1,v1]=box
    uv.push(u0/W,1-v1/H,u1/W,1-v1/H,u1/W,1-v0/H,u0/W,1-v0/H)
    index.push(n,n+1,n+2,n,n+2,n+3)
  }
  const x=w/2,z=d/2,front=[2,2,638,414],side=[642,2,1022,414],foot=[2,404,638,414]
  const wall=(p:number[],q:number[],box:number[])=>{
    face([p[0],0,p[1]],[q[0],0,q[1]],[q[0],h,q[1]],[p[0],h,p[1]],box)
    face([p[0],-3,p[1]],[q[0],-3,q[1]],[q[0],0,q[1]],[p[0],0,p[1]],foot)
  }
  wall([-x,z],[x,z],front);wall([x,z],[x,-z],side);wall([x,-z],[-x,-z],front);wall([-x,-z],[-x,z],side)
  const e=.42,r=2.15,top=h+r,ridge=x-z+.6,roof=[4,420,1020,668]
  const eave=h-.12
  face([-x-e,eave,z+e],[x+e,eave,z+e],[ridge,top,0],[-ridge,top,0],roof)
  face([x+e,eave,-z-e],[-x-e,eave,-z-e],[-ridge,top,0],[ridge,top,0],roof)
  const n=pos.length/3
  pos.push(x+e,eave,z+e,x+e,eave,-z-e,ridge,top,0,-x-e,eave,-z-e,-x-e,eave,z+e,-ridge,top,0)
  uv.push(.1,1-668/H,.9,1-668/H,.5,1-420/H,.1,1-668/H,.9,1-668/H,.5,1-420/H)
  index.push(n,n+1,n+2,n+3,n+4,n+5)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index);g.computeVertexNormals()
  const mesh=new T.Mesh(g,moonlit(new T.MeshStandardMaterial({map,roughness:.96,side:T.DoubleSide,emissiveMap:map,emissive:0x6e665a})))
  mesh.name='San Martiño · casa de piedra'
  group.add(mesh)
  group.position.set(house.x,ground,house.z)
  // The facade with the door looks north-northwest, towards the strand.
  group.rotation.y=Math.PI+house.angle
  return group
}

function cottage(x:number,y:number,z:number,angle:number,w:number,d:number,h:number){
  const group=new T.Group()
  const wall=new T.MeshStandardMaterial({color:0xc9bfa8,roughness:.95}),glass=new T.MeshStandardMaterial({color:0x2b2a27,roughness:.35})
  const roof=new T.MeshStandardMaterial({color:0xb0603a,roughness:.95,side:T.DoubleSide})
  const body=new T.Mesh(new T.BoxGeometry(w,h+2,d),wall);body.position.y=h/2-1;group.add(body)
  for(const s of [-1,1]){
    const slope=Math.atan2(1.5,d/2+.5),tile=new T.Mesh(new T.BoxGeometry(w+1,.14,Math.hypot(1.5,d/2+.5)),roof)
    tile.position.set(0,h+.75,s*(d/4+.25));tile.rotation.x=s*slope;group.add(tile)
  }
  for(const u of [-.3,.02,.3]){const pane=new T.Mesh(new T.BoxGeometry(w*.17,1.25,d+.06),glass);pane.position.set(u*w,h*.52,0);group.add(pane)}
  group.position.set(x,y,z);group.rotation.y=angle
  return group
}

type Surface=(x:number,z:number)=>number|undefined
export function martinoBuildings(f:MartinoField){
  const group=new T.Group(),stone=granite(),at=(x:number,z:number)=>f.surface(x,z,f.ground(x,z))
  group.add(stoneHouse(at(house.x,house.z)+.35))
  const m=masonry(stone)
  // Right-hand side of the photographs: a chimney stack, a long rear wall
  // and three broken fronts that descend towards the reeds.
  const right=2.28,cr=Math.cos(right),sr=Math.sin(right)
  const spot=(u:number,back:number):[number,number,number]=>{
    const x=house.x+cr*u+sr*back,z=house.z+sr*u-cr*back
    return [x,at(x,z)-.5,z]
  }
  m.wall(...spot(6.6,2),right,2.3,1.6,.46,()=>5)
  m.wall(...spot(9,3.5),right,4.6,.7,.46,u=>2.6+.9*Math.sin(u*2.4))
  m.wall(...spot(18.5,6),right,12,.8,.46,()=>4.3)
  m.wall(...spot(11.5,-1),right,5,.7,.46,u=>4-2.3*u)
  m.wall(...spot(20,-2.5),right,10.5,.7,.46,u=>u<.42?3.9:u<.72?2.1:3.6)
  m.wall(...spot(30.5,-2.5),right-Math.PI/2,8.5,.7,.46,()=>4.1,.03,(u,h)=>u>3.4&&u<4.8&&h>1.5&&h<3.2)
  m.wall(...spot(11.5,-1),right-Math.PI/2,5,.7,.46,u=>2.2+1.6*u)
  // Dry stone wall at the back of the sand.
  const w=spot(8,-24)
  m.wall(w[0],w[1],w[2],right,8.5,1.1,.40,u=>u<.45?1.6+.5*Math.sin(u*9):3.3-1.1*Math.abs(u-.75)*4,.09)
  const garden=spot(39,-9)
  m.wall(garden[0],garden[1],garden[2],right+.25,17,.8,.46,u=>u<.2?2.8:2.4,.02)
  // Old landing: three courses on the sand, the last one falling away.
  const {angle,length}=jetty,dx=Math.sin(angle),dz=-Math.cos(angle)
  for(const side of [-.62,.62])
    m.wall(jetty.x+dz*side,-1.35,jetty.z-dx*side,Math.atan2(dz,dx),length,1.28,.62,u=>u<.74?2.55:u<.9?1.8:1.2,.09)
  group.add(m.build())
  const hut=(x:number,z:number,a:number,w:number,d:number,h:number)=>group.add(cottage(x,at(x,z)+.2,z,a,w,d,h))
  hut(-14473,4872,.9,12,7.5,3)
  hut(-14790,4452,.7,7,5,2.6)
  // Posts that keep walkers off the dune.
  const posts:T.Matrix4[]=[]
  for(let t=-120;t<176;t+=4.6){
    const d0=-f.width(t)+1.5
    for(let d=60;d>-90;d-=.5){
      const x=-14560+(t+d)*Math.SQRT1_2,z=4684+(t-d)*Math.SQRT1_2
      if(f.offshore(x,z)<=d0){posts.push(new T.Matrix4().makeTranslation(x,at(x,z)+.42,z));break}
    }
  }
  const fence=new T.InstancedMesh(new T.BoxGeometry(.11,1.25,.11),new T.MeshStandardMaterial({color:0x6d5a45,roughness:1}),posts.length)
  posts.forEach((p,i)=>fence.setMatrixAt(i,p))
  fence.name='San Martiño · estacas'
  fence.computeBoundingSphere()
  group.add(fence)
  // Mooring limit: yellow and white floats parallel to the strand.
  const sites:{x:number,z:number,white:boolean}[]=[]
  for(let i=0;i<9;i++){
    const t=-150+i*39+7*Math.sin(i*5),off=88+14*Math.sin(i*2.7)
    for(let d=0;d<260;d+=2){
      const x=-14560+(t+d)*Math.SQRT1_2,z=4684+(t-d)*Math.SQRT1_2
      if(f.offshore(x,z)>=off){sites.push({x,z,white:i%3===1});break}
    }
  }
  const floats=new T.InstancedMesh(new T.SphereGeometry(.42,14,10),new T.MeshStandardMaterial({roughness:.4}),sites.length)
  sites.forEach((s,i)=>floats.setColorAt(i,new T.Color(s.white?0xe9e6d8:0xf0b818)))
  floats.instanceMatrix.setUsage(T.DynamicDrawUsage)
  floats.frustumCulled=false
  floats.name='San Martiño · boyas'
  group.add(floats)
  const pose=new T.Matrix4()
  function update(cx:number,cz:number,time:number,level:number,surface:Surface){
    sites.forEach((s,i)=>{
      const y=surface(s.x-cx,s.z-cz)??level
      pose.makeRotationZ(.16*Math.sin(time*1.3+i*2)).setPosition(s.x,y+.14,s.z)
      floats.setMatrixAt(i,pose)
    })
    floats.instanceMatrix.needsUpdate=true
  }
  return {group,stone,update}
}
