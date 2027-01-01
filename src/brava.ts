import * as T from 'three/webgpu'
import {texture,uv,vec3} from 'three/tsl'
import {masonry} from './quay-finish.ts'
import {stoneMap} from './granite.ts'
import {frame,drum,lancet} from './creus-frontera.ts'
import {grown,kit} from './formentera.ts'
import {townHouses} from './creus-pueblos.ts'
import {beaches,begur,bravaPads,esteve,hauled,huts,moli,parador,pere,sebastia,straw,towns,voltes,type P} from './brava-site.ts'
import type {People} from './beach-people.ts'
import type {Moor} from './moored-fleet.ts'
import type {Skyline} from './coast-light.ts'

// What tells the coves of the Costa Brava apart from the sea: the light of
// Sant Sebastià over Llafranc, the white arches and the church of Calella,
// the huts of Port Pelegrí, the Parador of Aiguablava and the castles of
// Begur and La Fosca. Plans are real; windows, mouldings and doors, scenery.
type Height=(x:number,z:number)=>number
type Fleet={add:(role:Parameters<Moor>[0],x:number,z:number,angle:number,length:number,tone:number,y?:number)=>void}
const near=(x:number,z:number)=>Object.values(towns).some(([a,b,c,d])=>Math.hypot(Math.max(0,a-x,x-c),Math.max(0,b-z,z-d))<5200)

/** Plaster, stone and tile of this coast, and the pieces its buildings share. */
export function coastKit(scene:T.Scene,height:Height){
  const sites:{group:T.Object3D,x:number,z:number,reach:number}[]=[]
  const place=(group:T.Object3D,x:number,z:number,reach:number)=>{group.visible=false;scene.add(group);sites.push({group,x,z,reach})}
  const plain=(color:number,roughness=.9,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide})
  const courses=masonry()
  courses.wrapT=T.RepeatWrapping
  const built=(r:number,g:number,b:number,contrast=1)=>{
    const m=new T.MeshStandardNodeMaterial({roughness:.95,side:T.DoubleSide})
    m.colorNode=vec3(r,g,b).mul(texture(courses).r.mul(contrast).add(1-contrast*.48))
    return m
  }
  const stained=(r:number,g:number,b:number)=>{
    const m=new T.MeshStandardNodeMaterial({roughness:.93,side:T.DoubleSide})
    m.colorNode=vec3(r,g,b).mul(texture(stoneMap(),uv().mul(.4)).r.mul(.3).add(.84))
    return m
  }
  const white=stained(.80,.78,.72),stone=built(.50,.38,.25,.9),tile=stained(.40,.20,.11),trim=plain(0xd8c49c),dark=plain(0x252b2e,.45),pane=plain(0x3f4f58,.3),red=plain(0xc4583c),coral=plain(0xd98a62)
  const glass=plain(0xdfe8ea,.15,.2),dome=plain(0x9aa4a6,.4,.4),thatch=plain(0x8a6f48,1),wood=plain(0x6b5138)
  const low=(plan:readonly P[])=>Math.min(...plan.map(([x,z])=>height(x,z)||0)),high=(plan:readonly P[])=>Math.max(...plan.map(([x,z])=>height(x,z)||0))
  const open=(plan:readonly P[])=>plan.map(([x,z])=>[x,z] as [number,number])
  /** Windows along every side of a plan, `pitch` metres apart. */
  const windows=(k:ReturnType<typeof kit>,plan:readonly P[],rows:readonly number[],pitch:number,w:number,h:number,m=dark)=>plan.forEach(([a,b],i)=>{
    const [c,d]=plan[(i+1)%plan.length],l=Math.hypot(c-a,d-b),n=Math.floor(l/pitch),turn=Math.atan2(c-a,d-b)
    for(let j=0;j<n;j++)for(const y of rows){const t=(j+.5)/n;k.add(new T.BoxGeometry(.2,h,w),m,a+(c-a)*t,y,b+(d-b)*t,turn)}
  })
  /** Tower of plaster, gallery, lantern and dome, from the ground to `focal`. */
  const lamp=(k:ReturnType<typeof kit>,x:number,z:number,foot:number,focal:number,r:number)=>{
    const h=focal-foot-1.4
    k.lathe([[r*1.12,-2],[r*1.05,h*.3],[r,h-1],[r*1.35,h-.7],[r*1.4,h-.35],[r*1.4,h],[0,h]],white,x,foot,z,30)
    k.lathe([[r*.72,h],[r*.72,h+.7]],white,x,foot,z,24);k.lathe([[r*.7,h+.7],[r*.7,h+2.5]],glass,x,foot,z,16)
    k.lathe([[r*.85,h+2.5],[r*.66,h+3.1],[r*.2,h+3.6],[.06,h+3.8],[0,h+5]],dome,x,foot,z,20)
    for(const y of [.5,1])k.add(new T.TorusGeometry(r*1.33,.03,5,32).rotateX(Math.PI/2),dome,x,foot+h+y,z)
    for(let i=0;i<14;i++){const a=i*Math.PI/7;k.add(new T.CylinderGeometry(.025,.025,1,5),dome,x+r*1.33*Math.sin(a),foot+h+.5,z+r*1.33*Math.cos(a))}
  }
  /** Hipped tile roof over four corners. */
  const hipped=(k:ReturnType<typeof kit>,plan:readonly P[],y:number,rise:number)=>{
    const eave=grown(open(plan),.5),cx=plan.reduce((s,p)=>s+p[0],0)/plan.length,cz=plan.reduce((s,p)=>s+p[1],0)/plan.length,g=new T.BufferGeometry(),pos:number[]=[],st:number[]=[]
    eave.forEach(([a,b],i)=>{const [c,d]=eave[(i+1)%eave.length],l=Math.hypot(c-a,d-b);pos.push(a,y,b,c,y,d,cx,y+rise,cz);st.push(0,0,l/3,0,l/6,2)})
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(st,2));g.computeVertexNormals()
    k.add(g,tile);k.prism(eave,y-.2,y,tile)
  }
  const show=(x:number,z:number,magnified:boolean)=>{for(const s of sites)s.group.visible=Math.hypot(s.x-x,s.z-z)<s.reach*(magnified?2:1)}
  return {place,show,plain,built,stained,white,stone,tile,trim,dark,pane,red,coral,thatch,wood,low,high,open,windows,lamp,hipped}
}

