import * as T from 'three/webgpu'
import {berthWidth,caissons,cargoPoint,link,loader,pierAngle,pierLength,shoe,spanFloor,track} from './rande-cargadero-site.ts'

type Point=[number,number,number]
type Part={matrix:T.Matrix4,tint:number}
type Batch=Part[]
type Paint={masonry:T.Material,iron:T.Material}

// The two broad flanges are only worth drawing nearby. The web is centred,
// so switching profiles does not shift the position of a chord or a joint.
function rolled(){
  const points=[[-.5,-.5],[.5,-.5],[.5,-.37],[.09,-.37],[.09,.37],[.5,.37],
    [.5,.5],[-.5,.5],[-.5,.37],[-.09,.37],[-.09,-.37],[-.5,-.37]]
  const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
  return new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false}).translate(0,0,-.5).rotateX(-Math.PI/2)
}
function poured(){
  // The scarred nosings have a narrow chamfer on all four corners.
  const points=[[-.492,-.5],[.492,-.5],[.5,-.49],[.5,.49],[.492,.5],[-.492,.5],[-.5,.49],[-.5,-.49]]
  const profile=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
  return new T.ExtrudeGeometry(profile,{depth:1,bevelEnabled:false}).translate(0,0,-.5).rotateX(-Math.PI/2)
}
function basePlate(){
  // A tapered bearing in the form of a truncated pyramid.
  const bearing=new T.CylinderGeometry(.31*Math.SQRT2,.5*Math.SQRT2,1,4,1,false,Math.PI/4).toNonIndexed()
  bearing.computeVertexNormals()
  return bearing
}

const chalk=0xb2a391,stone=0x787365,soot=0x453e36,flange=0x8c5737
const zinc=0xafa38f,orange=0xa8653b,rail=0x6b4a37,pipe=0x46423a

