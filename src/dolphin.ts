import * as T from 'three/webgpu'
import {gasparKit,nape} from './gaspar-kit.ts'
import {noise} from './noise.ts'

// Original bottlenose dolphin. Metres, -Z to the tip of the rostrum.
// Each section is [z, centre height, half breadth, half depth].
type Ring=[number,number,number,number]
type XYZ=[number,number,number]
const stations:Ring[]=[
  [-1.405,-.087,.005,.004],[-1.39,-.087,.039,.022],[-1.338,-.087,.062,.039],
  [-1.223,-.079,.075,.054],[-1.18,-.065,.094,.068],[-1.147,-.025,.119,.11],
  [-1.104,.004,.135,.148],[-1.043,.021,.16,.188],[-.97,.03,.18,.22],
  [-.87,.035,.202,.245],[-.75,.035,.22,.262],[-.54,.028,.246,.288],
  [-.305,.017,.263,.31],[-.078,.016,.262,.314],[.116,.017,.25,.302],
  [.32,.021,.219,.269],[.54,.018,.168,.215],[.715,.006,.118,.158],
  [.885,-.017,.079,.111],[1.05,-.035,.054,.093],[1.207,-.061,.05,.063],
  [1.29,-.065,.049,.043],[1.338,-.069,.028,.012],[1.358,-.069,.002,.002]
]
const blend=T.MathUtils.smoothstep

// Round the profile between the measured sections. Both ends stay put.
function fair(rows:Ring[],steps:number){
  const out:Ring[]=[]
  for(let i=0;i<rows.length-1;i++)for(let k=0;k<steps;k++){
    const t=k/steps,a=rows[Math.max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[Math.min(rows.length-1,i+2)]
    const at=(j:number)=>b[j]+.5*t*(c[j]-a[j]+t*(2*a[j]-5*b[j]+4*c[j]-d[j]+t*(3*(b[j]-c[j])+d[j]-a[j])))
    // The longitudinal station must advance, even beside a short interval.
    out.push([b[0]+(c[0]-b[0])*t,at(1),Math.max(.002,at(2)),Math.max(.002,at(3))])
  }
  out.push(rows[rows.length-1])
  return out
}

// Wet hide: broad mottling, faint pores and the pale parallel rake marks
// that bottlenose dolphins leave on each other. Tiles along the body.
function hide(){
  const w=512,h=256,shade=new Float32Array(w*h),rough=new Float32Array(w*h)
  let seed=6271
  const random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w,v=y/h
    const wrap=(n:number)=>{
      const a=noise(u*n,v*n*.5),b=noise((u-1)*n,v*n*.5)
      return a+(b-a)*blend(u,.8,1)
    }
    const cloud=.6*wrap(7)+.4*wrap(23)
    shade[y*w+x]=.85+.17*cloud+.035*(random()-.5)
    rough[y*w+x]=.66+.5*(wrap(11)-.5)+.12*random()
  }
  for(let i=0;i<46;i++){
    const x=random()*w,y=20+random()*(h-40),a=(random()-.5)*1.7,length=18+random()*66
    const teeth=2+Math.floor(random()*4),pale=.05+.11*random(),bend=(random()-.5)*.016
    for(let j=0;j<teeth;j++)for(let t=0;t<length;t+=.5){
      const angle=a+bend*t
      const px=Math.round(x+t*Math.cos(angle)-j*3.4*Math.sin(a)+w)%w
      const py=Math.round(y+t*Math.sin(angle)+j*3.4*Math.cos(a))
      if(py<0||py>=h)continue
      const k=py*w+px
      shade[k]=Math.max(shade[k],1.0+pale*Math.sin(Math.PI*t/length))
      rough[k]=1
    }
  }
  const pack=(field:Float32Array)=>{
    const data=new Uint8Array(w*h*4)
    for(let i=0;i<w*h;i++){
      data[4*i]=data[4*i+1]=data[4*i+2]=Math.min(255,Math.max(0,field[i]*218))
      data[4*i+3]=255
    }
    const map=new T.DataTexture(data,w,h)
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.magFilter=T.LinearFilter
    map.minFilter=T.LinearMipmapLinearFilter
    map.generateMipmaps=map.needsUpdate=true
    map.anisotropy=4
    return map
  }
  return {shade:pack(shade),rough:pack(rough),users:0}
}
let coat:ReturnType<typeof hide>|undefined

