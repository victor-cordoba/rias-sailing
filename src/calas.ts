import * as T from 'three/webgpu'
import {stamped} from './assets.ts'
import {geodata} from './world.ts'
import {species,stand} from './trees.ts'
import {Kit,kitMaterial,made,type P3} from './cadaques-kit.ts'
import {balcony,chimney,house,shell,signed,unpack,type House,type Packed} from './cadaques-houses.ts'
import {cypressMesh} from './cadaques-sights.ts'
import {beachGear,boathouse,bulli,buoys,coves,cypresses,front,gardens,general,hotel,readCrowns,tower,type Crown,type P} from './calas-site.ts'
import type {Skyline} from './coast-light.ts'

// The coves of Montjoi and Jóncols as they are seen from a boat: pines down
// to the shingle, the holiday village and elBulli in one, the white hotel
// behind its olives in the other. Drawn after photographs of both.
type Height=(x:number,z:number)=>number
const white=0xf6f4ee,blue=0x2f66a3,tile=0xc07a55,grey=0x8d9294

const plain=(plan:P[],top:number,roof:0|1|2=1,ridge?:number):House=>{
  const [a,b]=plan.map((p,i)=>[p,plan[(i+1)%plan.length]] as const).sort((s,t)=>Math.hypot(t[1][0]-t[0][0],t[1][1]-t[0][1])-Math.hypot(s[1][0]-s[0][0],s[1][1]-s[0][1]))[0]
  return {top,roof,ridge:ridge??Math.atan2(b[1]-a[1],b[0]-a[0]),tile,sides:'1'.repeat(plan.length),plan}
}
/** Ground under the highest corner of a plan. */
const floor=(plan:readonly P[],height:Height)=>Math.max(...plan.map(([x,z])=>height(x,z)||0))
/** Outward side of a plan nearest to a direction. */
function side(plan:readonly P[],to:P){
  const k=signed(plan as P[])>0?1:-1
  return plan.map((a,i)=>{
    const b=plan[(i+1)%plan.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n:P=[k*(b[1]-a[1])/l,-k*(b[0]-a[0])/l]
    return {a,b,l,n,score:(n[0]*to[0]+n[1]*to[1])*Math.sqrt(l)}
  }).sort((s,t)=>t.score-s.score)[0]
}
function wall(kit:Kit,line:readonly P[],height:Height,tall:number,thick:number,colour:number,kind:typeof made[keyof typeof made]){
  for(let i=1;i<line.length;i++){
    const [a,b]=[line[i-1],line[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(l/4),dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l
    for(let k=0;k<n;k++){
      const t=(k+.5)/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t
      kit.box(x,(height(x,z)||0)-.8,z,l/n/2+.02,tall+.8,thick/2,dx,dz,colour,kind)
    }
  }
}
/** A light roof on posts: reeds over the tables, or white cloth. */
function shade(kit:Kit,{x,z,w,d}:{x:number,z:number,w:number,d:number},dx:number,dz:number,height:Height,colour:number){
  const y=(height(x,z)||0)+2.7
  kit.box(x,y,z,w,.12,d,dx,dz,colour,made.paving)
  for(const u of [-1,0,1])for(const v of [-1,1]){
    const px=x+dx*u*(w-.2)-dz*v*(d-.2),pz=z+dz*u*(w-.2)+dx*v*(d-.2),g=height(px,pz)||0
    kit.box(px,g-.3,pz,.07,y-g+.3,.07,dx,dz,0xe9e5da,made.plaster,true)
  }
}

export function montjoi(kit:Kit,height:Height){
  // elBulli: low tiled wings, and the flat hall a step above them.
  for(const plan of bulli.wings){
    const g=floor(plan,height),h=plain(plan,g+3.4,1,1.07),roof=shell(kit,h,height,white),s=side(plan,[.9,-.35])
    for(let u=1.7;u<s.l-1;u+=2.9){const x=s.a[0]+(s.b[0]-s.a[0])*u/s.l,z=s.a[1]+(s.b[1]-s.a[1])*u/s.l;kit.opening(x,g+.7,z,s.n,.8,1.5,0x6b5238,made.window)}
    chimney(kit,(plan[0][0]+plan[2][0])/2,roof((plan[0][0]+plan[2][0])/2,(plan[0][1]+plan[2][1])/2)+.1,(plan[0][1]+plan[2][1])/2,1.07,1.1)
  }
  const top=floor(bulli.hall,height)+4
  shell(kit,plain(bulli.hall,top,0),height,0xe6e0d4)
  kit.face(bulli.hall.map(([x,z]):P3=>[x,top+.04,z]),[0,1,0],0xa39a92,made.paving,bulli.hall)
  for(const to of [[1,.6],[-.3,1]] as P[]){const s=side(bulli.hall,to);kit.opening((s.a[0]+s.b[0])/2,top-3.2,(s.a[1]+s.b[1])/2,s.n,s.l*.34,2.3,0x50483f,made.glazed)}
  const m=bulli.mound
  kit.drum(m.x,m.z,[[m.r,(height(m.x,m.z)||0)-2],[m.r*.95,(height(m.x,m.z)||0)+1.1],[m.r*.72,(height(m.x,m.z)||0)+2.3],[m.r*.3,(height(m.x,m.z)||0)+2.9],[.1,(height(m.x,m.z)||0)+3]],14,.3,0x8b8074,made.stone)
  // The General's house: one row of blue windows over the rocks.
  const g=floor(general,height),h=plain(general,g+4.6),roof=shell(kit,h,height,white)
  for(const to of [[1,.45],[-1,-.45],[.4,1]] as P[]){
    const s=side(general,to),n=Math.max(1,Math.round(s.l/3.4))
    for(let c=0;c<n;c++){const t=(c+.5)/n,x=s.a[0]+(s.b[0]-s.a[0])*t,z=s.a[1]+(s.b[1]-s.a[1])*t;c===1&&to[0]>.5?kit.opening(x,g+.1,z,s.n,.6,2.2,blue,made.leaf):kit.opening(x,g+1.2,z,s.n,.95,1.35,blue,made.shutters)}
  }
  chimney(kit,-4800,roof(-4800,3924)+.1,3924,h.ridge,1)
  // Sea front of the village.
  for(const line of front.wall)wall(kit,line,height,1.35,.3,white,made.plaster)
  for(const r of front.reeds)shade(kit,r,.745,-.667,height,0x8a5f45)
  shade(kit,front.awning,.745,-.667,height,0xf2f0ea)
  const y=height(tower.x,tower.z)||0
  kit.drum(tower.x,tower.z,[[tower.r,y-2],[tower.r*.95,y+2.6],[tower.r*.6,y+2.7]],14,0,0x8a7a64,made.stone)
}

export function joncols(kit:Kit,height:Height){
  const {x:cx,z:cz,half,deep,front:n}=hotel,dx=n[1],dz=-n[0]
  const at=(u:number,v:number):P=>[cx+dx*u+n[0]*v,cz+dz*u+n[1]*v]
  const quad=(u0:number,u1:number,v0:number,v1:number):P[]=>[at(u0,v0),at(u1,v0),at(u1,v1),at(u0,v1)]
  const g=Math.max(...quad(-half,half,-deep,deep).map(([x,z])=>height(x,z)||0))-1.2
  // Grey block of three floors, with its terrace full of solar panels.
  const back=quad(-half+2,half-1,-deep,2.2),top=g+9.6
  shell(kit,plain(back,top,0),height,0xa4a8a8)
  kit.face(back.map(([x,z]):P3=>[x,top+.04,z]),[0,1,0],0xc9ccc4,made.paving,back)
  for(const u of [-7,0,7])for(const v of [-4.6,-1.2]){
    const [x,z]=at(u,v),p=(a:number,b:number,y:number):P3=>[x+dx*a+n[0]*b,top+y,z+dz*a+n[1]*b]
    kit.face([p(-2.6,-1.1,.9),p(2.6,-1.1,.9),p(2.6,1.1,.3),p(-2.6,1.1,.3)],[n[0]*.27,1,n[1]*.27],0x1d2b41,made.paving,[[0,0],[5,0],[5,2],[0,2]],true)
  }
  for(let c=0;c<7;c++)for(const s of [1,2]){const [x,z]=at(-half+4+c*4.1,2.2);kit.opening(x,g+s*3.1+.5,z,n,.95,2.1,0xd9dcdb,made.window);if(c%2)balcony(kit,x,g+s*3.1+.45,z,n,1.3,.8)}
  // White wings in front, tiled, with the round arches of the dining room.
  for(const [u0,u1,k] of [[-half,-1.5,4],[8.2,half+1.2,2]] as const){
    const wing=quad(u0,u1,-1,deep),h=plain(wing,g+6.6,1,Math.atan2(dz,dx)),w=(u1-u0)/k
    shell(kit,h,height,white)
    for(let c=0;c<k;c++){
      const [x,z]=at(u0+w*(c+.5),deep)
      kit.opening(x,g+3.3,z,n,Math.min(1.35,w/2-.25),2.5,0x3b5d86,made.arch)
      kit.opening(x,g+.5,z,n,.9,2.1,c%2?0xe8e5dc:blue,made.window)
    }
    for(const s of [-1,1]){const [x,z]=at(s<0?u0:u1,deep/2);for(const f of [.9,4])kit.opening(x,g+f,z,[dx*s,dz*s],.6,1.3,blue,made.window)}
  }
  // Boathouse: a tiled gable with its door to the sea.
  const b=floor(boathouse,height),s=side(boathouse,[.7,.7]),h=plain(boathouse,b+3)
  shell(kit,{...h,tile:0xd98a4e},height,white)
  kit.opening(s.a[0]*.7+s.b[0]*.3,b+.05,s.a[1]*.7+s.b[1]*.3,s.n,.55,2.05,0x2c3f58,made.leaf)
  for(const line of gardens)wall(kit,line,height,1.3,.35,0x9a8d78,made.stone)
}

/** Pines, olives and mastic where the LiDAR saw each crown. */
export function crowns(list:readonly Crown[],height:Height){
  const sites=list.map(c=>({...c,y:height(c.x,c.z)})).filter(c=>c.y>.8).sort((a,b)=>b.h*b.w-a.h*a.w)
  const {geometry,material}=stand(),mesh=new T.InstancedMesh(species(geometry,sites,s=>s.h>4.4?0:3),material,sites.length),o=new T.Object3D(),c=new T.Color()
  sites.forEach((s,i)=>{
    // The drawn crown fills two thirds of its plane. Aleppo pines of the
    // shore branch low: their bare trunk goes into the ground.
    o.position.set(s.x,s.y-s.h*(s.h>4.4?.3:.22),s.z);o.scale.set(s.w*(s.h>4.4?1.5:1.25),s.h*(s.h>4.4?1.38:1.5),s.w*(s.h>4.4?1.5:1.25));o.updateMatrix();mesh.setMatrixAt(i,o.matrix)
    // The pines are a light yellowish green; olives show grey.
    c.setHex(s.h>4.4?0xbfc06c:0xb3a98e).multiplyScalar(.78+s.light*.75);mesh.setColorAt(i,c)
  })
  mesh.name='Pinos de las calas'
  mesh.computeBoundingSphere()
  return mesh
}

export function calas(scene:T.Scene,height:Height,sky:T.Color){
  const root=new T.Group()
  root.name='Cala Montjoi y Cala Jóncols'
  scene.add(root)
  const skyline:Skyline[]=[{x:-4796,z:3924,top:14,radius:9,color:0xf1eee6},{x:hotel.x,z:hotel.z,top:20,radius:15,color:0xe4e2da}]
  const centre=coves.map(c=>({x:c.x+c.w/2,z:c.z+c.d/2}))
  const sites:{object:T.Object3D,cove:number,reach:number}[]=[],towns:{mesh:T.Mesh,cove:number,near:number,all:number}[]=[],groves:{mesh:T.InstancedMesh,cove:number}[]=[]
  const show=(object:T.Object3D,cove:number,reach:number)=>{object.visible=false;root.add(object);sites.push({object,cove,reach});return object}
  let asked=false,floating:T.Object3D|undefined
  async function load(){
    asked=true
    const get=async(name:string)=>{const r=await fetch(stamped(geodata+name));if(!r.ok)throw Error(String(r.status));return r}
    const material=kitMaterial(sky)
    await get('calas.json').then(r=>r.json()).then(({casas}:{casas:Packed[]})=>{
      const list=casas.map(unpack)
      coves.forEach((c,i)=>{
        const kit=new Kit(),own=i?joncols:montjoi
        own(kit,height)
        for(const h of list)if((h.plan[0][0]>-3500)===!!i)house(kit,h,height)
        const mesh=kit.mesh(material)
        mesh.name='Casas de '+c.name
        show(mesh,i,7000)
        towns.push({mesh,cove:i,near:kit.base.length,all:kit.base.length+kit.fine.length})
      })
    }).catch(()=>console.warn('Sin las casas de Montjoi y Jóncols'))
    await get('calas-copas.bin').then(r=>r.arrayBuffer()).then(data=>{
      const all=readCrowns(data)
      coves.forEach((_,i)=>{const mesh=crowns(all.filter(c=>c.cove===i),height);groves.push({mesh,cove:i});show(mesh,i,7000)})
    }).catch(()=>console.warn('Sin los pinos de Montjoi y Jóncols'))
    const tone=new T.Color(),o=new T.Object3D(),gear=beachGear(height)
    coves.forEach((_,i)=>{
      const here=(x:number)=>(x>-3500)===!!i
      show(cypressMesh(cypresses.filter(c=>here(c[0])),height),i,3000)
      const strew=(geometry:T.BufferGeometry,kind:'parasol'|'kayak',lift:number,paints:readonly number[])=>{
        const list=gear.filter(g=>here(g.x)&&g.kind===kind)
        if(!list.length)return
        const mesh=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({roughness:.7,side:T.DoubleSide}),list.length)
        list.forEach((g,k)=>{o.position.set(g.x,g.y+lift,g.z);o.rotation.set(0,g.turn,0);o.scale.setScalar(1);o.updateMatrix();mesh.setMatrixAt(k,o.matrix);mesh.setColorAt(k,tone.setHex(paints[g.tone%paints.length]))})
        mesh.computeBoundingSphere();mesh.castShadow=true
        show(mesh,i,900)
      }
      strew(new T.ConeGeometry(1.05,.42,10,1,true),'parasol',2,[0xd9482f,0xf0c23a,0x3a78b8,0xf2efe6,0x8b5fb0])
      strew(new T.CylinderGeometry(.025,.025,2,5),'parasol',1,[0xe8e4da])
      strew(new T.SphereGeometry(1,16,8).scale(.36,.17,1.95),'kayak',.15,[0xe86a1c,0xf0b429,0xd8402c])
    })
    const float=new T.InstancedMesh(new T.SphereGeometry(.34,14,10),new T.MeshStandardMaterial({color:0xf2c200,roughness:.45}),buoys.length)
    buoys.forEach(([x,z],k)=>{o.position.set(x,.14,z);o.rotation.set(0,0,0);o.scale.setScalar(1);o.updateMatrix();float.setMatrixAt(k,o.matrix)})
    float.name='Boyas de baño';float.computeBoundingSphere()
    floating=float;root.add(float)
  }
  function update(x:number,z:number,magnified:boolean,level=0){
    const away=centre.map(c=>Math.hypot(c.x-x,c.z-z)),zoom=magnified?2:1
    if(!asked&&Math.min(...away)<6000)void load()
    for(const s of sites)s.object.visible=away[s.cove]<s.reach*zoom
    for(const t of towns){t.mesh.geometry.setDrawRange(0,away[t.cove]<1500*zoom?t.all:t.near);t.mesh.castShadow=away[t.cove]<1100}
    for(const g of groves){const all=g.mesh.instanceMatrix.count;g.mesh.count=away[g.cove]<2200*zoom?all:Math.ceil(all*.5)}
    if(floating){floating.visible=Math.min(...away)<1400*zoom;floating.position.y=level}
  }
  return {skyline,update}
}
