import * as T from 'three/webgpu'

// Original procedural scenery, NOT surveyed footprints. Local metres, +X east,
// +Z south from 42.244 N, 8.728 W. Replace each group as verified data arrives.
export const portObstacles: Array<{x:number,z:number,radius:number}> = []

type Point = [number,number,number]
type Kind = 'box'|'hull'|'tree'|'facade'|'house'
type Instance = {matrix:T.Matrix4,color:number}

// One neutral window atlas per building scale, tinted per instance. The top
// and bottom faces use the pale margin. No aerial imagery or online textures.
function windows(rows:number){
  const canvas=document.createElement('canvas')
  canvas.width=256
  canvas.height=rows*32
  const c=canvas.getContext('2d')!
  c.fillStyle='#f4f4f0'
  c.fillRect(0,0,256,canvas.height)
  for(let y=0;y<rows;y++){
    c.fillStyle='#d2d3ce'
    c.fillRect(0,y*32+28,256,2)
    for(let x=0;x<8;x++){
      c.fillStyle=['#798a92','#c5cacc','#66787f','#949ea1'][(x*7+y*(3+x))%4]
      c.fillRect(x*32+7,y*32+6,18,17)
      c.fillStyle='#58636a'
      c.fillRect(x*32+7,y*32+6,18,3)
      c.fillStyle='#fcfcf9'
      c.fillRect(x*32+15,y*32+8,1,15)
      c.fillRect(x*32+4,y*32+23,24,2)
    }
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=2
  return new T.MeshStandardMaterial({map,roughness:.83})
}

export function buildPort(scene:T.Scene,height:(x:number,z:number)=>number):void{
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
  const leaf=[0x354c34,0x40593b,0x485839,0x53633c,0x294338]
  const box=new T.BoxGeometry()
  const facade=new T.BoxGeometry()
  const uv=facade.attributes.uv
  for(const i of [2,3])for(let j=0;j<4;j++)uv.setXY(4*i+j,.01,.01)
  const hull=new T.SphereGeometry(1,16,10)
  const p=hull.attributes.position
  for(let i=0;i<p.count;i++){
    const z=p.getZ(i)
    p.setXYZ(i,p.getX(i)*(.49+.16*z),Math.min(.4,p.getY(i))*.9,z*.5)
  }
  hull.computeVertexNormals()
  const geometries={box,hull,facade,house:facade,tree:new T.IcosahedronGeometry(.5,1)}
  const matte=new T.MeshStandardMaterial({roughness:.85})
  const materials={box:matte,hull:matte,facade:windows(7),house:windows(3),tree:matte}
  const batches: Record<Kind,Instance[]>={box:[],hull:[],facade:[],house:[],tree:[]}
  const pose=new T.Object3D()
  const up=new T.Vector3(0,1,0)
  function add(kind:Kind,color:number){
    pose.updateMatrix()
    batches[kind].push({matrix:pose.matrix.clone(),color})
  }
  function area(x0:number,z0:number,a:number){
    const ca=Math.cos(a),sa=Math.sin(a)
    const at=(x:number,z:number)=>({x:x0+x*ca+z*sa,z:z0-x*sa+z*ca})
    function put(color:number,x:number,y:number,z:number,w:number,h:number,d:number,kind:Kind='box'){
      const q=at(x,z)
      pose.position.set(q.x,y,q.z)
      pose.rotation.set(0,a,0)
      pose.scale.set(w,h,d)
      add(kind,color)
    }
    function beam(col:number,b:Point,e:Point,width:number){
      const start=at(b[0],b[2]),end=at(e[0],e[2])
      const v=new T.Vector3(end.x-start.x,e[1]-b[1],end.z-start.z)
      pose.position.set((start.x+end.x)/2,(b[1]+e[1])/2,(start.z+end.z)/2)
      pose.scale.set(width,v.length(),width)
      pose.quaternion.setFromUnitVectors(up,v.normalize())
      add('box',col)
    }
    function solid(x:number,z:number,w:number,d:number){
      // Circle chains cover the length of a pier without closing its channel.
      const radius=Math.min(w,d)*.5
      const count=Math.ceil(Math.max(w,d)/(2*radius))
      for(let i=0;i<count;i++){
        const delta=count===1?0:(i/(count-1)-.5)*Math.abs(w-d)
        portObstacles.push({...at(x+(w>d?delta:0),z+(w>d?0:delta)),radius})
      }
    }
    function quay(x:number,z:number,w:number,d:number,top=2.8){
      solid(x,z,w,d)
      put(0x6a6962,x,(top-3)/2,z,w,top+3,d)
      put(stone,x,top+.09,z,w+.3,.18,d+.3)
      put(0x494d43,x,.12,z,w+.08,.83,d+.08)
      if(w>30){
        for(let i=8;i<w;i+=15){
          put(0x313a3b,x-w/2+i,top*.51,z-d/2-.2,.72,top,.42)
          put(steel,x-w/2+i,top+.48,z-d/2+1,.55,.65,.6)
        }
      }
    }
    return {put,beam,solid,at,quay}
  }

  function marina(cx:number,cz:number,angle:number,piers:number,clubSide=false){
    const {put,solid,quay,at}=area(cx,cz,angle)
    const span=piers*43+18
    if(clubSide)quay(36,71,span-72,36,3.76)
    else quay(0,66,span,26)
    quay(-span/2+4,-2,8,110,1.55)
    quay(-28,-57,span-56,8,1.55)
    // Entrance on the right. Painted day mark on the head of the breakwater.
    put(white,span/2-59,3.7,-57,1.8,4.2,1.8)
    put(0xb7473b,span/2-59,5.95,-57,2,.5,2)
    for(let k=0;k<piers;k++){
      const x=(k-(piers-1)/2)*43
      solid(x,11,2.8,84)
      put(0x364447,x,.12,11,2.75,.64,84)
      put(0xac906d,x,.52,11,2.8,.18,84)
      for(let i=0;i<12;i++){
        const z=46-i*6.5
        put(steel,x,1.12,z,.22,2.5,.22)
        for(const side of [-1,1]){
          if(rnd()<.18)continue
          const length=8+rnd()*4
          const bx=x+side*2.5,bz=z-2
          const paint=pick([white,white,0xdde5e5,0xc8d1cd,0x254862])
          // Moor bow-in along short finger piers, clear of the fairway.
          const base=at(bx+side*length/2,bz)
          const boat=area(base.x,base.z,angle+side*Math.PI/2)
          const bow=boat.at(0,-length/2),stern=boat.at(0,length/2)
          if(clubSide&&(height(base.x,base.z)>0||height(bow.x,bow.z)>0||height(stern.x,stern.z)>0))continue
          boat.solid(0,0,3,length)
          boat.put(paint,0,.35,0,3.3,1.38,length,'hull')
          boat.put(white,0,1.06,-.35,2,.48,length*.48)
          boat.put(glass,0,1.29,-.3,2.04,.2,length*.35)
          boat.put(white,0,1.46,-.3,2.15,.16,length*.38)
          if(rnd()>.23){
            boat.put(steel,0,length*.61+1,-.84,.13,length*1.22,.13)
            boat.put(pick([0x22506a,0x2e4552,0xa89580]),0,2.5,1.06,.29,.33,3.8)
            boat.beam(steel,[0,length*1.22+1,-.84],[0,.86,-length*.44],.035)
          }
        }
      }
    }
  }

  // Local image coordinates in public/geodata/5-3.webp, 4 m per pixel.
  // The quay follows the outer edge between (315,750) and (429,665).
  // Footprints and heights inferred visually, not an engineering survey.
  const tile=(u:number,v:number,a:number)=>area(4*u-1536,4*v-2560,a)
  const waterfront=tile(372,707.5,Math.atan2(85,114))
  const {put:station,beam:girder}=waterfront
  const granite=0xbcb5a6,trim=0xe3ddce,shadow=0x344750
  waterfront.quay(0,28,556,56,4.2)
  waterfront.quay(-23,116,115,120,4.17)

  // Granite blocks, shadowed fenders, ladders and slender quay lights.
  for(let x=-263;x<275;x+=29){
    station(0x363d40,x,2.26,-.52,1.72,3.33,.9)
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
  station(shadow,axis,7.05,24.36,121,4.35,.36)
  station(glass,axis,13.12,24.31,121,5.36,.45)
  for(let i=-10;i<=10;i++){
    const x=axis+5.5*i
    station(trim,x,10.73,23.56,.88,12.83,1.95)
    station(granite,x,5.09,23.29,1.34,1.43,2.66)
    station(trim,x,16.34,23.74,1.38,.53,2.57)
    station(steel,x+2.75,13.26,23.93,.18,5.74,.25)
  }
  station(trim,axis,9.87,23.7,125,.58,3.39)
  station(trim,axis,17.37,39,127,.72,33)
  for(const side of [-1,1]){
    const end=axis+side*57.5
    station(granite,end,11.64,38,13,14.68,33)
    station(trim,end,19.08,38,14.4,.54,34.25)
    for(let n=0;n<4;n++){
      station(shadow,end-4.5+3*n,13.45,21.37,1.94,6,.35)
      for(let k=0;k<2;k++)station(glass,end+side*6.51,7.17+k*6,26+7.81*n,.32,3.71,4.31)
    }
  }
  station(granite,axis,12.51,36,25.9,16.44,37)
  station(shadow,axis,10.12,17.24,21.9,10.98,.65)
  station(trim,axis,20.85,36,27,.57,38.46)
  for(let i=-2;i<=2;i++)station(trim,axis+i*5.46,10.42,16.72,1,12.12,1.56)
  for(let i=-1;i<=1;i++)station(steel,axis+7*i,25,35,.16,8,.16)
  // Raised lettering on the seaward lintel. The façade faces local -Z.
  const glyphs=['101101101101010','111010010010111','111100101101111','111101101101111']
  glyphs.forEach((glyph,n)=>{
    for(let j=0;j<15;j++)if(glyph[j]==='1')
      station(shadow,axis+5.19-n*2.91-(j%3)*.77,19.57-Math.floor(j/3)*.71,17.38,.78,.72,.39)
  })

  // A Laxe. Repeated glazing mullions, roof pergola and elevated access.
  waterfront.quay(-31,197,169,42,4.14)
  station(0x948d7d,-31,11.04,197,154,13.47,41)
  station(0x587687,-31,14.2,176.26,154,7.82,.98)
  station(0x697476,-31,18.37,197,157,1.09,43)
  for(let x=-105;x<=46;x+=4.5)station(0xbcc1ba,x,14.2,175.44,.34,8.58,1.11)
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

  // Club and pontoons east of the ferry terminal. The outer arm ends
  // before the entrance. Preserve the open approach from the north.
  marina(444,201,-.085,4,true)
  const club=tile(471.5,710,.035)
  club.quay(0,10,124,79,3.78)
  club.quay(127,36,130,20,3.8)
  for(let i=0;i<3;i++){
    const y=4.06+i*4,w=60-i*6
    club.put(white,0,y,0,w+6,.55,27)
    club.put(i===0?stone:glass,0,y+2,0,w,3.65,21)
    for(const side of [-1,1]){
      club.put(white,side*(w/2-.3),y+2,0,.85,3.87,21.8)
      if(i)club.put(glass,side*(w/2+.17),y+2,0,.23,2.13,18.78)
    }
    for(let n=-5;n<=5;n++)club.put(white,w*n/10,y+2,-10.83,.21,3.7,.63)
    club.put(steel,0,y+1.2,-13.1,w+5,.14,.14)
  }
  club.put(white,0,16.1,0,51,.64,24)
  club.put(steel,0,21.2,0,.3,10.53,.3)
  club.put(steel,0,23.29,0,5.48,.2,.2)
  for(const s of [-1,1])club.beam(steel,[0,25,0],[s*8,16.4,0],.086)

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
  const rail=Math.atan2(180,5)
  const guixar=tile(747.5,548,rail)
  guixar.quay(0,70,662,140,4.98)
  for(let i=0;i<5;i++){
    const x=-268+i*134
    const q=guixar.at(x,15)
    crane(q.x,q.z,rail,1.28,2.2)
    for(let n=0;n<4;n++){
      const h=10+n*5
      guixar.put(0xcd753f,x,h,23.5,3,.38,4)
      guixar.beam(steel,[x-1.5,h,24],[x+1.5,h+4.8,24],.5)
    }
    guixar.put(steel,x+51,19.96,109,.49,30,.49)
    guixar.put(steel,x+51,34.96,109,5.7,.3,.7)
    for(let j=-1;j<=1;j++)guixar.put(white,x+51+j*1.6,35.5,109,1.18,.95,1.1)
  }
  for(const z of [3,27])guixar.put(steel,0,5.21,z,645,.14,.44)
  const freight=[0x783e36,0x35616c,0x994c36,0x888d87,0x284953,0x9a693c]
  for(let i=0;i<42;i++)for(let row=0;row<7;row++){
    const stack=1+Math.floor(rnd()*4)
    const x=(i-20.5)*15
    const z=37+row*9
    for(let j=0;j<stack;j++)guixar.put(pick(freight),x,6.47+j*2.62,z,12.15,2.59,2.44)
  }
  // Resume the previous scenery seed so that changing Vigo berth counts
  // does not move moored traffic or collision discs in Cangas.
  seed=2198745985
  // Fishing harbour and shipyard sheds west of the marina.
  const fishing=area(-452,583,.47)
  fishing.quay(0,46,508,101)
  for(const x of [-243,-137,193])fishing.quay(x,-84,19,164)
  for(let i=0;i<8;i++){
    fishing.put(0xb6b6aa,i*52-185,7.3,40,47,9,64)
    fishing.put(0x889796,i*52-185,12,40,49,.75,65)
    fishing.put(glass,i*52-185,8.6,7.9,43,2,.5)
  }
  const yards=area(-1510,922,.39)
  yards.quay(0,37,493,115)
  for(let i=0;i<4;i++){
    yards.put(0x8b999b,i*105-166,17,60,74,29,90)
    yards.put(0x60747a,i*105-166,32,60,77,1.6,93)
    const q=yards.at(i*105-166,0)
    crane(q.x,q.z,.39,.78+i*.09)
  }

  // Cangas. Inner floating berths and ferry quay.
  marina(-4550,-1530,Math.PI-.12,4)
  const cangas=area(-4420,-1705,Math.PI-.12)
  cangas.quay(0,32,283,59)
  cangas.quay(94,-80,12,168)
  cangas.put(white,0,6,21,48,6,23)
  cangas.put(0x647e88,0,9.3,21,53,1.2,27)
  cangas.put(glass,0,7,9,45,2,.7)

  // Approximate mussel farms. Omit candidates touching land in the DSM.
  for(const [x,z,a] of [[-3250,-1370,.18],[-2050,-2340,.27],[840,-2270,.24],[3350,-3080,.41]]){
    const farm=area(x,z,a)
    for(let i=0;i<6;i++)for(let j=0;j<3;j++){
      const fx=i*90,fz=j*94
      const q=farm.at(fx,fz)
      if(height(q.x,q.z)!==0)continue
      farm.solid(fx,fz,24,19)
      for(let n=0;n<5;n++)farm.put(0x754631,fx-10+n*5,.12,fz,1.75,1.5,17)
      for(let n=0;n<7;n++)farm.put(0x78614a,fx,.95,fz-9+n*3,24,.47,.55)
    }
  }

  // Distritos y masas arbóreas de contexto. El DSM puede incluir cubiertas
  // y copas. Enterrar parte de la base evita duplicar su altura completa.
  function district(cx:number,cz:number,sx:number,sz:number,angle:number,dense:boolean){
    const {put,at}=area(cx,cz,angle)
    const gap=dense?38:58
    for(let x=-sx;x<sx;x+=gap)for(let z=-sz;z<sz;z+=gap){
      if(rnd()>(dense ? .81 : .46))continue
      const xx=x+rnd()*7,zz=z+rnd()*7
      const q=at(xx,zz),ground=height(q.x,q.z)
      if(!(ground>3 && ground<(dense?195:138)))continue
      if(Math.hypot(q.x-108,q.z-1284)<208)continue
      if(q.x>-240&&q.x<650&&q.z<510&&q.z>0)continue
      if(q.x>1400&&q.x<1650&&q.z<110&&q.z>-780)continue
      const w=dense?21+rnd()*11:12+rnd()*8
      const depth=dense?18+rnd()*11:11+rnd()*5
      const floors=dense?5+Math.floor(rnd()*6):2+Math.floor(rnd()*3)
      const h=floors*3.05
      const base=Math.max(1,ground-.19*h)
      put(pick(walls),xx,base+h/2,zz,w,h,depth,dense?'facade':'house')
      put(dense&&rnd()>.45?stone:pick(clay),xx,base+h+.38,zz,w+.6,.8,depth+.6)
      if(dense && rnd()<.67)put(stone,xx,base+h+2,zz,8,3,7)
    }
  }
  district(140,1110,976,644,.28,true)    // Vigo
  district(1762,526,662,409,.28,true)    // Guixar
  district(-1360,1640,630,452,.34,false) // Bouzas
  district(-4530,-2260,1075,585,-.1,false) // Cangas
  district(-3090,-2010,422,263,-.18,false) // Rodeira
  district(-568,-4404,1420,595,.21,false) // Moaña
  district(5530,-5260,1136,457,.18,false) // Domaio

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
  grove(5450,-6460,1230,624,508)

  const color=new T.Color()
  for(const kind of Object.keys(batches) as Kind[]){
    const list=batches[kind]
    if(!list.length)continue
    const mesh=new T.InstancedMesh(geometries[kind],materials[kind],list.length)
    mesh.name='Puerto · '+kind
    list.forEach(({matrix,color:tint},i)=>{
      mesh.setMatrixAt(i,matrix)
      mesh.setColorAt(i,color.setHex(tint))
    })
    mesh.computeBoundingSphere()
    port.add(mesh)
  }
}
