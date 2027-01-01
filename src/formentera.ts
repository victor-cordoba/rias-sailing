import * as T from 'three/webgpu'
import {attribute,texture,vec3} from 'three/tsl'
import {stamped} from './assets.ts'
import {batch} from './deck.ts'
import {catamaran} from './catamaran.ts'
import {nightfall,skyShare} from './daylight.ts'
import {masonry} from './quay-finish.ts'
import {stoneMap} from './granite.ts'
import {species,stand} from './trees.ts'
import {geodata,type Far} from './world.ts'
import {blocks,fastShip,ferries,inland,lampPosts,marks,palms,parasols,paving,penjats,pou,quay,readBushes,saltMill,savinaLight,stalls,taverns,watchtower,type Bush,type P} from './formentera-site.ts'
import type {Skyline} from './coast-light.ts'
import {PhotoLoader} from './photo-pack.ts'

// Es Freus, Espalmador, Illetes and La Savina, modelled after photographs of
// each place. Plans and positions, in formentera-site.ts.
type Height=(x:number,z:number)=>number
type Row=[r:number,y:number]

/** Gathers parts by material: one mesh for each, whatever the detail. */
export function kit(){
  const parts=new Map<T.Material,T.BufferGeometry[]>(),pose=new T.Object3D()
  const add=(g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0,turn=0)=>{
    pose.position.set(x,y,z);pose.rotation.set(0,turn,0);pose.updateMatrix()
    const flat=(g.index?g.toNonIndexed():g.clone()).applyMatrix4(pose.matrix)
    parts.has(m)?parts.get(m)!.push(flat):parts.set(m,[flat])
  }
  const lathe=(rows:Row[],m:T.Material,x:number,y:number,z:number,sides=40)=>
    add(new T.LatheGeometry(rows.map(([r,h])=>new T.Vector2(r,h)),sides),m,x,y,z)
  /** Walls and roof over a plan, with textures in metres. */
  const prism=(plan:readonly P[],low:number,top:number,m:T.Material,scale=3.2)=>{
    const s=new T.Shape()
    plan.forEach(([x,z],i)=>i?s.lineTo(x,-z):s.moveTo(x,-z))
    const g=new T.ExtrudeGeometry(s,{depth:top-low,bevelEnabled:false}).rotateX(-Math.PI/2)
    const uv=g.getAttribute('uv')
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/scale,uv.getY(i)/scale)
    add(g,m,0,low)
  }
  function done(name:string){
    const group=new T.Group()
    group.name=name
    for(const [m,list] of parts){
      const total=list.reduce((n,g)=>n+g.getAttribute('position').count,0),g=new T.BufferGeometry()
      for(const [key,size] of [['position',3],['normal',3],['uv',2]] as const){
        const data=new Float32Array(total*size)
        let at=0
        for(const q of list){const a=q.getAttribute(key);data.set(a.array as Float32Array,at);at+=a.count*size}
        g.setAttribute(key,new T.BufferAttribute(data,size))
      }
      const mesh=new T.Mesh(g,m)
      mesh.castShadow=mesh.receiveShadow=true
      group.add(mesh)
    }
    return group
  }
  return {add,lathe,prism,done}
}
const turning=(plan:readonly P[])=>plan.reduce((s,[x,z],i)=>{const [a,b]=plan[(i+1)%plan.length];return s+x*b-a*z},0)>0?1:-1
/** The same plan, moved outwards (or inwards, if negative). */
export function grown(plan:readonly P[],by:number):P[]{
  const n=plan.length,o=turning(plan)
  return plan.map(([x,z],i)=>{
    const [a,b]=plan[(i+n-1)%n],[c,d]=plan[(i+1)%n],l=Math.hypot(x-a,z-b),k=Math.hypot(c-x,d-z)
    const ux=o*(z-b)/l,uz=-o*(x-a)/l,vx=o*(d-z)/k,vz=-o*(c-x)/k,q=by/Math.max(.35,1+ux*vx+uz*vz)
    return [x+(ux+vx)*q,z+(uz+vz)*q]
  })
}

