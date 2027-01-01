import * as T from 'three/webgpu'
import {attribute,float,fract,fwidth,mix,smoothstep,texture,uv,vec3} from 'three/tsl'
import {stamped} from './assets.ts'
import {geodata} from './world.ts'
import {landTile} from './land-cover.ts'
import {kit} from './formentera.ts'
import {patio,patioPads} from './creus-patio.ts'

// The railway from Llançà to Cerbère: every track of OpenStreetMap (ODbL) out
// of the tunnels, with its ballast, sleepers and rails; the masts and gantries
// of the overhead line, and the rakes of wagons that wait in the two yards of
// the border. Which wagons, and how many, is scenery.
type Height=(x:number,z:number)=>number
type Packed=[yard:0|1,gauge:number,line:number[]]
export type Station={x:number,z:number,y:number,dx:number,dz:number,run:number}
export type Track={yard:boolean,gauge:number,length:number,at:Station[]}
const rnd=(a:number,b:number)=>Math.abs(Math.sin(a*12.9898+b*78.233)*43758.5453)%1

/** A station every `pitch` metres at most, over the highest ground between
 *  the rails and smoothed along the line: a train climbs no steps. */
export function lay([yard,gauge,p]:Packed,height:Height,pitch=9):Track{
  const at:Station[]=[]
  let run=0
  for(let i=0;i+3<p.length;i+=2){
    const ax=p[i]/10,az=p[i+1]/10,bx=p[i+2]/10,bz=p[i+3]/10,l=Math.hypot(bx-ax,bz-az)||1,n=Math.max(1,Math.ceil(l/pitch)),dx=(bx-ax)/l,dz=(bz-az)/l
    for(let k=0;k<n+(i+5>p.length?1:0);k++){
      const x=ax+(bx-ax)*k/n,z=az+(bz-az)*k/n
      at.push({x,z,dx,dz,run:run+l*k/n,y:Math.max(height(x,z)||0,height(x-dz*1.2,z+dx*1.2)||0,height(x+dz*1.2,z-dx*1.2)||0)})
    }
    run+=l
  }
  // Corners share the mean of both directions, so that the rails meet.
  for(let i=1;i<at.length-1;i++){const a=at[i-1],b=at[i+1],l=Math.hypot(b.x-a.x,b.z-a.z)||1;at[i].dx=(b.x-a.x)/l;at[i].dz=(b.z-a.z)/l}
  const raw=at.map(s=>s.y)
  at.forEach((s,i)=>{
    let sum=0,w=0
    for(let k=i;k>=0&&s.run-at[k].run<36;k--){const q=1-(s.run-at[k].run)/36;sum+=raw[k]*q;w+=q}
    for(let k=i+1;k<at.length&&at[k].run-s.run<36;k++){const q=1-(at[k].run-s.run)/36;sum+=raw[k]*q;w+=q}
    s.y=Math.max(sum/w,raw[i]-.25)+.32
  })
  return {yard:!!yard,gauge:gauge/1000,length:run,at}
}

