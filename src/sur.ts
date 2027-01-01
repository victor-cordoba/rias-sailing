import * as T from 'three/webgpu'
import {attribute,mix,mx_worley_noise_vec2,positionView,normalWorld,positionWorld,smoothstep,texture,uv,vec2,vec3} from 'three/tsl'
import {photoTile} from './martino-land.ts'
import {stoneMap} from './granite.ts'
import {fleetGeometry} from './hull.ts'
import {nightfall} from './daylight.ts'
import {grown,kit} from './formentera.ts'
import type {Far} from './world.ts'
import type {P} from './formentera-site.ts'
import {annex,barbaria,casetes,cleared,clubs,hotel,mola,pier,salt,shades,sheds,stores} from './sur-site.ts'
import type {Skyline} from './coast-light.ts'

// Ses Salines and the south of Formentera: both lighthouses, the boat sheds
// and hotel of Cala Saona, the salt works of sa Canal and the beaches, shaped
// after photographs of each place. Plans and positions, in sur-site.ts.
type Height=(x:number,z:number)=>number
type Kit=ReturnType<typeof kit>
const rnd=(a:number,b:number)=>Math.abs(Math.sin(a*12.9898+b*78.233)*43758.5453)%1

export function south(scene:T.Scene,far:Far,height:Height,sky:T.Color){
  const skyline:Skyline[]=[],sites:{group:T.Object3D,x:number,z:number,reach:number}[]=[]
  const place=(group:T.Object3D,x:number,z:number,reach:number)=>{group.visible=false;scene.add(group);sites.push({group,x,z,reach})}
  const plain=(color:number,roughness=.92,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide})
  // Undressed stone from a scan, in metres of the world and upright on any wall.
  const scan=photoTile('granito'),across=smoothstep(.3,.7,normalWorld.x.abs()),at=(size:number)=>mix(texture(scan,positionWorld.xy.div(size)),texture(scan,positionWorld.zy.div(size)),across).rgb.dot(vec3(.33))
  const wall=at(3.7).mul(3).add(.42).mul(at(1.13).mul(2.6).add(.55)).clamp(.42,1.35),grain=texture(stoneMap(),positionWorld.xz.add(positionWorld.y.mul(.7)).mul(.21)).r
  const built=(r:number,g:number,b:number)=>{
    const m=new T.MeshStandardNodeMaterial({roughness:.96,side:T.DoubleSide})
    m.colorNode=vec3(r,g,b).mul(wall)
    return m
  }
  // Field stones set dry, a hand or two across, with open joints between.
  // Far away the joints are finer than a pixel and only their shade is left.
  const rubble=new T.MeshStandardNodeMaterial({roughness:1,side:T.DoubleSide})
  {
    const bed=vec2(positionWorld.x.mul(normalWorld.z).sub(positionWorld.z.mul(normalWorld.x)),positionWorld.y.mul(1.7)).mul(3.1)
    const cell=mx_worley_noise_vec2(bed),joint=mix(smoothstep(0,.13,cell.y.sub(cell.x)),.78,smoothstep(25,90,positionView.z.negate()))
    rubble.colorNode=mix(vec3(.50,.31,.16),vec3(.66,.47,.29),texture(stoneMap(),bed.mul(.037)).r).mul(joint.mul(.6).add(.4)).mul(wall)
  }
  const grey=built(.66,.54,.39),ochre=built(.58,.31,.145)
  // Lime washed over and over: rain and salt leave it uneven.
  const lime=new T.MeshStandardNodeMaterial({roughness:.93,side:T.DoubleSide})
  lime.colorNode=vec3(.90,.875,.81).mul(grain.mul(.16).add(.86))
  const trim=plain(0xcbb795,.95),dark=plain(0x1f2629,.6),green=plain(0x2c5a41,.7),metal=plain(0x565d60,.5,.5),lead=plain(0x3d4649,.45,.5)
  const roof=plain(0x8f7c68,.97),clay=plain(0xb4694a,.95),timber=plain(0x6e5c49,1),cane=plain(0x8e7b5f,1),lens=plain(0xfff2cc,.2)
  const concrete=new T.MeshStandardMaterial({color:0xa8a194,roughness:.96,map:stoneMap(),side:T.DoubleSide})
  const glass=new T.MeshPhysicalMaterial({color:sky.clone().lerp(new T.Color(0xffffff),.6),roughness:.08,transparent:true,opacity:.34,side:T.DoubleSide})
  const low=(plan:readonly P[])=>Math.min(...plan.map(([x,z])=>height(x,z)||0)),high=(plan:readonly P[])=>Math.max(...plan.map(([x,z])=>height(x,z)||0))
  const middle=(plan:readonly P[]):P=>[plan.reduce((s,p)=>s+p[0],0)/plan.length,plan.reduce((s,p)=>s+p[1],0)/plan.length]

  function railing(k:Kit,x:number,y:number,z:number,r:number){
    for(let i=0;i<18;i++){const a=i*Math.PI/9;k.add(new T.CylinderGeometry(.022,.022,1,4),metal,x+r*Math.cos(a),y+.5,z+r*Math.sin(a))}
    for(const h of [.5,1])k.add(new T.TorusGeometry(r,.025,4,32).rotateX(Math.PI/2),metal,x,y+h,z)
  }
  /** Glazed room with its diagonal bars and the dark ribbed cupola. */
  function lantern(k:Kit,x:number,y:number,z:number,r:number,h:number){
    k.lathe([[r*1.05,0],[r*1.05,.55],[0,.55]],lime,x,y,z)
    k.lathe([[r,.55],[r,.55+h]],glass,x,y,z)
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,bar=new T.CylinderGeometry(.03,.03,h*1.06,4)
      k.add(bar.rotateX(i%2?.32:-.32),metal,x+r*Math.cos(a),y+.55+h/2,z+r*Math.sin(a),Math.PI/2-a+Math.PI/2)
    }
    k.add(new T.TorusGeometry(r,.035,4,28).rotateX(Math.PI/2),metal,x,y+.55+h/2,z)
    k.lathe([[0,.55],[r*.42,.7],[r*.55,.5+h*.5],[r*.42,.4+h],[0,.45+h]],lens,x,y,z,18)
    k.lathe([[r*1.16,.5+h],[r*1.18,.68+h],[r*1.02,.8+h],[r*.93,.8+h+r*.3],[r*.62,.8+h+r*.62],[r*.2,.8+h+r*.8],[r*.2,1.1+h+r*.8],[0,1.25+h+r*.8]],lead,x,y,z,24)
    k.add(new T.CylinderGeometry(.02,.03,1.8,4),metal,x,y+2+h+r*.8,z)
  }
  const shine=(name:string,y:number)=>{const b=far.beacons.find(b=>b.name===name);if(b)b.y=y}
  /** Openings along one side of a plan: t from 0 to 1. */
  function opening(k:Kit,a:P,b:P,out:number,t:number,y:number,w:number,h:number,m:T.Material,frame?:T.Material){
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=out*(b[1]-a[1])/l,nz=-out*(b[0]-a[0])/l,turn=Math.atan2(nx,nz),x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t
    if(frame)k.add(new T.BoxGeometry(w+.4,h+.3,.14),frame,x,y+h/2,z,turn)
    k.add(new T.BoxGeometry(w,h,.24),m,x,y+h/2,z,turn)
  }
  const winding=(plan:readonly P[])=>plan.reduce((s,[x,z],i)=>{const [a,b]=plan[(i+1)%plan.length];return s+x*b-a*z},0)>0?1:-1
  /** Dry stone wall that follows the ground. */
  function fence(k:Kit,line:readonly P[],tall:number,thick:number,m:T.Material,cap?:T.Material){
    for(let i=1;i<line.length;i++){
      const [a,b]=line[i-1],[c,d]=line[i],l=Math.hypot(c-a,d-b),n=Math.ceil(l/6),turn=Math.atan2(b-d,c-a)
      for(let j=0;j<n;j++){
        const t=(j+.5)/n,x=a+(c-a)*t,z=b+(d-b)*t,y=height(x,z)||0
        k.add(new T.BoxGeometry(l/n+.25,tall+1.6,thick),m,x,y+(tall-1.6)/2,z,turn)
        if(cap)k.add(new T.BoxGeometry(l/n+.27,.12,thick+.12),cap,x,y+tall+.04,z,turn)
      }
    }
  }
  /** Gabled store over four corners, its ridge along the longer sides. */
  function gabled(k:Kit,plan:readonly P[],foot:number,eaves:number,rise:number,walls:T.Material,tiles:T.Material,over=.35){
    const l=(a:P,b:P)=>Math.hypot(b[0]-a[0],b[1]-a[1]),[a,b,c,d]=l(plan[0],plan[1])>l(plan[1],plan[2])?plan:[plan[1],plan[2],plan[3],plan[0]]
    k.prism(plan,foot,eaves,walls)
    const mid=(p:P,q:P):P=>[(p[0]+q[0])/2,(p[1]+q[1])/2],e=mid(b,c),w=mid(d,a),ux=(e[0]-w[0])/l(w,e),uz=(e[1]-w[1])/l(w,e)
    const face=(points:[number,number,number][],m:T.Material,lift=0)=>{
      const pos:number[]=[],st:number[]=[]
      for(let i=2;i<points.length;i++)for(const q of [points[0],points[i-1],points[i]]){pos.push(q[0],q[1]+lift,q[2]);st.push((q[0]*ux+q[2]*uz)/3.2,(q[1]+q[0]*uz-q[2]*ux)/3.2)}
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(st,2));g.computeVertexNormals()
      // Seen from both sides; the normal must look up or outwards.
      k.add(g,m)
    }
    face([[b[0],eaves,b[1]],[c[0],eaves,c[1]],[e[0],eaves+rise,e[1]]],walls);face([[d[0],eaves,d[1]],[a[0],eaves,a[1]],[w[0],eaves+rise,w[1]]],walls)
    const grow=(p:P,s:number):P=>[p[0]+ux*over*s,p[1]+uz*over*s],A=grow(a,-1),B=grow(b,1),C=grow(c,1),D=grow(d,-1),E=grow(e,1),W=grow(w,-1)
    for(const [p,q] of [[A,B],[C,D]] as const){
      const r=p===A?W:E,s=p===A?E:W,up=winding(plan)>0
      const sheet:[number,number,number][]=[[p[0],eaves,p[1]],[q[0],eaves,q[1]],[s[0],eaves+rise,s[1]],[r[0],eaves+rise,r[1]]]
      face(up?sheet.reverse():sheet,tiles,.16)
    }
    return {ends:[[b,c],[d,a]] as [P,P][],sides:[[a,b],[c,d]] as [P,P][]}
  }

  {
    // La Mola, 1861: a white drum over the flat house of the keepers, trimmed
    // in stone and shuttered in green, with a walled yard before the door.
    const k=kit(),{x,z,house,shed,wall:yard}=mola,g=high(house),top=g+5.6,out=winding(house)
    k.prism(house,low(house)-3,top,lime)
    k.prism(grown(house,.16),low(house)-3,g+.55,trim);k.prism(grown(house,.3),top-.72,top-.46,trim)
    k.prism(grown(house,-.35),top-.3,top-.24,lime)
    for(const [cx,cz] of house)k.add(new T.BoxGeometry(.9,5,.9),trim,cx,g+2.5,cz,.58)
    house.forEach((a,i)=>{
      const b=house[(i+1)%4]
      for(const t of i%2?[.13,.33,.67,.87]:[.14,.38,.62,.86])opening(k,a,b,out,t,g+1.35,1.15,1.95,green,trim)
      if(i%2)opening(k,a,b,out,.5,g+.2,1.5,2.9,dark,trim)
    })
    k.lathe([[2.62,0],[2.55,.4],[2.16,11.1],[2.3,11.25],[2.66,11.7],[2.7,11.75],[2.7,12],[0,12]],lime,x,top-.3,z)
    k.lathe([[2.72,11.72],[2.74,12.02],[2.5,12.04]],trim,x,top-.3,z)
    const y=top+11.7
    railing(k,x,y,z,2.55)
    k.lathe([[1.72,0],[1.7,2],[1.95,2.1],[1.95,2.25],[0,2.25]],lime,x,y,z);railing(k,x,y+2.25,z,1.88)
    lantern(k,x,y+2.25,z,1.42,1.75)
    // One window on each side of the shaft and the door to the gallery.
    for(const a of [.95,2.52,4.1,5.66])k.add(new T.BoxGeometry(.75,1.1,.3),dark,x+Math.sin(a)*2.33,top+6.2,z+Math.cos(a)*2.33,a)
    k.add(new T.BoxGeometry(.75,1.5,.2),green,x+Math.sin(2.1)*1.72,y+.8,z+Math.cos(2.1)*1.72,2.1)
    gabled(k,shed,low(shed)-1,low(shed)+3,1.7,lime,clay)
    fence(k,yard,1.5,.5,rubble,trim)
    shine('La Mola',y+3.8)
    skyline.push({x,z,top:y+5,radius:2.3,color:0xf1eee5},{x,z,top,radius:10,color:0xf1eee5})
    place(k.done('Faro de la Mola'),x,z,16000)
  }
  {
    // Barbaria, 1972: no house; a low eight-sided base with tall windows, a
    // plain shaft, two ring galleries and the lantern. Stone wall around.
    const k=kit(),{x,z,wall:yard}=barbaria,g=Math.max(height(x,z),height(x+3,z),height(x-3,z),height(x,z+3)),turn=Math.PI/8
    const block=(r:number,a:number,b:number,m:T.Material)=>k.add(new T.CylinderGeometry(r,r,b-a,8),m,x,g+(a+b)/2,z,turn)
    block(4.6,-4,.25,concrete);block(4.2,.25,.5,concrete);block(3.85,.5,.75,concrete)
    block(3.25,.7,4,lime);block(3.65,4,4.35,lime)
    for(let i=0;i<8;i++){const a=i*Math.PI/4;k.add(new T.BoxGeometry(1.35,2.5,.16),i===4?green:dark,x+Math.sin(a)*3.0,g+2.25,z+Math.cos(a)*3.0,a);k.add(new T.BoxGeometry(.1,2.5,.2),lime,x+Math.sin(a)*3.02,g+2.25,z+Math.cos(a)*3.02,a)}
    k.lathe([[1.92,4.3],[1.9,7.4],[1.94,7.42],[1.94,7.52],[1.88,7.54],[1.78,13.1],[2.1,13.35],[2.72,13.6],[2.78,13.65],[2.78,14],[0,14]],lime,x,g,z)
    railing(k,x,g+14,z,2.66)
    k.lathe([[1.7,14],[1.7,15.7],[2.1,15.9],[2.66,16.15],[2.7,16.5],[0,16.5]],lime,x,g,z);railing(k,x,g+16.5,z,2.58)
    lantern(k,x,g+16.5,z,1.5,1.8)
    for(const a of [0,Math.PI/2,Math.PI,-Math.PI/2])for(const h of [7.9,11.6])k.add(new T.BoxGeometry(.85,.55,.24),dark,x+Math.sin(a)*1.8,g+h,z+Math.cos(a)*1.8,a)
    k.add(new T.BoxGeometry(.8,1.3,.2),dark,x,g+14.8,z-1.66)
    fence(k,yard.slice(0,3),1.25,.55,rubble,trim);fence(k,yard.slice(2),1.25,.55,rubble,trim)
    shine('Cap de Barbaria',g+18)
    skyline.push({x,z,top:g+18,radius:2,color:0xf1eee5})
    place(k.done('Faro de Barbaria'),x,z,16000)
  }

  // Boat sheds: crooked poles, a roof of boards and brush, dark inside, and
  // the two greased beams of the slip running into the water.
  {
    const k=kit(),all=sheds(height),hulls:typeof all=[]
    for(const s of all){
      const h=rnd(s.x,s.z),c=Math.cos(s.turn),n=Math.sin(s.turn),w=3.5+h*.5,{y}=s
      const put=(g:T.BufferGeometry,m:T.Material,u:number,v:number,t:number)=>k.add(g,m,s.x+c*u+n*t,y+v,s.z-n*u+c*t,s.turn)
      put(new T.BoxGeometry(w,3.4,.4),ochre,0,.5,-2.9);for(const e of [-1,1])put(new T.BoxGeometry(.35,2.9,2.4),ochre,e*(w/2-.1),.2,-1.9)
      put(new T.BoxGeometry(w-.5,2,.1),dark,0,1.05,-2.6)
      for(const e of [-1,0,1])for(const t of [-.6,2.5])if(e||t<0)put(new T.CylinderGeometry(.07,.1,3.9,5).rotateZ((rnd(e+s.x,t)-.5)*.12),timber,e*(w/2-.15),.35,t)
      put(new T.BoxGeometry(w+.5,.1,6.2).rotateX(.09+h*.05),timber,0,2.28,-.1)
      for(let i=0;i<9;i++)put(new T.CylinderGeometry(.07,.09,6+rnd(i,s.x)*1.1,5).rotateX(Math.PI/2+.09+h*.05),i%3?cane:timber,(i/8-.5)*(w+.35)+(rnd(s.z,i)-.5)*.14,2.42,.1+(rnd(i,s.z)-.5)*.5)
      if(h>.35)put(new T.BoxGeometry(w*.55,2,.08),[timber,green,metal][Math.floor(h*9)%3],-w*.18,1,2.3)
      for(const e of [-.55,.55])put(new T.BoxGeometry(.18,.18,9.5).rotateX(.19),timber,e,-.15,4)
      if(s.boat)hulls.push(s)
    }
    const group=k.done('Casetas varadero'),paint=new T.MeshStandardMaterial({roughness:.5,vertexColors:true}),boats=new T.InstancedMesh(fleetGeometry(),paint,hulls.length),o=new T.Object3D(),tint=new T.Color()
    hulls.forEach((s,i)=>{
      o.position.set(s.x+Math.sin(s.turn)*1.9,s.y+.75,s.z+Math.cos(s.turn)*1.9);o.rotation.set(.16,s.turn,0,'YXZ');o.scale.set(1.65,.72,4.9);o.updateMatrix()
      boats.setMatrixAt(i,o.matrix);boats.setColorAt(i,tint.setHex([0xf1efe8,0x3f7f9c,0xf1efe8,0x9db9b4][i%4]))
    })
    boats.computeBoundingSphere();group.add(boats)
    const [x,z]=middle(casetes),g=kit()
    g.prism(casetes,low(casetes)-1.5,high(casetes)+2.9,ochre);g.prism(grown(casetes,.1),high(casetes)+2.85,high(casetes)+3.05,concrete)
    for(const t of [.12,.37,.63,.88])opening(g,casetes[0],casetes[1],winding(casetes),t,high(casetes)+.1,1.1,2.05,timber)
    group.add(...g.done('Casetes').children)
    place(group,x,z,2600);skyline.push({x,z,top:high(casetes)+3,radius:8,color:0x9a6a42})
  }

  const panes:{x:number,y:number,z:number,turn:number,w:number,h:number}[]=[]
  {
    // Hotel of Cala Saona: three white floors, each room with its terrace.
    const k=kit(),shade=plain(0xd8d4c9,.9),g=Math.max(height(-1632,25260),height(-1630,25235)),floor=3.1
    for(const [plan,floors] of [[hotel,3],[annex,2]] as const){
      const top=g+floors*floor+.7,out=winding(plan)
      k.prism(plan,low(plan)-2,top,lime);k.prism(grown(plan,-.4),top-.5,top-.42,shade)
      plan.forEach((a,i)=>{
        const b=plan[(i+1)%4],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(l/4.2),nx=out*(b[1]-a[1])/l,nz=-out*(b[0]-a[0])/l,turn=Math.atan2(nx,nz),sea=plan===hotel&&i===3
        for(let f=0;f<floors;f++){
          const y=g+f*floor+.15
          for(let j=0;j<n;j++){const t=(j+.5)/n;panes.push({x:a[0]+(b[0]-a[0])*t+nx*.06,y,z:a[1]+(b[1]-a[1])*t+nz*.06,turn,w:sea?2.7:1.6,h:sea?2.25:1.5});if(!sea)panes[panes.length-1].y+=.8}
          if(sea&&f){
            const at=(t:number,d:number,y:number,w:number,h:number,e:number,m:T.Material)=>k.add(new T.BoxGeometry(w,h,e),m,a[0]+(b[0]-a[0])*t+nx*d,y,a[1]+(b[1]-a[1])*t+nz*d,turn)
            at(.5,.8,y-.12,l,.2,1.7,lime);at(.5,1.6,y+.42,l,.9,.1,lime)
            for(let j=0;j<=n;j++)at(j/n,.8,y+1.3,.16,2.8,1.6,lime)
          }
        }
      })
      const [x,z]=middle(plan);skyline.push({x,z,top,radius:plan===hotel?14:16,color:0xf1eee5})
    }
    place(k.done('Hotel de Cala Saona'),-1620,25262,6000)
  }
  {
    // Glass that lights up after dark in some of the rooms.
    const m=new T.MeshStandardNodeMaterial({color:0x3d4a50,roughness:.3}),g=new T.BoxGeometry(1,1,.1).translate(0,.5,0),o=new T.Object3D()
    g.setAttribute('lit',new T.InstancedBufferAttribute(new Float32Array(panes.length).map((_,i)=>rnd(i,7)<.35?1:0),1))
    m.emissiveNode=vec3(1,.62,.28).mul(attribute('lit','float')).mul(nightfall).mul(.55)
    const mesh=new T.InstancedMesh(g,m,panes.length)
    panes.forEach((p,i)=>{o.position.set(p.x,p.y,p.z);o.rotation.y=p.turn;o.scale.set(p.w,p.h,1);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)})
    mesh.computeBoundingSphere();place(mesh,-1620,25262,4000)
  }

  {
    // Sa Canal: stone stores of the salt works and the pier that loads ships.
    const k=kit()
    for(const s of stores){
      const g=Math.max(1.4,low(s.plan)),[x,z]=middle(s.plan)
      if(s.flat){k.prism(s.plan,g-3,g+s.eaves,grey);k.prism(grown(s.plan,.2),g+s.eaves,g+s.eaves+.25,concrete);skyline.push({x,z,top:g+s.eaves,radius:9,color:0xa39782});continue}
      const {ends}=gabled(k,s.plan,g-3,g+s.eaves,s.rise,grey,roof),out=winding(s.plan)
      for(const [a,b] of ends){
        // Round-headed gate of pale green boards and an eye over it.
        const l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=out*(b[1]-a[1])/l,nz=-out*(b[0]-a[0])/l,turn=Math.atan2(nx,nz),[mx,mz]=[(a[0]+b[0])/2,(a[1]+b[1])/2],r=Math.min(1.6,l*.13)
        const gate=new T.Shape().moveTo(-r,0).lineTo(-r,2.9).absarc(0,2.9,r,Math.PI,0,true).lineTo(r,0).closePath()
        k.add(new T.ExtrudeGeometry(gate,{depth:.2,bevelEnabled:false}),plain(0xb9c8b8,.8),mx+nx*.02,g+.3,mz+nz*.02,turn)
        k.add(new T.CylinderGeometry(.55,.55,.3,16).rotateX(Math.PI/2),dark,mx,g+s.eaves+.7,mz,turn)
      }
      skyline.push({x,z,top:g+s.eaves+s.rise,radius:11,color:0xa39782})
    }
    const {from:[ax,az],to:[bx,bz],width,deck}=pier,l=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/l,uz=(bz-az)/l,turn=Math.atan2(ux,uz)
    const at=(u:number,v:number,y:number,g:T.BufferGeometry,m:T.Material,spin=0)=>k.add(g,m,ax+ux*u+uz*v,y,az+uz*u-ux*v,turn+spin)
    const bar=(a:[number,number,number],b:[number,number,number],w:number,m:T.Material)=>{
      // Lattice member between two points given along, across and up the pier.
      const p=([u,v,y]:[number,number,number])=>new T.Vector3(ax+ux*u+uz*v,y,az+uz*u-ux*v),A=p(a),B=p(b),d=B.clone().sub(A),g=new T.BoxGeometry(w,d.length(),w)
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()))
      const c=A.add(B).multiplyScalar(.5);k.add(g,m,c.x,c.y,c.z)
    }
    at(l/2,0,deck-.3,new T.BoxGeometry(width,.6,l),concrete);at(l/2,0,deck-.85,new T.BoxGeometry(width*.35,.7,l),concrete)
    for(let u=7;u<l;u+=12.5)at(u,0,-1.4,new T.BoxGeometry(width*.92,8.2,u>l-26?8.5:4.6),concrete)
    at(l-4.5,0,1.1,new T.BoxGeometry(width+3.4,4.6,10),concrete);at(l-25,0,1.1,new T.BoxGeometry(width+3.4,4.6,9),concrete)
    // Long low belt to the head, then the two arms that lift the salt.
    for(const v of [-.65,.65]){bar([2,v,deck+.9],[l-28,v,deck+.9],.14,metal);for(let u=3;u<l-28;u+=3.4)bar([u,v,deck],[u,v,deck+.9],.1,metal)}
    bar([2,0,deck+.95],[l-28,0,deck+.95],.9,timber)
    const arm=(a:[number,number,number],b:[number,number,number])=>{
      for(const v of [-.8,.8])for(const y of [0,1.1])bar([a[0],v,a[2]+y],[b[0],v,b[2]+y],.13,lead)
      const n=10
      for(let i=0;i<n;i++)for(const v of [-.8,.8]){const q=(t:number,y:number):[number,number,number]=>[a[0]+(b[0]-a[0])*t,v,a[2]+(b[2]-a[2])*t+y];bar(q(i/n,i%2?1.1:0),q((i+1)/n,i%2?0:1.1),.09,lead)}
      bar([a[0],0,a[2]+.6],[b[0],0,b[2]+.6],.75,lead)
    }
    arm([l-29,0,deck+1],[l-11.5,0,deck+6.2]);arm([l-17,0,deck+6],[l-1.5,0,deck+9])
    for(const [u,h] of [[l-27,2.6],[l-16.5,8],[l-11.5,7.6],[l-3,9.6]] as const)for(const v of [-1.3,1.3]){at(u,v,deck+h/2,new T.BoxGeometry(.55,h,.55),lead);at(u,0,deck+h,new T.BoxGeometry(3.4,.4,.7),lead)}
    at(l-3,0,deck+8.2,new T.BoxGeometry(2.1,2.6,2.2),lead);at(l-12,2.4,deck+1.4,new T.BoxGeometry(2.6,2.8,3.2),lime)
    for(const u of [l-3,l-20]){bar([u,2,deck],[u,2,deck+13],.12,metal);bar([u,1.2,deck+13],[u,2.8,deck+13],.3,metal)}
    for(const v of [-1,1])for(let u=l-30;u<l;u+=2.5){bar([u,v*(width/2+1.5),deck],[u,v*(width/2+1.5),deck+1],.07,metal);if(u+2.5<l)bar([u,v*(width/2+1.5),deck+1],[u+2.5,v*(width/2+1.5),deck+1],.07,metal)}
    // Hopper house with its red roof, where the lorries tip.
    const head:P[]=[[-2377.5,8810],[-2365.5,8803.5],[-2360.5,8815],[-2373,8820.5]],y=Math.max(4.5,low(head))
    k.prism(head,-2,y+.2,rubble);k.prism(grown(head,-1),y+3.6,y+3.8,plain(0x8d4438,.9))
    for(const [x,z] of grown(head,-1.3))k.add(new T.BoxGeometry(.22,3.6,.22),metal,x,y+1.8,z)
    skyline.push({x:bx-ux*8,z:bz-uz*8,top:deck+9,radius:6,color:0x6b6a66})
    place(k.done('Sa Canal · almacenes y cargadero'),-2330,8800,6500)
  }
  {
    // The salt itself: steep heaps, furrowed by the rain.
    const white=new T.MeshStandardNodeMaterial({roughness:.82,side:T.DoubleSide})
    white.colorNode=vec3(.66,.645,.605).mul(texture(stoneMap(),uv().mul(vec2(9,5))).r.mul(.28).add(.78))
    const k=kit()
    for(const {a,b,half,h} of salt){
      const l=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l,foot=Math.min(height(...a),height(...b))-.5,n=168,m=12,pos:number[]=[],st:number[]=[],idx:number[]=[]
      for(let i=0;i<=n;i++){
        // Around the ridge: two straight flanks and two round ends.
        const t=i%n/n*(2*l+2*Math.PI*half),side=t<l?0:t<l+Math.PI*half?1:t<2*l+Math.PI*half?2:3
        const s=side===0?t:side===2?l-(t-l-Math.PI*half):side===1?l:0,q=side===0?-Math.PI/2:side===2?Math.PI/2:side===1?-Math.PI/2+(t-l)/half:Math.PI/2+(t-2*l-Math.PI*half)/half
        // Rain gullies of uneven width, deeper low down, and slumps of their own.
        const gully=Math.abs(Math.sin(t*.37+1.7*Math.sin(t*.083)))*.7+Math.abs(Math.sin(t*.91+2.3*Math.sin(t*.19)))*.3,crest=h*(1+.05*Math.sin(t*.07)+.025*Math.sin(t*.23))
        for(let j=0;j<=m;j++){
          // Steep and nearly straight flank, then a shoulder that rolls over.
          const v=j/m,turn=v*Math.PI/2,bulge=.62*v+.38*Math.sin(turn),rise=v<1?Math.pow(bulge,.9):1
          const r=half*(v<.72?1-.62*v/.72:.38*Math.cos((v-.72)/.28*Math.PI/2))-gully*3.4*Math.sin(Math.PI*Math.min(1,v*1.25))+(rnd(i%n,j)-.5)*.5*(j%m?1:0),cu=Math.cos(q)*r,cv=Math.sin(q)*r
          pos.push(a[0]+ux*(s+cu)-uz*cv,foot+(j?v<1?crest*rise:h:-4),a[1]+uz*(s+cu)+ux*cv);st.push(t/60,v)
          if(i&&j){const e=pos.length/3-1,w=e-m-1;idx.push(e,e-1,w,w,e-1,w-1)}
        }
      }
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(st,2));g.setIndex(idx);g.computeVertexNormals()
      const up=g.getAttribute('normal');let sum=0
      for(let i=0;i<up.count;i++)sum+=up.getY(i)
      if(sum<0)for(let i=0;i<up.count;i++)up.setXYZ(i,-up.getX(i),-up.getY(i),-up.getZ(i))
      k.add(g,white)
      skyline.push({x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,top:foot+h,radius:half,color:0xf0eee6})
    }
    place(k.done('Monte de sal'),-2270,7410,9000)
  }

  {
    // Beach restaurants: posts and a brush roof before a low white kitchen.
    const k=kit()
    for(const q of clubs){
      const c=Math.cos(q.turn),s=Math.sin(q.turn),g=Math.max(.9,height(q.x,q.z)),{w,d}=q
      // Sea at +V; the turn is that of the shore.
      const put=(u:number,v:number,y:number,a:number,b:number,e:number,m:T.Material)=>k.add(new T.BoxGeometry(a,b,e),m,q.x+c*u+s*v,g+y,q.z-s*u+c*v,q.turn)
      put(0,-d*.3,1.1,w*.8,4.4,d*.4,lime);put(0,-d*.3,3.35,w*.82,.18,d*.42,concrete)
      for(let u=-w*.32;u<=w*.33;u+=w*.16)put(u,-d*.1+.05,1.7,w*.1,1.5,.12,dark)
      put(0,d*.25,.05,w,.5,d*.62,timber)
      for(let u=-w/2;u<=w/2+.1;u+=w/Math.round(w/3.4))for(const v of [-.02,d*.27,d*.55])put(u,v,1.5,.16,3,.16,timber)
      for(let v=-.5;v<d*.6;v+=.55)put(0,v,3+.06*Math.sin(v*5),w+1.2,.14,.42,cane)
      for(let u=-w*.42;u<w*.45;u+=2.6)for(const v of [d*.12,d*.42])put(u,v,.95,1,.08,1,lime)
      skyline.push({x:q.x,z:q.z,top:g+3.4,radius:w/2,color:0xcbbf9f})
    }
    place(k.done('Chiringuitos de Ses Salines'),-1500,8600,4200)
    const house=sites.pop()!
    sites.push({...house,x:-1400,z:8700})
  }
  {
    // Beds and parasols by beach, and the catamarans hired at the west end.
    const all=shades(height),o=new T.Object3D(),tone=new T.Color(),straw=new T.ConeGeometry(1.35,.7,10,2,true),p=straw.getAttribute('position')
    for(let i=0;i<p.count;i++){const r=1+.07*Math.sin(i*5.3);p.setX(i,p.getX(i)*r);p.setZ(i,p.getZ(i)*r)}
    straw.translate(0,2.3,0);straw.computeVertexNormals()
    const cloth=new T.ConeGeometry(1.15,.5,8,1,true).translate(0,2.15,0),pole=new T.CylinderGeometry(.035,.035,2.2,5).translate(0,1.1,0),bed=new T.BoxGeometry(.62,.1,1.85).translate(.85,.32,.3)
    const thatch=plain(0x5f5342,1),fabric=plain(0xffffff,.9),wood=plain(0x8a7456,1),mat=plain(0xffffff,.8)
    const palette=[0xf4f1e6,0xd8432f,0x2f79b5,0xe9b83a,0x3f9a78,0xe7e2d2,0xd9762f]
    for(const [cx,cz] of [[-1950,8640],[-1420,8880],[-650,8250],[-1832,25226]]){
      const near=all.filter(s=>Math.hypot(s.x-cx,s.z-cz)===Math.min(...[[-1950,8640],[-1420,8880],[-650,8250],[-1832,25226]].map(([a,b])=>Math.hypot(s.x-a,s.z-b)))),group=new T.Group()
      group.name='Sombrillas'
      const strew=(list:typeof near,g:T.BufferGeometry,m:T.Material,colour?:(i:number,kind:number)=>number)=>{
        if(!list.length)return
        const mesh=new T.InstancedMesh(g,m,list.length)
        list.forEach((s,i)=>{o.position.set(s.x,height(s.x,s.z)-.03,s.z);o.rotation.set(.05*Math.sin(s.x*7),s.turn,.05*Math.cos(s.z*5));o.updateMatrix();mesh.setMatrixAt(i,o.matrix);if(colour)mesh.setColorAt(i,tone.setHex(colour(i,s.kind)))})
        mesh.computeBoundingSphere();mesh.receiveShadow=true;group.add(mesh)
      }
      strew(near.filter(s=>!s.kind),straw,thatch);strew(near.filter(s=>s.kind),cloth,fabric,(i,kind)=>kind===1?0xf4f1e6:palette[Math.floor(rnd(i,cx)*7)])
      strew(near,pole,wood);strew(near.filter(s=>s.kind<2),bed,mat,(i,kind)=>kind?0xf1eee4:0x2f63a8)
      const r=Math.max(...near.map(s=>Math.hypot(s.x-cx,s.z-cz)))
      place(group,cx,cz,1100+r)
    }
    const k=kit(),sail=(c:number)=>new T.MeshStandardMaterial({color:c,roughness:.8,side:T.DoubleSide})
    const bands=[[0xe8e6df,0xd3322b,0xe98a2c],[0xf0c52f,0x2f8fc4,0xe8e6df],[0x38a2b8,0xf0c52f,0x27589c],[0xe56aa0,0xf3f0e6,0xd3322b]].map(l=>l.map(sail))
    for(let i=0;i<4;i++){
      const x=-2172+i*9.5,z=8605-i*1.2,y=Math.max(.7,height(x,z)),turn=.5+i*.17
      for(const e of [-1,1])k.add(new T.CapsuleGeometry(.17,4.4,3,7).rotateX(Math.PI/2),fabric,x+Math.cos(turn)*e*1.1,y+.3,z-Math.sin(turn)*e*1.1,turn)
      k.add(new T.BoxGeometry(2.2,.06,1.9),dark,x,y+.62,z,turn);k.add(new T.CylinderGeometry(.045,.05,8,6),metal,x,y+4.4,z)
      // Main in three bands, and a small jib.
      bands[i].forEach((m,j)=>{
        const edge=(t:number)=>2.35*Math.pow(1-t,.62)+.25,a=j/3,b=(j+1)/3,panel=new T.Shape().moveTo(0,7*a).lineTo(edge(a),7*a).lineTo(edge(b),7*b).lineTo(0,7*b).closePath()
        k.add(new T.ShapeGeometry(panel),m,x,y+1.25,z,turn-Math.PI/2+.35)
      })
      k.add(new T.ShapeGeometry(new T.Shape().moveTo(0,0).lineTo(-1.7,0).lineTo(0,5.4).closePath()),bands[i][1],x,y+1,z,turn-Math.PI/2+.2)
    }
    place(k.done('Catamaranes de alquiler'),-2155,8600,2200)
  }

  return {skyline,pads:cleared,update(x:number,z:number,magnified:boolean){
    for(const s of sites)s.group.visible=Math.hypot(s.x-x,s.z-z)<s.reach*(magnified?2:1)
  }}
}
