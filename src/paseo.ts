import * as T from 'three/webgpu'
import {attribute,float,floor,fract,fwidth,max,mix,positionGeometry,positionWorld,sin,smoothstep,step,texture,uniform,uv,varying,vec2,vec3} from 'three/tsl'
import {nightfall} from './daylight.ts'
import {landTile} from './land-cover.ts'
import {paseoFlags,paseoLevel as top,paseoShore,paseoWalk,paseoYardEdges,paseoYards} from './paseo-site.ts'

// The walk of Baiona: granite parapet with its rail, paving, bay of parked
// cars and road, the row of tall white flagpoles over the inner harbour and
// the columns of light between them. Outline measured, fittings by eye from
// photographs. Which flags fly each day is scenery.
type V=[number,number,number]
type Line=readonly [number,number][]
/** Direction the air moves to, in x and z, and the game clock. */
export const breeze=uniform(new T.Vector2(0,1)),clock=uniform(0)

/** Points every few metres along a line, with the mitred normal inland. */
export function stations(line:Line,every:number){
  const out:{x:number,z:number,nx:number,nz:number,s:number,leg:number}[]=[]
  let s=0
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],[c,d]=line[i],l=Math.hypot(c-a,d-b),n=Math.max(1,Math.round(l/every))
    for(let k=i===1?0:1;k<=n;k++)out.push({x:a+(c-a)*k/n,z:b+(d-b)*k/n,nx:-(d-b)/l,nz:(c-a)/l,s:s+l*k/n,leg:i-1})
    const e=line[i+1]
    if(e){
      const m=Math.hypot(e[0]-c,e[1]-d),q=out[out.length-1],nx=q.nx-(e[1]-d)/m,nz=q.nz+(e[0]-c)/m,r=2/(nx*nx+nz*nz)
      q.nx=nx*r;q.nz=nz*r
    }
    s+=l
  }
  return out
}

function ribbon(){
  const pos:number[]=[],nor:number[]=[],st:number[]=[],zone:number[]=[],index:number[]=[]
  // Zones: 0 wall, 1 paving, 2 road, 3 kerb, 4 rail, 5 concrete.
  function strip(line:Line,u0:number,y0:number,u1:number,y1:number,kind:number,keep=(_leg:number)=>true){
    const at=stations(line,12),l=Math.hypot(u1-u0,y1-y0),up=(u1-u0)/l,out=(y1-y0)/l
    for(let i=1;i<at.length;i++){
      const p=at[i-1],q=at[i]
      if(!keep(q.leg))continue
      const k=pos.length/3
      for(const [r,u,y,v] of [[p,u0,y0,0],[q,u0,y0,0],[q,u1,y1,l],[p,u1,y1,l]] as const){
        pos.push(r.x+r.nx*u,y,r.z+r.nz*u);nor.push(-r.nx*out,up,-r.nz*out);st.push(r.s,v);zone.push(kind)
      }
      index.push(k,k+2,k+1,k,k+3,k+2)
    }
  }
  const inYard=(leg:number)=>paseoYards.some(([a,b])=>leg>=a&&leg<b),sea=(leg:number)=>!inYard(leg)
  strip(paseoWalk,0,-3.2,0,top+.5,0,sea)
  strip(paseoWalk,0,top+.5,.55,top+.5,3,sea)
  strip(paseoWalk,.55,top+.5,.551,top,0,sea)
  strip(paseoWalk,.55,top,6.2,top,1)
  strip(paseoWalk,6.2,top,6.5,top,3)
  strip(paseoWalk,6.5,top,6.51,top-.13,3)
  strip(paseoWalk,6.5,top-.13,14.2,top-.13,2)
  strip(paseoWalk,14.2,top-.13,14.21,top+.02,3)
  strip(paseoWalk,14.2,top+.02,16.4,top+.02,1)
  strip(paseoWalk,16.4,top+.02,16.5,top-1.2,0)
  // Two bars on the sea side of the parapet.
  for(const y of [top+.82,top+1.12]){
    strip(paseoWalk,.24,y,.241,y+.055,4,sea)
    strip(paseoWalk,.24,y+.055,.30,y+.055,4,sea)
    strip(paseoWalk,.30,y+.055,.301,y,4,sea)
  }
  // Fishing quay and boatyard have a plain edge and a concrete floor.
  for(const [a,b] of paseoYardEdges){
    const line=paseoShore.slice(a,b+1)
    strip(line,0,-3.2,0,top-.02,0)
    strip(line,0,top-.02,13,top-.02,5)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(st,2))
  g.setAttribute('zone',new T.Float32BufferAttribute(zone,1))
  g.setIndex(index)
  return g
}

