import * as T from 'three/webgpu'
import {dryTub} from './dry-well.ts'
import {noise} from './noise.ts'

// A two-metre roll-up inflatable tender with a slatted floor, the smallest
// size sold for two people: 2.00 m long, 1.30 m wide, 36 cm tubes and a
// floor of 1.20 by 0.60 m inside, with two-piece aluminium oars of 1.40 m.
// Off-white rubber, a grey rubbing strake with the grab line and two navy
// stripes low on the side. Right, up, aft, in metres; the keel line is y 0.
type V=[number,number,number]
export const tender={length:2,beam:1.3,tube:.18,side:.47,bow:-.35,transom:.6,floor:.035,
  // Loaded with three people the tubes sit this deep.
  draught:.09,thwart:{y:.225,z:-.03},lock:.3,oar:{length:1.4,inboard:.4}} as const
const {tube:R,side:X,bow:B,transom:Z}=tender
const add=(a:V,b:V,k=1):V=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const unit=(a:V):V=>{const d=Math.hypot(...a)||1;return [a[0]/d,a[1]/d,a[2]/d]}
const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]

type Station={c:V,r:number,out:V,up:V,u:number}
// The centre line of the tube, from the port cone round the bow to the
// starboard one. The bow rises a hand and the cones lift a little.
function line(){
  const raw:{c:V,r:number}[]=[]
  const cone=(z:number)=>{
    const t=(z-Z-.02)/(1-Z-.02)
    return {r:R*(1-.74*t*t),y:R+.035*t*t}
  }
  const sheer=(z:number)=>.085*Math.max(0,Math.min(1,(.1-z)/.92))**2
  const sideways=(k:number)=>{
    const part:{c:V,r:number}[]=[]
    for(let i=0;i<=8;i++){
      const z=1-(1-Z-.02)*i/8,{r,y}=cone(z)
      part.push({c:[k*X,y,z],r})
    }
    for(let i=1;i<=10;i++){
      const z=Z+.02+(B-Z-.02)*i/10
      part.push({c:[k*X,R+sheer(z),z],r:R})
    }
    return part
  }
  raw.push(...sideways(-1))
  for(let i=1;i<24;i++){
    const a=Math.PI*i/24,z=B-X*Math.sin(a)
    raw.push({c:[-X*Math.cos(a),R+sheer(z),z],r:R})
  }
  raw.push(...sideways(1).reverse())
  let run=0
  const lengths=raw.map((p,i)=>i?run+=Math.hypot(...add(p.c,raw[i-1].c,-1)):0)
  return raw.map(({c,r},i):Station=>{
    const t=unit(add(raw[Math.min(raw.length-1,i+1)].c,raw[Math.max(0,i-1)].c,-1))
    const out=unit(cross([0,1,0],t))
    return {c,r,out,up:cross(t,out),u:lengths[i]/run}
  })
}
export const tubeLine=line()
// A point on the skin: `a` in degrees round the section, 0 outboard, 90 on top.
export function onTube(s:Station,a:number,lift=0):V{
  const q=a*Math.PI/180,r=s.r+lift
  return add(add(s.c,s.out,r*Math.cos(q)),s.up,r*Math.sin(q))
}
const mixed=(a:Station,b:Station,t:number):Station=>({r:a.r+(b.r-a.r)*t,u:a.u+(b.u-a.u)*t,
  c:add(a.c,add(b.c,a.c,-1),t),out:unit(add(a.out,add(b.out,a.out,-1),t)),up:unit(add(a.up,add(b.up,a.up,-1),t))})
// The station a share `u` of the way round, 0 at the port cone.
export function along(u:number):Station{
  let i=1
  while(i<tubeLine.length-1&&tubeLine[i].u<u)i++
  const a=tubeLine[i-1],b=tubeLine[i]
  return mixed(a,b,Math.max(0,Math.min(1,(u-a.u)/(b.u-a.u))))
}