export function formentera(scene:T.Scene,far:Far,height:Height,sky:T.Color){
  const sites:{object:T.Object3D,x:number,z:number,reach:number}[]=[],skyline:Skyline[]=[]
  const place=(object:T.Object3D,x:number,z:number,reach:number)=>{object.visible=false;scene.add(object);sites.push({object,x,z,reach});return object}
  const plaster=new T.MeshStandardMaterial({color:0xf3f1ea,roughness:.9}),black=new T.MeshStandardMaterial({color:0x24272a,roughness:.75})
  const metal=new T.MeshStandardMaterial({color:0x50585b,roughness:.5,metalness:.5}),zinc=new T.MeshStandardMaterial({color:0xa9b1ae,roughness:.45,metalness:.35})
  const dark=new T.MeshStandardMaterial({color:0x26343a,roughness:.4}),green=new T.MeshStandardMaterial({color:0x1f4a38,roughness:.6})
  const clay=new T.MeshStandardMaterial({color:0x8b4d39,roughness:.95}),lens=new T.MeshStandardMaterial({color:0xfff2cc,roughness:.2})
  const glass=new T.MeshPhysicalMaterial({color:sky.clone().lerp(new T.Color(0xffffff),.6),roughness:.08,transparent:true,opacity:.34,side:T.DoubleSide})
  const course=masonry(),limestone=new T.MeshStandardMaterial({map:paleStone(course),color:0xffeccb,roughness:.95})
  const marl=new T.MeshStandardMaterial({map:paleStone(course),color:0xffedcf,roughness:.95})

  const shine=(name:string,y:number)=>{const b=far.beacons.find(b=>b.name===name);if(b)b.y=y}
  type Kit=ReturnType<typeof kit>
  function railing(k:Kit,x:number,y:number,z:number,r:number,posts=16){
    for(let i=0;i<posts;i++){const a=i*2*Math.PI/posts;k.add(new T.CylinderGeometry(.022,.022,1,5),metal,x+r*Math.cos(a),y+.5,z+r*Math.sin(a))}
    for(const h of [.5,1])k.add(new T.TorusGeometry(r,.025,5,36).rotateX(Math.PI/2),metal,x,y+h,z)
  }
  function lantern(k:Kit,x:number,y:number,z:number,r:number,h:number,cap:T.Material){
    k.lathe([[r*1.04,0],[r*1.04,.5],[0,.5]],plaster,x,y,z)
    k.lathe([[r,.5],[r,.5+h]],glass,x,y,z)
    for(let i=0;i<10;i++){const a=i*Math.PI/5;k.add(new T.CylinderGeometry(.03,.03,h,5),metal,x+r*Math.cos(a),y+.5+h/2,z+r*Math.sin(a))}
    k.lathe([[0,.5],[r*.45,.62],[r*.52,.5+h*.5],[r*.42,.4+h],[0,.45+h]],lens,x,y,z,20)
    k.lathe([[r*1.2,.47+h],[r*1.18,.6+h],[r*.93,.72+h+r*.3],[r*.52,.72+h+r*.62],[r*.16,.72+h+r*.78],[r*.18,.95+h+r*.78],[0,1.1+h+r*.78]],cap,x,y,z)
    k.add(new T.CylinderGeometry(.02,.03,1.5,5),metal,x,y+1.8+h+r*.78,z)
  }

  {
    // Es Penjats: banded tower over a white, flat-roofed house with a court.
    const k=kit(),{x,z,house}=penjats,g=height(x,z),roof=g+5.2
    k.prism(house,g-3,roof,plaster)
    k.prism(grown(house,.22),roof-.75,roof-.5,plaster)
    k.prism(grown(house,.1),g-3,g+.35,marl)
    for(let i=0;i<house.length;i++){
      const a=house[i],b=house[(i+1)%house.length],l=Math.hypot(b[0]-a[0],b[1]-a[1])
      if(i>=1&&i<=3||l<5)continue
      const o=turning(house),nx=o*(b[1]-a[1])/l,nz=-o*(b[0]-a[0])/l,turn=Math.atan2(nx,nz)
      const at=(t:number,y:number,w:number,h:number,m:T.Material)=>k.add(new T.BoxGeometry(w,h,.1),m,a[0]+(b[0]-a[0])*t+nx*.03,y,a[1]+(b[1]-a[1])*t+nz*.03,turn)
      if(i===house.length-2||l>20)for(const t of [.2,.8])at(t,g+2.7,.6,.6,dark)
      if(i===house.length-2||i===house.length-1)at(.5,g+1.25,1.05,2.5,green)
    }
    k.add(new T.BoxGeometry(4.3,.5,4.3),plaster,x,roof+.2,z,-.32)
    // White and black, in turn, up to the first gallery.
    const r0=1.85,r1=1.55,foot=roof-.2,rise=8.1,cut=[0,.15,.37,.6,.82,1],r=(t:number)=>r0+(r1-r0)*t
    for(let i=0;i<5;i++)k.lathe([[r(cut[i]),foot+rise*cut[i]],[r(cut[i+1]),foot+rise*cut[i+1]]],i%2?black:plaster,x,0,z)
    let y=foot+rise
    k.lathe([[r1,0],[r1*1.3,.28],[r1*1.38,.3],[r1*1.38,.5],[0,.5]],plaster,x,y,z)
    railing(k,x,y+.5,z,r1*1.3)
    k.lathe([[1.24,.5],[1.24,1.9]],black,x,y,z)
    k.lathe([[1.24,1.9],[1.72,2.15],[1.76,2.15],[1.76,2.35],[0,2.35]],plaster,x,y,z)
    y+=2.35
    railing(k,x,y,z,1.68)
    lantern(k,x,y,z,1.02,1.5,black)
    shine('Es Penjats',y+1.2)
    skyline.push({x,z,top:y+3,radius:1.9,color:0xbfbfba})
    place(k.done('Faro des Penjats'),x,z,9000)
  }
  {
    // D'en Pou: stone drum, tall banded shaft; the keepers' house stands apart.
    const k=kit(),{x,z,house}=pou,g=height(x,z)
    k.lathe([[4.15,-3],[4.1,.5],[3.75,3.9],[4.05,4.1],[4.05,4.5],[2.4,4.75],[0,4.75]],limestone,x,g,z)
    const low=4.7,high=21.3,r=(y:number)=>2.35-.48*(y-low)/(high-low),cuts=[low,8.6,12.8,17.1,high]
    for(let i=0;i<4;i++)k.lathe([[r(cuts[i]),cuts[i]],[r(cuts[i+1]),cuts[i+1]]],i%2?plaster:black,x,g,z)
    // The uppermost band is white too, as is the gallery.
    k.lathe([[r(17.1)+.01,17.1],[r(high)+.01,high]],plaster,x,g,z)
    k.lathe([[r(12.8)+.01,12.8],[r(17.1)+.01,17.1]],black,x,g,z)
    k.lathe([[r(8.6)+.01,8.6],[r(12.8)+.01,12.8]],plaster,x,g,z)
    k.lathe([[1.87,21.3],[2.2,21.6],[2.25,21.6],[2.25,21.85],[0,21.85]],plaster,x,g,z)
    railing(k,x,g+21.85,z,2.15)
    lantern(k,x,g+21.85,z,.95,1.35,zinc)
    shine('D’en Pou',g+23)
    const hx=house.reduce((s,p)=>s+p[0],0)/4,hz=house.reduce((s,p)=>s+p[1],0)/4,floor=height(hx,hz),eaves=floor+5.4
    k.prism(grown(house,2),floor-4,floor+.45,limestone)
    k.prism(house,floor-3,eaves,limestone)
    k.prism(grown(house,.45),eaves-.1,eaves+.25,marl)
    // Long sides run between the first two pairs of corners.
    hipped(k,grown(house,.5),eaves+.25,1.9,clay)
    for(let i=0;i<4;i++){
      const a=house[i],b=house[(i+1)%4],l=Math.hypot(b[0]-a[0],b[1]-a[1]),o=turning(house),nx=o*(b[1]-a[1])/l,nz=-o*(b[0]-a[0])/l
      const n=l>15?6:2
      for(let j=0;j<n;j++){
        const t=(j+.5)/n,door=n===6&&(j===1||j===4)
        for(const [w,h,m,out] of [[1.35,door?2.7:1.9,marl,.02],[.95,door?2.4:1.5,door?green:dark,.06]] as const)
          k.add(new T.BoxGeometry(w,h,.1),m,a[0]+(b[0]-a[0])*t+nx*out,floor+(door?1.6:2.75),a[1]+(b[1]-a[1])*t+nz*out,Math.atan2(nx,nz))
      }
    }
    skyline.push({x,z,top:g+25,radius:2.3,color:0xbfbfba},{x:hx,z:hz,top:eaves+1.5,radius:8,color:0xa58a72})
    place(k.done('Faro d’en Pou'),x,z,9000)
  }
  {
    // Watchtower of Espalmador: two battered bodies with a step between them.
    const k=kit(),{x,z,r}=watchtower,g=Math.min(...[0,1,2,3].map(i=>height(x+5*Math.cos(i*Math.PI/2),z+5*Math.sin(i*Math.PI/2))))
    k.lathe([[r,-2],[r*.97,0],[r*.87,4.9],[r*.9,5],[r*.9,5.25],[r*.83,5.35],[r*.78,8.8],[r*.84,8.9],[r*.84,9.2],[r*.79,9.3],[r*.77,10.1],[r*.62,10.1],[r*.62,9.1],[0,9.1]],marl,x,g,z,48)
    for(const [a,y,w,h] of [[2.2,5.7,1,1.8],[4.4,6.2,.5,.7],[0,6.2,.5,.7]] as const)k.add(new T.BoxGeometry(w,h,.5),dark,x+Math.sin(a)*(r*.8),g+y+h/2-.5,z+Math.cos(a)*(r*.8),a)
    skyline.push({x,z,top:g+10,radius:5,color:0xd8c6a2})
    place(k.done('Torre de s’Espalmador'),x,z,7000)
  }
  {
    // La Savina: a wide drum and a slim shaft with its stair wound outside.
    const k=kit(),{x,z}=savinaLight,g=Math.max(.9,height(x,z))
    k.lathe([[2.95,-2],[2.9,0],[2.75,4.7],[3.1,4.8],[3.1,5.1],[0,5.1]],plaster,x,g,z)
    k.lathe([[1.6,5],[1.42,11.3],[1.75,11.45],[1.75,11.65],[0,11.65]],plaster,x,g,z)
    railing(k,x,g+5.1,z,2.95);railing(k,x,g+11.65,z,1.66)
    for(let i=0;i<26;i++){
      const a=.6+i*.23,y=5.2+i*.235
      k.add(new T.BoxGeometry(.3,.5,.8),plaster,x+Math.cos(a)*1.85,g+y,z+Math.sin(a)*1.85,-a+Math.PI/2)
      k.add(new T.CylinderGeometry(.018,.018,1,4),metal,x+Math.cos(a)*2.18,g+y+.7,z+Math.sin(a)*2.18)
    }
    k.lathe([[.42,11.6],[.4,12.9],[.5,12.95],[.3,13.1],[.3,13.6],[.1,13.75],[0,13.8]],plaster,x,g,z,20)
    k.add(new T.BoxGeometry(.95,2,.14),dark,x+2.83,g+1,z,Math.PI/2)
    shine('La Savina',g+13.4)
    skyline.push({x,z,top:g+12,radius:2.2,color:0xf3f1ea})
    place(k.done('Faro de la Savina'),x,z,7000)
  }
  {
    // Es Molí de Sal: terrace on a rubble wall, white room, dark pergola and
    // the cut white cone of the mill over its arched base.
    const k=kit(),{x,z,turn,tower}=saltMill,c=Math.cos(turn),s=Math.sin(turn),floor=9.4
    const at=(u:number,v:number):P=>[x+c*u+s*v,z-s*u+c*v],quad=(u0:number,u1:number,v0:number,v1:number):P[]=>[at(u0,v0),at(u1,v0),at(u1,v1),at(u0,v1)]
    k.prism(quad(-17,20,-8.5,9.5),0,floor,limestone)
    k.prism(quad(-17.2,20.2,-8.7,-8.1),floor,floor+.7,limestone)
    k.prism(quad(-2,11,-4,5),floor,floor+4.3,plaster)
    k.prism(quad(-2.2,11.2,-4.2,5.2),floor+4.1,floor+4.5,plaster)
    for(const u of [0,2.6,7,9.4]){const [a,b]=at(u,-4.03);k.add(new T.BoxGeometry(1,1.1,.12),dark,a,floor+2.9,b,turn)}
    const roof=new T.MeshStandardMaterial({color:0xa39b88,roughness:.9})
    k.prism(quad(-17,-2,-8,8.5),floor+2.7,floor+2.95,roof)
    k.prism(quad(-2,19,-8,-4.2),floor+2.5,floor+2.7,roof)
    for(let u=-16.6;u<19;u+=3.2)for(const v of [-7.8]){const [a,b]=at(u,v);k.add(new T.BoxGeometry(.2,2.7,.2),metal,a,floor+1.35,b,turn)}
    const [tx,tz]=[tower.x,tower.z],b=floor+1.2
    k.prism([[tx-6,tz-5.5],[tx+6.3,tz-5],[tx+6,tz+5.6],[tx-6,tz+5.2]],0,b,limestone)
    const arch=new T.Shape()
    arch.moveTo(-1.7,0).lineTo(-1.7,2).absarc(0,2,1.7,Math.PI,0,true).lineTo(1.7,0).closePath()
    k.add(new T.ExtrudeGeometry(arch,{depth:.3,bevelEnabled:false}),dark,tx,b-5,tz-5.55)
    k.lathe([[3.1,0],[2.5,6.4],[2.62,6.5],[2.62,6.8],[0,6.85]],plaster,tx,b,tz)
    skyline.push({x:tx,z:tz,top:b+6.5,radius:3,color:0xf3f1ea})
    place(k.done('Es Molí de Sal'),x,z,5000)
  }

  const port=new T.Group()
  port.name='La Savina · puerto'
  const windows:{x:number,y:number,z:number,turn:number,w:number,h:number}[]=[],arches:typeof windows=[]
  {
    const k=kit(),top=1.3
    // Paved ground with its own photograph, a pale kerb and the quay wall.
    const ground=new T.MeshStandardMaterial({color:0xc9c9c9,roughness:.95})
    void new PhotoLoader().loadAsync(stamped(geodata+'savina.webp')).then(map=>{
      map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
      ground.map=map;ground.needsUpdate=true
    }).catch(()=>console.warn('Sin foto del puerto de la Savina'))
    const s=new T.Shape()
    ;[...quay,...inland].forEach(([x,z],i)=>i?s.lineTo(x,-z):s.moveTo(x,-z))
    const deck=new T.ShapeGeometry(s).rotateX(-Math.PI/2),p=deck.getAttribute('position'),uv=deck.getAttribute('uv')
    for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)-paving.x)/paving.width,1-(p.getZ(i)-paving.z)/paving.depth)
    k.add(deck,ground,0,top)
    const concrete=new T.MeshStandardMaterial({color:0xa9a496,roughness:.95,map:stoneMap()}),kerb=new T.MeshStandardMaterial({color:0xe2e1d8,roughness:.85})
    for(let i=1;i<quay.length;i++){
      const [ax,az]=quay[i-1],[bx,bz]=quay[i],l=Math.hypot(bx-ax,bz-az),turn=Math.atan2(bx-ax,bz-az)
      k.add(new T.BoxGeometry(.7,top+2.5,l+.7),concrete,(ax+bx)/2,top/2-1.25,(az+bz)/2,turn)
      k.add(new T.BoxGeometry(.8,.22,l+.8),kerb,(ax+bx)/2,top,(az+bz)/2,turn)
    }
    // Sea wall along the north of the long pier, and its sheds.
    k.add(new T.BoxGeometry(196,2.6,.7),plaster,686,top+1.3,20603.4,.0026)
    for(const x of [592,641])k.add(new T.BoxGeometry(22,2.9,3.2),plaster,x,top+1.45,20606.4)
    for(const b of blocks){
      const cx=b.plan.reduce((s,p)=>s+p[0],0)/b.plan.length,cz=b.plan.reduce((s,p)=>s+p[1],0)/b.plan.length
      const floor=Math.max(top,height(cx,cz)),wall=b.wall===0xf6f3ec?plaster:new T.MeshStandardMaterial({color:b.wall,roughness:.9})
      const roof=floor+b.h
      k.prism(b.plan,-.5,roof-.9,wall)
      // Parapet: a rim around a sunken terrace.
      const s=new T.Shape(),hole=new T.Path()
      b.plan.forEach(([x,z],i)=>i?s.lineTo(x,-z):s.moveTo(x,-z))
      grown(b.plan,-.35).forEach(([x,z],i)=>i?hole.lineTo(x,-z):hole.moveTo(x,-z))
      s.holes.push(hole)
      k.add(new T.ExtrudeGeometry(s,{depth:.95,bevelEnabled:false}).rotateX(-Math.PI/2),wall,0,roof-.95)
      const o=turning(b.plan),floors=Math.max(1,Math.round(b.h/3.3))
      b.plan.forEach((a,i)=>{
        const e=b.plan[(i+1)%b.plan.length],l=Math.hypot(e[0]-a[0],e[1]-a[1]),n=Math.floor(l/3.5)
        const nx=o*(e[1]-a[1])/l,nz=-o*(e[0]-a[0])/l,turn=Math.atan2(nx,nz)
        for(let j=0;j<n;j++)for(let f=0;f<floors;f++){
          const t=(j+.5)/n,h=Math.abs(Math.sin((a[0]+j)*12.9+(a[1]+f)*78.2)*43758)%1
          const q={x:a[0]+(e[0]-a[0])*t+nx*.03,z:a[1]+(e[1]-a[1])*t+nz*.03,turn}
          if(!f&&b.arcade)arches.push({...q,y:floor,w:2.35,h:2.7})
          else if(h>.1)windows.push({...q,y:floor+f*3.3+(h>.55?1.25:1.7),w:h>.55?1.35:1.05,h:h>.55?2:1.15})
        }
      })
      skyline.push({x:cx,z:cz,top:roof,radius:Math.min(14,b.plan.length*3),color:b.wall})
    }
    // Market stalls: cream canvas over brown boards.
    const canvas=new T.MeshStandardMaterial({color:0xe9dfc8,roughness:.95,side:T.DoubleSide}),board=new T.MeshStandardMaterial({color:0x7d6046,roughness:.9}),linen=new T.MeshStandardMaterial({color:0xb7a88c,roughness:.95})
    stalls.forEach(([x,z],i)=>{
      const turn=-.42,y=Math.max(top,height(x,z)),c=Math.cos(turn),n=Math.sin(turn)
      const put=(u:number,v:number,h:number,a:number,b:number,d:number,m:T.Material)=>k.add(new T.BoxGeometry(a,b,d),m,x+c*u+n*v,y+h,z-n*u+c*v,turn)
      // Awning with a hanging valance; goods in the shade under it.
      put(0,0,2.55,4.9,.09,3.9,canvas);put(0,-1.9,2.36,4.9,.34,.06,canvas);put(0,1.9,2.36,4.9,.34,.06,canvas)
      for(const u of [-2.2,2.2])for(const v of [-1.7,1.7])put(u,v,1.25,.09,2.5,.09,board)
      put(0,-1.55,.5,4.3,1,.08,i%3?linen:board);put(i%2?-1.1:1.1,.2,1.15,1.9,2.2,2.6,i%3?board:linen)
      put(i%2?1.1:-1.1,.5,.45,1.7,.9,1.1,linen)
    })
    for(const [x,z] of lampPosts){
      const y=Math.max(top,height(x,z))
      k.add(new T.CylinderGeometry(.06,.11,9,7),zinc,x,y+4.5,z)
      k.add(new T.BoxGeometry(1.7,.12,.3),zinc,x,y+9,z)
    }
    port.add(k.done('La Savina · muelles y casas'))
  }
  const o=new T.Object3D(),tint=new T.Color()
  function strew<S>(list:S[],geometry:T.BufferGeometry,material:T.Material,set:(s:S,i:number)=>void,colour?:(s:S,i:number)=>number){
    const mesh=new T.InstancedMesh(geometry,material,list.length)
    list.forEach((s,i)=>{
      o.position.set(0,0,0);o.rotation.set(0,0,0);o.scale.set(1,1,1)
      set(s,i);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)
      if(colour)mesh.setColorAt(i,tint.setHex(colour(s,i)))
    })
    mesh.computeBoundingSphere()
    mesh.receiveShadow=true
    return mesh
  }
  {
    // Glass that lights up after dark in some of the rooms.
    const lit=(rate:number)=>{
      const g=new T.InstancedBufferAttribute(new Float32Array(Math.max(windows.length,arches.length)).map((_,i)=>Math.abs(Math.sin(i*91.7)*437.5)%1<rate?1:0),1)
      const m=new T.MeshStandardNodeMaterial({color:0x46545a,roughness:.3})
      m.emissiveNode=vec3(1,.62,.28).mul(attribute('lit','float')).mul(nightfall).mul(.55)
      return {g,m}
    }
    const pane=new T.BoxGeometry(1,1,.1).translate(0,.5,0),a=new T.Shape()
    a.moveTo(-.5,0).lineTo(-.5,.56).absellipse(0,.56,.5,.44,Math.PI,0,true).lineTo(.5,0).closePath()
    const door=new T.ExtrudeGeometry(a,{depth:.1,bevelEnabled:false}).translate(0,0,-.05)
    for(const [list,g,rate] of [[windows,pane,.4],[arches,door,.75]] as const){
      const {g:flags,m}=lit(rate)
      g.setAttribute('lit',flags)
      port.add(strew([...list],g,m,q=>{o.position.set(q.x,q.y,q.z);o.rotation.y=q.turn;o.scale.set(q.w,q.h,1)}))
    }
  }
  {
    const {trunk,crown,bark,frond}=palm(),list=palms.map(([x,z])=>({x,z,y:Math.max(1.25,height(x,z)),h:.85+.35*(Math.abs(Math.sin(x*3.1+z)*437)%1),turn:x*1.7+z}))
    const set=(q:typeof list[number])=>{o.position.set(q.x,q.y,q.z);o.rotation.y=q.turn;o.scale.set(1,q.h,1)}
    const trunks=strew(list,trunk,bark,set),crowns=strew(list,crown,frond,q=>{set(q);o.position.y+=7*(q.h-1);o.scale.y=1})
    trunks.castShadow=crowns.castShadow=true
    port.add(trunks,crowns)
  }
  place(port,640,20740,4200)
  // Ships ride the small tide of these waters with the other boats.
  const afloat:T.Object3D[]=[]
  for(const f of ferries){
    const boat=catamaran(),k=f.size/26
    boat.name='La Savina · catamarán de pasaje'
    boat.scale.setScalar(k)
    boat.position.set(f.x,0,f.z)
    boat.rotation.y=Math.atan2(-f.dx,-f.dz)
    afloat.push(place(boat,f.x,f.z,1900))
  }
  const ship=fastFerry()
  ship.position.set(fastShip.x,0,fastShip.z)
  ship.rotation.y=Math.atan2(-fastShip.dx,-fastShip.dz)
  afloat.push(place(ship,fastShip.x,fastShip.z,6000))

  for(const m of marks){
    const k=kit(),paint=(c:number)=>new T.MeshStandardMaterial({color:c,roughness:.55})
    const colour=m.kind==='red'?paint(0xc1271f):m.kind==='green'?paint(0x17804a):undefined,yellow=paint(0xf0b90c)
    const cone=(y:number,point:number,s:number,c:T.Material)=>k.lathe(point>0?[[.02,0],[.42*s,.02],[.01,.85*s]]:[[.01,0],[.42*s,.83*s],[.02,.85*s]],c,0,y,0,20)
    if(m.tower){
      // A beacon fixed on the shoal, nine metres to its light.
      k.lathe([[2.3,-5],[2.1,.9],[1.5,1.1],[0,1.1]],limestone,0,0,0)
      k.lathe([[1.05,1],[.9,4.1]],yellow,0,0,0);k.lathe([[.9,4.1],[.72,7.3],[1.1,7.45],[1.1,7.6],[0,7.6]],black,0,0,0)
      railing(k,0,7.6,0,1.05,10)
      k.add(new T.CylinderGeometry(.06,.06,3.2,6),metal,0,9,0)
      cone(8.6,1,1.15,black);cone(9.75,1,1.15,black)
    }else{
      const [low,high]=m.kind==='south'?[black,yellow]:[colour!,colour!]
      k.lathe([[.3,-.8],[1.1,-.5],[1.25,0],[1.2,.5],[.7,.75]],m.kind==='south'?yellow:colour!,0,0,0,28)
      k.lathe([[.62,.7],[.4,2]],m.kind==='south'?yellow:low,0,0,0,24);k.lathe([[.4,2],[.27,3.5],[0,3.5]],m.kind==='south'?black:high,0,0,0,24)
      k.add(new T.CylinderGeometry(.04,.04,1.9,6),metal,0,4.3,0)
      k.lathe([[.15,3.5],[.15,3.8],[0,3.85]],lens,0,0,0,14)
      if(m.kind==='south'){cone(4,-1,.7,black);cone(4.7,-1,.7,black)}
      else if(m.kind==='red')k.lathe([[0,4.3],[.28,4.3],[.28,4.9],[0,4.9]],colour!,0,0,0,18)
      else cone(4.2,1,.8,colour!)
    }
    const mark=k.done('Es Freus y la Savina · baliza')
    mark.position.set(m.x,0,m.z)
    place(mark,m.x,m.z,m.tower?4000:1900)
    if(!m.tower)afloat.push(mark)
  }
  {
    const list=parasols(height),top=new T.ConeGeometry(1.25,.55,8,1,true).translate(0,2.25,0),pole=new T.CylinderGeometry(.03,.03,2.2,5).translate(0,1.1,0)
    const cloth=new T.MeshStandardMaterial({roughness:.9,side:T.DoubleSide}),wood=new T.MeshStandardMaterial({color:0xcfc4ac,roughness:.8})
    const group=new T.Group(),set=([x,z]:P)=>{o.position.set(x,height(x,z),z);o.rotation.set(.05*Math.sin(x*7),x,.05*Math.cos(z*5))}
    group.name='Illetes · sombrillas'
    group.add(strew(list,top,cloth,set,([x,z])=>[0xf4f1e6,0xf4f1e6,0xf4f1e6,0x2f6f9f,0xd9a441,0xbf4a3a][Math.floor(Math.abs(Math.sin(x*3+z)*997))%6]),strew(list,pole,wood,set))
    place(group,2040,18230,1700)
  }
  {
    // Beach restaurants: a low white cabin, a cane pergola and its tables.
    const k=kit(),cane=new T.MeshStandardMaterial({color:0xb79d6f,roughness:1,side:T.DoubleSide}),post=new T.MeshStandardMaterial({color:0x8a6e4c,roughness:.95})
    for(const [x,z,turn,w] of taverns){
      const c=Math.cos(turn),s=Math.sin(turn),g=Math.max(.8,height(x,z)),put=(u:number,v:number,y:number,a:number,b:number,d:number,m:T.Material)=>
        k.add(new T.BoxGeometry(a,b,d),m,x+c*u+s*v,g+y,z-s*u+c*v,turn)
      put(0,-3.5,.9,w,5.4,5,plaster);put(0,-3.5,3.7,w+.4,.2,5.4,plaster)
      for(let u=-w/2+2;u<w/2-1;u+=3)put(u,-.95,1.6,1.9,1.5,.12,dark)
      put(-1,3.4,2.75,w+4,.16,8.6,cane);put(-1,3.4,-.4,w+4,.9,8.6,post)
      for(let u=-w/2-2.6;u<w/2+1;u+=3.4)for(const v of [-.5,7.4])put(u,v,1.3,.16,2.9,.16,post)
      for(let u=-w/2-1;u<w/2;u+=2.6)for(const v of [1.6,4.8])put(u,v,.75,1.1,.08,1.1,plaster)
      skyline.push({x,z,top:g+3.8,radius:w/2,color:0xe9dfc8})
    }
    place(k.done('Chiringuitos'),1950,19000,3600)
  }
  // Junipers, in squares of 450 m that come and go with the distance.
  void fetch(stamped(geodata+'sabinas.bin')).then(r=>r.ok?r.arrayBuffer():Promise.reject(Error(String(r.status)))).then(data=>{
    const cells=new Map<string,(Bush&{y:number})[]>(),{geometry,material}=stand()
    for(const b of readBushes(data)){
      const y=height(b.x,b.z)
      if(!(y>.9))continue
      // The shadow at the foot of a cliff is as dark as a juniper.
      const q=[height(b.x+14,b.z),height(b.x-14,b.z),height(b.x,b.z+14),height(b.x,b.z-14)]
      if(Math.max(...q)-Math.min(...q)>6)continue
      const key=Math.floor(b.x/450)+','+Math.floor(b.z/450)
      if(!cells.has(key))cells.set(key,[])
      cells.get(key)!.push({...b,y})
    }
    for(const list of cells.values()){
      // Broad crowns first: a distant square keeps only those.
      list.sort((p,q)=>q.r-p.r)
      const mesh=strew(list,species(geometry,list,()=>3),material,b=>{
        const v=Math.abs(Math.sin(b.x*12.99+b.z*78.2)*43758)%1,h=(1.5+b.r*.72)*(.8+.4*v),w=b.r*2.7*(.9+.25*v)
        o.position.set(b.x,b.y-h*.16,b.z);o.scale.set(w,h*1.25,w)
      },b=>[0x8d8a6e,0x7c7c62,0x98937a,0x858468][Math.floor(Math.abs(Math.sin(b.x+b.z*3)*997))%4])
      mesh.name='Sabinas'
      mesh.receiveShadow=false
      const c=mesh.boundingSphere!.center
      place(mesh,c.x,c.z,2600)
    }
  }).catch(()=>console.warn('Sin sabinas en Formentera'))

  return {skyline,update(x:number,z:number,magnified:boolean,level:number){
    for(const s of sites){
      const d=Math.hypot(s.x-x,s.z-z)
      s.object.visible=d<s.reach*(magnified?2:1)
      if(s.object.name==='Sabinas'){
        const mesh=s.object as T.InstancedMesh,all=mesh.instanceMatrix.count
        mesh.count=d<1300||magnified?all:Math.ceil(all*.5)
      }
    }
    for(const b of afloat)b.position.y=level
  }}
}

