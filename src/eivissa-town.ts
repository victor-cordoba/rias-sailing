import * as T from 'three/webgpu'
import {float,materialColor,mix,normalLocal,normalWorldGeometry,positionWorld,smoothstep,texture,vec2,vec3} from 'three/tsl'
import {stamped} from './assets.ts'
import {decode,type Grid} from './height-field.ts'
import {outcrop,stoneMap} from './granite.ts'
import {homesMaterial} from './homes.ts'
import {landTile} from './land-cover.ts'
import {graniteColour,heathColour} from './martino-land.ts'
import {masonry} from './quay-finish.ts'
import {solid} from './eivissa-solid.ts'
import {geodata} from './world.ts'
import {PhotoLoader} from './photo-pack.ts'

// Dalt Vila and the quarters under it. Plans from OpenStreetMap, ground from
// the 2 m relief and heights of roofs from the 2.5 m surface model of the IGN
// (scripts/mapas/dalt-vila.py). Fronts, colours and mouldings follow
// photographs of the town from the water; they are scenery, not a survey.
type Height=(x:number,z:number)=>number
type Town={casas:number[][],muros:[number,number[][]][],muelles:number[][]}
type Pad={x:number,z:number,r:number}
const rnd=(x:number,z:number)=>Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453)%1
export const cathedral={x:2308,z:1477,ground:72}

/** Golden limestone in courses, washed by the rain. */
function ashlar(){
  const m=new T.MeshStandardNodeMaterial({roughness:.94,side:T.DoubleSide}),p=positionWorld,n=normalWorldGeometry.abs()
  const along=mix(p.x,p.z,smoothstep(.4,.6,n.x.div(n.x.add(n.z).add(.001)))),at=mix(vec2(along,p.y),p.xz,smoothstep(.6,.8,n.y))
  const course=texture(masonry(),at.div(vec2(8.5,4.3))).r,broad=texture(landTile('roca'),at.div(vec2(43,31))).b
  const run=texture(landTile('roca'),vec2(along.div(9),p.y.div(70))).b
  m.colorNode=vec3(.70,.525,.315).mul(course.mul(.95).add(.66)).mul(broad.mul(.62).add(.68)).mul(run.mul(.3).add(.84))
  return m
}

type Survey={grid:Grid,photo:T.Texture,data:Town}
let survey:Survey|undefined
/** Fetched before the scene is built: the relief of the map is lowered under
 *  the town, so the two must never be seen one without the other. */
export async function loadTown(){
  const get=async(name:string)=>{const r=await fetch(stamped(geodata+name));if(!r.ok)throw Error(name+' '+r.status);return r}
  try{
    const [grid,photo,data]=await Promise.all([get('dalt-vila.bin').then(r=>r.arrayBuffer()).then(b=>decode(new Uint8Array(b))),
      new PhotoLoader().loadAsync(geodata+'dalt-vila.webp'),get('dalt-vila.json').then(r=>r.json() as Promise<Town>)])
    survey={grid,photo,data}
  }catch(e){console.warn('Dalt Vila se queda en su forma general:',e)}
}