export function dolphin(gaspar=false){
  const p:number[]=[],indices:number[]=[],colors:number[]=[],uv:number[]=[]
  const top=new T.Color(gaspar?0x3d464e:0x363f48),flank=new T.Color(gaspar?0x77838b:0x6b7780)
  const belly=new T.Color(0xc9c4bb),ink=new T.Color(0x0c1014),glint=new T.Color(0xe6eef0)
  const skin=new T.Color(),tail=new T.Color(0x3a444c),socket=new T.Color(0x2b3238)
  function loft(n:number,sides:number,at:(i:number,c:number,s:number)=>[XYZ,T.Color],reverse=false){
    const start=p.length/3
    for(let i=0;i<n;i++)for(let j=0;j<sides;j++){
      const a=j*2*Math.PI/sides
      const [[x,y,z],col]=at(i,Math.cos(a),Math.sin(a))
      p.push(x,y,z)
      colors.push(col.r,col.g,col.b)
      uv.push(z*.52,Math.acos(Math.max(-1,Math.min(1,Math.cos(a))))/Math.PI)
      if(i===n-1)continue
      const v=start+i*sides+j,w=start+i*sides+(j+1)%sides
      if(reverse)indices.push(v,w,v+sides,w,w+sides,v+sides)
      else indices.push(v,v+sides,w,w,v+sides,w+sides)
    }
  }
  const sections=fair(stations,3)
  loft(sections.length,48,(i,c,s)=>{
    const [z,h,w,d]=sections[i]
    // A pale lower jaw, dark cape and the fine line swept back from each eye.
    const drift=.17*(noise(z*5+40,s*3+9)-.5)
    const cape=c+drift+.18*Math.sin((z+.4)*4)-.15*Math.cos(z*7)
    skin.copy(flank).lerp(top,blend(cape,-.2,.7))
    skin.lerp(belly,1-blend(c+drift,-.86,-.3))
    // The blaze of paler skin that sweeps up behind the eye.
    skin.lerp(flank,.45*Math.exp(-(((z+.52+.35*c)/.16)**2))*blend(c,-.2,.3)*(1-blend(c,.5,.85)))
    if(z<-.89)skin.lerp(ink,.18*(1-blend(Math.abs(c+.15),0,.44)))
    if(gaspar&&z>.024&&z<.455&&s>.33&&c>.36)skin.lerp(glint,.11)
    return [[s*w,h+c*d,z],skin]
  })
  // Rounded aerofoil sections, with a nick in the trailing edge of the
  // fictional guest's fin. Both flukes flex vertically with the peduncle.
  const dorsal:Ring[]=[
    [.244,-.218,.415,.064],[.31,-.11,.34,.045],[.356,-.047,.261,.033],
    [.42,.003,.225,.026],[.465,.052,gaspar?.177:.22,.022],
    [.492,.083,.224,.018],[.537,.136,.239,.013],[.573,.211,.263,.006],[.575,.26,.265,.002]
  ]
  const fin=fair(dorsal,3)
  loft(fin.length,20,(i,c,s)=>{
    const [y,a,b,w]=fin[i]
    return [[s*w,y,a+(b-a)*(.5-.5*c)],top]
  })
  const limbs:[number,number][]=[]
  for(const sign of [-1,1]){
    const root=p.length/3
    const flukes:number[][]=[
      [0,1.206,1.352,.041,-.071],[.046,1.193,1.416,.044,-.071],
      [.129,1.204,1.441,.035,-.067],[.213,1.244,1.437,.027,-.061],
      [.307,1.316,1.452,.017,-.067],[.36,1.398,1.461,.008,-.084],
      [.389,1.46,1.467,.002,-.091]
    ]
    const flipper:number[][]=[
      [.148,-.836,-.397,.044,-.114],[.231,-.774,-.467,.045,-.146],
      [.302,-.704,-.479,.033,-.18],[.376,-.601,-.42,.024,-.232],
      [.444,-.49,-.377,.016,-.286],[.47,-.416,-.363,.01,-.304],[.485,-.36,-.358,.002,-.307]
    ]
    for(const rows of [flukes,flipper])loft(rows.length,14,(i,c,s)=>{
      const [x,a,b,w,y]=rows[i]
      skin.copy(tail).lerp(flank,Math.max(-s,0)*.7)
      return [[sign*x,y+s*w,a+(b-a)*(.5-.5*c)],skin]
    },sign>0)
    limbs.push([root,p.length/3])
  }
  function oval(x:number,y:number,z:number,w:number,h:number,l:number,col:T.Color){
    loft(9,12,(i,c,s)=>{
      const a=Math.PI*(i/8-.5),b=Math.cos(a)
      return [[x+b*s*w,y+c*b*h,z+Math.sin(a)*l],col]
    })
  }
  oval(0,.309,-.618,.028,.008,.042,ink)
  for(const sign of [-1,1]){
    // A dark, wet eye in a soft socket, with one small catchlight.
    oval(.186*sign,.004,-.868,.021,.026,.042,socket)
    oval(.198*sign,.004,-.869,.013,.0145,.019,ink)
    oval(.2095*sign,.01,-.876,.002,.003,.0035,glint)
    const lip=[
      [.006,-.09,-1.407],[.04,-.089,-1.39],[.062,-.09,-1.338],[.075,-.087,-1.223],
      [.091,-.08,-1.18],[.106,-.077,-1.147],[.127,-.063,-1.104],
      [.15,-.05,-1.043],[.169,-.043,-.97],[.19,-.041,-.875]
    ]
    loft(lip.length,6,(i,c,s)=>{
      const [x,y,z]=lip[i]
      return [[sign*x+s*.004,y+c*.005,z],ink]
    })
  }
  const geo=new T.BufferGeometry()
  const verts=new T.BufferAttribute(new Float32Array(p),3)
  geo.setAttribute('position',verts)
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  geo.boundingSphere=new T.Sphere(new T.Vector3(),1.65)
  const normal=geo.getAttribute('normal'),original=normal.array.slice()
  const wet=coat??=hide()
  wet.users++
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.42,metalness:0,
    map:wet.shade,roughnessMap:wet.rough,bumpMap:wet.shade,bumpScale:.35})
  const body=new T.Mesh(geo,mat)
  body.name=gaspar?'Gaspar':'Arroaz'
  const weights=new Float32Array(p.length/3)
  for(let i=0;i<weights.length;i++)weights[i]=blend(p[3*i+2],.024,1.42)
  function flex(phase:number,power=1){
    const a=Math.sin(phase)*.215*power,b=Math.cos(phase)*.255*power
    for(let i=0;i<weights.length;i++){
      const w=weights[i]
      if(!w)continue
      const k=i*3,z=p[k+2]
      // A travelling wave with a separate angle of attack on the flukes.
      const t=blend(z,1.14,1.32)
      verts.setY(i,p[k+1]+w*a+b*t*(z-1.21))
      const slope=4.29*Math.sqrt(w)*(1-Math.sqrt(w))*a+t*b
      const nx=original[k],ny=original[k+1],nz=original[k+2]-slope*ny
      const length=Math.sqrt(nx*nx+ny*ny+nz*nz)||1
      normal.setXYZ(i,nx/length,ny/length,nz/length)
    }
    verts.needsUpdate=normal.needsUpdate=true
  }
  // Dolphins with free neck vertebrae, as bottlenoses have, can look down
  // their own chest. The flippers stay with the shoulders.
  const neck=new Float32Array(p.length/3)
  for(let i=0;i<neck.length;i++)neck[i]=limbs.some(([a,b])=>i>=a&&i<b)?0:1-blend(p[3*i+2],nape.from,nape.to)
  let bowed=0
  function nod(angle:number){
    if(angle===bowed)return
    bowed=angle
    for(let i=0;i<neck.length;i++){
      if(!neck[i])continue
      const k=3*i,c=Math.cos(angle*neck[i]),n=Math.sin(angle*neck[i])
      const y=p[k+1]-nape.y,z=p[k+2]-nape.z
      verts.setXYZ(i,p[k],nape.y+y*c+z*n,nape.z-y*n+z*c)
      normal.setXYZ(i,original[k],original[k+1]*c+original[k+2]*n,original[k+2]*c-original[k+1]*n)
    }
    verts.needsUpdate=normal.needsUpdate=true
    own?.nod(angle)
  }
  const own=gaspar?gasparKit():undefined
  if(own)body.add(own.kit)
  return {body,flex,nod,music:own?.music,dispose(){
    own?.dispose()
    geo.dispose()
    mat.dispose()
    if(--wet.users)return
    wet.shade.dispose()
    wet.rough.dispose()
    if(coat===wet)coat=undefined
  }}
}
