import * as T from 'three/webgpu'
import {stoneMap} from './granite.ts'
import {solid} from './eivissa-solid.ts'
import type {mooredFleet} from './moored-fleet.ts'
import type {Obstacle} from './navigation.ts'
import type {WaterShape} from './hull-contact.ts'

// What lies along the quays of Ibiza: the ferry terminal of Botafoc with its
// raised walkways, two ferries, large motor yachts stern to the quay, and the
// palms of La Marina. Places read on the PNOA photograph and OpenStreetMap;
// ships and buildings are types, without the marks of any company.
type Height=(x:number,z:number)=>number
type Ship={x:number,z:number,dx:number,dz:number,l:number,b:number}
const rnd=(x:number,z:number)=>Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453)%1

/** Date palm: ringed trunk and arching fronds cut in leaflets. */
function palm(){
  const s=solid(),h=8,ring:T.Vector2[]=[]
  for(let i=0;i<=16;i++)ring.push(new T.Vector2(.27-.07*i/16+(i%2?.035:0)+(i<2?.13:0),h*i/16))
  s.add(new T.LatheGeometry(ring,8),0x7d6a52)
  s.add(new T.SphereGeometry(.52,8,6),0x8a6c41,0,h-.1,0,0,1,1.2,1)
  const pos:number[]=[]
  for(let i=0;i<34;i++){
    const a=i*2.39996,lift=1.15-1.75*(i/33),l=3.5-.5*Math.abs(lift-.3),c=Math.cos(a),d=Math.sin(a)
    const at=(t:number):[number,number]=>[l*t*Math.cos(lift*.8)*(1-.1*t*t),l*(t*Math.sin(lift)-.62*t*t*(1.25-lift*.3))]
    for(let k=1;k<13;k++){
      const t=k/13,[r,y]=at(t),[r2,y2]=at(Math.min(1,t+.07)),w=.62*Math.sin(Math.PI*(.12+.86*t))**.7
      for(const q of [-1,1]){
        // One leaflet: a narrow triangle hanging from the rib.
        const px=c*r,pz=d*r,qx=c*r2,qz=d*r2,tip=r+.3,x=c*tip-d*w*q,z=d*tip+c*w*q,Y=h+y-.25*w
        pos.push(px,h+y,pz,...(q>0?[qx,h+y2,qz,x,Y,z]:[x,Y,z,qx,h+y2,qz]))
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals()
  // Leaves take the light of the crown, not of each blade.
  const n=g.getAttribute('normal'),p=g.getAttribute('position'),v=new T.Vector3()
  for(let i=0;i<n.count;i++){v.set(p.getX(i),(p.getY(i)-h)+2.2,p.getZ(i)).normalize();n.setXYZ(i,v.x,v.y,v.z)}
  s.add(g,0x5a7036)
  return s.geometry()
}

const shape=(s:Ship):WaterShape=>({x:s.x,z:s.z,dx:s.dx,dz:s.dz,reach:Math.hypot(s.l,s.b)/2,
  sections:[[-s.l/2,s.b/2,0],[s.l*.2,s.b/2,0],[s.l/2,s.b*.08,0]]})
function chain(s:Ship,hull:WaterShape):Obstacle[]{
  const n=Math.max(1,Math.ceil(s.l/s.b))
  return Array.from({length:n},(_,i)=>{const u=n===1?0:(i/(n-1)-.5)*(s.l-s.b);return {x:s.x+s.dx*u,z:s.z+s.dz*u,radius:s.b/2,hull}})
}
const turnOf=(dx:number,dz:number)=>Math.atan2(dx,dz)

/** Yachts stern to a quay: from, to, side they lie on, size and spacing. */
const rows:{a:[number,number],b:[number,number],side:1|-1,l:number,gap:number}[]=[
  {a:[3088,884],b:[3196,973],side:-1,l:22,gap:7.2},{a:[3206,975],b:[3316,1064],side:-1,l:20,gap:6.8},
  {a:[2448,992],b:[2412,1066],side:-1,l:24,gap:8},{a:[2404,961],b:[2366,1040],side:1,l:19,gap:9.5}
]
const ferries=[
  {x:3513,z:1381.5,dx:-.979,dz:.203,l:138,b:23},
  {x:3542,z:1475,dx:-.979,dz:.203,l:84,b:15}
]
/** Places without the yachts that would not float, for the game and tests. */
export function berthed(height:Height):Ship[]{
  const out:Ship[]=[{x:2528,z:1116,dx:.9,dz:.435,l:62,b:12}]
  for(const r of rows){
    const l=Math.hypot(r.b[0]-r.a[0],r.b[1]-r.a[1]),u=(r.b[0]-r.a[0])/l,v=(r.b[1]-r.a[1])/l,nx=-v*r.side,nz=u*r.side
    for(let d=3;d<l-2;d+=r.gap){
      const h=rnd(r.a[0]+d,r.a[1]);if(h<.1)continue
      const size=r.l*(.78+.42*h),o=size/2+2.6,s={x:r.a[0]+u*d+nx*o,z:r.a[1]+v*d+nz*o,dx:nx,dz:nz,l:size,b:size*.226}
      if([-.5,0,.5].every(k=>height(s.x+s.dx*size*k,s.z+s.dz*size*k)===0))out.push(s)
    }
  }
  return out
}
/** Mooring dolphins off the heads of the ferry piers. */
export const dolphins:[number,number,number,number][]=[[3382,1366,10,9],[3386,1386,11,9],[3414,1523,10,9],[3416,1542,11,9],[3322,1550,17,28],[3369,1541,17,28]]
export function portObstacles(height:Height):Obstacle[]{
  const piers=dolphins.map(([x,z,w,d]):Ship=>({x,z,dx:.2,dz:.98,l:d,b:w}))
  return [...piers.flatMap(s=>{
    const hull:WaterShape={x:s.x,z:s.z,dx:s.dx,dz:s.dz,reach:Math.hypot(s.l,s.b)/2,sections:[[-s.l/2,s.b/2,0],[s.l/2,s.b/2,0]]}
    return chain(s,hull)
  }),...[...ferries,...berthed(height)].flatMap(s=>chain(s,shape(s)))]
}

export function port(scene:T.Scene,height:Height,sky:T.Color,obstacles:Obstacle[],pads:{x:number,z:number,r:number}[],moored:ReturnType<typeof mooredFleet>){
  const root=new T.Group()
  root.name='Puerto de Ibiza'
  scene.add(root)
  obstacles.push(...portObstacles(height))
  const matt=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,map:stoneMap()})
  const pose=new T.Object3D()
  const many=(g:T.BufferGeometry,m:T.Material,list:{x:number,y:number,z:number,turn:number,s:number}[],parent:T.Object3D)=>{
    // Cells keep what is behind the eye out of the draw.
    const cells=new Map<string,typeof list>()
    for(const q of list){const k=Math.floor(q.x/300)+','+Math.floor(q.z/300);cells.has(k)?cells.get(k)!.push(q):cells.set(k,[q])}
    for(const l of cells.values()){
      const mesh=new T.InstancedMesh(g,m,l.length)
      l.forEach((q,i)=>{pose.position.set(q.x,q.y,q.z);pose.rotation.set(0,q.turn,0);pose.scale.setScalar(q.s);pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix)})
      mesh.computeBoundingSphere()
      mesh.castShadow=mesh.receiveShadow=true
      parent.add(mesh)
    }
  }
  for(const s of berthed(height))moored.add(s.l>40?'yate-grande':s.l<23&&Math.round(s.x)%3===0?'motora':'yate',s.x,s.z,turnOf(-s.dx,-s.dz),s.l,Math.round(s.x))
  for(const f of ferries)moored.add(f.l>120?'ferry':'ferry-rapido',f.x,f.z,turnOf(-f.dx,-f.dz),f.l,f.l>120?0:1)

  // Terminal: two long halls of glass and pale panels, canopies and walkways.
  const s=solid(),white=0xeceae4,glass=0x24353c,grey=0x9b9a94,concrete=0xbdb7aa
  const turn=.2,along=(x:number,z:number,u:number,v:number):[number,number]=>[x+Math.sin(turn)*u+Math.cos(turn)*v,z+Math.cos(turn)*u-Math.sin(turn)*v]
  const hall=(x:number,z:number,l:number,w:number,h:number,roof=white)=>{
    const g=1.6
    s.box(w,h,l,white,x,g+h/2,z,turn)
    for(const y of [1.7,5.6])if(y+2.4<h)s.box(w+.16,2.5,l-2,glass,x,g+y+1.1,z,turn)
    s.box(w+1.8,.5,l+1.8,roof,x,g+h+.2,z,turn)
    for(let u=-l/2+2;u<l/2;u+=4)for(const k of [-1,1]){const [a,b]=along(x,z,u,k*(w/2+.15));s.box(.16,h-1,.22,white,a,g+h/2,b,turn)}
    pads.push({x,z,r:Math.min(w,l)*.5})
    for(let u=-l/2+w/2;u<l/2;u+=w*.7){const [a,b]=along(x,z,u,0);pads.push({x:a,z:b,r:w*.5})}
  }
  hall(3655,1423,98,15,9.5);hall(3687,1408,70,22,8.5,0xd9d4c8);hall(3676,1357,26,30,9.5,0xd9d4c8)
  // Two marquees of white sheet beside the lorry park.
  for(const [x,z,l,w] of [[3705,1514,50,30],[3726,1561,29,16]]){
    const tent=new T.ExtrudeGeometry(new T.Shape().moveTo(-w/2,0).lineTo(-w/2,5).lineTo(0,8.4).lineTo(w/2,5).lineTo(w/2,0).closePath(),{depth:l,bevelEnabled:false}).translate(0,0,-l/2)
    s.add(tent,0xf2f2ee,x,1.5,z,turn);pads.push({x,z,r:w*.6})
  }
  const walkway=(ax:number,az:number,bx:number,bz:number)=>{
    const l=Math.hypot(bx-ax,bz-az),t=turnOf(bx-ax,bz-az),x=(ax+bx)/2,z=(az+bz)/2,y=8.6
    s.box(4.4,.45,l,concrete,x,y,z,t).box(3.9,2.5,l,glass,x,y+1.45,z,t)
    const arch=new T.CylinderGeometry(2.3,2.3,l,14,1,false,0,Math.PI).rotateZ(Math.PI/2).rotateY(Math.PI/2).scale(1,.42,1)
    s.add(arch,white,x,y+2.6,z,t)
    for(let d=6;d<l;d+=13){
      const k=d/l,px=ax+(bx-ax)*k,pz=az+(bz-az)*k,c=Math.cos(t),e=Math.sin(t)
      s.box(1.1,4.2,.8,concrete,px,3.6,pz,t)
      for(const q of [-1,1])s.add(new T.CylinderGeometry(.34,.44,3.5,8).rotateZ(-q*.5),concrete,px+c*q*.95,6.9,pz-e*q*.95,t)
      for(const q of [-2.02,2.02])s.box(.12,2.7,.3,white,px+c*q,y+1.4,pz-e*q,t)
    }
  }
  walkway(3427,1364,3650,1319);walkway(3458,1522,3650,1484);walkway(3646,1492,3697,1752)
  for(const [x,z,w,d] of dolphins){
    s.box(w,3.4,d,concrete,x,.5,z,-.2)
    for(const k of [-1,1])s.add(new T.CylinderGeometry(.5,.6,1.1,10),0x2c3032,x+k*w*.25,2.7,z)
  }
  // Obelisk to the corsairs and the small station of the Formentera boats.
  s.box(3.4,1.2,3.4,0xcabfa6,2373.5,2.2,1079.5).add(new T.CylinderGeometry(.5,1.05,9.5,4).rotateY(Math.PI/4),0xcabfa6,2373.5,7.5,1079.5).add(new T.ConeGeometry(.5,1,4).rotateY(Math.PI/4),0xcabfa6,2373.5,12.7,1079.5)
  s.box(9,4.2,24,0xf8f7f3,2186,3.7,900,-.18).box(9.2,1.7,22,glass,2186,3.6,900,-.18).box(13,.35,27,0xf8f7f3,2186,5.9,900,-.18)
  for(let i=0;i<7;i++)for(const [x,z] of [[3628,1372+i*16]])s.box(.4,9,.4,grey,x+i*3.2,6,z)
  const built=new T.Mesh(s.geometry(),matt)
  built.castShadow=built.receiveShadow=true
  built.name='Estación marítima de Botafoc'
  root.add(built)

  // Palms: the waterfront of La Marina, the avenue and Botafoc.
  const spots:{x:number,y:number,z:number,turn:number,s:number}[]=[]
  const line=(ax:number,az:number,bx:number,bz:number,gap:number)=>{
    const l=Math.hypot(bx-ax,bz-az)
    for(let d=0;d<l;d+=gap){
      const x=ax+(bx-ax)*d/l+rnd(d,ax)*2-1,z=az+(bz-az)*d/l+rnd(az,d)*2-1,g=height(x,z)
      if(g>.3)spots.push({x,y:Math.max(1.5,g)-.1,z,turn:rnd(x,z)*6,s:.72+.5*rnd(z,x)})
    }
  }
  line(2392,1100,2640,1219,12);line(2198,1064,2380,1081,13);line(2146,955,2158,1040,11);line(2166,838,2150,930,11)
  line(3706,1345,3728,1470,12);line(3714,1480,3745,1640,16)
  many(palm(),new T.MeshStandardMaterial({vertexColors:true,roughness:.8,side:T.DoubleSide}),spots,root)
  return {update(x:number,z:number,magnified:boolean,_level=0){
    root.visible=Math.hypot(x-2950,z-1200)<(magnified?9000:5200)
  }}
}