// Metres in the measured frame of the pier, U along the two rows of rails.
// The visual groups and the contact model share their station coordinates.
export function cargoFrame(paint:Paint){
  const concrete:Batch=[],piers:Batch=[],girders:Batch=[],posts:Batch=[],braces:Batch=[],small:Batch=[],rods:Batch=[]
  const p=new T.Vector3(),q=new T.Vector3(),across=new T.Vector3(),out=new T.Vector3()
  const up=new T.Vector3(0,1,0),side=new T.Vector3(0,0,1)
  function box(group:Batch,x:number,y:number,z:number,w:number,h:number,d:number,tint:number){
    group.push({matrix:new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z),tint})
  }
  function beam(group:Batch,a:Point,b:Point,w:number,h:number,tint:number){
    p.fromArray(a)
    q.fromArray(b).sub(p)
    p.addScaledVector(q,.5)
    const span=q.length()
    q.normalize()
    across.crossVectors(q,Math.abs(q.y)>.995?side:up).normalize()
    out.crossVectors(across,q)
    const matrix=new T.Matrix4().makeBasis(across.multiplyScalar(w),q.multiplyScalar(span+.02),out.multiplyScalar(h))
    group.push({matrix:matrix.setPosition(p),tint})
  }
  function line(a:Point,b:Point,w:number,tint=pipe){beam(rods,a,b,w,w,tint)}
  function col(group:Batch,x:number,z:number,y:number,top:number,w:number,d:number,tint:number){
    box(group,x,(y+top)/2,z,w,top-y,d,tint)
  }
  const from=spanFloor+.22,to=track-.22,half=berthWidth/2-.22
  for(const x of caissons){
    const mid=x+shoe.length/2
    col(concrete,mid,shoe.w,-4,shoe.top-.19,shoe.length,shoe.width,stone)
    col(concrete,mid,shoe.w,shoe.top-.19,shoe.top,shoe.length+.16,shoe.width+.16,0x89816e)
    for(const u of [x+1.87,x+shoe.length-1.87]){
      for(const z of [-4.8,5.3]){
        col(piers,u,z,shoe.top,spanFloor-.27,3.48,3.3,chalk)
        col(posts,u,z,spanFloor-.27,spanFloor,2.56,2.41,soot)
      }
      box(posts,u,from,0,.69,.47,2*half+.58,soot)
    }
  }
  // Inspection ladder from the second cap to the edge of the chord.
  const ladder=caissons[1]+9
  for(const x of [ladder-.28,ladder+.28])line([x,shoe.top,8],[x,spanFloor+.75,half],.075)
  for(let i=1;i<=12;i++){
    const y=shoe.top+i*.326,z=8+(half-8)*(y-shoe.top)/(spanFloor+.75-shoe.top)
    line([ladder-.28,y,z],[ladder+.28,y,z],.052,rail)
  }
  // Both outer Warren trusses, their transverse diaphragms, top bracing,
  // and the narrow conveyor. The sky is visible all the way through.
  const cells=20,bay=pierLength/cells
  for(const z of [-half,half]){
    for(const y of [from,to])beam(girders,[0,y,z],[pierLength,y,z],.44,.46,y===from?rail:zinc)
    for(let i=0;i<cells;i++){
      const a=i*bay,b=a+bay,m=a+bay*.5
      beam(braces,[a,to,z],[m,from,z],.21,.24,i%3?flange:zinc)
      beam(braces,[m,from,z],[b,to,z],.21,.24,i%4?zinc:rail)
      col(small,m,z,from,to,.13,.16,soot)
    }
  }
  for(let i=0;i<=cells;i++){
    const x=i*bay
    for(const z of [-half,half])col(posts,x,z,from,to,.31,.34,rail)
    beam(girders,[x,from,-half],[x,from,half],.35,.38,rail)
    beam(small,[x,to,-half],[x,to,half],.21,.20,zinc)
    if(i===cells)continue
    const s=i%2?-1:1
    beam(braces,[x,to,s*half],[x+bay,to,-s*half],.2,.23,zinc)
    beam(small,[x,from,-s*half],[x+bay,from,s*half],.16,.17,soot)
    for(const sign of [-1,1]){
      line([x,to,sign*half],[x+bay,from,sign*half],.044)
      for(const d of [from,to])box(small,x,d,sign*half,.64,.61,.4,rail)
    }
  }
  for(const z of [1.4,3.78])beam(girders,[0,to,z],[pierLength,to,z],.23,.41,flange)
  box(posts,pierLength*.5,to-.12,2.59,pierLength,.15,2.37,soot)
  for(let i=0;i<96;i++){
    const x=1+i*1.5
    line([x,to+.09,1.38],[x,to+.09,3.81],.14,i%4?rail:orange)
  }

  // The transverse tower rides on the upper chords. A narrow service
  // platform overhangs both sides, independently of the belt to land.
  const u=loader.u,l=loader.half,low=loader.bottom+.18,high=16.13
  for(const z of [-half,half])box(posts,u,(track+loader.bottom)/2,z,5.4,loader.bottom-track,.6,pipe)
  for(const x of [u-2.31,u+2.31]){
    for(const y of [low,high])beam(girders,[x,y,-l],[x,y,l],.42,.38,flange)
    for(let j=0;j<10;j++){
      const z=l*(j/5-1)
      col(posts,x,z,low,high,.19,.21,zinc)
      beam(braces,[x,j%2?low:high,z],[x,j%2?high:low,z+l/5],.18,.2,orange)
    }
    col(posts,x,l,low,high,.2,.2,soot)
  }
  for(const y of [low,high])for(let i=-5;i<=5;i++){
    const z=l*i/5
    beam(braces,[u-2.31,y,z],[u+2.31,y,z],.22,.25,rail)
  }
  box(posts,u,high,-1.8,4.4,.29,15.4,rail)
  // Raised cantilever, two slender lattice legs and the empty hanging chute.
  const head=loader.top,drift=loader.tipW-loader.baseW
  for(const x of [u-1.02,u+1.02]){
    // On the Meirande axis the tip projects just to seaward of the rails.
    for(const dz of [-1.05,1.05])beam(girders,[x,high,loader.baseW+dz],[x,head,loader.tipW+dz],.27,.32,orange)
    for(const sign of [-1,1]){
      beam(girders,[x,track,sign*half],[x,high,sign*(l-.17)],.32,.38,rail)
    }
    for(let j=0;j<=9;j++){
      const t=j/9,z=loader.baseW+drift*t,y=high+(head-high)*t
      beam(braces,[x,y,z-1.05],[x,y,z+1.05],.14,.16,zinc)
      if(j<9)beam(small,[x,y,z+(j%2?1:-1)],[x,y+(head-high)/9,z+drift/9+(j%2?-1:1)],.12,.14,rail)
    }
    for(const z of [-3,4])beam(girders,[x,high,z],[x,27.8,-2.16],.27,.31,zinc)
    beam(girders,[x,27.8,-9.48],[x,27.8,.48],.3,.34,rail)
    for(const z of [-9.48,.39])beam(braces,[x,27.8,z],[x,31,-7.24],.14,.2,flange)
    line([x,31.6,-7.34],[x,high,12.3],.089)
    line([x,27.8,-2.16],[x,high,8.9],.074)
    line([x,27.8,-9.48],[x,22.14,-9.48],.078)
  }
  for(let i=0;i<=9;i++){
    const t=i/9
    for(const s of [-1,1])beam(i===9?posts:braces,[u-1.02,high+(head-high)*t,loader.baseW+drift*t+s],
      [u+1.02,high+(head-high)*t,loader.baseW+drift*t+s],.15,.14,rail)
  }
  box(posts,u,28.1,-1.87,3.05,1.82,2.46,0x997050)
  box(posts,u,27.8,-9.48,2.34,.34,.96,rail)
  box(posts,u,24.85,-9.48,1.23,5.73,.86,soot)
  box(posts,u,22.14,-9.48,2.25,.22,.93,soot)
  box(posts,u,high+1.22,5.8,3.54,2.37,4.52,0xc9bc9c)
  for(const x of [u-1.8,u+1.8])box(small,x,high+1.61,5.8,.09,.72,3.7,0x343933)
  box(small,u,high+2.5,5.8,3.82,.2,4.8,rail)
  // Remaining corrugated shed on the east head. The long side of the
  // conveyor lines up with the steel trestle and the seat on land.
  box(posts,145.7,13.38,2.88,13.5,3.72,5.2,0x94846e)
  box(posts,145.7,15.4,2.88,13.74,.36,5.58,0x773f2a)
  for(let i=0;i<9;i++)box(small,140+i*1.4,14.26,5.5,1.07,.91,.08,i%4?soot:rail)
  const {u:east,first,pier,last,width,floor,roof}=link
  col(concrete,east,pier,-3,3.09,4.35,4.9,stone)
  col(concrete,east,last,-1,7.15,4.4,3.2,stone)
  for(const z of [pier,last]){
    const y=z===pier?3.09:7.15
    for(const x of [east-1.44,east+1.44])for(const s of [-1,1]){
      col(posts,x,z+s*1.26,y,floor,.38,.38,rail)
      beam(braces,[x,y,z+s*1.26],[x,floor,z-s*1.26],.19,.2,pipe)
      beam(braces,[x,y,z+s*1.26],[2*east-x,floor,z+s*1.26],.18,.18,zinc)
    }
    box(posts,east,floor+.12,z,4.02,.32,3.21,soot)
  }
  for(const x of [east-width/2,east+width/2]){
    for(const y of [floor+.16,roof-.15])beam(girders,[x,y,first],[x,y,last],.25,.31,zinc)
    const step=(last-first)/24
    for(let i=0;i<=24;i++){
      const z=first+i*step
      col(braces,x,z,floor,roof,.17,.18,rail)
      if(i<24)beam(braces,[x,i%2?floor:roof,z],[x,i%2?roof:floor,z+step],.15,.19,zinc)
      if(x<east&&i%2===0)for(const y of [floor+.21,roof-.13]){
        beam(small,[x,y,z],[x+width,y,z],.21,.19,rail)
      }
    }
  }
  box(posts,east,floor+.2,(last+first)/2,width,.28,last-first,soot)
  const lod=new T.LOD(),middle=cargoPoint(pierLength/2,0)
  lod.name='Rande · cargadero de Coto Wagner'
  lod.position.set(middle.x,0,middle.z)
  lod.rotation.y=pierAngle
  const cube=new T.BoxGeometry(),cap=poured(),foot=basePlate(),iron=rolled(),round=new T.CylinderGeometry(.5,.5,1,6)
  const colour=new T.Color()
  function layer(name:string,shape:T.BufferGeometry,list:Batch,finish:T.Material){
    const mesh=new T.InstancedMesh(shape,finish,list.length)
    mesh.name=name
    mesh.position.x=-pierLength/2
    list.forEach(({matrix,tint},i)=>{
      mesh.setMatrixAt(i,matrix)
      mesh.setColorAt(i,colour.setHex(tint))
    })
    mesh.computeBoundingSphere()
    return mesh
  }
  function level(close:boolean,distant:boolean){
    const g=new T.Group()
    g.name=close?'Detalle del cargadero':distant?'Perfil del cargadero':'Celosía del cargadero'
    g.add(layer('Cajones',distant?cube:cap,concrete,paint.masonry),layer('Pilas',foot,piers,paint.masonry))
    g.add(layer('Carriles',close?iron:cube,girders,paint.iron))
    g.add(layer('Bastidor',cube,distant?posts:posts.concat(braces),paint.iron))
    if(close)g.add(layer('Cartelas',cube,small,paint.iron),layer('Rodillos y cables',round,rods,paint.iron))
    return g
  }
  lod.addLevel(level(true,false),0)
  lod.addLevel(level(false,false),650,.10)
  lod.addLevel(level(false,true),2400,.09)
  lod.addLevel(new T.Group(),10700,.08)
  return lod
}
