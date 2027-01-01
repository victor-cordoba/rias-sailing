import * as T from 'three/webgpu'
import {texture,positionWorld,vec3} from 'three/tsl'
import {Kit,made,type P2,type P3} from './cadaques-kit.ts'
import {chimney,shell,signed,type House} from './cadaques-houses.ts'
import {landTile} from './land-cover.ts'
import {species,stand} from './trees.ts'

// What tells Cadaqués and Portlligat apart from the water: the church on the
// top of the old town, the sea wall of the promenades and the house of Dalí
// with its eggs and cypresses. Plans read on the PNOA photograph; heights and
// openings on photographs of Wikimedia Commons taken from the two bays.
type Height=(x:number,z:number)=>number
const lime=0xf3eddd,clay=0xb9764e

/** Santa Maria, in metres back from its front and to its south side. */
export function church(kit:Kit){
  const fx=.86,fz=.51,F:P2=[-753.5,-345.5]
  const at=(back:number,south:number):P2=>[F[0]-fx*back-fz*south,F[1]-fz*back+fx*south]
  const up=([x,z]:P2,y:number):P3=>[x,y,z]
  const front:P2=[fx,fz],side=(k:number):P2=>[-fz*k,fx*k]
  const wall=(p:[P2,number][],foot:number,n:P2)=>{
    const ring:P3[]=[up(p[0][0],foot),up(p[p.length-1][0],foot),...p.slice().reverse().map(([q,y])=>up(q,y))]
    kit.face(ring,[n[0],0,n[1]],lime,made.plaster,ring.map(r=>[Math.hypot(r[0]-ring[0][0],r[2]-ring[0][2]),r[1]]))
  }
  const slab=(ring:P3[],n:P3,colour=clay)=>kit.face(ring,n,colour,made.tile,ring.map(r=>[r[0]*fx+r[2]*fz,-r[0]*fz+r[2]*fx]))
  // Aisles under a low gable, and the nave that rises behind the front.
  const nave=(w:number,from:number,to:number,eave:number,top:number,foot:number,edge:number)=>{
    wall([[at(from,w),eave],[at(from,0),top],[at(from,-w),eave]],foot,front)
    wall([[at(to,w),eave],[at(to,0),top],[at(to,-w),eave]],foot,[-fx,-fz])
    for(const k of [1,-1]){
      wall([[at(from,k*w),eave],[at(to,k*w),eave]],foot,side(k))
      const n=side(k),l=(top-eave)/w,e=w+.35
      slab([up(at(from-edge,k*e),eave-.35*l+.12),up(at(to,k*e),eave-.35*l+.12),up(at(to,0),top+.12),up(at(from-edge,0),top+.12)],[n[0]*l,1,n[1]*l])
    }
  }
  nave(10.5,0,31,38,41.2,14,.15)
  nave(5.7,2.8,31.5,41,43.2,30,.2)
  const A=at(31.5,0)
  kit.drum(A[0],A[1],[[5.6,17],[5.6,40.6]],8,Math.atan2(fz,fx)+Math.PI/8,lime,made.plaster)
  kit.drum(A[0],A[1],[[6,40.4],[.1,42.9]],8,Math.atan2(fz,fx)+Math.PI/8,clay,made.tile)
  // Buttresses of the north side, and of the apse.
  for(let i=0;i<6;i++){const q=at(5+i*5,-11.3);kit.box(q[0],14,q[1],.55,21.6-(i%2)*.4,1.1,fx,fz,lime,made.plaster)}
  // The chapel on the south side, an octagon under its own pyramid of tile.
  const C=at(21.5,18.5),turn=Math.atan2(fz,fx)+Math.PI/8
  kit.drum(C[0],C[1],[[5.5,10],[5.5,36.3]],8,turn,lime,made.plaster)
  kit.drum(C[0],C[1],[[5.95,36.2],[.1,39.4]],8,turn,clay,made.tile)
  const J=at(21.5,12);kit.box(J[0],12,J[1],4.6,22,3.4,fx,fz,lime,made.plaster,false,clay,made.tile)
  for(const k of [0,1,-1]){
    const a=Math.atan2(fz,fx)+k*Math.PI/4,n:P2=[Math.cos(a),Math.sin(a)],r=5.5*Math.cos(Math.PI/8)
    kit.oculus(C[0]+n[0]*r,34,C[1]+n[1]*r,n,.62,0xe0cf94,0x3a4238)
  }
  // Square tower that turns into an octagon, a cornice, a dome and a lantern.
  const B=at(12.5,7.4)
  kit.box(B[0],16,B[1],2.75,25.4,2.75,fx,fz,lime,made.plaster)
  kit.drum(B[0],B[1],[[2.95,41.2],[2.95,47.6],[3.3,47.75],[3.3,48.15],[3.02,48.3],[2.6,49],[1.7,49.5],[1.25,49.6]],8,turn,lime,made.plaster)
  kit.drum(B[0],B[1],[[1.2,49.5],[1.2,50.2],[1.02,50.25],[1.02,52.5],[1.2,52.6],[1.2,52.8],[.8,53.6],[.3,54.05],[.02,54.6]],8,turn,lime,made.plaster)
  for(let i=0;i<8;i++){
    const a=Math.atan2(fz,fx)+i*Math.PI/4,n:P2=[Math.cos(a),Math.sin(a)],r=Math.cos(Math.PI/8)
    if(i%2===0){
      kit.opening(B[0]+n[0]*1.02*r,50.5,B[1]+n[1]*1.02*r,n,.33,1.75,lime,made.arch,.02,false)
      kit.opening(B[0]+n[0]*2.95*r,43,B[1]+n[1]*2.95*r,n,.4,1.5,lime,made.arch,.03,false)
      kit.oculus(B[0]+n[0]*2.95*r,46,B[1]+n[1]*2.95*r,n,.62,0xd8cdb4,0xd9d5c8)
    }
  }
  // Front: rose window with its yellow ring, two lancets and the door.
  const at0=at(0,0)
  kit.oculus(at0[0],36.9,at0[1],front,1.35,0xdccb8c,0x4a4c38)
  for(const s of [1.75,-1.75]){const q=at(0,s);kit.opening(q[0],31.6,q[1],front,.62,3.1,0xe0d29c,made.arch,.05,false)}
  kit.opening(at0[0],20.6,at0[1],front,1.5,4.2,0xd9cba6,made.arch,.05,false)
  // Little belfry on the ridge of the nave.
  const E=at(2.9,0)
  kit.box(E[0],43,E[1],.75,1.9,.28,fz,-fx,lime,made.plaster)
  kit.drum(E[0],E[1],[[.75,44.9],[.1,45.5]],4,Math.atan2(fz,fx)+Math.PI/4,lime,made.plaster)
  for(const n of [front,[-fx,-fz] as P2])kit.opening(E[0]+n[0]*.28,43.35,E[1]+n[1]*.28,n,.36,1.35,lime,made.arch,.03,false)
  return {x:B[0],z:B[1],top:54}
}