function trackMaterial(){
  const m=new T.MeshStandardNodeMaterial({roughness:.9,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,depthWrite:false})
  const u=uv().x,v=uv().y,half=attribute('gauge','float').mul(.5)
  type Value=ReturnType<typeof float>
  const sx=fwidth(u).add(.004),sv=fwidth(v).add(.01)
  // How much of a pixel a band covers, so that rails thin out and never blink.
  const band=(d:Value,w:number|Value,s:Value)=>{const q=typeof w==='number'?float(w):w;return smoothstep(q.sub(s.mul(.5)),q.add(s.mul(.5)),d).oneMinus().mul(q.mul(2).div(s).min(1))}
  const grain=texture(landTile('roca'),uv().div(3.7)).b,patch=texture(landTile('roca'),uv().div(41)).b
  // Ballast darkened by rust and oil between the rails.
  const ballast=mix(vec3(.205,.17,.135),vec3(.115,.083,.06),band(u.abs(),half.add(.25) as unknown as Value,sx.max(.5)).mul(.75)).mul(grain.mul(.9).add(.55)).mul(patch.mul(.5).add(.75))
  const tie=band(fract(v.div(.62)).sub(.5).abs().mul(.62),.13,sv).mul(smoothstep(half.add(.45),half.add(.55),u.abs()).oneMinus())
  const sleeper=mix(vec3(.27,.25,.215),vec3(.12,.085,.06),attribute('wood','float')).mul(grain.mul(.4).add(.8))
  const d=u.abs().sub(half).abs(),rail=band(d,.055,sx),shine=band(d,.03,sx)
  m.colorNode=mix(mix(mix(ballast,sleeper,tie),vec3(.15,.085,.05),rail),vec3(.42,.42,.43),shine.mul(.8))
  m.roughnessNode=mix(float(.92),float(.38),shine)
  return m
}
/** Ribbons of a group of tracks; the lines outside the yards have shoulders. */
export function ribbons(tracks:readonly Track[]){
  const pos:number[]=[],nor:number[]=[],st:number[]=[],gauge:number[]=[],wood:number[]=[],idx:number[]=[]
  for(const t of tracks){
    const w=t.yard?2.15:2.3,old=t.yard&&rnd(t.at[0].x,t.at[0].z)<.6?1:0
    const rows=t.yard?[[-w,0],[w,0]]:[[-w-1.5,-1.1],[-w,0],[w,0],[w+1.5,-1.1]],n=rows.length,first=pos.length/3
    for(const s of t.at)for(const [u,y] of rows){
      pos.push(s.x-s.dz*u,s.y+y,s.z+s.dx*u);nor.push(-s.dz*u*.04*(y?4:0),1,s.dx*u*.04*(y?4:0));st.push(u,s.run);gauge.push(t.gauge);wood.push(old)
    }
    for(let i=1;i<t.at.length;i++)for(let k=1;k<n;k++){const a=first+(i-1)*n+k-1,b=a+n;idx.push(a,a+1,b,a+1,b+1,b)}
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(st,2))
  g.setAttribute('gauge',new T.Float32BufferAttribute(gauge,1));g.setAttribute('wood',new T.Float32BufferAttribute(wood,1));g.setIndex(idx)
  return g
}
/** Point of a track at a distance from its start. */
export function along(t:Track,run:number){
  let i=1
  while(i<t.at.length-1&&t.at[i].run<run)i++
  const a=t.at[i-1],b=t.at[i],k=Math.max(0,Math.min(1,(run-a.run)/(b.run-a.run||1)))
  return {x:a.x+(b.x-a.x)*k,z:a.z+(b.z-a.z)*k,y:a.y+(b.y-a.y)*k,dx:b.dx,dz:b.dz}
}
export type Portal={x:number,z:number,y:number,dx:number,dz:number,from:number,to:number}
/** One support every fifty metres: a mast with its arm beside two tracks, a
 *  gantry over the fans of the stations. */
export function supports(tracks:readonly Track[]){
  const out:Portal[]=[],cells=new Map<string,Station[]>(),key=(x:number,z:number)=>Math.floor(x/40)+','+Math.floor(z/40)
  for(const t of tracks)for(const s of t.at){const k=key(s.x,s.z);cells.has(k)?cells.get(k)!.push(s):cells.set(k,[s])}
  const near=(s:Station)=>{const l:Station[]=[];for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)l.push(...cells.get(key(s.x+i*40,s.z+j*40))??[]);return l}
  for(const t of [...tracks].sort((a,b)=>+a.yard-+b.yard||b.length-a.length)){
    if(t.yard&&t.length<150)continue
    for(let run=20;run<t.length;run+=50){
      const s=along(t,run) as Station,across=near(s).filter(q=>Math.abs((q.x-s.x)*s.dx+(q.z-s.z)*s.dz)<7&&Math.abs(q.dx*s.dx+q.dz*s.dz)>.9).map(q=>(q.z-s.z)*s.dx-(q.x-s.x)*s.dz).sort((a,b)=>a-b)
      let from=0,to=0
      for(const u of across)if(u>to&&u-to<7.5&&u<34)to=u
      for(const u of across.reverse())if(u<from&&from-u<7.5&&u>-34)from=u
      const portal={x:s.x,z:s.z,y:s.y,dx:s.dx,dz:s.dz,from:from-3,to:to+3}
      if(!out.some(q=>Math.hypot(q.x-s.x,q.z-s.z)<80&&Math.abs((s.x-q.x)*q.dx+(s.z-q.z)*q.dz)<38&&(()=>{const u=(s.z-q.z)*q.dx-(s.x-q.x)*q.dz;return u>q.from-4&&u<q.to+4})()))out.push(portal)
    }
  }
  return out
}

