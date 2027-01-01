import * as T from 'three/webgpu'
import {materialColor,positionLocal,uniform,vec3} from 'three/tsl'
import {skyShare} from './daylight.ts'
import {homesMaterial} from './homes.ts'
import {stoneMap} from './granite.ts'
import {stamped} from './assets.ts'
import {geodata} from './world.ts'

// The bay of Sant Antoni: its hotels on their plan and storeys of
// OpenStreetMap (scripts/mapas/antoni.py), the palms of the promenade, the
// lighthouse of ses Coves Blanques and the Egg of Columbus. Balconies,
// windows and the shape of every tree are scenery.
type Height=(x:number,z:number)=>number
export type Plan={hotel:boolean,from:number,to:number,p:[number,number][]}
export const middle={x:-9700,z:-6500}
// The facades of homes.ts read their style from the number of the house:
// wide panes for a hotel, never the bare stone of a farm.
const trait=(h:number,b:number)=>{const v=Math.sin(h*12.98+b)*4375.5;return v-Math.floor(v)}
const numbers=(fits:(style:number,taste:number)=>boolean)=>Array.from({length:24},(_,h)=>h).filter(h=>fits(trait(h,3.7),trait(h,41.3)))
const hotels=numbers((s,t)=>s>.72&&s<.85&&t<.84),flats=numbers((s,t)=>s>.04&&s<.84&&t<.84)
const hash=(x:number,z:number)=>Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453)%1

export function readResort(data:{casas:number[][],palmeras:number[]}){
  const plans:Plan[]=data.casas.map(([hotel,from,to,...v])=>{
    const p:[number,number][]=[]
    for(let i=0;i<v.length;i+=2)p.push([v[i]/10,v[i+1]/10])
    return {hotel:!!hotel,from,to,p}
  })
  const palms:[number,number][]=[]
  for(let i=0;i<data.palmeras.length;i+=2)palms.push([data.palmeras[i]/10,data.palmeras[i+1]/10])
  if(plans.some(q=>q.p.length<3||!(q.to>q.from)||q.to>20))throw Error('Plantas de Sant Antoni')
  return {plans,palms}
}

/** Same attributes as the houses of the coast, so they share its material.
 *  `detail`: 0 whole; 1 balconies and copings without the faces that touch
 *  or hide each other; 2 only the white bands, from across the bay. */