/** Dry stone or plaster along a line, `over` the ground behind it. */
export function wallAlong(kit:Kit,line:readonly P2[],height:Height,over:number,thick:number,colour:number,kind:typeof made.stone|typeof made.plaster,cap=0){
  let run=0
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/3)),dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l
    for(let k=0;k<n;k++){
      const at=(t:number,v:number):P2=>[a[0]+dx*l*t-dz*v,a[1]+dz*l*t+dx*v],s=k/n,e=(k+1)/n,h=thick/2
      const level=(t:number)=>{const [x,z]=at(t,0);return Math.max(height(x,z)||0,height(x-dz,z+dx)||0,height(x+dz,z-dx)||0)+over}
      const ys=level(s),ye=level(e),foot=(t:number,v:number)=>{const [x,z]=at(t,v*4);return Math.min(height(x,z)||0,level(t)-over)-.6}
      for(const v of [h,-h]){
        const p=at(s,v),q=at(e,v),m=Math.sign(v)
        const ring:P3[]=[[p[0],foot(s,v),p[1]],[q[0],foot(e,v),q[1]],[q[0],ye,q[1]],[p[0],ys,p[1]]]
        kit.face(ring,[-dz*m,0,dx*m],colour,kind,ring.map((r,j)=>[run+l*(j===1||j===2?e:s),r[1]]))
      }
      const [p,q,r,t]=[at(s,h+.06),at(e,h+.06),at(e,-h-.06),at(s,-h-.06)]
      kit.face([[p[0],ys+.05,p[1]],[q[0],ye+.05,q[1]],[r[0],ye+.05,r[1]],[t[0],ys+.05,t[1]]],[0,1,0],cap||colour,cap?made.tile:made.paving,[[run+l*s,0],[run+l*e,0],[run+l*e,thick],[run+l*s,thick]])
    }
    run+=l
  }
}