function stoneWalk(){
  const m=new T.MeshStandardNodeMaterial({side:T.DoubleSide}),p=positionWorld,at=uv(),zone=attribute('zone','float')
  const is=(k:number)=>step(zone.sub(k).abs(),.5)
  const broad=texture(landTile('roca'),p.xz.div(17)).b,fine=texture(landTile('roca'),vec2(p.x.add(p.z),p.y.add(p.x)).div(3.1)).b
  type Value=ReturnType<typeof float>
  // Joints melt into the stone before they get thinner than a pixel.
  const joint=(x:Value,width:number)=>{const w=fwidth(x);return mix(smoothstep(width,float(width).add(w.mul(1.5)),float(.5).sub(fract(x).sub(.5).abs())),1,smoothstep(.12,.5,w))}
  const grain=broad.mul(.5).add(fine.mul(.4)).add(.52)
  const row=floor(at.y.div(.62)),slab=joint(at.x.div(1.25).add(row.mul(.5)),.012).min(joint(at.y.div(.62),.02))
  const tone=fract(sin(floor(at.x.div(1.25).add(row.mul(.5))).mul(12.98).add(row.mul(78.2))).mul(4375.5))
  const paving=vec3(.40,.365,.31).mul(tone.mul(.16).add(.92)).mul(grain).mul(slab.mul(.4).add(.6))
  const course=floor(at.y.div(.55)),block=joint(at.x.div(1.4).add(course.mul(.37)),.012).min(joint(at.y.div(.55),.025))
  const wet=smoothstep(.3,1.7,p.y.add(broad.sub(.5).mul(1.1))).oneMinus()
  const wall=mix(vec3(.43,.385,.315),vec3(.085,.095,.06),wet).mul(grain).mul(block.mul(.5).add(.5))
  // Bay of parked cars on the walk side, then a white line and two lanes.
  const mark=(a:number,w:number)=>smoothstep(w,float(w).add(fwidth(at.y)),at.y.sub(a).abs()).oneMinus().mul(smoothstep(.1,.5,fwidth(at.y)).oneMinus())
  const dash=step(.55,fract(at.x.div(6)))
  const road=mix(vec3(.105,.105,.105).mul(grain),vec3(.62,.62,.59),max(mark(2.2,.05),mark(5,.05).mul(dash)).mul(.8))
  const concrete=vec3(.37,.355,.32).mul(grain),kerb=vec3(.43,.40,.35).mul(grain),rail=vec3(.028,.034,.036)
  m.colorNode=wall.mul(is(0)).add(paving.mul(is(1))).add(road.mul(is(2))).add(kerb.mul(is(3))).add(rail.mul(is(4))).add(concrete.mul(is(5)))
  m.roughnessNode=mix(float(.94),float(.5),max(is(4),wet.mul(is(0))))
  // The columns of light wash the paving at night.
  m.emissiveNode=vec3(1,.66,.34).mul(.045).mul(nightfall).mul(max(is(1),is(3)))
  return m
}