export function resortGeometry(plans:readonly Plan[],height:Height,detail=0){
  const pos:number[]=[],nor:number[]=[],st:number[]=[],col:number[]=[],idx:number[]=[]
  const push=(x:number,y:number,z:number,n:readonly number[],u:number,v:number,c:readonly number[])=>{
    pos.push(x,y,z);nor.push(n[0],n[1],n[2]);st.push(u,v);col.push(...c);return pos.length/3-1
  }
  const walls=[[.93,.92,.88],[.95,.945,.92],[.90,.875,.82],[.94,.93,.90],[.86,.83,.77]]
  for(const {hotel,from,to,p} of plans){
    const n=p.length,cx=p.reduce((s,q)=>s+q[0],0)/n,cz=p.reduce((s,q)=>s+q[1],0)/n
    const ground=height(cx,cz)
    if(!(ground>.3))continue
    const low=Math.min(ground,...p.map(q=>height(q[0],q[1])||0))-.6
    const top=ground+3*to+.5,base=from?ground+3*from:low,seed=hash(Math.round(cx/40),Math.round(cz/40))
    const wall=walls[Math.floor(seed*walls.length)],paint=[...wall,1],plain=[...wall.map(v=>v*.97),.08]
    const kind=hotel?hotels:flats,id=128*kind[Math.floor(hash(cx,cz)*kind.length)]
    for(let i=0;i<n;i++){
      const a=p[i],b=p[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1])
      if(l<.3)continue
      const dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,out=[dz,0,-dx],bays=Math.max(1,Math.round(l/3.3))
      const v0=(base-ground)/3,v1=to
      const k=push(a[0],base,a[1],out,id,v0,paint)
      push(b[0],base,b[1],out,id+bays,v0,paint);push(b[0],top-.5,b[1],out,id+bays,v1,paint);push(a[0],top-.5,a[1],out,id,v1,paint)
      idx.push(k,k+3,k+2,k,k+2,k+1)
      const slab=(s:number,e:number,y:number,h:number,d:number,c:readonly number[],post=false)=>{
        // A box proud of the wall: face, top, bottom and both ends.
        const q=(u:number,o:number,yy:number,m:readonly number[])=>push(a[0]+dx*u+out[0]*o,yy,a[1]+dz*u+out[2]*o,m,u,yy,c)
        const face=(m:readonly number[],v:[number,number,number][])=>{const f=v.map(([u,o,yy])=>q(u,o,yy,m));idx.push(f[0],f[1],f[2],f[0],f[2],f[3])}
        face(out,[[s,d,y],[s,d,y+h],[e,d,y+h],[e,d,y]])
        if(detail>1)return
        if(!detail||!post){
          face([0,1,0],[[s,d,y+h],[s,0,y+h],[e,0,y+h],[e,d,y+h]])
          face([0,-1,0],[[s,0,y],[s,d,y],[e,d,y],[e,0,y]])
        }
        if(detail&&!post)return
        face([-dx,0,-dz],[[s,0,y],[s,0,y+h],[s,d,y+h],[s,d,y]])
        face([dx,0,dz],[[e,d,y],[e,d,y+h],[e,0,y+h],[e,0,y]])
      }
      // Coping of the flat roof.
      slab(-.1,l+.1,top-.5,.55,.16,plain)
      if(!hotel||l<7.5||to-from<2)continue
      // Running balconies, the white bands that draw a hotel from the sea.
      const railed=seed*17%1<.45,rail=railed?[.42,.50,.50,.08]:plain,band=rail.map((v,i)=>.8*v+.2*plain[i])
      for(let f=Math.max(1,from);f<to;f++){
        const y=ground+3*f
        if(detail){slab(.5,l-.5,y-.16,railed?1.12:1,1.35,band);continue}
        slab(.5,l-.5,y-.16,.22,1.35,plain)
        slab(.5,l-.5,y+.06,railed?.9:.78,1.35,rail)
      }
      if(detail>1)continue
      const fins=Math.max(1,Math.round((l-1)/6.6))
      for(let f=0;f<=fins;f++){const u=.5+(l-1)*f/fins;slab(u-.09,u+.09,ground+3*Math.max(1,from)-.16,3*(to-Math.max(1,from))+.1,1.37,plain,true)}
    }
    const roof=[.66,.63,.58,.08],first=pos.length/3
    for(const q of p)push(q[0],top-.05,q[1],[0,1,0],q[0]%64,q[1]%64,roof)
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(p.map(q=>new T.Vector2(q[0],q[1])),[])){
      // Seen from above whichever way the plan turns.
      const s=(p[b][0]-p[a][0])*(p[c][1]-p[a][1])-(p[c][0]-p[a][0])*(p[b][1]-p[a][1])
      idx.push(first+a,first+(s>0?c:b),first+(s>0?b:c))
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(st,2))
  g.setAttribute('tint',new T.BufferAttribute(Uint8Array.from(col,v=>Math.round(255*v)),4,true))
  g.setIndex(idx)
  return g
}

/** One date palm of 1 m: a bent trunk and a crown of arched fronds whose
 *  leaflets are painted in the alpha of a small texture. */
/** `plain` keeps every frond with two folds instead of six, for a promenade
 *  across the bay. */