/** Promenade on its wall of slate, right at the edge of the water. */
export function promenade(kit:Kit,line:readonly P2[],height:Height,top:number,deep:number){
  const stations:P2[]=[]
  for(let i=1;i<line.length;i++){
    const [a,b]=[line[i-1],line[i]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/3))
    for(let k=0;k<n;k++)stations.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])
  }
  stations.push(line[line.length-1])
  const n=stations.length,mid=n>>1,probe=(k:number)=>{
    // Which side is land, asked along the whole line.
    let s=0
    for(let i=1;i<n-1;i++){const [a,b]=[stations[i-1],stations[i+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;s+=height(stations[i][0]-(b[1]-a[1])/l*7*k,stations[i][1]+(b[0]-a[0])/l*7*k)||0}
    return s
  }
  const land=probe(1)>probe(-1)?1:-1
  const rows=stations.map((p,i)=>{
    const a=stations[Math.max(0,i-2)],b=stations[Math.min(n-1,i+2)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,x=-(b[1]-a[1])/l*land,z=(b[0]-a[0])/l*land
    return {p,x,z,run:0,y:top}
  })
  rows.forEach((r,i)=>{if(i)r.run=rows[i-1].run+Math.hypot(r.p[0]-rows[i-1].p[0],r.p[1]-rows[i-1].p[1])})
  for(let i=1;i<n;i++){
    const r=rows[i-1],s=rows[i],at=(q:typeof r,u:number,y:number):P3=>[q.p[0]+q.x*u,y,q.p[1]+q.z*u],out:P3=[-(r.x+s.x),.12,-(r.z+s.z)]
    kit.face([at(r,-.45,-1.6),at(s,-.45,-1.6),at(s,-.12,top-.16),at(r,-.12,top-.16)],out,0x5d5347,made.stone,[[r.run,0],[s.run,0],[s.run,top+1.4],[r.run,top+1.4]])
    kit.face([at(r,-.22,top-.16),at(s,-.22,top-.16),at(s,-.22,top),at(r,-.22,top)],out,0x8f8674,made.paving,[[r.run,0],[s.run,0],[s.run,.2],[r.run,.2]])
    // Flags that follow the ground wherever it is higher than the wall.
    const steps=[-.22,deep*.5,deep]
    for(let k=1;k<steps.length;k++){
      const y=(q:typeof r,u:number)=>{const [x,,z]=at(q,u,0);return Math.max(top,Math.min(top+2.2,(height(x,z)||0)+.06))}
      const ring=[at(r,steps[k-1],k===1?top:y(r,steps[k-1])),at(s,steps[k-1],k===1?top:y(s,steps[k-1])),at(s,steps[k],y(s,steps[k])),at(r,steps[k],y(r,steps[k]))]
      kit.face([ring[0],ring[1],ring[2]],[0,1,0],0x9b9283,made.paving,[[0,0],[1,0],[1,1]])
      kit.face([ring[0],ring[2],ring[3]],[0,1,0],0x9b9283,made.paving,[[0,0],[1,1],[0,1]])
    }
  }
  for(const [q,k] of [[rows[0],-1],[rows[n-1],1]] as const){
    const t:P3=[q.z*land*k,0,-q.x*land*k],at=(u:number,y:number):P3=>[q.p[0]+q.x*u,y,q.p[1]+q.z*u]
    for(const s of [1,-1])kit.face([at(-.45,-1.6),at(deep,-1.6),at(deep,top),at(-.2,top)],[t[0]*s,0,t[2]*s],0x5d5347,made.stone,[[0,0],[deep,0],[deep,top+1.6],[0,top+1.6]])
  }
  return rows[mid]
}

/** Round tower at the corner of Es Baluard. */
export function bastion(kit:Kit){
  const x=-637.2,z=-279.6,r=3.3
  kit.drum(x,z,[[3.75,1.5],[3.5,5],[r,8],[r,17.6],[.1,17.7]],28,0,0xf7f5ef,made.plaster)
  for(const [a,y] of [[.5,12.6],[1.35,12.9],[.15,9.3],[1.2,8.8],[-.5,13]])kit.opening(x+Math.cos(a)*r,y,z+Math.sin(a)*r,[Math.cos(a),Math.sin(a)],.42,1.25,0x3f6fa6,made.window,.03,false)
}

/** Cypresses in front of the house of Dalí and beside the church:
 *  x, z and height. */
export const cypresses:[number,number,number][]=[[94.4,-913.9,10.5],[92.4,-917,10],[89.2,-921.4,9.6],[87.4,-925.4,8],[79.3,-930.5,10.5],[104.5,-897.5,8.6],[109,-889,6],[83,-880.5,7],
  [-748.5,-337.4,9.5],[-640.5,-286,7.5],[-84,-776,9],[-77,-788,10],[-92,-790,9],[-70,-780,8]]

export function daliHouse(kit:Kit,height:Height){
  // Seven fishermen's huts bought one by one, each with its own roof.
  // Rings in metres from (40, -945), read on the photograph.
  const volume=(p:number[],top:number,roof:0|1|2,ridge:number,colour=0xc4714a)=>{
    const plan=Array.from({length:p.length/2},(_,i):P2=>[40+p[2*i]/15,-945+p[2*i+1]/15])
    const h:House={top,roof,ridge:ridge*Math.PI/180,tile:colour,sides:'1'.repeat(plan.length),plan}
    return {plan,h,roof:shell(kit,h,height,0xf8f6f0),out:signed(plan)>0?1:-1}
  }
  const tall=volume([738,520,824,578,716,690,626,606],14.6,2,-50)
  const wing=volume([824,578,884,640,836,706,716,690],15.1,0,0)
  volume([636,556,738,520,712,440,622,478],12.2,2,-22)
  volume([552,392,682,358,712,440,566,498],11.4,1,-18)
  volume([390,474,546,416,572,540,430,562],12.6,1,-14)
  volume([494,350,548,344,566,392,506,424],7.2,2,80)
  // Holes of different sizes, each one framing the same bay.
  const pierce=(a:P2,b:P2,list:[f:number,y:number,half:number,h:number,colour:number,kind:typeof made.window|typeof made.leaf][])=>{
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]);let n:P2=[(b[1]-a[1])/l,-(b[0]-a[0])/l]
    if(n[0]<0)n=[-n[0],-n[1]]
    for(const [f,y,w,h,c,k] of list)kit.opening(a[0]+(b[0]-a[0])*f,y,a[1]+(b[1]-a[1])*f,n,w,h,c,k,.05,false)
  }
  const m=(x:number,y:number):P2=>[40+x/15,-945+y/15],pale=0x4b4a44
  pierce(m(738,520),m(824,578),[[.5,10.4,1.05,1.75,pale,made.window],[.12,6.6,.5,1,pale,made.window],[.85,11,.4,.6,pale,made.window]])
  pierce(m(824,578),m(884,640),[[.5,11.2,.72,1.3,pale,made.window]])
  pierce(m(712,440),m(738,520),[[.34,8.6,.85,1.35,pale,made.window],[.78,9,.8,1.7,pale,made.window],[.3,5.1,.45,1.9,0x6a5a48,made.leaf]])
  pierce(m(682,358),m(712,440),[[.72,8.2,.7,1.25,pale,made.window],[.28,8.4,.5,1,0x8b7a62,made.leaf],[.3,3.2,.5,2.1,0x1e3f9c,made.leaf],[.74,4.4,.45,1.6,0x5b5347,made.leaf]])
  for(const [x,z,t] of [[640,372,1.3],[690,446,1.2],[578,402,1.1],[655,480,1.5],[560,470,1.2],[480,455,1.1],[700,545,1.3],[610,440,.9]] as const){
    const [X,Z]=m(x,z);chimney(kit,X,x>630&&z>500?14.5:11.9+(x<500?1:0),Z,.5,t)
  }
  // Steps down to the beach behind a white parapet, then garden walls with
  // their coping of tile.
  const white=0xf8f6f0
  wallAlong(kit,[[98.2,-908.6],[95.6,-913],[92.2,-919.2],[90.6,-922.3]],height,.9,.35,white,made.plaster)
  wallAlong(kit,[m(470,566),m(482,800),m(612,792),m(700,690)],height,2,.35,white,made.plaster,clay)
  wallAlong(kit,[m(522,800),m(325,1062),m(222,1112),m(75,965),m(70,790)],height,1.9,.35,white,made.plaster,clay)
  // Terraces of slate under the olive trees.
  wallAlong(kit,[[97.5,-912],[103.4,-908.6],[112.6,-900.4]],height,.5,.6,0x82765f,made.stone)
  wallAlong(kit,[[103,-902.5],[109,-897.6],[115.4,-891.5],[118,-880],[122,-866],[126,-850]],height,.55,.6,0x82765f,made.stone)
  // Round room, the dovecote crowned by its egg and the one on the patio.
  const g=(x:number,z:number)=>height(x,z)||0
  kit.drum(78.6,-886.2,[[3.7,g(78.6,-886)-2],[3.7,g(78.6,-886)+3.1],[3.9,g(78.6,-886)+3.15],[3.9,g(78.6,-886)+3.4],[.1,g(78.6,-886)+3.5]],28,0,0xf3e6d8,made.plaster)
  const D:P2=[83.6,-889],y=g(...D)
  kit.drum(D[0],D[1],[[2.25,y-2],[2.05,y+2.3],[2.35,y+2.35],[2.35,y+2.6],[1.7,y+2.65],[1.5,y+4.5],[1.75,y+4.55],[1.75,y+4.8],[.5,y+5.1]],4,Math.PI/4+.6,white,made.plaster)
  for(let i=0;i<4;i++){
    const a=.6+i*Math.PI/2,n:P2=[Math.cos(a),Math.sin(a)]
    for(const s of [-.6,0,.6])for(const h of [.6,1.4])kit.opening(D[0]+n[0]*1.52-n[1]*s,y+h,D[1]+n[1]*1.52+n[0]*s,n,.14,.32,0x2a2622,made.leaf,.03,false)
  }
  egg(kit,D[0],y+4.9,D[1],.95)
  const E=m(742,735),e=g(...E);kit.box(E[0],e-1,E[1],.5,3.4,.5,1,0,white,made.plaster);egg(kit,E[0],e+2.3,E[1],.75)
  // Hut of the boatman, roofed in green sheet, at the end of the slip.
  return {tall,wing}
}
function egg(kit:Kit,x:number,y:number,z:number,r:number){
  const rings:[number,number][]=Array.from({length:11},(_,i)=>{const a=-Math.PI/2+Math.PI*i/10,s=Math.sin(a);return [Math.max(.01,r*Math.cos(a)*(1-.13*s)),y+r*1.32*(1+s)]})
  kit.drum(x,z,rings,18,0,0xfbfaf6,made.plaster)
}