/** Four kinds of wagon as prisms with rounded roofs, wheels and frame. */
function wagons(){
  const grey=new T.MeshStandardMaterial({color:0x24211f,roughness:.9}),body=new T.MeshStandardMaterial({roughness:.72,metalness:.1})
  const section=(w:number,low:number,top:number,round:number)=>{
    const s=new T.Shape();s.moveTo(-w,low);s.lineTo(w,low);s.lineTo(w,top-round);s.quadraticCurveTo(w*.95,top-round*.25,w*.35,top);s.lineTo(-w*.35,top);s.quadraticCurveTo(-w*.95,top-round*.25,-w,top-round);s.closePath();return s
  }
  const build=(fill:(k:ReturnType<typeof kit>)=>void)=>{
    const k=kit();fill(k)
    for(const v of [-4.6,4.6]){k.add(new T.BoxGeometry(1.9,.5,3),grey,0,.75,v);for(const q of [-.95,.95])k.add(new T.CylinderGeometry(.46,.46,1.75,7).rotateZ(Math.PI/2),grey,0,.46,v+q)}
    k.add(new T.BoxGeometry(2.5,.28,13.4),grey,0,1.15,0)
    return k.done('').children as T.Mesh[]
  }
  const pull=(s:T.Shape,l:number)=>new T.ExtrudeGeometry(s,{depth:l,bevelEnabled:false,curveSegments:3}).translate(0,0,-l/2)
  return [
    build(k=>k.add(pull(section(1.4,1.25,3.9,.9),13),body)),
    build(k=>{for(const s of [-1,1]){k.add(new T.BoxGeometry(.09,1.5,13),body,s*1.35,2.05,0);k.add(new T.BoxGeometry(2.7,1.5,.09),body,0,2.05,s*6.45)}k.add(new T.BoxGeometry(2.6,.3,12.8),grey,0,1.9,0)}),
    build(k=>{for(const v of [-4.4,0,4.4])k.add(new T.CylinderGeometry(.85,.85,2.1,16).rotateZ(Math.PI/2),body,0,2.15,v)}),
    build(k=>k.add(pull(section(1.22,1.3,3.85,.08),12.2),body))
  ]
}
const liveries=[[0x5a3529,0x6b4030,0x4c4f4e,0x3a5548],[0x4a3429,0x2f4a63,0x3c3f3e,0x5b3a2b],[0x8b8f90,0x6f7474,0x7f7468],[0x3b5a73,0x6e3b30,0x43594d,0x837a68,0x9b9a93]]

/** Stopped suburban train of five cars: white with a red band and dark glass. */
function commuter(){
  const white=new T.MeshStandardMaterial({color:0xe9e8e3,roughness:.45,metalness:.1}),red=new T.MeshStandardMaterial({color:0xd2452b,roughness:.5}),glass=new T.MeshStandardMaterial({color:0x1d2429,roughness:.25}),grey=new T.MeshStandardMaterial({color:0x55595a,roughness:.8})
  const section=(w:number,low:number,top:number)=>{const s=new T.Shape();s.moveTo(-w,low);s.lineTo(w,low);s.lineTo(w,top-.7);s.quadraticCurveTo(w*.96,top-.1,w*.5,top);s.lineTo(-w*.5,top);s.quadraticCurveTo(-w*.96,top-.1,-w,top-.7);s.closePath();return s}
  const pull=(s:T.Shape,l:number)=>new T.ExtrudeGeometry(s,{depth:l,bevelEnabled:false,curveSegments:3}).translate(0,0,-l/2),k=kit()
  k.add(pull(section(1.45,.95,3.95),18.9),white);k.add(new T.BoxGeometry(2.94,.34,18.92),red,0,1.35,0);k.add(new T.BoxGeometry(2.94,.95,17.6),glass,0,2.5,0)
  for(const v of [-5.2,0,5.2])k.add(new T.BoxGeometry(2.96,2.1,1.5),red,0,2.1,v)
  for(const v of [-5.2,0,5.2])k.add(new T.BoxGeometry(2.97,1,1.1),glass,0,2.5,v)
  for(const v of [-7.4,7.4])k.add(new T.BoxGeometry(2.3,.75,3),grey,0,.55,v)
  k.add(new T.BoxGeometry(1.7,.35,9),grey,0,4.05,0);k.add(new T.BoxGeometry(2.1,2.3,19.5),grey,0,2.2,0);k.add(new T.BoxGeometry(2.2,1,18.96),glass,0,2.85,0)
  return k.done('').children as T.Mesh[]
}
/** What another coast asks of the same railway: when to lay it, and the
 *  stations, x and z, where a suburban train waits. */