export function palmGeometry(plain=false){
  const trunk=new T.CylinderGeometry(.019,.030,.74,plain?4:9,plain?1:7,true).translate(0,.37,0),t=trunk.getAttribute('position')
  for(let i=0;i<t.count;i++){const y=t.getY(i);t.setX(i,t.getX(i)*(1+.13*Math.sin(y*95))+.05*y*y)}
  trunk.computeVertexNormals()
  const pos:number[]=[],nor:number[]=[],st:number[]=[],idx:number[]=[],ox=.05*.74*.74
  for(let f=0;f<26;f++){
    const a=f*2.39996,rise=1.25-1.75*(f/25),reach=.235+.035*((f*7)%5)/4,c=Math.cos(a),s=Math.sin(a),first=pos.length/3
    for(let i=0,folds=plain?2:6;i<=folds;i++){
      const u=i/folds,r=reach*(u*Math.cos(rise*.55)+.06*u),y=.735+reach*(Math.sin(rise)*u-(.62+.25*Math.max(0,rise))*u*u),half=.062*(1-.35*u)
      for(const k of [-1,0,1]){
        pos.push(ox+c*r-s*k*half,y+(k?-.026*(1+u):0),s*r+c*k*half)
        const nx=c*.35*u-s*k*.35,nz=s*.35*u+c*k*.35,l=Math.hypot(nx,1,nz);nor.push(nx/l,1/l,nz/l);st.push((k+1)/2,u)
      }
      if(i)for(const k of [0,1]){const q=first+3*i+k;idx.push(q-3,q,q-2,q-2,q,q+1)}
    }
  }
  const crown=new T.BufferGeometry()
  crown.setAttribute('position',new T.Float32BufferAttribute(pos,3));crown.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
  crown.setAttribute('uv',new T.Float32BufferAttribute(st,2));crown.setIndex(idx)
  return {trunk,crown}
}
function frond(){
  const canvas=document.createElement('canvas')
  canvas.width=128;canvas.height=512
  const g=canvas.getContext('2d')!
  for(let i=0;i<74;i++){
    const v=i/74,y=506-v*470
    for(const k of [-1,1]){
      const long=62*Math.min(1,.35+v*3)*(1-.55*v*v)
      g.strokeStyle=`rgb(${112+40*hash(i,k)},${132+34*hash(k,i)},${66+20*hash(i,i)})`;g.lineWidth=3.6
      g.beginPath();g.moveTo(64,y);g.quadraticCurveTo(64+k*long*.6,y-12,64+k*long,y-34-10*hash(i,3*k));g.stroke()
    }
  }
  g.strokeStyle='#a79a5c';g.lineWidth=6;g.beginPath();g.moveTo(64,512);g.lineTo(64,20);g.stroke()
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
}

export function palmSkins(sky:T.Color){
  const bark=new T.MeshStandardMaterial({color:0x8d7355,roughness:1})
  const leaf=new T.MeshStandardNodeMaterial({map:frond(),alphaTest:.4,side:T.DoubleSide,roughness:.75})
  // Light comes through the leaflets: no crown is black against the sky.
  leaf.emissiveNode=materialColor.rgb.mul(vec3(uniform(sky)).dot(vec3(.3,.6,.1))).mul(.30).mul(skyShare)
  return {bark,leaf}
}