export function cypressMesh(list:readonly [number,number,number][],height:Height){
  const rows=16,round=11,pos:number[]=[],idx:number[]=[],col:number[]=[]
  for(let j=0;j<=rows;j++)for(let i=0;i<round;i++){
    const t=j/rows,a=2*Math.PI*(i+(j%2)/2)/round,w=Math.pow(Math.sin(Math.PI*Math.min(1,.12+t*.88)),.55)*(1-t*.42)
    const rag=1+.20*Math.sin(i*5.3+j*2.9)+.12*Math.sin(i*2.1-j*4.7),r=(j===rows?0:.105*w*rag)
    pos.push(r*Math.cos(a),t+.02*Math.sin(i*3.7+j),r*Math.sin(a));const s=.55+.45*(rag-.68)/.64;col.push(s,s,s)
    if(j<rows){const q=(i+1)%round,A=j*round+i,B=j*round+q,C=A+round,D=B+round;j%2?idx.push(A,C,D,A,D,B):idx.push(A,C,B,B,C,D)}
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx)
  const flat=g.toNonIndexed();flat.computeVertexNormals()
  const soft=g.clone();soft.computeVertexNormals()
  const material=new T.MeshStandardNodeMaterial({roughness:1,vertexColors:true})
  const p=positionWorld,leaf=texture(landTile('monte'),p.xy.add(p.zy).div(2.3)).b
  material.colorNode=vec3(.030,.052,.022).mul(leaf.mul(2.1).add(.25))
  const mesh=new T.InstancedMesh(soft,material,list.length),o=new T.Object3D()
  list.forEach(([x,z,h],i)=>{o.position.set(x,(height(x,z)||0)-.4,z);o.rotation.y=i*1.7;o.scale.set(h*(.9+.2*(i%3)/2),h+.4,h*(.9+.2*(i%3)/2));o.updateMatrix();mesh.setMatrixAt(i,o.matrix)})
  mesh.castShadow=true;mesh.name='Cipreses';mesh.computeBoundingSphere()
  return mesh
}