export type Line={near:(x:number,z:number)=>boolean,trains:readonly (readonly [number,number])[]}

export function creusVias(scene:T.Scene,height:Height,own?:Line){
  const root=new T.Group(),sites:{mesh:T.Object3D,x:number,z:number,reach:number}[]=[]
  root.name=own?'Vía del tren':'Vías de la frontera'
  scene.add(root)
  let asked=false
  async function load(){
    asked=true
    let list:Packed[]
    try{
      const r=await fetch(stamped(geodata+'vias.json'))
      if(!r.ok)throw Error(String(r.status))
      list=await r.json()
    }catch{console.warn('Sin vías de tren');return}
    const tracks=list.map(p=>lay(p,height)).filter(t=>t.length>8),paint=trackMaterial(),groups=new Map<string,Track[]>()
    for(const t of tracks){const s=t.at[t.at.length>>1],k=Math.floor(s.x/700)+','+Math.floor(s.z/700);groups.has(k)?groups.get(k)!.push(t):groups.set(k,[t])}
    for(const l of groups.values()){
      const mesh=new T.Mesh(ribbons(l),paint)
      mesh.name='Vías';mesh.renderOrder=1;mesh.receiveShadow=true;mesh.geometry.computeBoundingSphere()
      const {center}=mesh.geometry.boundingSphere!
      root.add(mesh);sites.push({mesh,x:center.x,z:center.z,reach:5200})
    }
    const pose=new T.Object3D(),steel=new T.MeshStandardMaterial({color:0x8d918e,roughness:.7,metalness:.2}),sets=new Map<string,T.Matrix4[]>()
    const bar=(x:number,y:number,z:number,w:number,h:number,l:number,turn:number)=>{
      pose.position.set(x,y,z);pose.rotation.set(0,turn,0);pose.scale.set(w,h,l);pose.updateMatrix()
      const k=Math.floor(x/900)+','+Math.floor(z/900);sets.has(k)?sets.get(k)!.push(pose.matrix.clone()):sets.set(k,[pose.matrix.clone()])
    }
    for(const p of supports(tracks)){
      const turn=Math.atan2(p.dx,p.dz),at=(u:number)=>[p.x-p.dz*u,p.z+p.dx*u] as const,wide=p.to-p.from
      const post=(u:number)=>{const [x,z]=at(u),y=height(x,z)||p.y;bar(x,(y-1+p.y+7.6)/2,z,.24,p.y+8.6-y,.24,turn)}
      if(wide>14){
        post(p.from);post(p.to)
        const [x,z]=at((p.from+p.to)/2)
        bar(x,p.y+7.5,z,wide,.14,.3,turn);bar(x,p.y+6.9,z,wide,.1,.3,turn)
        for(let u=p.from+2;u<p.to;u+=4){const [a,b]=at(u);bar(a,p.y+7.2,b,.08,.6,.2,turn)}
      }else{
        post(p.to)
        const [x,z]=at(p.to-1.9);bar(x,p.y+6.6,z,3.8,.09,.09,turn);bar(x,p.y+5.7,z,3.4,.07,.07,turn)
      }
    }
    const unit=new T.BoxGeometry()
    for(const m of sets.values()){
      const mesh=new T.InstancedMesh(unit,steel,m.length);m.forEach((q,i)=>mesh.setMatrixAt(i,q));mesh.computeBoundingSphere()
      mesh.name='Catenaria';const {center}=mesh.boundingSphere!;root.add(mesh);sites.push({mesh,x:center.x,z:center.z,reach:2600})
    }
    const kinds=wagons(),rakes=new Map<string,{m:T.Matrix4,c:number}[]>()
    for(const t of tracks){
      const s=t.at[0]
      // The platform side of Portbou stays free, as in the photographs.
      if(own||!t.yard||t.length<110||rnd(s.x,s.z)<.42||s.z>-16000&&t.at[t.at.length>>1].x>-10480)continue
      const from=18+rnd(s.z,s.x)*.25*t.length,to=t.length-20,kind=Math.floor(rnd(s.x+3,s.z)*4),tone=rnd(s.x,s.z+9)
      for(let run=from;run+14<to;run+=14.6){
        const a=along(t,run),b=along(t,run+9),k=rnd(run,s.x)<.12?3-kind:kind
        if(!patio.clear((a.x+b.x)/2,(a.z+b.z)/2))continue
        pose.position.set((a.x+b.x)/2,(a.y+b.y)/2+.1,(a.z+b.z)/2);pose.rotation.set(0,Math.atan2(b.x-a.x,b.z-a.z),0);pose.scale.set(1,1,1);pose.updateMatrix()
        const key=k+','+Math.floor(a.z/300),l=liveries[k],c=l[Math.floor((rnd(run,s.z)<.3?rnd(run,7):tone)*l.length)]
        rakes.has(key)?rakes.get(key)!.push({m:pose.matrix.clone(),c}):rakes.set(key,[{m:pose.matrix.clone(),c}])
      }
    }
    const ink=new T.Color()
    // In short groups: the wheels show only to who is almost beside them.
    for(const [key,l] of rakes)for(const part of kinds[+key[0]]){
      const mesh=new T.InstancedMesh(part.geometry,part.material,l.length),plain=(part.material as T.MeshStandardMaterial).color.getHex()!==0xffffff
      l.forEach((q,i)=>{mesh.setMatrixAt(i,q.m);if(!plain)mesh.setColorAt(i,ink.setHex(q.c))})
      mesh.computeBoundingSphere();mesh.name='Vagones';mesh.receiveShadow=true
      const {center}=mesh.boundingSphere!;root.add(mesh);sites.push({mesh,x:center.x,z:center.z,reach:plain?480:4200})
    }
    if(own){
      const cars=commuter()
      for(const [x,z] of own.trains){
        let best:{t:Track,run:number,d:number}|undefined
        for(const t of tracks)if(t.length>140)for(const s of t.at){const d=Math.hypot(s.x-x,s.z-z);if(d<90&&(!best||d<best.d))best={t,run:s.run,d}}
        if(!best)continue
        const from=Math.max(2,Math.min(best.t.length-100,best.run-49))
        for(const part of cars){
          const mesh=new T.InstancedMesh(part.geometry,part.material,5)
          for(let i=0;i<5;i++){
            const a=along(best.t,from+i*19.5+2),b=along(best.t,from+i*19.5+17.5)
            pose.position.set((a.x+b.x)/2,(a.y+b.y)/2+.1,(a.z+b.z)/2);pose.rotation.set(0,Math.atan2(b.x-a.x,b.z-a.z),0);pose.scale.set(1,1,1);pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix)
          }
          mesh.computeBoundingSphere();mesh.name='Tren de cercanías';mesh.castShadow=mesh.receiveShadow=true
          const {center}=mesh.boundingSphere!;root.add(mesh);sites.push({mesh,x:center.x,z:center.z,reach:5000})
        }
      }
    }else for(const s of patio.build(height)){root.add(s.mesh);sites.push(s)}
    for(const s of sites)s.mesh.visible=false
  }
  return {pads:own?[]:patioPads,update(x:number,z:number,magnified:boolean){
    if(!asked&&(own?own.near(x,z):Math.hypot(x+10400,Math.max(0,z+10600,-17600-z))<6500))void load()
    for(const s of sites)s.mesh.visible=Math.hypot(s.x-x,s.z-z)<s.reach*(magnified?2:1)
  }}
}