/** The masonry tile keeps its data by channel: a grey copy for plain maps. */
function paleStone(tile:T.DataTexture){
  const {data,width,height}=tile.image as {data:Uint8Array,width:number,height:number},out=new Uint8Array(data.length)
  for(let i=0;i<data.length;i+=4){const v=Math.min(255,150+data[i]*.8);out[i]=out[i+1]=out[i+2]=v;out[i+3]=255}
  const map=new T.DataTexture(out,width,height)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.anisotropy=4
  map.needsUpdate=true
  return map
}

function hipped(k:ReturnType<typeof kit>,plan:P[],y:number,rise:number,m:T.Material){
  // Ridge along the longer side of a four-cornered plan.
  const l=(a:P,b:P)=>Math.hypot(b[0]-a[0],b[1]-a[1]),q=l(plan[0],plan[1])>l(plan[1],plan[2])?plan:[...plan.slice(1),plan[0]]
  const mid=(a:P,b:P):P=>[(a[0]+b[0])/2,(a[1]+b[1])/2],e=mid(q[1],q[2]),w=mid(q[3],q[0]),t=Math.min(.45,l(q[1],q[2])/2/l(w,e))
  const r0:P=[w[0]+(e[0]-w[0])*t,w[1]+(e[1]-w[1])*t],r1:P=[e[0]+(w[0]-e[0])*t,e[1]+(w[1]-e[1])*t]
  const V=(p:P,h:number)=>new T.Vector3(p[0],y+h,p[1]),pos:number[]=[],uv:number[]=[]
  const centre=V(mid(r0,r1),-5),tri=(a:T.Vector3,b:T.Vector3,c:T.Vector3)=>{
    const n=b.clone().sub(a).cross(c.clone().sub(a))
    for(const v of n.dot(a.clone().sub(centre))>0?[a,b,c]:[a,c,b]){pos.push(v.x,v.y,v.z);uv.push(v.x/4,v.z/4)}
  }
  const [a,b,c,d]=q.map(p=>V(p,0)),R=V(r0,rise),S=V(r1,rise)
  tri(a,b,S);tri(a,S,R);tri(c,d,R);tri(c,R,S);tri(b,c,S);tri(d,a,R)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals()
  k.add(g,m)
}