/** Vertical prisms in one geometry: radius, from, to, colour. */
function turned(parts:readonly [number,number,number,number,number?,number?,number?][],sides=8){
  const pos:number[]=[],nor:number[]=[],col:number[]=[],glow:number[]=[],index:number[]=[],c=new T.Color()
  for(const [r,y0,y1,colour,r1=r,lit=0,n=sides] of parts){
    c.setHex(colour)
    const k=pos.length/3
    for(let i=0;i<=n;i++){
      const a=(i+.5)/n*2*Math.PI
      for(const [q,y] of [[r,y0],[r1,y1]]){
        pos.push(q*Math.cos(a),y,q*Math.sin(a));nor.push(Math.cos(a),0,Math.sin(a));col.push(c.r,c.g,c.b);glow.push(lit)
      }
      if(i)index.push(k+2*i-2,k+2*i-1,k+2*i,k+2*i,k+2*i-1,k+2*i+1)
    }
    const h=pos.length/3
    for(let i=0;i<n;i++){
      const a=(i+.5)/n*2*Math.PI
      pos.push(r1*Math.cos(a),y1,r1*Math.sin(a));nor.push(0,1,0);col.push(c.r,c.g,c.b);glow.push(lit)
      if(i>1)index.push(h,h+i,h+i-1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  g.setAttribute('glow',new T.Float32BufferAttribute(glow,1))
  g.setIndex(index)
  return g
}

function slabs(parts:readonly [V,V,number][]){
  const pos:number[]=[],nor:number[]=[],col:number[]=[],index:number[]=[],c=new T.Color(),m=new T.Matrix4()
  for(const [centre,size,colour] of parts){
    const g=new T.BoxGeometry(...size).applyMatrix4(m.makeTranslation(...centre)),k=pos.length/3
    c.setHex(colour)
    pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array)
    for(let i=0;i<24;i++)col.push(c.r,c.g,c.b)
    for(const i of g.index!.array)index.push(k+i)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  g.setAttribute('glow',new T.Float32BufferAttribute(new Float32Array(col.length/3),1))
  g.setIndex(index)
  return g
}

// Galicia, Spain, Europe and the quartered blue and red of the town.
function flagAtlas(){
  if(typeof document==='undefined')return new T.Texture()
  const canvas=document.createElement('canvas'),w=192,h=128
  canvas.width=4*w;canvas.height=h
  const p=canvas.getContext('2d')!,box=(c:string,x:number,y:number,a:number,b:number)=>{p.fillStyle=c;p.fillRect(x,y,a,b)}
  const path=(c:string,...q:number[])=>{p.fillStyle=c;p.beginPath();for(let i=0;i<q.length;i+=2)p.lineTo(q[i],q[i+1]);p.fill()}
  box('#f3f3ef',0,0,w,h);path('#4f9fd6',0,0,34,0,w,h-22,w,h,w-34,h,0,22)
  box('#b3121d',w,0,w,h);box('#f2b705',w,h/4,w,h/2);box('#9b2a1c',w+44,h/2-17,24,32)
  box('#133a94',2*w,0,w,h)
  for(let i=0;i<12;i++){
    const x=2.5*w+38*Math.sin(i*Math.PI/6),y=h/2-38*Math.cos(i*Math.PI/6),q:number[]=[]
    for(let k=0;k<10;k++){const r=k%2?3:7.6;q.push(x+r*Math.sin(k*Math.PI/5),y-r*Math.cos(k*Math.PI/5))}
    path('#f7cf1b',...q)
  }
  box('#b81f2b',3*w,0,w,h);path('#1c4fa1',3*w,0,4*w,0,3.5*w,h/2);path('#1c4fa1',3*w,h,4*w,h,3.5*w,h/2)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

function cloth(){
  // The fly runs along the wind in the shader; only the roots are instanced.
  const g=new T.PlaneGeometry(1,1,10,3).translate(.5,-.5,0)
  const m=new T.MeshStandardNodeMaterial({side:T.DoubleSide,roughness:.9}),root=attribute('root','vec4')
  // The raw attribute: positionLocal already holds the displaced cloth.
  const u=positionGeometry.x,v=positionGeometry.y,air=vec2(breeze),strength=air.length().clamp(0,1),along=air.normalize()
  const phase=clock.mul(5.2).add(root.w.mul(7.3)),wave=sin(u.mul(6.5).sub(phase).add(v.mul(1.4))).mul(.17).add(sin(u.mul(11).sub(phase.mul(1.7))).mul(.05)).mul(u)
  const reach=u.mul(2.9).mul(strength.mul(.45).add(.55)),drop=u.mul(u).mul(strength.oneMinus().mul(1.5).add(.16))
  m.positionNode=root.xyz.add(vec3(along.x.mul(reach).sub(along.y.mul(wave)),v.mul(1.9).sub(drop),along.y.mul(reach).add(along.x.mul(wave))))
  const fold=varying(sin(u.mul(6.5).sub(phase).add(v.mul(1.4)).add(1.57)).mul(u).mul(.33))
  const dye=texture(flagAtlas(),vec2(uv().x.mul(.98).add(.01).add(varying(root.w.mod(4).floor())).div(4),uv().y)).rgb
  m.colorNode=dye.mul(fold.add(.9))
  m.emissiveNode=dye.mul(.10).mul(nightfall.oneMinus()).add(dye.mul(.03).mul(nightfall))
  return {geometry:g,material:m}
}

export function paseo(){
  const root=new T.Group()
  root.name='Baiona · paseo marítimo'
  const ground=new T.Mesh(ribbon(),stoneWalk())
  ground.name='Baiona · paseo'
  root.add(ground)
  const metal=new T.MeshStandardNodeMaterial({vertexColors:true,roughness:.55,side:T.DoubleSide})
  metal.emissiveNode=vec3(1,.80,.52).mul(attribute('glow','float')).mul(nightfall.mul(1.5).add(.02))
  const o=new T.Object3D(),near:T.Object3D[]=[]
  const all=stations(paseoWalk,1),total=all[all.length-1].s
  const spot=(s:number,u:number)=>{
    const q=all[Math.min(all.length-1,Math.max(0,all.findIndex(p=>p.s>=s)))],l=Math.hypot(q.nx,q.nz)
    return {x:q.x+q.nx/l*u,z:q.z+q.nz/l*u,leg:q.leg,turn:Math.atan2(q.nx,q.nz)}
  }
  function row(name:string,geometry:T.BufferGeometry,sites:{x:number,z:number,turn:number}[],small=false){
    const mesh=new T.InstancedMesh(geometry,metal,sites.length)
    sites.forEach((p,i)=>{o.position.set(p.x,top,p.z);o.rotation.set(0,p.turn,0);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)})
    mesh.computeBoundingSphere()
    mesh.name='Baiona · '+name
    root.add(mesh)
    if(small)near.push(mesh)
  }
  const every=(gap:number,start:number,u:number,keep:(leg:number,s:number)=>boolean)=>{
    const list=[]
    for(let s=start;s<total-3;s+=gap){const p=spot(s,u);if(keep(p.leg,s))list.push(p)}
    return list
  }
  const [first,last]=paseoFlags,flagged=(leg:number)=>leg>=first&&leg<last
  const open=(leg:number)=>!paseoYards.some(([a,b])=>leg>=a&&leg<b)
  const poles=every(9.6,6,.28,flagged),height=13.4
  row('mástiles',turned([[.085,.5,height,0xf0f0ec,.042],[.075,height,height+.13,0xd9dad6],[.17,.5,.72,0x9da2a2]],6),poles)
  row('columnas de luz',turned([[.52,0,1.15,0x9d9689,.5,0,4],[.24,1.15,2.5,0x22292c],[.16,2.5,5.5,0xe9e8df,.16,1],
    ...[2.9,3.4,3.9,4.4,4.9].map(y=>[.21,y,y+.07,0x3a4144] as [number,number,number,number]),[.21,5.5,5.62,0x22292c]]),every(38.4,20.4,.3,flagged))
  row('farolas',turned([[.11,0,6.8,0x2b3436,.07],[.62,6.8,6.95,0x2b3436],[.5,6.72,6.8,0xf0e6cc,.5,1]],6),every(27,3,5.9,leg=>!flagged(leg)))
  row('barandilla',turned([[.035,.5,1.17,0x232b2e]],4),every(2.4,1,.27,open),true)
  const wood=0x75543a,frame=0x3b4447
  row('bancos',slabs([[[0,.45,0],[2,.06,.42],wood],[[0,.78,.24],[2,.34,.05],wood],[[-.8,.22,0],[.07,.45,.4],frame],[[.8,.22,0],[.07,.45,.4],frame]]),every(13.5,10,4.9,()=>true),true)
  const {geometry,material}=cloth(),roots=new Float32Array(4*poles.length)
  // Hoisted just under the truck. The town and Galicia repeat the most.
  poles.forEach((p,i)=>roots.set([p.x,top+height-.25,p.z,[0,3,1,0,2,3][i%6]+4*(i%5)],4*i))
  const cloths=new T.InstancedBufferGeometry()
  cloths.index=geometry.index
  for(const [key,a] of Object.entries(geometry.attributes))cloths.setAttribute(key,a)
  cloths.setAttribute('root',new T.InstancedBufferAttribute(roots,4))
  cloths.instanceCount=poles.length
  const flags=new T.Mesh(cloths,material)
  flags.name='Baiona · banderas'
  flags.frustumCulled=false
  root.add(flags)
  return {root,update(x:number,z:number,magnified:boolean){
    const range=Math.hypot(x+9640,z-14050)
    for(const mesh of root.children)mesh.visible=range<(near.includes(mesh)?magnified?2700:1100:magnified?7500:4400)
  }}
}

/** Trees along the kerb and cars in their bay, for the batches of the port. */
export function paseoRows(){
  const trees:{x:number,z:number,h:number,w:number,k:number}[]=[],cars:{x:number,z:number,turn:number,k:number}[]=[]
  for(const p of stations(paseoWalk,8.4)){
    const l=Math.hypot(p.nx,p.nz),a=Math.abs(Math.sin(p.x*12.9898+p.z*78.233)*43758.5453)%1,b=a*7919%1
    const at=(u:number)=>({x:p.x+p.nx/l*u,z:p.z+p.nz/l*u})
    const west=p.leg<paseoFlags[1]
    if(p.leg<12&&p.leg!==3)trees.push({...at(5.3),h:west?2.5+.4*b:3.4+1.3*b,w:west?3.4+.5*b:3.6+b,k:west?2.1:1.9})
    if(a<.68)cars.push({...at(7.65),turn:Math.atan2(p.nx,p.nz)+Math.PI/2,k:b})
  }
  return {trees,cars}
}