// Paint of the tube, unrolled: along the boat across, round the section up.
function skin(){
  const w=1024,h=256,data=new Uint8Array(4*w*h)
  const white=[226,224,214],grey=[128,133,137],navy=[26,38,78],under=[150,153,154]
  const seams=[.085,.2,.34,.5,.66,.8,.915]
  for(let j=0;j<h;j++){
    // Row 0 is the outboard side; rows run up over the top and down inside.
    const a=360*j/h,low=a>180?a-360:a
    for(let i=0;i<w;i++){
      const u=i/w
      let c=low<-40?under:white
      if(low>-25&&low<-13||low>-9&&low<-5)c=navy
      if(low>24&&low<46)c=grey
      // Welded seams between panels and the lap along the top.
      const seam=Math.min(...seams.map(s=>Math.abs(u-s)))<.0016||Math.abs(low-118)<1.1
      const dirt=.93+.07*noise(u*90,j*.11)-.05*Math.max(0,noise(u*17,j*.045)-.55)
      const scuff=low<0&&low>-40?.95+.05*noise(u*240,j*.6):1
      const k=4*(j*w+i),f=dirt*scuff*(seam?.86:1)
      data[k]=c[0]*f;data[k+1]=c[1]*f;data[k+2]=c[2]*f;data[k+3]=255
    }
  }
  const map=new T.DataTexture(data,w,h)
  map.colorSpace=T.SRGBColorSpace
  map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=map.needsUpdate=true
  map.anisotropy=4
  return map
}