/** Date palm of seven metres to the crown, with arched, feathered fronds. */
function palm(){
  const trunk=new T.CylinderGeometry(.19,.3,7.1,9,8).translate(0,3.5,0),p=trunk.getAttribute('position')
  for(let i=0;i<p.count;i++){const y=p.getY(i),r=1+.07*Math.sin(y*9);p.setX(i,p.getX(i)*r);p.setZ(i,p.getZ(i)*r)}
  trunk.computeVertexNormals()
  const canvas=document.createElement('canvas')
  canvas.width=128;canvas.height=512
  const c=canvas.getContext('2d')!
  c.lineCap='round'
  for(let y=34;y<486;y+=10)for(const side of [-1,1]){
    const t=y/512,l=61*Math.pow(Math.sin(Math.PI*Math.min(1,.1+t*.88)),.5)
    c.strokeStyle=`rgb(${62+22*Math.sin(y*3)|0},${84+20*Math.sin(y*5)|0},${44+10*Math.sin(y)|0})`
    c.lineWidth=5.4
    c.beginPath();c.moveTo(64,y+6);c.lineTo(64+side*l,y-28);c.stroke()
  }
  c.strokeStyle='rgb(112,108,66)';c.lineWidth=7;c.beginPath();c.moveTo(64,512);c.lineTo(64,10);c.stroke()
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const frond=new T.MeshStandardNodeMaterial({map,alphaTest:.32,side:T.DoubleSide,roughness:.85})
  // Light that comes through the leaves, or their lower face turns black.
  frond.emissiveNode=texture(map).rgb.mul(vec3(.20,.21,.13)).mul(skyShare)
  const pos:number[]=[],uv:number[]=[],nor:number[]=[],idx:number[]=[],n=44,steps=7
  for(let i=0;i<n;i++){
    const turn=i*2.39996,lift=1.42-1.75*i/n,length=3.5+.5*Math.sin(i*7),dx=Math.cos(turn),dz=Math.sin(turn)
    let r=.1,y=7,a=lift
    for(let j=0;j<=steps;j++){
      const t=j/steps,w=.5*(1-.3*t),k=pos.length/3,fold=.2*(1-.6*t)
      for(const side of [-1,0,1]){
        pos.push(dx*r-dz*w*side,y+(side?fold:0),dz*r+dx*w*side)
        uv.push(.5+.5*side,t)
        nor.push(dx*.35-dz*side*.2,.9,dz*.35+dx*side*.2)
      }
      if(j)for(const q of [0,1])idx.push(k-3+q,k-2+q,k+q,k-2+q,k+1+q,k+q)
      r+=Math.cos(a)*length/steps;y+=Math.sin(a)*length/steps
      a-=.13+.17*t
    }
  }
  const crown=new T.BufferGeometry()
  crown.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  crown.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
  crown.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  crown.setIndex(idx)
  return {trunk,crown,frond,bark:new T.MeshStandardMaterial({color:0x86745c,roughness:1,map:stoneMap()})}
}