export function santAntoni(scene:T.Scene,height:Height,sky:T.Color){
  const root=new T.Group()
  root.name='Sant Antoni · hoteles y paseo'
  root.visible=false
  scene.add(root)
  let asked=false
  // Whole hotels near by; across the bay only what shows from there.
  const hotelsAt:{x:number,z:number,shown:number,meshes:T.Mesh[],draw:(detail:number)=>T.Mesh}[]=[]
  const groves:{near:T.Object3D[],far:T.Object3D[],x:number,z:number}[]=[]
  async function build(){
    const r=await fetch(stamped(geodata+'antoni.json'))
    if(!r.ok)throw Error(String(r.status))
    const {plans,palms}=readResort(await r.json())
    const blocks=new Map<string,Plan[]>(),skin=homesMaterial(sky)
    for(const q of plans){
      const k=Math.floor(q.p[0][0]/200)+','+Math.floor(q.p[0][1]/200)
      blocks.has(k)?blocks.get(k)!.push(q):blocks.set(k,[q])
    }
    for(const [k,list] of blocks){
      const [x,z]=k.split(',').map(v=>200*Number(v)+100)
      hotelsAt.push({x,z,shown:-1,meshes:[],draw(detail){
        const mesh=new T.Mesh(resortGeometry(list,height,detail),skin)
        mesh.name='Sant Antoni · hoteles'
        root.add(mesh)
        return mesh
      }})
    }
    const {trunk,crown}=palmGeometry(),{trunk:post,crown:tuft}=palmGeometry(true)
    const {bark,leaf}=palmSkins(sky)
    const spots=palms.filter(([x,z])=>height(x,z)>.5),cells=new Map<string,[number,number][]>()
    for(const s of spots){const k=Math.floor(s[0]/240)+','+Math.floor(s[1]/240);cells.has(k)?cells.get(k)!.push(s):cells.set(k,[s])}
    const o=new T.Object3D(),tone=new T.Color()
    for(const list of cells.values()){
      const stems=new T.InstancedMesh(trunk,bark,list.length),heads=new T.InstancedMesh(crown,leaf,list.length)
      list.forEach(([x,z],i)=>{
        const h=hash(x,z)
        o.position.set(x,height(x,z)-.15,z);o.rotation.set(0,h*6.28,0);o.scale.set(10.5,8.2+4.2*(h*31%1),10.5);o.updateMatrix()
        stems.setMatrixAt(i,o.matrix);heads.setMatrixAt(i,o.matrix);heads.setColorAt(i,tone.setScalar(.8+.35*(h*57%1)))
      })
      const twins=[new T.InstancedMesh(post,bark,list.length),new T.InstancedMesh(tuft,leaf,list.length)]
      ;[stems,heads].forEach((m,i)=>{
        m.computeBoundingSphere()
        twins[i].instanceMatrix=m.instanceMatrix
        twins[i].instanceColor=m.instanceColor
        twins[i].boundingSphere=m.boundingSphere
        root.add(m,twins[i])
      })
      groves.push({near:[stems,heads],far:twins,x:stems.boundingSphere!.center.x,z:stems.boundingSphere!.center.z})
    }
    landmarks()
  }
  function landmarks(){
    const white=new T.MeshStandardMaterial({color:0xf4f1e9,roughness:.9}),iron=new T.MeshStandardMaterial({color:0x59636a,roughness:.5,metalness:.4})
    const earth=new T.MeshStandardMaterial({color:0x8a6a4a,roughness:.95,map:stoneMap(),side:T.DoubleSide}),sail=new T.MeshStandardMaterial({color:0xe9dfc8,roughness:.9,side:T.DoubleSide})
    const place=(name:string,x:number,z:number)=>{const g=new T.Group();g.name=name;g.position.set(x,Math.max(.8,height(x,z)||0),z);root.add(g);return g}
    const put=(g:T.Object3D,q:T.BufferGeometry,m:T.Material,x=0,y=0,z=0)=>{const o=new T.Mesh(q,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o}
    const turned=(v:[number,number][],n=36)=>new T.LatheGeometry(v.map(([r,y])=>new T.Vector2(r,y)),n)
    // Ses Coves Blanques: white tower and lantern, dark now that it is a museum.
    const light=place('Faro de ses Coves Blanques',-9666,-6609)
    put(light,turned([[2.6,-3],[2.6,.5],[2.3,.7],[2.05,9.6],[2.75,10],[2.8,10.3],[0,10.3]]),white)
    put(light,turned([[1.25,10.3],[1.25,11],[1.3,11.05],[0,11.05]]),white)
    put(light,turned([[1.1,11],[1.1,12.7]]),new T.MeshStandardMaterial({color:0x8fa9b3,roughness:.15,metalness:.3}))
    for(let i=0;i<10;i++){const a=i*Math.PI/5;put(light,new T.CylinderGeometry(.035,.035,1.7,5),iron,1.12*Math.cos(a),11.85,1.12*Math.sin(a))}
    put(light,turned([[1.4,12.65],[1.35,12.8],[.9,13.35],[.2,13.65],[.15,14],[0,14.1]]),iron)
    for(const y of [10.8,11.25]){const o=put(light,new T.TorusGeometry(2.6,.025,5,40),iron,0,y);o.rotation.x=Math.PI/2}
    for(let i=0;i<18;i++){const a=i*Math.PI/9;put(light,new T.CylinderGeometry(.02,.02,.95,5),iron,2.6*Math.cos(a),10.78,2.6*Math.sin(a))}
    // The Egg of Columbus, hollow, with the Santa María inside.
    const egg=place('Huevo de Colón',-8994,-6658)
    put(egg,turned([[4.6,-1.5],[4.6,.45],[4.3,.6],[0,.6]]),white)
    const shell=new T.SphereGeometry(1,40,30),v=shell.getAttribute('position')
    const at=(i:number)=>{const y=v.getY(i);return [v.getX(i)*2.15*(1-.17*y),.55+3*(y+1),v.getZ(i)*2.15*(1-.17*y)] as const}
    for(let i=0;i<v.count;i++)v.setXYZ(i,...at(i))
    shell.computeVertexNormals()
    // Open on both sides; the edge of the hole is cut in the material.
    const crust=new T.MeshStandardNodeMaterial({color:0x8a6a4a,roughness:.95,map:stoneMap(),side:T.DoubleSide,alphaTest:.5})
    crust.opacityNode=positionLocal.x.div(1.5).pow2().add(positionLocal.y.sub(3.2).div(2).pow2()).step(1)
    put(egg,shell,crust)
    // It looks over the harbour.
    egg.rotation.y=-.78
    const ship=new T.Group();ship.position.y=2;egg.add(ship)
    const hull=new T.Shape().moveTo(-1.1,.75).quadraticCurveTo(-.9,0,-.2,0).quadraticCurveTo(.7,0,1.15,.62).lineTo(.55,.42).lineTo(-.5,.42).lineTo(-.6,.85).closePath()
    put(ship,new T.ExtrudeGeometry(hull,{depth:.62,bevelEnabled:true,bevelSize:.06,bevelThickness:.08,bevelSegments:2}).translate(0,0,-.31),earth)
    for(const [x,h] of [[-.7,1.5],[0,2.1],[.65,1.6]]){
      put(ship,new T.CylinderGeometry(.025,.035,h,6),earth,x,.4+h/2)
      const c=new T.CylinderGeometry(.55,.55,h*.45,10,1,true,-.55,1.1).translate(0,0,-.4)
      put(ship,c,sail,x,.4+h*.62)
    }
  }
  return {update(x:number,z:number,magnified:boolean){
    const d=Math.hypot(x-middle.x,z-middle.z)
    if(!asked&&d<7500){asked=true;void build().catch(()=>console.warn('Sant Antoni se muestra sin sus hoteles'))}
    root.visible=d<(magnified?13000:8500)
    if(root.visible)for(const b of hotelsAt){
      const away=Math.hypot(b.x-x,b.z-z)/(magnified?3:1),d=away<480?0:away<1700?1:2
      if(d===b.shown)continue
      b.meshes[d]??=b.draw(d)
      b.meshes.forEach((mesh,i)=>{mesh.visible=i===d})
      b.shown=d
    }
    for(const g of groves){
      const away=Math.hypot(g.x-x,g.z-z),close=away<(magnified?3200:620),seen=!close&&away<1500
      for(const m of g.near)m.visible=close
      for(const m of g.far)m.visible=seen
    }
  }}
}