function tubes(){
  const n=32,p:number[]=[],uv:number[]=[],index:number[]=[]
  // Close both cones with a small dome.
  const first=tubeLine[0],last=tubeLine[tubeLine.length-1]
  const cap=(s:Station,k:number,r:number,z:number):Station=>({...s,r:s.r*r,c:add(s.c,[0,0,z*k]),u:s.u})
  const rings=[cap(first,1,.02,.045),cap(first,1,.62,.034),...tubeLine,cap(last,1,.62,.034),cap(last,1,.02,.045)]
  rings.forEach((s,i)=>{
    for(let j=0;j<=n;j++){
      p.push(...onTube(s,360*j/n))
      uv.push(s.u,j/n)
    }
    if(i)for(let j=0;j<n;j++){
      const a=(i-1)*(n+1)+j,b=a+n+1
      index.push(a,a+1,b,a+1,b+1,b)
    }
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// A board with eased edges, lying flat: x across, z along, y thick.
function board(x:number,y:number,z:number,ease:number){
  const s=new T.Shape(),a=x/2-ease,b=z/2-ease
  s.moveTo(-a,-z/2);s.lineTo(a,-z/2);s.quadraticCurveTo(x/2,-z/2,x/2,-b);s.lineTo(x/2,b)
  s.quadraticCurveTo(x/2,z/2,a,z/2);s.lineTo(-a,z/2);s.quadraticCurveTo(-x/2,z/2,-x/2,b)
  s.lineTo(-x/2,-b);s.quadraticCurveTo(-x/2,-z/2,-a,-z/2)
  const bevel=Math.min(.004,y/3)
  const g=new T.ExtrudeGeometry(s,{depth:y-2*bevel,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:5})
  g.rotateX(-Math.PI/2)
  g.translate(0,-y/2+bevel,0)
  return g
}

// The oar lies along +X from the pin of the rowlock, blade on edge.
function oar(alloy:T.Material,plastic:T.Material,grip:T.Material){
  const {length,inboard}=tender.oar,group=new T.Group()
  const lathe=(points:[number,number][],m:T.Material)=>{
    const g=new T.LatheGeometry(points.map(([x,r])=>new T.Vector2(r,x)),14)
    g.rotateZ(-Math.PI/2)
    const mesh=new T.Mesh(g,m)
    mesh.castShadow=true
    group.add(mesh)
    return mesh
  }
  lathe([[-inboard+.13,.0162],[.2,.0162],[.2,.0175],[.215,.0175],[.215,.0162],[length-inboard-.36,.0162]],alloy)
  lathe([[-inboard,.0],[-inboard,.016],[-inboard+.006,.0195],[-inboard+.11,.0185],[-inboard+.125,.0205],[-inboard+.135,.0165]],grip)
  // Sleeve with the collar that sits in the rowlock.
  lathe([[-.07,.0165],[-.065,.0205],[-.012,.0205],[-.01,.03],[.01,.03],[.012,.0205],[.065,.0205],[.07,.0165]],plastic)
  // Blade: a spoon moulded round the end of the tube, with a rib down the middle.
  const from=length-inboard-.40,s=new T.Shape()
  s.moveTo(0,-.019);s.bezierCurveTo(.07,-.022,.10,-.07,.19,-.074);s.lineTo(.37,-.07)
  s.quadraticCurveTo(.40,-.066,.40,-.04);s.lineTo(.40,.04);s.quadraticCurveTo(.40,.066,.37,.07)
  s.lineTo(.19,.074);s.bezierCurveTo(.10,.07,.07,.022,0,.019)
  const g=new T.ExtrudeGeometry(s,{depth:.004,bevelEnabled:true,bevelSize:.003,bevelThickness:.003,bevelSegments:2,curveSegments:8})
  g.translate(from,0,-.002)
  const blade=new T.Mesh(g,plastic)
  blade.castShadow=true
  group.add(blade)
  lathe([[from-.03,.0165],[from-.02,.021],[from+.05,.021],[from+.20,.012],[from+.33,.006],[from+.34,0]],plastic)
  return group
}

export function buildTender(){
  const group=new T.Group()
  group.name='Auxiliar hinchable'
  const rubber=new T.MeshStandardMaterial({map:skin(),roughness:.52,metalness:0})
  const grey=new T.MeshStandardMaterial({color:0x7d8388,roughness:.7})
  const dark=new T.MeshStandardMaterial({color:0x2b2e31,roughness:.8})
  const fabric=new T.MeshStandardMaterial({color:0x8e9498,roughness:.85,side:T.DoubleSide})
  const ply=new T.MeshStandardMaterial({color:0x9b7446,roughness:.42})
  const slat=new T.MeshStandardMaterial({color:0xb9bcbb,roughness:.6})
  const cord=new T.MeshStandardMaterial({color:0xd9d6ca,roughness:.9})
  const alloy=new T.MeshStandardMaterial({color:0xc2c7ca,roughness:.32,metalness:.92})
  const put=(g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0)=>{
    const mesh=new T.Mesh(g,m)
    mesh.position.set(x,y,z)
    mesh.castShadow=mesh.receiveShadow=true
    group.add(mesh)
    return mesh
  }
  put(tubes(),rubber)

  // Floor cloth, welded to the tubes below their middle, and the slats over it.
  const inside=tubeLine.filter(s=>s.c[2]<=Z+.03),p:number[]=[],index:number[]=[]
  inside.forEach((s,i)=>{
    const q=onTube(s,180-52)
    p.push(q[0],tender.floor+.03*Math.max(0,-s.c[2]-.5),q[2],0,tender.floor-.012,Math.max(B-X+R,Math.min(Z,q[2])))
    if(i)index.push(2*i-2,2*i,2*i-1,2*i-1,2*i,2*i+1)
  })
  const cloth=new T.BufferGeometry()
  cloth.setAttribute('position',new T.Float32BufferAttribute(p,3))
  cloth.setIndex(index)
  cloth.computeVertexNormals()
  put(cloth,fabric)
  for(const z of [-.5,-.27,-.04,.19,.42])put(board(z<-.4?.44:.58,.012,.13,.012),slat,0,tender.floor+.008,z)

  // Transom of coated plywood with the pad for an outboard clamp.
  const stern=put(board(.60,.026,.29,.06),ply,0,.165,Z)
  stern.rotation.x=Math.PI/2
  const pad=put(board(.20,.012,.15,.02),dark,0,.225,Z+.018)
  pad.rotation.x=Math.PI/2
  // Thwart: a varnished plank that slides into a sleeve on each tube.
  put(board(.66,.022,.17,.02),ply,0,tender.thwart.y,tender.thwart.z)
  for(const k of [-1,1])put(board(.06,.03,.19,.012),grey,k*.31,tender.thwart.y-.004,tender.thwart.z)

  // Grab line along the strake, through a holder every third of a metre.
  const holders=[.2,.265,.33,.395,.46,.54,.605,.67,.735,.8]
  const path:T.Vector3[]=[]
  for(let i=0;i<=180;i++){
    const u=holders[0]+(holders[holders.length-1]-holders[0])*i/180
    let k=0
    while(k<holders.length-2&&holders[k+1]<u)k++
    const f=(u-holders[k])/(holders[k+1]-holders[k]),sag=Math.sin(Math.PI*f)**2
    path.push(new T.Vector3(...onTube(along(u),35-9*sag,.009+.004*sag)))
  }
  put(new T.TubeGeometry(new T.CatmullRomCurve3(path),360,.0055,6),cord)
  const patch=new T.SphereGeometry(1,12,8)
  for(const u of holders){
    const s=along(u),at=onTube(s,35,.002),n=unit(add(at,s.c,-1))
    const m=put(patch,grey,...at)
    m.scale.set(.034,.034,.011)
    m.lookAt(at[0]+n[0],at[1]+n[1],at[2]+n[2])
  }
  // Carrying handle on the bow.
  const bow=along(.5),grab=[-.07,-.035,0,.035,.07].map(x=>{
    const q=onTube(bow,62,.012+.03*(1-(x/.07)**2))
    return new T.Vector3(x,q[1],q[2])
  })
  put(new T.TubeGeometry(new T.CatmullRomCurve3(grab),20,.008,6),dark)

  // Rowlocks: a moulded base on top of each tube and the pin the oar turns on.
  const pins:V[]=[],oars:T.Group[]=[]
  const base=new T.SphereGeometry(1,14,10),pin=new T.CapsuleGeometry(.008,.04,3,8)
  for(const k of [-1,1]){
    const s=tubeLine.find(q=>Math.sign(q.c[0])===k&&q.r===R&&Math.abs(q.c[2]-tender.lock)<.06)!
    const here:Station={...s,c:[s.c[0],s.c[1],tender.lock]}
    const at=onTube(here,68,.004),n=unit(add(at,here.c,-1))
    const m=put(base,grey,...at)
    m.scale.set(.05,.085,.018)
    m.lookAt(at[0]+n[0],at[1]+n[1],at[2]+n[2])
    const top=add(at,[0,1,0],.04)
    put(pin,grey,at[0],at[1]+.025,at[2])
    pins.push(top)
    const o=oar(alloy,grey,dark)
    o.position.set(...top)
    group.add(o)
    oars.push(o)
  }
  // The sea is one sheet that knows nothing about hulls: keep it out.
  dryTub(group,tubeLine.filter(s=>s.c[0]<0&&s.c[2]<=Z+.03).reverse().map(s=>[s.c[2],Math.max(.02,-s.c[0]),s.c[1]+.02] as const))
  const x=new T.Vector3(),y=new T.Vector3(),z=new T.Vector3(),m=new T.Matrix4()
  /** Points oar `i` (0 port, 1 starboard) from handle to blade along `d`. */
  function swing(i:number,d:V){
    x.set(...d).normalize()
    z.set(0,1,0).cross(x).normalize().negate()
    y.crossVectors(z,x)
    oars[i].quaternion.setFromRotationMatrix(m.makeBasis(x,y,z))
  }
  return {group,pins,swing}
}