/** Beds of slate that the houses of Es Baluard are built on, in the scanned
 *  outcrops of the rest of the coast, leaning as they do in the photographs. */
export function slates(houses:readonly House[],height:Height,pieces:readonly T.BufferGeometry[],stone:T.Material){
  const kinds:{matrix:T.Matrix4,tone:number}[][]=[[],[]],o=new T.Object3D(),group=new T.Group(),c=new T.Color()
  o.rotation.order='YXZ'
  for(const {plan,sides} of houses){
    const k=signed(plan)>0?1:-1
    plan.forEach((a,i)=>{
      if(sides[i]!=='2')return
      const b=plan[(i+1)%plan.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=k*(b[1]-a[1])/l,nz=-k*(b[0]-a[0])/l
      for(let u=1;u<l;u+=2.3){
        const s=Math.abs(Math.sin(a[0]*9.1+u*7.3)*437.5)%1,v=.3+s*1.4,x=a[0]+(b[0]-a[0])*u/l+nx*v,z=a[1]+(b[1]-a[1])*u/l+nz*v,y=height(x,z)||0
        if(x< -664||x> -630||z< -345||z> -262||y<2||s<.25)continue
        o.position.set(x,y-.5,z);o.rotation.set(-.3,Math.atan2(nx,nz),.35+s*.2);o.scale.set(3+1.6*s,1.9+1.2*s,2+s);o.updateMatrix()
        kinds[s<.6?0:1].push({matrix:o.matrix.clone(),tone:.62+.3*s})
      }
    })
  }
  kinds.forEach((list,k)=>{
    if(!list.length)return
    const mesh=new T.InstancedMesh(pieces[k],stone,list.length)
    list.forEach((p,i)=>{mesh.setMatrixAt(i,p.matrix);mesh.setColorAt(i,c.setRGB(p.tone,p.tone*.93,p.tone*.84))})
    mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh)
  })
  group.name='Lajas de Es Baluard'
  return group
}

