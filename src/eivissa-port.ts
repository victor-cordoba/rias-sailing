import * as T from 'three/webgpu'
import {stoneMap} from './granite.ts'
import {house,hullShell,solid} from './eivissa-solid.ts'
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

/** Plan of a deck house: square astern, rounded ahead. */
const plan=(a:number,b:number,w:number,nose=.5):[number,number][]=>{
  const p:[number,number][]=[[a,-w/2],[b-w*nose,-w/2]]
  for(let i=1;i<8;i++){const t=-Math.PI/2+i*Math.PI/8;p.push([b-w*nose+Math.cos(t)*w*nose,Math.sin(t)*w/2])}
  p.push([b-w*nose,w/2],[a,w/2])
  return p
}
/** Motor yacht of 1 m per metre at 30 m; instances scale it. */
function yacht(){
  const s=solid(),w=0xf7f7f4,g=0x10181d,teak=0xa98660
  s.add(hullShell(30,6.8,2.7,1.2,.42,.55),w)
  s.box(6.2,.1,5.2,teak,0,2.62,-12.2).box(5.6,.12,2.6,teak,0,.55,-15.6).box(5.8,.9,2.4,w,0,.1,-15.5)
  // Black ports along the hull.
  for(const k of [-1,1])for(let i=0;i<4;i++)s.box(.08,.5,2,g,k*3.36,1.55,-7+i*3.4)
  const tier=(a:number,b:number,wide:number,y:number,h:number)=>{
    s.add(house(plan(a,b,wide),h*.34),w,0,y)
    s.add(house(plan(a+.2,b-.25,wide-.24),h*.48,.9),g,0,y+h*.34)
    s.add(house(plan(a-2.2,b-h*.55,wide+.25),h*.18),w,0,y+h*.82)
  }
  tier(-9,9,5.9,2.6,2.5);tier(-7.5,5.2,5.1,5.1,2.3);tier(-4.5,.8,3.9,7.4,1.5)
  s.box(.35,2.6,1.2,w,0,10.2,-3.4).box(2.8,.16,.7,w,0,10.9,-3.4)
  s.add(new T.SphereGeometry(.42,12,8),w,-1,11.35,-3.4).add(new T.SphereGeometry(.42,12,8),w,1,11.35,-3.4)
  for(const k of [-1,1])for(let i=0;i<9;i++)s.box(.05,.85,.05,0xc8cdd0,k*(3.1-Math.max(0,i-4)*.5),3.35,2+i*1.4)
  return s.geometry()
}
/** Ro-pax ferry, stern ramp aft, with its rows of windows and funnel. */
function ferry(l:number,b:number,stripe:number){
  const s=solid(),w=0xf3f4f2,g=0x1a242b,f=l*.078,free=Math.max(6.5,f)
  s.add(hullShell(l,b,free,5,.3,.7),w)
  s.add(hullShell(l*1.002,b*1.004,free*.36,1,.3,.7),stripe)
  const y0=free*.985,deck=2.75,n=l>120?4:2
  for(let i=0;i<n;i++){
    const a=-l*.47+i*l*.03,e=l*(.37-i*.035),wide=b*(.985-i*.02),y=y0+i*deck
    s.add(house(plan(a,e,wide,.3),deck),i===1?0xfbfbf9:w,0,y)
    s.add(house(plan(a+2,e+.06,wide+.1,.3),.95),g,0,y+1)
    s.add(house(plan(a-.7,e+.5,wide+.5,.3),.16),w,0,y+deck-.16)
  }
  const top=y0+n*deck
  // Bridge with its wings, funnel casing, boats in orange and the masts.
  s.add(house(plan(l*.14,l*.27,b*.8,.25),2.7,.35),w,0,top).add(house(plan(l*.15,l*.275,b*.82,.25),1,.3),g,0,top+1.1).box(b*1.1,.9,3.4,w,0,top+1,l*.225)
  s.box(b*.34,l*.055,l*.075,stripe,0,top+l*.0275,-l*.24).box(b*.36,1,l*.08,g,0,top+l*.056,-l*.24)
  for(const k of [-1,1])for(let i=0;i<3;i++)s.add(new T.CylinderGeometry(.5,.5,2.4,10),0x3a4245,k*b*.08,top+l*.065,-l*.26+i*l*.018)
  if(n>2)for(const k of [-1,1])for(let i=0;i<4;i++)s.add(new T.SphereGeometry(1,14,8),0xe2581f,k*b*.47,top-.1,-l*.1+i*l*.065,0,1.5,1.35,4.3)
  s.box(.35,8,.35,w,0,top+6,l*.2).box(5,.25,.4,w,0,top+8,l*.2).box(.3,.3,3.4,0xd8dcdc,0,top+6.4,l*.21)
  s.box(b*.72,free*.72,.3,0x9aa3a6,0,free*.5,-l*.5-.1)
  return s.geometry()
}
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
  {x:3513,z:1381.5,dx:-.979,dz:.203,l:138,b:23,stripe:0x1f4e79},
  {x:3542,z:1475,dx:-.979,dz:.203,l:84,b:19,stripe:0x1c8f93}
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
  const root=new T.Group(),afloat=new T.Group()
  root.name='Puerto de Ibiza'
  root.add(afloat);scene.add(root)
  obstacles.push(...portObstacles(height))
  const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.38}),matt=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,map:stoneMap()})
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
  // The great yacht and the smaller ferry keep their own plans: no model of
  // that size. The others are boats of moored-fleet.ts.
  const all=berthed(height),fleet=all.filter(s=>s.l>40)
  for(const s of all)if(s.l<=40)moored.add(s.l<23&&Math.round(s.x)%3===0?'motora':'yate',s.x,s.z,turnOf(-s.dx,-s.dz),s.l,Math.round(s.x))
  many(yacht(),paint,fleet.map(s=>({x:s.x,y:0,z:s.z,turn:turnOf(s.dx,s.dz),s:s.l/30})),afloat)
  for(const f of ferries){
    if(f.l>120){moored.add('ferry',f.x,f.z,turnOf(-f.dx,-f.dz),f.l,0);continue}
    const m=new T.Mesh(ferry(f.l,f.b,f.stripe),paint)
    m.position.set(f.x,0,f.z);m.rotation.y=turnOf(f.dx,f.dz);m.castShadow=m.receiveShadow=true
    m.name='Ferri de '+f.l+' m'
    afloat.add(m)
  }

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
  return {update(x:number,z:number,magnified:boolean,level=0){
    root.visible=Math.hypot(x-2950,z-1200)<(magnified?9000:5200)
    afloat.position.y=level
  }}
}
