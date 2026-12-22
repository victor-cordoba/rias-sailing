import * as T from 'three/webgpu'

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
export function dolphin(gaspar=false,spy=false){
  const p:number[]=[],indices:number[]=[],colors:number[]=[]
  const top=new T.Color(gaspar?0x536979:0x455d70),flank=new T.Color(gaspar?0xa6b5bf:0x95a9b7)
  const belly=new T.Color(0xe4e7e1),ink=new T.Color(0x16283a),glint=new T.Color(0xf0ffff)
  const skin=new T.Color(),tail=new T.Color(0x536e83)
  function loft(n:number,sides:number,at:(i:number,c:number,s:number)=>[XYZ,T.Color],reverse=false){
    const start=p.length/3
    for(let i=0;i<n;i++)for(let j=0;j<sides;j++){
      const a=j*2*Math.PI/sides
      const [[x,y,z],col]=at(i,Math.cos(a),Math.sin(a))
      p.push(x,y,z)
      colors.push(col.r,col.g,col.b)
      if(i===n-1)continue
      const v=start+i*sides+j,w=start+i*sides+(j+1)%sides
      if(reverse)indices.push(v,w,v+sides,w,w+sides,v+sides)
      else indices.push(v,v+sides,w,w,v+sides,w+sides)
    }
  }
  loft(stations.length,32,(i,c,s)=>{
    const [z,h,w,d]=stations[i]
    // A pale lower jaw, dark cape and the fine line swept back from each eye.
    const cape=c+.18*Math.sin((z+.4)*4)-.15*Math.cos(z*7)
    skin.copy(flank).lerp(top,blend(cape,-.26,.76))
    skin.lerp(belly,1-blend(c,-.66,-.23))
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
  loft(dorsal.length,16,(i,c,s)=>{
    const [y,a,b,w]=dorsal[i]
    return [[s*w,y,a+(b-a)*(.5-.5*c)],top]
  })
  for(const sign of [-1,1]){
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
  }
  function oval(x:number,y:number,z:number,w:number,h:number,l:number,col:T.Color){
    loft(9,12,(i,c,s)=>{
      const a=Math.PI*(i/8-.5),b=Math.cos(a)
      return [[x+b*s*w,y+c*b*h,z+Math.sin(a)*l],col]
    })
  }
  oval(0,.309,-.618,.028,.008,.042,ink)
  for(const sign of [-1,1]){
    oval(.199*sign,.004,-.869,.014,.018,.026,ink)
    oval(.212*sign,.011,-.879,.003,.004,.005,glint)
    const lip=[
      [.006,-.09,-1.407],[.04,-.089,-1.39],[.062,-.09,-1.338],[.075,-.087,-1.223],
      [.091,-.08,-1.18],[.106,-.077,-1.147],[.127,-.063,-1.104],
      [.15,-.05,-1.043],[.169,-.043,-.97],[.19,-.041,-.875]
    ]
    loft(lip.length,6,(i,c,s)=>{
      const [x,y,z]=lip[i]
      return [[sign*x+s*.004,y+c*.005,z],ink]
    })
    if(spy){
      const trim=new T.Color(0xf4b134),glass=new T.Color(0x081729)
      oval(.19*sign,.021,-.89,.059,.096,.159,trim)
      oval(.213*sign,.021,-.89,.052,.083,.144,glass)
      oval(.26*sign,.043,-.909,.008,.009,.07,glint)
    }
  }
  if(spy)loft(4,24,(i,c,s)=>[[.216*s,.032+.273*c,-.862+i*.019],ink])
  const geo=new T.BufferGeometry()
  const verts=new T.BufferAttribute(new Float32Array(p),3)
  geo.setAttribute('position',verts)
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  geo.boundingSphere=new T.Sphere(new T.Vector3(),1.65)
  const normal=geo.getAttribute('normal'),original=normal.array.slice()
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.265,metalness:.04})
  const body=new T.Mesh(geo,mat)
  body.name=spy?'Agente Gaspar':gaspar?'Gaspar':'Arroaz'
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
  return {body,flex,dispose(){geo.dispose();mat.dispose()}}
}