/** An eighty-metre fast ferry without any company's livery. Bow at -Z. */
function fastFerry(){
  const boat=new T.Group(),{box,rod,loft,finish}=batch(boat,.05,.45)
  boat.name='La Savina · barco rápido'
  const paint=0xf3f3ee,navy=0x183a63,glazing=0x14262f,grey=0x9aa3a6
  // Half-breadth and sheer from bow to transom; the stem rakes forward.
  const lines=[[-40,.08,6.4,0],[-38,1.1,6.3,.1],[-34,2.7,6.1,.35],[-28,4.5,5.9,.7],[-20,5.9,5.7,.95],[-8,6.5,5.6,1],[20,6.6,5.5,1],[38,6.5,5.5,1],[40,6.4,5.4,1]]
  const ring=(low:number,high:number)=>lines.map(([z,w,h,k]):[number,number,number][]=>{
    const at=(y:number):[number,number]=>{const t=Math.max(0,Math.min(1,(y+1.6)/(h+1.6)));return [w*(.42+.58*Math.pow(t,.6)),z+(1-t)*(1-k)*7]}
    const a=Math.min(low,h),b=Math.min(high,h),[u,p]=at(a),[v,q]=at(b)
    return [[-v,b,q],[v,b,q],[u,a,p],[-u,a,p]]
  })
  loft(ring(-1.6,2.1),navy);loft(ring(2.1,7),paint)
  function deck(z0:number,z1:number,y:number,h:number,w:number,rake:number,colour:number){
    loft([[z0,.55],[z0+2.5,.86],[z0+6,1],[z1-1,1],[z1,.97]].map(([z,m]):[number,number,number][]=>{
      const d=z+rake*Math.max(0,1-(z-z0)/12),a=m*w,b=a*.985
      return [[-b,y+h,d],[b,y+h,d],[a,y,z],[-a,y,z]]
    }),colour)
  }
  deck(-31,36,5.5,1.1,6.5,.8,paint);deck(-30,34,6.6,1.25,6.4,1.1,glazing);deck(-28.6,36,7.85,.9,6.5,.7,paint)
  deck(-25,10,8.75,1.15,5.9,1,glazing);deck(-23.6,13,9.9,.75,6,.6,paint)
  deck(-19,-9,10.65,.8,4.6,.3,paint);deck(-18.7,-9.2,11.45,1.1,4.6,.9,glazing);deck(-18,-8.6,12.55,.35,5,.2,paint)
  for(let z=-22;z<33;z+=3.1)for(const s of [-1,1])box(s*6.44,7.2,z,.1,1.3,.3,paint)
  for(const s of [-1,1]){
    box(s*4.6,10.4,24,2.2,3.6,5,navy);box(s*4.6,12.4,24,1.7,.5,4,grey)
    for(let z=14;z<36;z+=2)rod([s*6.3,8.7,z],[s*6.3,9.8,z],.04,grey)
    rod([s*6.3,9.8,14],[s*6.3,9.8,35.5],.045,grey)
    for(const z of [-2,4])box(s*6.3,10.9,z,.9,.9,2.6,0xe07a2a)
  }
  box(0,6.2,40.2,11,.3,1.2,grey);rod([0,12.9,-12],[0,18.5,-11],.2,paint);box(0,16.4,-11.4,4.2,.16,.25,paint);box(0,14.9,-11.6,2.6,.25,.5,grey)
  rod([0,6.3,-37],[0,8.6,-37],.07,grey)
  finish()
  return boat
}
