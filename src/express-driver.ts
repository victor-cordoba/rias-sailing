import * as T from 'three/webgpu'

// Original helmsman, in the same local units as the controls of each craft.
// Four rigid batches let the head turn independently of the hands and helm.
type P=[number,number,number]
type Row=[number,number,number,number?,number?]
const {PI,cos,sin,abs,exp}=Math
const tau=2*PI,navy=0x172637,rubber=0x111b23,steel=0xadc3c9
const skin=0xc78561,hair=0x2c2420,stubble=0x543c31,ivory=0xece6cc
const pow=(x:number,n:number)=>Math.sign(x)*abs(x)**n
const gaussian=(x:number)=>exp(-x*x)
function shade(a:number,b:number,t:number){
  const ch=(n:number)=>Math.round(T.MathUtils.lerp(a>>n&255,b>>n&255,t))
  return ch(16)<<16|ch(8)<<8|ch(0)
}

function weave(){
  const n=128,rgba=new Uint8Array(n*n*4)
  let seed=5721
  for(let i=0;i<n*n;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const shade=198+(seed>>>27)+((i+(i>>7))%2)*21
    rgba.set([shade,shade,shade,255],i*4)
  }
  const map=new T.DataTexture(rgba,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=map.needsUpdate=true
  return map
}

function model(){
  const positions:number[]=[],colors:number[]=[],uv:number[]=[],indices:number[]=[]
  const tint=new T.Color()
  function surface(n:number,m:number,sample:(a:number,t:number)=>[P,number,number?]){
    const start=positions.length/3
    for(let i=0;i<=m;i++)for(let j=0;j<n;j++){
      const [point,colour,shade=1]=sample(tau*j/n,i/m)
      positions.push(...point)
      tint.setHex(colour)
      colors.push(tint.r*shade,tint.g*shade,tint.b*shade)
      uv.push((point[0]+point[2]*.63)*3,point[1]*3)
      if(i){
        const a=start+i*n+j,b=start+i*n+(j+1)%n
        indices.push(a-n,a,b-n,b-n,a,b)
      }
    }
  }
  function loft(rows:Row[],colour:number,n=20,round=1,fold=0){
    surface(n,rows.length-1,(a,t)=>{
      const [y,w,d,z=0,x=0]=rows[Math.round(t*(rows.length-1))]
      const ripple=fold*sin(a*5+y*12)*sin(37*y+2*cos(a))
      return [[x+w*pow(sin(a),round)*(1+ripple),y,z-d*pow(cos(a),round)*(1+ripple)],
        colour,(.73+.27*Math.min(1,t*3))*(1+2.3*ripple)]
    })
  }
  function oval(x:number,y:number,z:number,w:number,h:number,d:number,c:number,n=12){
    surface(n,Math.ceil(n*.6),(a,t)=>{
      const b=PI*(t-.5),k=cos(b)
      return [[x+w*sin(a)*k,y+h*sin(b),z-d*cos(a)*k],c,.69+.31*t]
    })
  }
  function tube(p:P,q:P,r:number,c:number,end=r,fold=0){
    const axis=new T.Vector3(...q).sub(new T.Vector3(...p)).normalize()
    const x=new T.Vector3().crossVectors(axis,abs(axis.z)>.92?new T.Vector3(0,1,0):new T.Vector3(0,0,1)).normalize()
    const z=new T.Vector3().crossVectors(x,axis)
    surface(fold?20:8,fold?25:1,(a,t)=>{
      const crease=sin(25*t+2*sin(3*a))*sin(6*t+a*2)
      const w=(r+(end-r)*t)*(1+fold*crease)
      const pt=new T.Vector3(...p).lerp(new T.Vector3(...q),t)
        .addScaledVector(x,w*sin(a)).addScaledVector(z,-w*cos(a))
      return [[pt.x,pt.y,pt.z],c,fold?.77+.19*crease+.04*sin(7*a):1]
    })
  }
  function path(line:P[],r:number,c:number){
    for(let i=1;i<line.length;i++)tube(line[i-1],line[i],r,c)
  }
  function finish(parent:T.Group,name:string,roughness:number,map?:T.DataTexture){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    const material=new T.MeshStandardMaterial({vertexColors:true,roughness,side:T.DoubleSide})
    if(map){material.map=material.bumpMap=map;material.bumpScale=.0014}
    const mesh=new T.Mesh(geo,material)
    mesh.name=name
    parent.add(mesh)
    return mesh
  }
  return {surface,loft,oval,tube,path,finish}
}

function portrait(){
  const head=model(),{oval,tube,path}=head
  // Temple, cheekbone, hollow below the lower lip and squared jaw. Model
  // the bridge and orbital sockets directly in the face to avoid seams.
  const outline=[
    [.021,.03,.042,-.091],[.04,.072,.078,-.071],[.086,.114,.119,-.035],
    [.146,.138,.147,-.01],[.207,.156,.164,.006],[.26,.158,.168,.011],
    [.315,.159,.175,.013],[.373,.152,.172,.018],[.433,.125,.145,.022],
    [.476,.067,.088,.022],[.49,.006,.012,.022]
  ]
  head.surface(120,110,(a,t)=>{
    const at=t*(outline.length-1),j=Math.min(outline.length-2,Math.floor(at))
    const [y,w,d,centre]=outline[j].map((v,k)=>v+(outline[j+1][k]-v)*(at-j))
    const x=w*sin(a),u=abs(x),front=Math.max(0,cos(a))
    const zone=(cx:number,cy:number,rx:number,ry:number)=>gaussian((u-cx)/rx)*gaussian((y-cy)/ry)
    const brow=zone(.065,.306,.054,.022),socket=zone(.067,.265,.046,.023)
    const cheek=zone(.093,.209,.048,.036),nose=zone(0,.219,.024,.078)
    const muzzle=zone(0,.135,.07,.04),chin=zone(0,.063,.062,.023)
    const cleft=.114+.0025*gaussian((u-.021)/.016)-.003*gaussian((u-.057)/.018)
    const lip=zone(0,cleft+.007,.047,.007)+zone(0,cleft-.009,.043,.008)
    const seam=zone(0,cleft,.049,.0038)
    const wing=zone(.022,.188,.014,.014),nostril=zone(.018,.179,.009,.005)
    const philtrum=zone(0,.152,.007,.018)
    const tip=zone(0,.196,.022,.021)
    const z=centre-d*pow(cos(a),.75)-front*(.024*brow-.014*socket+.024*cheek+.046*nose+.024*muzzle+.017*chin+
      .027*tip+.018*wing-.006*nostril+.008*lip-.006*seam-.005*philtrum)
    const grain=sin(87*a+101*t)*sin(321*t-18*a)
    const beard=T.MathUtils.smoothstep(.085+.103*(u/.15)**1.4+.009*grain-y,-.025,.027)
    const shadow=zone(0,.149,.065,.016)+.42*zone(.05,.132,.022,.02)
    const density=Math.min(1,beard*.86+.65*shadow)*T.MathUtils.smoothstep(front,.1,.54)
    const tissue=Math.min(1,.87*lip+seam)*front
    const tone=shade(shade(skin,stubble,density),0x9b4d42,tissue)
    const light=(.76+.2*front+(.04+.14*density)*grain)*(1-.42*socket-.26*zone(.03,.173,.044,.012)-.52*nostril-.54*seam)
    return [[x,y,z],tone,light]
  })
  for(const k of [-1,1]){
    oval(k*.157,.213,.01,.029,.058,.039,skin,16)
    oval(k*.166,.221,-.013,.012,.036,.021,0x98533b)
    oval(k*.165,.209,-.028,.009,.014,.008,0xce8761)
    oval(k*.067,.26,-.151,.031,.012,.012,0xcebeac,16)
    oval(k*.064,.26,-.161,.011,.011,.004,0x332a23)
    oval(k*.062,.264,-.165,.003,.003,.002,ivory,8)
    path([[k*.029,.296,-.174],[k*.068,.307,-.167],[k*.098,.305,-.148],[k*.119,.293,-.128]],.008,hair)
    path([[k*.037,.26,-.158],[k*.059,.271,-.164],[k*.08,.27,-.161],[k*.1,.259,-.15]],.003,stubble)
    tube([k*.148,.299,-.045],[k*.143,.178,-.045],.017,hair,.008)
  }
  // A swept-back hairline, cropped temples and separate combed ridges.
  head.surface(152,32,(a,t)=>{
    const front=Math.max(0,cos(a)),line=.243+.119*front-.081*Math.max(0,-cos(a))
    const arc=t*PI*.5,streak=sin(43*a+12*t+sin(7*a))
    const wave=sin(16*a+4*t+sin(6*a))
    const r=cos(arc)**.72*(1+.012*streak+.015*wave)
    const x=.177*sin(a)*r+.009*t
    const y=line+(.516-line)*sin(arc)+r*(.009*wave+.004*streak+.012*sin(a))
    const z=.021-.197*cos(a)*r+.02*t
    return [[x,y,z],hair,.94+.28*streak+.22*wave]
  })
  for(let j=-19;j<=19;j++){
    const k=j/19,x=.149*k,r=Math.sqrt(1-.62*k*k)
    const line:P[]=[]
    for(let i=0;i<=8;i++){
      const a=i*.237
      line.push([x+.031*sin(a),.368-.054*k*k+.155*r*sin(a),.021-.19*r*cos(a)])
    }
    path(line,.0027,j%4?0x392e26:0x554337)
  }
  return head
}

function glasses(){
  const glass=model(),{tube,path}=glass
  const brass=0x9a7d53
  for(const k of [-1,1]){
    // Wrapped, squarish lenses. The gradient and small amber windows
    // reflect the night sky, dark water and freighter deck lamps.
    function lens(a:number,r:number):P{
      const x=.076+.061*r*pow(sin(a),.67),y=.041*r*pow(cos(a),.72)
      return [k*x,y+.06*(x-.076),-.206+.057*(x/.142)**2+.009*r*r]
    }
    glass.surface(48,15,(a,t)=>{
      const p=lens(a,t),y=p[1],u=abs(p[0])
      const gleam=gaussian((y-.15*u-.004)/.004)
      const lamp=gaussian((y+.004)/.002)*Math.max(0,sin(408*u))**3
      const sky=shade(0x081626,0x42617a,T.MathUtils.smoothstep(y,-.006,.043))
      const tone=shade(shade(sky,0xa9c9d2,gleam*.58),0xf6b36c,lamp*.85)
      return [p,tone,.75+.21*cos(12*a*t)+.14*sin(123*y)]
    })
    path(Array.from({length:49},(_,i)=>lens(tau*i/48,1)),.006,rubber)
    path(Array.from({length:14},(_,i)=>lens(tau*(i-6)/48,1)),.0026,brass)
    path([[k*.141,.017,-.144],[k*.164,.02,-.119],[k*.167,.015,.011],[k*.16,-.014,.046]],.007,rubber)
    tube([k*.145,.019,-.147],[k*.16,.021,-.132],.005,brass)
  }
  tube([-.017,.016,-.206],[.017,.016,-.206],.005,brass)
  tube([-.029,.035,-.203],[.029,.035,-.203],.003,rubber)
  return glass
}

function cap(){
  const hat=model()
  hat.loft([[.34,.169,.19,.018],[.374,.18,.197,.017],[.414,.182,.201,.01],
    [.467,.207,.223,-.009],[.495,.208,.22,-.014],[.523,.185,.204,-.014],
    [.536,.013,.014,-.014]],ivory,36)
  hat.loft([[.346,.18,.199,.016],[.414,.185,.204,.008]],navy,32)
  hat.oval(0,.353,-.168,.163,.013,.127,rubber,32)
  hat.oval(0,.383,-.195,.023,.024,.006,0xb8994a)
  hat.path([[-.131,.37,-.129],[-.082,.362,-.17],[0,.36,-.19],[.082,.362,-.17],[.131,.37,-.129]],.005,0xb8994a)
  return hat
}

function oilskins(jet:boolean){
  const cloth=model(),{loft,oval,path,tube}=cloth
  const shell=jet?0x1f6e71:0x2f4453,vest=0xd25d27
  // Straddle the saddle on the PWC. On the launch the thighs rest on
  // the central seat behind the console, with heels braced on the sole.
  const seat=jet?1.42:1.22,forward=jet?-.086:0
  const z=(d:number)=>d+forward
  oval(0,seat+.012,.65,jet?.51:.41,.028,.352,0x0a141c)
  for(const k of [-1,1]){
    const hip:P=[k*(jet?.42:.164),seat+.114,.672]
    const knee:P=[k*(jet?.784:.292),jet?1.29:1.281,jet?-.32:-.127]
    const ankle:P=[k*(jet?.872:.286),jet?.902:.914,jet?.44:.09]
    tube(hip,knee,.194,navy,.149,.07)
    oval(...knee,.149,.155,.145,0x1a2732)
    tube(knee,ankle,.129,navy,.086,.06)
    oval(ankle[0],ankle[1]-.032,ankle[2]-.091,.118,.088,.231,rubber)
    tube([k*(jet?.625:.367),seat+.125,.516],[k*(jet?.922:.433),knee[1],knee[2]],.009,0x657989)
  }
  // Compression creases at the belt and along the shoulder seams are
  // in the geometry, so the moving key produces highlights on the folds.
  loft([[seat+.016,.255,.19,.68],[seat+.11,.359,.235,.655],[1.653,.342,.231,z(.555)],
    [1.723,.33,.214,z(.51)],[1.788,.353,.219,z(.478)],[1.832,.342,.217,z(.456)],
    [2.002,.359,.221,z(.37)],[2.168,.396,.203,z(.308)],[2.25,.391,.172,z(.257)],
    [2.312,.288,.142,z(.224)],[2.334,.144,.118,z(.208)]],shell,36,.79,.062)
  loft([[2.202,.151,.155,z(.232)],[2.355,.126,.128,z(.19)],[2.5,.107,.111,z(.184)]],0x995f49)
  loft([[1.587,.329,.213,z(.572)],[1.638,.363,.252,z(.562)],[1.799,.359,.261,z(.478)],
    [1.927,.378,.27,z(.418)],[2.089,.398,.261,z(.334)],[2.216,.417,.243,z(.27)],
    [2.302,.357,.202,z(.239)],[2.352,.205,.157,z(.218)],[2.349,.139,.113,z(.216)]],vest,40,.77,.029)
  // A shaded collar well, raised storm collar and piping under the jaw.
  loft([[2.282,.214,.181,z(.224)],[2.368,.221,.178,z(.222)],
    [2.417,.181,.155,z(.207)],[2.402,.123,.116,z(.204)]],navy,32,.88)
  loft([[2.365,.221,.18,z(.222)],[2.383,.209,.174,z(.218)]],0x53616b,32,.88)
  loft([[1.714,.372,.271,z(.524)],[1.793,.374,.278,z(.482)]],rubber,36,.77)
  loft([[1.75,.378,.277,z(.503)],[1.76,.378,.277,z(.497)]],0x62686b,36,.77)
  const zip:P[]=[[0,1.626,z(.303)],[0,1.797,z(.203)],[0,1.933,z(.139)],
    [0,2.086,z(.06)],[0,2.216,z(.012)],[0,2.34,z(.031)]]
  path(zip,.022,navy)
  path(zip.map(([x,y,p])=>[x,y,p-.018]),.006,steel)
  tube([0,2.287,z(.001)],[.023,2.216,z(-.013)],.014,steel,.009)
  oval(0,1.76,z(.211),.077,.052,.028,0x39454b)
  for(const k of [-1,1]){
    // Double webbing crossing the shoulders, retroreflective tabs and
    // the lower attachment loop stay visible from the chase camera.
    const belt:P[]=[[k*.207,1.77,z(.716)],[k*.236,2.012,z(.607)],[k*.244,2.22,z(.485)],
      [k*.244,2.293,z(.411)],[k*.229,2.338,z(.265)],[k*.243,2.294,z(.092)],
      [k*.24,2.204,z(.056)],[k*.223,2.014,z(.138)],[k*.198,1.773,z(.263)]]
    path(belt,.039,navy)
    for(const [a,b] of [[1,2],[6,7]])tube(belt[a],belt[b],.042,ivory)
    tube([k*.27,2.035,z(.175)],[k*.184,2.047,z(.144)],.014,0x8f3218)
    tube([k*.266,1.929,z(.22)],[k*.174,1.945,z(.165)],.012,0xab3b1c)
    const shoulder:P=[k*.388,2.173,z(.312)],elbow:P=[k*(jet?.616:.516),1.822,.158]
    const wrist:P=[k*(jet?.695:.344),jet?1.99:1.901,jet?-.349:-.232]
    oval(...shoulder,.147,.153,.146,shell,18)
    tube(shoulder,elbow,.146,shell,.113,.098)
    oval(...elbow,.117,.13,.123,shell)
    tube(elbow,wrist,.116,shell,.075,.093)
    const point=(a:P,b:P,t:number):P=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
    tube(point(shoulder,elbow,.34),point(shoulder,elbow,.48),.158,0xd8d7bf,.153)
    tube(point(elbow,wrist,.776),wrist,.094,rubber,.081)
    tube(point(elbow,wrist,.786),point(elbow,wrist,.833),.096,0x829096)
    // Fingers curl around the horizontal grips of the waterjet or the
    // actual steering rim of the launch, with opposing thumbs behind.
    if(jet){
      oval(k*.695,2.061,-.433,.129,.072,.091,rubber)
      for(let i=0;i<4;i++){
        const x=k*(.608+i*.058)
        tube([x,2.081,-.471],[x,2.011,-.536],.031,0xb57654,.026)
        tube([x,2.011,-.536],[x,1.965,-.499],.026,skin,.022)
        oval(x,2.011,-.536,.026,.027,.025,skin)
      }
      tube([k*.596,2.037,-.39],[k*.567,1.968,-.442],.038,skin,.028)
    }else{
      oval(k*.351,1.914,-.297,.079,.128,.091,rubber)
      for(let i=0;i<4;i++){
        const a=.096+i*.169,x=.328*cos(a),y=1.8+.31*sin(a),p=-.29-.094*sin(a)
        tube([k*(x+.058),y,p-.023],[k*x,y,p-.066],.029,0xac7052,.026)
        oval(k*x,y,p-.066,.027,.027,.027,skin)
        tube([k*x,y,p-.066],[k*(x-.048),y-.019,p-.042],.026,skin,.021)
      }
      tube([k*.306,1.949,-.265],[k*.249,1.926,-.316],.037,skin,.026)
    }
  }
  return cloth
}

export function expressDriver(parent:T.Group,jet:boolean){
  const face=new T.Group(),hat=new T.Group(),visor=new T.Group()
  face.name='Augacero · patrón'
  face.position.set(0,2.353,jet?.092:.181)
  if(jet)face.scale.set(1.18,1,1.29)
  face.add(hat,visor)
  parent.add(face)
  const texture=weave()
  const coat=oilskins(jet).finish(parent,'Patrón · equipo de agua',.61,texture)
  const head=portrait().finish(face,'Patrón · retrato',.67,texture)
  const peak=cap().finish(hat,'Patrón · gorra',.63,texture)
  const glassesMesh=glasses().finish(visor,'Patrón · gafas',.21)
  glassesMesh.material.metalness=.28
  // The hull owns the top-level coat. Release the three articulated
  // meshes and their shared textile when that batch is disposed.
  coat.material.addEventListener('dispose',()=>{
    for(const m of [head,peak,glassesMesh]){
      m.geometry.dispose()
      m.material.dispose()
    }
    texture.dispose()
  })
  return {coat,face,hat,visor}
}