/** Llaüts hauled out on the beach of Portlligat: white hulls of five metres
 *  with a painted strake. */
const paints=[0x274f8f,0xb23a2c,0x2f7a58,0xe2a72e,0x2c8fa6,0xf2efe6,0x8c2f2a]
export function beached(height:Height){
  const spots:[number,number,number][]=[]
  // Sterns to the houses, along the top of the sand.
  const rows:[P2,P2,number][]=[[[86,-927],[92,-946],9],[[97,-960],[114,-988],11],[[118,-990],[139,-1004],8]]
  for(const [a,b,n] of rows)for(let i=0;i<n;i++){
    const t=(i+.5)/n,j=Math.abs(Math.sin(i*37.7+a[0])*977)%1
    spots.push([a[0]+(b[0]-a[0])*t+j*1.5,a[1]+(b[1]-a[1])*t,Math.atan2(b[0]-a[0],b[1]-a[1])+Math.PI/2+(j-.5)*.5])
  }
  const sta=14,rib=9,pos:number[]=[],col:number[]=[],idx:number[]=[]
  // Outside and inside skins of one open hull, white, strake in vertex red.
  for(const skin of [0,1])for(let j=0;j<=sta;j++)for(let i=0;i<=rib;i++){
    const t=j/sta,u=i/rib*2-1,fine=Math.pow(Math.max(0,1-Math.pow(Math.abs(t-.47)/.53,2.4)),.62),a=u*Math.PI/2
    const beam=(.86-.07*skin)*fine,sheer=.62+.42*Math.pow(Math.abs(t-.45)/.55,2),y=sheer*(1-Math.pow(Math.cos(a),.75))*1+(skin?.06*Math.cos(a)+(Math.cos(a)>.5?.16:0):0)
    pos.push(beam*Math.sign(u)*Math.pow(Math.abs(Math.sin(a)),.62),y,(t-.5)*5.1)
    const edge=Math.abs(u)>.86
    col.push(...(skin?[.62,.50,.36]:edge?[0,0,0]:[1,1,1]))
    if(j<sta&&i<rib){const A=pos.length/3-1,B=A+1,C=A+rib+1,D=C+1;skin?idx.push(A,C,B,B,C,D):idx.push(A,B,C,B,D,C)}
  }
  const hull=new T.BufferGeometry()
  hull.setAttribute('position',new T.Float32BufferAttribute(pos,3));hull.setAttribute('color',new T.Float32BufferAttribute(col,3));hull.setIndex(idx);hull.computeVertexNormals()
  const ring:P3[]=[]
  for(let k=0;k<2;k++)for(let j=0;j<=sta;j++){const s=(rib+1)*j+(k?rib:0);ring.push([pos[3*s],pos[3*s+1],pos[3*s+2]])}
  // Painted strake and thwarts, tinted boat by boat.
  const rp:number[]=[],ri:number[]=[]
  ring.forEach(([x,y,z],i)=>{const k=i<=sta?-1:1;rp.push(x+k*.035,y-.19,z, x+k*.045,y+.03,z, x-k*.05,y+.03,z);if(i%(sta+1)<sta){const A=3*i,B=A+3;for(const [a,b,c] of [[A,B,A+1],[A+1,B,B+1],[A+1,B+1,A+2],[A+2,B+1,B+2]])ri.push(a,b,c,a,c,b)}})
  for(const t of [.3,.52,.72]){
    const z=(t-.5)*5.1,f=Math.pow(Math.max(0,1-Math.pow(Math.abs(t-.47)/.53,2.4)),.62)*.78,A=rp.length/3
    rp.push(-f,.5,z-.13,f,.5,z-.13,f,.5,z+.13,-f,.5,z+.13);ri.push(A,A+2,A+1,A,A+3,A+2)
  }
  const trim=new T.BufferGeometry();trim.setAttribute('position',new T.Float32BufferAttribute(rp,3));trim.setIndex(ri);trim.computeVertexNormals()
  const group=new T.Group(),o=new T.Object3D(),c=new T.Color(),good=spots.filter(([x,z])=>(height(x,z)||0)>.25)
  const hulls=new T.InstancedMesh(hull,new T.MeshStandardMaterial({vertexColors:true,roughness:.6,side:T.DoubleSide}),good.length)
  const trims=new T.InstancedMesh(trim,new T.MeshStandardMaterial({roughness:.6}),good.length)
  good.forEach(([x,z,a],i)=>{
    const y=height(x,z),s=.8+.3*(Math.abs(Math.sin(i*12.9)*43758)%1)
    o.position.set(x,y-.02,z);o.rotation.set(0,a,(i%2?1:-1)*.16);o.scale.setScalar(s);o.updateMatrix()
    hulls.setMatrixAt(i,o.matrix);trims.setMatrixAt(i,o.matrix);trims.setColorAt(i,c.setHex(paints[i*3%7]))
  })
  for(const m of [hulls,trims]){m.castShadow=m.receiveShadow=true;m.computeBoundingSphere();group.add(m)}
  group.name='Llaüts de Portlligat'
  return group
}