/** Ground inside the walls and the cliff under them, on its own 3 m grid. */
function hill(height:Height,scene:T.Object3D,{grid,photo}:Survey){
  photo.colorSpace=T.SRGBColorSpace
  photo.anisotropy=4
  const {width:w,rows:h,x0,z0,step,surface:y}=grid,pos=new Float32Array(3*w*h),uv=new Float32Array(2*w*h),idx:number[]=[]
  const inside=(i:number,j:number)=>i>=0&&j>=0&&i<w&&j<h&&y[j*w+i]>-9
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=j*w+i,x=x0+i*step,z=z0+j*step
    const inner=inside(i-1,j)&&inside(i+1,j)&&inside(i,j-1)&&inside(i,j+1)&&inside(i,j)
    // The rim dives under the relief of the map.
    const top=inner?y[k]:Math.min(inside(i,j)?y[k]:99,height(x,z))-.45
    // Bare rock is never as even as the survey.
    const steep=inner?Math.min(1,Math.abs(y[k+1]-y[k-1])/12+Math.abs(y[k+w]-y[k-w])/12):0,r=steep*2.6
    pos.set([x+(rnd(i,j)-.5)*r,top,z+(rnd(j,i+9)-.5)*r],3*k)
    uv.set([i/(w-1),1-j/(h-1)],2*k)
  }
  for(let j=0;j<h-1;j++)for(let i=0;i<w-1;i++){
    if(!inside(i,j)||!inside(i+1,j)||!inside(i,j+1)||!inside(i+1,j+1))continue
    const k=j*w+i
    if(Math.max(pos[3*k+1],pos[3*k+4],pos[3*(k+w)+1],pos[3*(k+w)+4])<-.5)continue
    idx.push(k,k+w,k+1,k+1,k+w,k+w+1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(idx)
  g.computeVertexNormals()
  const m=new T.MeshStandardNodeMaterial({map:photo,roughness:.97}),p=positionWorld,seen=materialColor.rgb
  const rise=normalLocal.y.oneMinus(),broad=texture(landTile('roca'),p.xz.add(p.y.mul(.6)).div(37)).b
  // Marl and limestone in flat beds, buff where it crumbles.
  const bed=texture(landTile('roca'),vec2(p.x.add(p.z).div(55),p.y.div(6.5))).b,scan=graniteColour(false).colour.dot(vec3(.33))
  const rock=vec3(.60,.475,.285).mul(scan.mul(1.9).add(.42)).mul(bed.mul(.75).add(.62)).mul(broad.mul(.4).add(.8))
  const gully=texture(landTile('roca'),vec2(p.x.sub(p.z).div(23),p.y.div(61))).b,crack=texture(landTile('roca'),vec2(p.x.sub(p.z).div(8.7),p.y.div(15))).b
  const cut=rock.mul(smoothstep(.22,.62,gully).mul(.62).add(.50)).mul(smoothstep(.18,.5,crack).mul(.4).add(.68))
  const green=heathColour().mul(vec3(1.05,1.2,.72)),steep=smoothstep(.13,.34,rise)
  const tuft=smoothstep(.50,.60,broad.mul(.6).add(gully.mul(.45))).mul(smoothstep(.95,.6,rise)).mul(smoothstep(5,9,p.y))
  const damp=smoothstep(.15,1.2,p.y.add(broad.mul(.6)))
  m.colorNode=mix(seen.mul(.85),mix(cut,green,tuft.mul(.9)),steep).mul(mix(.5,1,damp))
  const mesh=new T.Mesh(g,m)
  mesh.name='Peñón de Dalt Vila'
  mesh.receiveShadow=true
  scene.add(mesh)
}

/** Bastions: battered faces, a rounded string course and a thick parapet. */
function walls(list:Town['muros'],stone:T.Material){
  const pos:number[]=[]
  for(const [side,runs] of list){
    const faces=runs.map(r=>{
      const q:number[][]=[]
      for(let i=0;i<r.length;i+=4)q.push([r[i]/10,r[i+1]/10,r[i+2]/10,r[i+3]/10])
      const a=q[0],b=q[q.length-1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/l,v=(b[1]-a[1])/l
      return {q,u,v,nx:v*side,nz:-u*side}
    })
    const shut=Math.hypot(faces[0].q[0][0]-faces[faces.length-1].q.at(-1)![0],faces[0].q[0][1]-faces[faces.length-1].q.at(-1)![1])<1
    faces.forEach((f,i)=>{
      const miter=(o:typeof f|undefined)=>{
        if(!o)return [f.nx,f.nz]
        const k=1/Math.max(.28,1+f.nx*o.nx+f.nz*o.nz)
        return [(f.nx+o.nx)*k,(f.nz+o.nz)*k]
      }
      const first=miter(faces[i-1]??(shut?faces[faces.length-1]:undefined)),last=miter(faces[i+1]??(shut?faces[0]:undefined))
      const rings=f.q.map(([x,z,y,foot],k)=>{
        const [mx,mz]=k===0?first:k===f.q.length-1?last:[f.nx,f.nz],b=(y-foot)*.15
        const c:[number,number][]=[[b+.35,foot-2.5],[.02,y-.15],[.22,y-.1],[.34,y+.08],[.22,y+.26],[0,y+.3],[-.05,y+1.35],[-1.7,y+1.6],[-1.75,y+.05],[-6.5,y+.02]]
        return c.map(([o,h])=>[x+mx*o,h,z+mz*o])
      })
      for(let k=1;k<rings.length;k++)for(let j=1;j<rings[k].length;j++){
        const a=rings[k-1][j-1],b=rings[k][j-1],c=rings[k-1][j],d=rings[k][j]
        side>0?pos.push(...a,...c,...b,...b,...c,...d):pos.push(...a,...b,...c,...b,...d,...c)
      }
      // Closed ends, where a flank stands higher than the next face.
      for(const r of [rings[0],rings[rings.length-1]])for(let j=2;j<r.length;j++)pos.push(...r[0],...r[j-1],...r[j])
    })
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,stone)
  mesh.name='Murallas de Dalt Vila'
  mesh.castShadow=mesh.receiveShadow=true
  return mesh
}

const white=[0xfbf9f4,0xf8f6ef,0xfcfaf6,0xf5f2e9,0xf9f7f1,0xfbf8f0,0xf1e9d8,0xfaf8f2]
const upper=[0xfaf8f2,0xf7f3ea,0xe9d9b6,0xf9f6ef,0xe3cda4,0xf4eee0,0xd9bf95,0xf8f5ee]
// The shared fronts draw some houses in dark granite: here, only those numbers
// that give plain lime, as the shader of homes.ts works them out.
const fract=(v:number)=>v-Math.floor(v),limed=Array.from({length:64},(_,i)=>i).filter(i=>fract(Math.sin(i*12.98+41.3)*4375.5)<.27)
// What stands out from the sea: the castle in red and ochre beside the keep.
const keep=(x:number,z:number)=>x>2160&&x<2290&&z>1474&&z<1550?x<2194?0xac5743:x<2250?0xd2bd84:0xb25a45:undefined
const marked:{x:number,z:number,r:number,wall:number}[]=[
  {x:2274,z:1284,r:20,wall:0xc9ac7c},{x:2445,z:1395,r:22,wall:0xf8f5ee}
]
function houses(list:number[][],sky:T.Color,pads:Pad[]){
  const cells=new Map<string,{pos:number[],nor:number[],col:number[],st:number[],idx:number[]}>(),tone=new T.Color()
  const byte=(v:number)=>Math.min(255,Math.max(0,Math.round(255*v)))
  for(const c of list){
    const [id,base,crown,tiled,photo]=c,plan:[number,number][]=[[c[5]/10,c[6]/10]]
    for(let i=7;i<c.length;i+=2)plan.push([plan[plan.length-1][0]+c[i]/10,plan[plan.length-1][1]+c[i+1]/10])
    const n=plan.length,cx=plan.reduce((s,p)=>s+p[0],0)/n,cz=plan.reduce((s,p)=>s+p[1],0)/n
    const seed=rnd(id%9973,cz),low=base/10-1.2,high=crown/10,ground=base/10
    const key=Math.floor(cx/200)+','+Math.floor(cz/200)
    if(!cells.has(key))cells.set(key,{pos:[],nor:[],col:[],st:[],idx:[]})
    const {pos,nor,col,st,idx}=cells.get(key)!
    const push=(x:number,y:number,z:number,nx:number,ny:number,nz:number,hue:number[],u:number,v:number)=>{
      pos.push(x,y,z);nor.push(nx,ny,nz);col.push(...hue);st.push(u,v);return pos.length/3-1
    }
    const inner=cz>1262&&cx<2530,special=marked.find(q=>Math.hypot(q.x-cx,q.z-cz)<q.r)
    tone.setHex(special?.wall??keep(cx,cz)??(inner?upper:white)[Math.floor(seed*8)])
    const wall=[byte(tone.r),byte(tone.g),byte(tone.b),255],plain=[...wall.slice(0,3),20]
    // The widest rectangle on a side of the plan carries a tiled roof.
    let area=0,best:{u:number,v:number,a:number,b:number,c:number,d:number,s:number}|undefined
    for(let i=0;i<n;i++){
      const p=plan[i],q=plan[(i+1)%n],l=Math.hypot(q[0]-p[0],q[1]-p[1]);area+=(p[0]*q[1]-q[0]*p[1])/2
      if(l<2)continue
      const u=(q[0]-p[0])/l,v=(q[1]-p[1])/l,along=plan.map(r=>r[0]*u+r[1]*v),across=plan.map(r=>r[1]*u-r[0]*v)
      const a=Math.min(...along),b=Math.max(...along),e=Math.min(...across),d=Math.max(...across),s=(b-a)*(d-e)
      if(!best||s<best.s)best={u,v,a,b,c:e,d,s}
    }
    pads.push({x:cx,z:cz,r:Math.sqrt(Math.abs(area))*.3})
    const hip=!!tiled&&!!best&&area/best.s>.74,rise=hip?Math.min(2.6,Math.min(best!.b-best!.a,best!.d-best!.c)*.17):0
    const eaves=Math.max(low+3.6,high-rise*.6),floors=Math.max(1,Math.round((eaves-ground)/3.05)),brim=hip?0:.75
    const house=128*limed[Math.floor(seed*limed.length)]
    for(let i=0;i<n;i++){
      const p=plan[i],q=plan[(i+1)%n],l=Math.hypot(q[0]-p[0],q[1]-p[1])
      if(l<.15)continue
      const nx=(q[1]-p[1])/l,nz=-(q[0]-p[0])/l,bays=Math.max(1,Math.round(l/3)),lead=house+(l<3.4?64:0)+(i*7%24)
      const v0=(low-ground)/(eaves-ground)*floors
      const k=push(p[0],low,p[1],nx,0,nz,wall,lead,v0)
      push(q[0],low,q[1],nx,0,nz,wall,lead+bays,v0);push(q[0],eaves,q[1],nx,0,nz,wall,lead+bays,floors);push(p[0],eaves,p[1],nx,0,nz,wall,lead,floors)
      idx.push(k,k+2,k+1,k,k+3,k+2)
      if(brim){
        // Parapet of the roof terrace, seen from both sides.
        const a=push(p[0],eaves,p[1],nx,0,nz,plain,0,0);push(q[0],eaves,q[1],nx,0,nz,plain,0,0);push(q[0],eaves+brim,q[1],nx,0,nz,plain,0,0);push(p[0],eaves+brim,p[1],nx,0,nz,plain,0,0)
        idx.push(a,a+2,a+1,a,a+3,a+2)
        const b=push(p[0],eaves,p[1],-nx,0,-nz,plain,0,0);push(q[0],eaves,q[1],-nx,0,-nz,plain,0,0);push(q[0],eaves+brim,q[1],-nx,0,-nz,plain,0,0);push(p[0],eaves+brim,p[1],-nx,0,-nz,plain,0,0)
        idx.push(b,b+1,b+2,b,b+2,b+3)
      }
    }
    const red=photo>>16,green=photo>>8&255,blue=photo&255
    tone.setRGB(red/255,green/255,blue/255,T.SRGBColorSpace)
    if(hip){
      tone.r=tone.r*.6+.13;tone.g=tone.g*.55+.06;tone.b=tone.b*.5+.03
      const hue=[byte(tone.r),byte(tone.g),byte(tone.b),120],{u,v,a,b,c:e,d}=best!,o=.35
      const at=(s:number,t:number):[number,number]=>[s*u-t*v,s*v+t*u],W=(b-a)/2+o,D=(d-e)/2+o,sm=(a+b)/2,tm=(e+d)/2
      const long=W>=D,R=long?W-D*(seed>.5?1:.05):0,S=long?0:D-W*(seed>.5?1:.05),y=eaves-.1
      const ring=[at(sm-W,tm-D),at(sm+W,tm-D),at(sm+W,tm+D),at(sm-W,tm+D)],m0=at(sm-R,tm-S),m1=at(sm+R,tm+S)
      const face=(f:[number,number,number][])=>{
        const A=new T.Vector3(...f[0]),B=new T.Vector3(...f[1]),C=new T.Vector3(...f[2]),N=B.clone().sub(A).cross(C.clone().sub(A)).normalize()
        const flip=N.y<0;if(flip)N.negate()
        const run=Math.hypot(f[1][0]-f[0][0],f[1][2]-f[0][2])
        const k=f.map((q,i)=>push(...q,N.x,N.y,N.z,hue,i===1||i===2?run:0,i>1?3:0))
        for(let i=2;i<k.length;i++)flip?idx.push(k[0],k[i],k[i-1]):idx.push(k[0],k[i-1],k[i])
      }
      const lo=(q:[number,number]):[number,number,number]=>[q[0],y,q[1]],hi=(q:[number,number]):[number,number,number]=>[q[0],y+rise,q[1]]
      if(long){
        face([lo(ring[0]),lo(ring[1]),hi(m1),hi(m0)]);face([lo(ring[2]),lo(ring[3]),hi(m0),hi(m1)])
        face([lo(ring[1]),lo(ring[2]),hi(m1)]);face([lo(ring[3]),lo(ring[0]),hi(m0)])
      }else{
        face([lo(ring[1]),lo(ring[2]),hi(m1),hi(m0)]);face([lo(ring[3]),lo(ring[0]),hi(m0),hi(m1)])
        face([lo(ring[0]),lo(ring[1]),hi(m0)]);face([lo(ring[2]),lo(ring[3]),hi(m1)])
      }
    }else{
      const hue=[byte(tone.r*1.15+.05),byte(tone.g*1.12+.045),byte(tone.b*1.05+.04),80]
      const k=plan.map(p=>push(p[0],eaves+.05,p[1],0,1,0,hue,p[0]%64,p[1]%64))
      for(const [a,b,e] of T.ShapeUtils.triangulateShape(plan.map(p=>new T.Vector2(p[0],p[1])),[]))idx.push(k[a],k[e],k[b],k[a],k[b],k[e])
      if(area>45&&seed>.35&&best){
        // Stair head on the terrace.
        const w=1.5+seed,s=w*.9,t=2.5,f=[[-w,-s],[w,-s],[w,s],[-w,s]].map(([a,b])=>[cx+a*best!.u-b*best!.v,cz+a*best!.v+b*best!.u])
        for(let i=0;i<4;i++){
          const p=f[i],q=f[(i+1)%4],l=Math.hypot(q[0]-p[0],q[1]-p[1]),nx=(q[1]-p[1])/l,nz=-(q[0]-p[0])/l
          const k=push(p[0],eaves,p[1],nx,0,nz,plain,0,0);push(q[0],eaves,q[1],nx,0,nz,plain,0,0);push(q[0],eaves+t,q[1],nx,0,nz,plain,0,0);push(p[0],eaves+t,p[1],nx,0,nz,plain,0,0)
          idx.push(k,k+2,k+1,k,k+3,k+2)
        }
        const k=f.map(q=>push(q[0],eaves+t,q[1],0,1,0,plain,0,0))
        idx.push(k[0],k[2],k[1],k[0],k[3],k[2])
      }
    }
  }
  const material=homesMaterial(sky),group=new T.Group()
  for(const q of cells.values()){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(q.pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(q.nor,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(q.st,2));g.setAttribute('tint',new T.BufferAttribute(new Uint8Array(q.col),4,true));g.setIndex(q.idx)
    const mesh=new T.Mesh(g,material)
    mesh.name='Casas de la ciudad vieja'
    mesh.receiveShadow=true
    group.add(mesh)
  }
  return group
}

/** The cathedral: polygonal apse to the sea, bell tower on its north side,
 *  nave with side chapels and buttresses. */
function church(stone:T.Material){
  const group=new T.Group(),body=solid(),dark=solid(),roof=solid()
  const window=(x:number,y:number,z:number,turn:number,w:number,h:number)=>{
    const s=new T.Shape().moveTo(-w/2,0).lineTo(w/2,0).lineTo(w/2,h*.62).quadraticCurveTo(w/2,h*.86,0,h).quadraticCurveTo(-w/2,h*.86,-w/2,h*.62).closePath()
    dark.add(new T.ExtrudeGeometry(s,{depth:.16,bevelEnabled:false,curveSegments:5}).translate(0,0,-.06),0x1d1a16,x,y,z,turn)
  }
  // Local frame: +X to the apse, +Z to the south side.
  const c=0xffffff,tile=0xb48a66
  body.box(33,24,13,c,-5,4,0)
  for(const k of [-1,1])body.box(31,14,5.5,c,-5,1,k*9)
  const gable=new T.ExtrudeGeometry(new T.Shape().moveTo(-7.1,0).lineTo(0,2.5).lineTo(7.1,0).closePath(),{depth:33.6,bevelEnabled:false}).rotateY(Math.PI/2)
  roof.add(gable,tile,-21.8,16,0)
  for(const k of [-1,1]){
    roof.add(new T.BoxGeometry(31.4,.25,5.9).rotateX(k*.16),tile,-5,8.5,k*9)
    for(let i=0;i<7;i++){
      body.box(1,21,2.4,c,-19+i*4.5,3.6,k*7.6).box(.9,17,1.2,c,-19+i*4.5,.5,k*11.9)
      if(i<6)window(-16.75+i*4.5,10.2,k*6.52,k>0?0:Math.PI,1.5,4.4)
    }
  }
  // Apse: a wide lower ring of chapels and the choir over it.
  const ring=(r:number,h:number,y:number)=>new T.CylinderGeometry(r,r*1.015,h,10,1,false).rotateY(Math.PI/10).translate(0,y+h/2,0)
  body.add(ring(11.2,19,-9),c,12.5,0,0).add(ring(11.6,.5,9.6),c,12.5,0,0).add(ring(8.1,25,-9),c,12,0,0).add(ring(8.5,.5,15.6),c,12,0,0)
  roof.add(new T.CylinderGeometry(8.2,11.5,1.7,10,1).rotateY(Math.PI/10),tile,12.4,10.9,0).add(new T.ConeGeometry(8.7,2.9,10).rotateY(Math.PI/10),tile,12,17.5,0)
  for(let i=-2;i<=2;i++){
    const a=i*Math.PI/5,x=12.5+10.68*Math.cos(a),z=10.68*Math.sin(a)
    window(x,2.2,z,Math.PI/2-a,1.25,5)
    const b=a+Math.PI/10
    body.box(1.5,20,1.1,c,12.5+11.3*Math.cos(b),.4,11.3*Math.sin(b),-b)
  }
  // Bell tower, with its two floors of pointed windows and a low spire.
  const tx=8.2,tz=-11.3,block=(w:number,y:number,h:number)=>body.box(w,h,w,c,tx,y+h/2,tz)
  block(8.2,-8,24);block(8.7,15.8,.5);block(7.7,16,10.5);block(8.3,26.3,.55)
  body.add(new T.CylinderGeometry(3.5,3.9,3.4,8).rotateY(Math.PI/8),c,tx,28.5,tz).add(new T.CylinderGeometry(3.9,3.9,.3,8).rotateY(Math.PI/8),c,tx,30.2,tz)
  body.add(new T.ConeGeometry(3.4,2.5,8).rotateY(Math.PI/8),c,tx,31.6,tz)
  for(let s=0;s<4;s++){
    const a=s*Math.PI/2,at=(o:number,d:number):[number,number]=>[tx+d*Math.sin(a)+o*Math.cos(a),tz+d*Math.cos(a)-o*Math.sin(a)]
    for(const o of [-1.25,1.25]){const [x,z]=at(o,3.87);window(x,20.2,z,a,1.45,4.9)}
    const [x,z]=at(0,4.12);window(x,9.5,z,a,.9,3)
    const [u,v]=at(0,3.35);window(u,27.1,v,a,1.1,2.4)
    for(const o of [-3.9,3.9]){const [x,z]=at(o,3.9);body.box(.9,36,.9,c,x,8.3,z)}
  }
  const mesh=(s:ReturnType<typeof solid>,m:T.Material)=>{const o=new T.Mesh(s.geometry(),m);o.castShadow=o.receiveShadow=true;group.add(o)}
  mesh(body,stone);mesh(dark,new T.MeshStandardMaterial({vertexColors:true,roughness:.5}))
  mesh(roof,new T.MeshStandardMaterial({vertexColors:true,roughness:.95}))
  group.position.set(cathedral.x,cathedral.ground,cathedral.z)
  group.rotation.y=Math.atan2(.345,.938)
  group.name='Catedral de Ibiza'
  return group
}

/** Edges of the port: a vertical wall, a kerb and the paved strip behind. */
function quays(list:number[][],height:Height){
  const pos:number[]=[],fenders=solid()
  for(const q of list){
    const p:number[][]=[]
    for(let i=0;i<q.length;i+=2)if(!p.length||Math.hypot(q[i]/10-p[p.length-1][0],q[i+1]/10-p[p.length-1][1])>1.2)p.push([q[i]/10,q[i+1]/10])
    if(p.length<2)continue
    let wet=0
    for(let i=1;i<p.length;i++){
      const dx=p[i][0]-p[i-1][0],dz=p[i][1]-p[i-1][1],l=Math.hypot(dx,dz),x=(p[i][0]+p[i-1][0])/2,z=(p[i][1]+p[i-1][1])/2
      wet+=l*(height(x-dz/l*12,z+dx/l*12)-height(x+dz/l*12,z-dx/l*12)>0?-1:1)
    }
    const side=wet>0?1:-1,n=p.length
    const seg=p.slice(1).map((b,i)=>{const a=p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return {x:-(b[1]-a[1])/l*side,z:(b[0]-a[0])/l*side,l}})
    const out=p.map((_,i)=>{
      const a=seg[Math.max(0,i-1)],b=seg[Math.min(n-2,i)],k=1/Math.max(.5,1+a.x*b.x+a.z*b.z)
      return [(a.x+b.x)*k,(a.z+b.z)*k]
    })
    const ring=p.map(([x,z],i)=>([[2.9,-3],[2.9,1.72],[2.75,1.86],[2.15,1.86],[2.15,1.68],[-17,1.66],[-17.2,.2]]).map(([o,y])=>[x+out[i][0]*o,y,z+out[i][1]*o]))
    for(let i=1;i<n;i++)for(let j=1;j<7;j++){
      const a=ring[i-1][j-1],b=ring[i][j-1],c=ring[i-1][j],d=ring[i][j]
      side>0?pos.push(...a,...b,...c,...b,...d,...c):pos.push(...a,...c,...b,...b,...c,...d)
    }
    seg.forEach((s,i)=>{
      if(s.l<14)return
      for(let u=7;u<s.l-4;u+=11){
        const t=u/s.l,x=p[i][0]+(p[i+1][0]-p[i][0])*t,z=p[i][1]+(p[i+1][1]-p[i][1])*t
        fenders.add(new T.CylinderGeometry(.42,.42,1.3,10),0x1b1d1e,x+s.x*3.2,.85,z+s.z*3.2)
        fenders.add(new T.CylinderGeometry(.2,.28,.55,8),0x2a2d2e,x+s.x*1.9,2,z+s.z*1.9)
      }
    })
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals()
  const m=new T.MeshStandardNodeMaterial({roughness:.9,side:T.DoubleSide}),p=positionWorld
  const grain=texture(stoneMap(),p.xz.add(p.y.mul(.7)).div(5)).r,broad=texture(landTile('roca'),p.xz.add(p.y).div(29)).b
  m.colorNode=vec3(.50,.47,.42).mul(grain.mul(.35).add(.72)).mul(broad.mul(.45).add(.72)).mul(mix(float(.45),float(1),smoothstep(.1,.9,p.y)))
  const group=new T.Group(),edge=new T.Mesh(g,m)
  edge.receiveShadow=true
  group.add(edge,new T.Mesh(fenders.geometry(),new T.MeshStandardMaterial({vertexColors:true,roughness:.85})))
  group.name='Muelles del puerto de Ibiza'
  return group
}

export function town(scene:T.Scene,height:Height,sky:T.Color,pads:Pad[]){
  const root=new T.Group()
  root.name='Dalt Vila'
  scene.add(root)
  const stone=ashlar()
  // The pale rock off Sa Penya, a mark at the mouth of the port.
  const rock=new T.Mesh(outcrop(),new T.MeshStandardMaterial({color:0xd8ccb2,roughness:.95,map:stoneMap()}))
  rock.position.set(2725,.6,1287);rock.scale.set(5.2,4.6,3.6);rock.rotation.y=.7
  root.add(rock,church(stone))
  // Sentry boxes on the salients.
  const posts=solid()
  for(const [x,z,y] of [[2526,1277,33.1],[2426,1291.5,32.2]]){
    posts.add(new T.CylinderGeometry(1.15,.5,1.4,12),0xffffff,x,y-.6,z).add(new T.CylinderGeometry(1.1,1.15,2.6,12),0xffffff,x,y+1.3,z).add(new T.SphereGeometry(1.25,12,8,0,7,0,1.6),0xffffff,x,y+2.6,z)
  }
  if(survey)root.add(new T.Mesh(posts.geometry(),stone))
  if(survey){
    hill(height,root,survey)
    root.add(walls(survey.data.muros,stone),houses(survey.data.casas,sky,pads),quays(survey.data.muelles,height))
  }
  return {update(x:number,z:number,magnified:boolean){root.visible=Math.hypot(x-2400,z-1300)<(magnified?16000:9000)}}
}