export function costaBrava(scene:T.Scene,height:Height,sky:T.Color,people:People,moored:Fleet){
  const skyline:Skyline[]=[],{place,show,white,stone,tile,trim,dark,pane,red,coral,thatch,wood,low,high,open,windows,lamp,hipped}=coastKit(scene,height)

  { // Sant Sebastià: the square white house of the keepers and its low tower.
    const k=kit(),{x,z,plan,wing,focal}=sebastia,foot=low(plan)-2,base=high(plan)
    k.prism(open(plan),foot,base+8,white);k.prism(grown(open(plan),.15),base+3.8,base+4.1,trim);windows(k,plan,[base+1.9,base+5.9],3.4,1.1,1.9)
    k.prism(open(wing),foot,base+4.6,white);hipped(k,wing,base+4.6,1.6);windows(k,wing,[base+2.2],3.2,1,1.7)
    hipped(k,plan,base+8,2.6);lamp(k,x,z,base+5,focal,2.1)
    place(k.done('Far de Sant Sebastià'),x,z,14000)
    skyline.push({x,z,top:focal,radius:3,color:0xf1eee6},{x,z,top:base+9,radius:11,color:0xe4d3bd})
  }
  { // Les Voltes: round arches of lime under a terrace, a bay to each house.
    const k=kit(),top=4.1,deep=3.6
    for(const line of voltes)for(let i=1;i<line.length;i++){
      const [a,b]=line[i-1],[c,d]=line[i],l=Math.hypot(c-a,d-b),turn=Math.atan2(c-a,d-b)-Math.PI/2,x=(a+c)/2,z=(b+d)/2,n=Math.max(1,Math.round(l/3.9)),bay=l/n
      const y=Math.max(height(a,b)||0,height(c,d)||0,height(x,z+2)||0),wall=new T.Shape([[-l/2,-2.5],[l/2,-2.5],[l/2,top],[-l/2,top]].map(([u,v])=>new T.Vector2(u,v)))
      for(let j=0;j<n;j++){
        const u=-l/2+(j+.5)*bay,r=bay*.5-.42,hole=new T.Path()
        hole.moveTo(u-r,-2.4).lineTo(u+r,-2.4).lineTo(u+r,1.5).absarc(u,1.5,r,0,Math.PI,false).lineTo(u-r,-2.4);wall.holes.push(hole)
      }
      k.add(new T.ExtrudeGeometry(wall,{depth:.5,bevelEnabled:false,curveSegments:10}).translate(0,0,deep-.5),white,x,y,z,turn)
      const at=(v:number):P=>[x+Math.sin(turn)*v,z+Math.cos(turn)*v],[ox,oz]=at(deep/2),[bx,bz]=at(deep-.15)
      k.add(new T.BoxGeometry(l+.1,.3,deep),white,ox,y+top-.3,oz,turn);k.add(new T.BoxGeometry(l+.1,.75,.22),white,bx,y+top+.35,bz,turn)
      k.add(new T.BoxGeometry(l+.1,.3,deep+.2),trim,ox,y-.1,oz,turn)
    }
    place(k.done('Les Voltes de Calella'),809,2850,3500)
  }
  { // Sant Pere de Calella: cream gable with a square belfry by its side.
    const {x,z,turn,length:l,width:w}=pere,f=frame(x,z,turn),base=height(x,z)||20,q=l/2+.1
    f.gable(w,l,base-3,base+9,base+12.6,white,tile)
    f.carry([[-w/2-.2,base-2],[w/2+.2,base-2],[w/2+.2,base+9.8],[0,base+13.8],[-w/2-.2,base+9.8]],.7,white,l/2)
    f.box(trim,3.2,4.8,.3,0,base+2.3,q+.3);f.put(lancet(2.2,4),dark,0,base,q+.35)
    f.put(new T.CylinderGeometry(1.3,1.3,.2,24).rotateX(Math.PI/2),trim,0,base+8.3,q+.3);f.put(new T.CylinderGeometry(1,1,.24,24).rotateX(Math.PI/2),pane,0,base+8.3,q+.32)
    for(const s of [-1,1])for(let i=0;i<4;i++)f.put(lancet(1,2.8),dark,s*(w/2+.02),base+4.4,-l/2+3.5+i*6,Math.PI/2)
    const u=-w/2+2,v=l/2-2.4
    f.box(white,4.4,20,4.4,u,base+8,v);f.box(trim,4.9,.35,4.9,u,base+13.2,v);f.box(trim,4.9,.35,4.9,u,base+18,v);f.put(new T.ConeGeometry(3.3,2.6,4).rotateY(Math.PI/4),tile,u,base+19.4,v)
    for(let i=0;i<4;i++){const a=i*Math.PI/2;f.put(lancet(1.3,2.9),dark,u+Math.sin(a)*2.12,base+14.2,v+Math.cos(a)*2.12,a)}
    place(f.done('Sant Pere de Calella'),x,z,8000)
    skyline.push({x,z,top:base+19,radius:3,color:0xeee8da})
  }
  { // Parador d'Aiguablava: long white decks of balconies over the cliff.
    const k=kit(),base=high(parador),foot=low(parador)-3,top=base+9.6,plan=open(parador)
    k.prism(plan,foot,top,white);k.prism(grown(plan,.5),top,top+.4,white)
    for(const y of [base+2.9,base+6.1])k.prism(grown(plan,1.1),y,y+.28,white)
    windows(k,parador,[base+1.5,base+4.7,base+7.8],3.3,2.3,1.9,pane)
    place(k.done('Parador d’Aiguablava'),3500,-2232,9000)
    skyline.push({x:3500,z:-2232,top,radius:24,color:0xf1eee6})
  }
  { // Castle of Begur: bare curtain of stone with its battlements.
    const k=kit(),top=high(begur)+5.5
    begur.forEach(([a,b],i)=>{
      const [c,d]=begur[(i+1)%begur.length],l=Math.hypot(c-a,d-b),turn=Math.atan2(c-a,d-b),foot=Math.min(height(a,b)||0,height(c,d)||0)-3,g=new T.BoxGeometry(1.1,top-foot,l+1),q=g.getAttribute('uv')
      for(let m=0;m<q.count;m++)q.setXY(m,q.getX(m)*l/3.2,q.getY(m)*(top-foot)/3.2)
      k.add(g,stone,(a+c)/2,(top+foot)/2,(b+d)/2,turn)
      for(let j=0,n=Math.floor(l/2.1);j<n;j++){const t=(j+.5)/n;k.add(new T.BoxGeometry(.9,1,1.05),stone,a+(c-a)*t,top+.45,b+(d-b)*t,turn)}
    })
    place(k.done('Castell de Begur'),2695,-4716,14000)
    skyline.push({x:2695,z:-4716,top,radius:15,color:0xbfa884})
  }
  { // Sant Esteve de Mar: a castle turned house, on its rock in La Fosca.
    const k=kit(),base=high(esteve),foot=low(esteve)-3
    k.prism(open(esteve),foot,base+5.6,stone);k.prism(grown(open(esteve),.2),base+5.6,base+5.9,tile);windows(k,esteve,[base+3.3],4.4,.9,1.4)
    const y=height(-2356,6190)||base
    k.add(drum(4,4.4,base+11-y+2,12),stone,-2358,y-2,6189);k.add(new T.BoxGeometry(6,base+8.6-y+2,6),stone,-2343,(base+8.6+y-2)/2,6200,.4)
    place(k.done('Castell de Sant Esteve'),-2352,6195,8000)
    skyline.push({x:-2352,z:6195,top:base+9,radius:13,color:0xb79f7b})
  }
  { // Light of the Molí: one white storey and a short round tower.
    const k=kit(),{x,z,plan,focal}=moli,base=high(plan)
    k.prism(open(plan),low(plan)-2,base+4,white);k.prism(grown(open(plan),.25),base+4,base+4.3,trim);windows(k,plan,[base+2],3,1,1.5);lamp(k,x,z,base+1,Math.max(focal,base+8),1.9)
    place(k.done('Far de Palamós'),x,z,10000)
    skyline.push({x,z,top:focal,radius:2.5,color:0xf1eee6})
  }
  { // Port Pelegrí: bathing huts side by side, each with its red lean-to.
    const k=kit()
    for(let i=1;i<huts.length;i++){
      const [a,b]=huts[i-1],[c,d]=huts[i],l=Math.hypot(c-a,d-b),turn=Math.atan2(c-a,d-b)+Math.PI/2,x=(a+c)/2,z=(b+d)/2,s=Math.sin(turn),q=Math.cos(turn),out=Math.hypot(x+s-550,z+q-2965)<Math.hypot(x-550,z-2965)?1:-1
      const y=Math.max(height(x+out*s*4,z+out*q*4)||0,1.2),at=(v:number):P=>[x+out*s*v,z+out*q*v],[hx,hz]=at(2),[rx,rz]=at(2.9),[fx,fz]=at(4.02)
      k.add(new T.BoxGeometry(l-.15,3.4,4),white,hx,y+.7,hz,turn)
      k.add(new T.BoxGeometry(l+.1,.16,6.4).rotateX(out*.2),i%3?coral:red,rx,y+2.75,rz,turn)
      for(const u of [-.25,.25])k.add(new T.BoxGeometry(l*.3,1.95,.1),i%2?red:wood,fx+q*u*l,y+1,fz-s*u*l,turn)
    }
    place(k.done('Casetes de Port Pelegrí'),540,2945,3000)
  }
  { // Straw parasols of Sa Riera.
    const k=kit()
    for(const [x,z] of straw){
      const y=height(x,z)||0
      if(y<.4)continue
      k.add(new T.CylinderGeometry(.05,.05,2.3,6),wood,x,y+1.15,z);k.add(new T.ConeGeometry(1.25,.75,10),thatch,x,y+2.45,z)
    }
    place(k.done('Para-sols de Sa Riera'),2850,-6595,1800)
  }
  const ashore=hauled.filter(([x,z])=>(height(x,z)||0)>.3)
  ashore.forEach(([x,z,turn,l],i)=>moored.add('playa',x,z,turn,l,i*5+1,height(x,z)))
  const clear=[...ashore.map(([x,z])=>({x,z,r:2.6})),...straw.map(([x,z])=>({x,z,r:1.5}))]
  for(const b of beaches)people.beach({...b,clear})
  const houses=townHouses(scene,height,sky,{file:'pueblos.json',name:'Casas de la Costa Brava',near,reach:4200,detail:800})
  return {pads:bravaPads(),skyline,update(x:number,z:number,magnified:boolean){
    houses.update(x,z,magnified)
    show(x,z,magnified)
  }}
}