/** Olives and pines, crown by crown (scripts/mapas/cadaques_arboles.py). */
export function grove(data:ArrayBuffer,height:Height){
  const view=new DataView(data),sites:{x:number,z:number,y:number,w:number,h:number,pine:boolean,light:number}[]=[]
  for(let o=0;o+7<=view.byteLength;o+=7){
    const x=view.getUint16(o,true)/10-1180,z=view.getUint16(o+2,true)/10-1730,r=view.getUint8(o+4)/20,h=view.getUint8(o+5)/10,y=height(x,z)
    if(!(y>1.2))continue
    sites.push({x,z,y,h,w:r*(h>5?2.7:2.5),pine:h>5.2,light:view.getUint8(o+6)/255})
  }
  const {geometry,material}=stand(),mesh=new T.InstancedMesh(species(geometry,sites,s=>s.pine?0:3),material,sites.length),o=new T.Object3D(),c=new T.Color()
  sites.forEach((s,i)=>{
    o.position.set(s.x,s.y-s.h*.08,s.z);o.scale.set(s.w*1.15,s.h*1.15,s.w*1.15);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)
    // Leaves of the olive show their grey back to the tramontana.
    c.setHex(s.pine?0x8fa27c:0xc6bcc4).multiplyScalar(.72+s.light*.9);mesh.setColorAt(i,c)
  })
  mesh.name='Olivos y pinos';mesh.computeBoundingSphere()
  return mesh
}
