import * as T from 'three/webgpu'
import {frame,drum,lancet} from './creus-frontera.ts'
import {grown,kit} from './formentera.ts'
import {townHouses} from './creus-pueblos.ts'
import {coastKit} from './brava.ts'
import {awnings,beaches,bravaSurPads,cristina,elm,farTossa,hauled,huts,joanBlanes,joanLloret,monestir,plaja,ramp,bend,towers,towns,vella,wall,type P} from './brava-sur-site.ts'
import type {People} from './beach-people.ts'
import type {Moor} from './moored-fleet.ts'
import type {Skyline} from './coast-light.ts'

// What tells the towns from Palamós to Blanes apart from the sea: the walls
// and the light of Tossa, the castles, churches and domes of Lloret, Santa
// Cristina, Blanes and Sant Feliu, the huts of Sant Pol and the white awnings
// of the promenades. Plans and tops are measured; windows and doors, scenery.
type Height=(x:number,z:number)=>number
type Fleet={add:(role:Parameters<Moor>[0],x:number,z:number,angle:number,length:number,tone:number,y?:number)=>void}
const near=(x:number,z:number)=>Object.values(towns).some(([a,b,c,d])=>Math.hypot(Math.max(0,a-x,x-c),Math.max(0,b-z,z-d))<5200)

export function costaBravaSur(scene:T.Scene,height:Height,sky:T.Color,people:People,moored:Fleet){
  const skyline:Skyline[]=[],{place,show,plain,built,stained,white,tile,trim,dark,wood,low,high,open,windows,lamp,hipped}=coastKit(scene,height)
  const stone=built(.64,.42,.245,.9),cream=stained(.68,.56,.40),sand=built(.60,.47,.32,.6),gold=plain(0xb98a3c,.45),glaze=plain(0x7fa3a0,.4),canvas=plain(0xefece2,.85)
  const ground=(x:number,z:number)=>height(x,z)||0
  /** Merlons between two points, on a crest that may slope. */
  const merlons=(k:ReturnType<typeof kit>,m:T.Material,[a,b,t]:readonly number[],[c,d,u]:readonly number[],thick=.6)=>{
    const l=Math.hypot(c-a,d-b),n=Math.max(1,Math.round(l/2)),turn=Math.atan2(c-a,d-b)
    for(let i=0;i<n;i++){const q=(i+.5)/n;k.add(new T.BoxGeometry(thick,1,1.1),m,a+(c-a)*q,t+(u-t)*q+.45,b+(d-b)*q,turn)}
  }
  /** Round tower of rubble, with or without a crown that juts out. */
  const turret=(k:ReturnType<typeof kit>,x:number,z:number,top:number,r:number,crown:0|1,m=stone)=>{
    const foot=Math.min(ground(x-r,z),ground(x+r,z),ground(x,z-r),ground(x,z+r),ground(x,z))-2,h=top-1-foot,R=crown?r*1.16:r
    const g=new T.LatheGeometry([[r*1.1,0],[r,h*.5],[r,h-1.9],[R,h-1.3],[R,h],[R-.55,h],[R-.55,h-.9],[0,h-.9]].map(([a,b])=>new T.Vector2(a,b)),28),uv=g.getAttribute('uv'),at=g.getAttribute('position')
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*2*Math.PI*r/3.2,at.getY(i)/3.2)
    k.add(g,m,x,foot,z)
    const n=Math.max(6,Math.round(R*2.4));for(let i=0;i<n;i++){const a=(i+.5)*2*Math.PI/n;k.add(new T.BoxGeometry(1,1,.55),m,x+(R-.28)*Math.sin(a),foot+h+.5,z+(R-.28)*Math.cos(a),a)}
  }
  /** Wall of rubble in short steps, from the ground to its sloping crest. */
  const curtain=(k:ReturnType<typeof kit>,line:readonly (readonly [number,number,number])[],thick:number,m=stone)=>{for(let i=1;i<line.length;i++){
    const [a,b,t]=line[i-1],[c,d,u]=line[i],l=Math.hypot(c-a,d-b),turn=Math.atan2(c-a,d-b),n=Math.max(1,Math.round(l/4))
    for(let j=0;j<n;j++){
      const q=(j+.5)/n,x=a+(c-a)*q,z=b+(d-b)*q,top=Math.max(t+(u-t)*q,ground(x,z)+1.2),foot=Math.min(ground(x-2,z),ground(x+2,z),ground(x,z-2),ground(x,z+2))-2,g=new T.BoxGeometry(thick,top-foot,l/n+.25),uv=g.getAttribute('uv')
      for(let v=0;v<uv.count;v++)uv.setXY(v,uv.getX(v)*l/n/3.2+j*l/n/3.2,uv.getY(v)*(top-foot)/3.2)
      k.add(g,m,x,(top+foot)/2,z,turn)
      for(const s of [-.25,.25])k.add(new T.BoxGeometry(.55,1,1.05),m,x+(c-a)/n*s,top+.48,z+(d-b)/n*s,turn)
    }
  }}
  /** Dome on a drum with its lantern. */
  const cupola=(k:ReturnType<typeof kit>,x:number,z:number,foot:number,top:number,r:number,body:T.Material,m:T.Material)=>{
    const h=top-foot,s=h-r*1.05-1.6
    k.add(drum(r,r,s,12),body,x,foot,z)
    k.lathe([[r*1.08,s],[r*.98,s+r*.35],[r*.72,s+r*.74],[r*.3,s+r*.98],[.5,s+r*1.05],[.5,s+r*1.05+1],[.1,s+r*1.05+1.6]],m,x,foot,z,20)
    for(let i=0;i<12;i+=2){const a=i*Math.PI/6;k.add(new T.BoxGeometry(.9,Math.min(2.2,s*.5),.2),dark,x+r*.99*Math.sin(a),foot+s*.68,z+r*.99*Math.cos(a),a)}
  }

  { // Vila Vella: the wall climbs from the beach to the cape, with its towers.
    const k=kit()
    curtain(k,wall,1.3);curtain(k,ramp,.8);curtain(k,bend,.7);for(const [x,z,top,r,crown] of towers)turret(k,x,z,top,r,crown)
    turret(k,-1329.5,4876,54,2,0)
    place(k.done('Muralla de la Vila Vella'),-1380,4790,11000)
    for(const [x,z,top,r] of towers)skyline.push({x,z,top,radius:r,color:0x9a7c58})
  }
  { // Light of Tossa: a white square house and a short round tower over it.
    const k=kit(),{x,z,house,wing,focal}=farTossa,base=high(house)
    k.prism(open(house),low(house)-2,base+4.6,white);k.prism(grown(open(house),.2),base+4.6,base+4.95,trim);windows(k,house,[base+2.3],3.6,1,1.6)
    k.prism(open(wing),low(wing)-2,base+3.2,white);hipped(k,wing,base+3.2,1);lamp(k,x,z,base+1,focal,1.9)
    place(k.done('Far de Tossa'),x,z,14000)
    skyline.push({x,z,top:focal,radius:2.5,color:0xf1eee6},{x,z,top:base+5,radius:8,color:0xf1eee6})
  }
  { // The old church: a vaulted apse, and the walls of a nave without roof.
    const k=kit(),base=high(vella.apse),[a,b,c,d]=vella.nave,t=(p:P,h:number):readonly [number,number,number]=>[p[0],p[1],ground(...p)+h]
    k.prism(open(vella.apse),low(vella.apse)-2,base+8.2,stone)
    for(const [p,q,h] of [[a,b,5.5],[b,c,6.5],[c,d,4]] as const){
      const [x,z,t0]=t(p,h),[u,v,t1]=t(q,h-1),l=Math.hypot(u-x,v-z),foot=Math.min(ground(x,z),ground(u,v))-2,top=(t0+t1)/2,g=new T.BoxGeometry(.9,top-foot,l),w=g.getAttribute('uv')
      for(let i=0;i<w.count;i++)w.setXY(i,w.getX(i)*l/3.2,w.getY(i)*(top-foot)/3.2)
      k.add(g,stone,(x+u)/2,(top+foot)/2,(z+v)/2,Math.atan2(u-x,v-z))
    }
    // The great pointed arch, open to the sky, looks down the nave.
    const turn=Math.atan2(a[0]-b[0],a[1]-b[1])+Math.PI,x=(a[0]+d[0])/2,z=(a[1]+d[1])/2
    k.add(lancet(5,7),dark,x+Math.sin(turn)*.1,base,z+Math.cos(turn)*.1,turn)
    place(k.done('Església Vella de Tossa'),-1314,4815,6000)
  }
  { // Sant Vicenç de Tossa: long nave with buttresses and a square belfry.
    const f=frame(-1587,4672.5,Math.PI/2),base=6
    f.gable(15.6,39,base-2,24.6,28.3,cream,tile);f.box(cream,25,11.5,31,0,base+3.5,-2)
    f.put(drum(7.8,7.8,18.6,10),cream,0,base,-19.5);f.put(new T.ConeGeometry(8.2,3.4,10),tile,0,26.3,-19.5)
    for(const s of [-1,1])for(let i=0;i<5;i++){f.box(cream,4.4,6,1,s*10,18,-14+i*7);f.put(lancet(1.5,4),dark,s*7.82,17.6,-10.5+i*6.6,Math.PI/2)}
    f.box(white,15.9,20.6,.3,0,base+8.3,19.6);f.box(trim,4,5.6,.3,0,base+2.8,19.8);f.box(dark,2.6,4.4,.3,0,base+2.2,19.95);f.put(new T.CylinderGeometry(1.7,1.7,.3,24).rotateX(Math.PI/2),dark,0,19.5,19.8)
    f.box(cream,6.8,26,6.8,-8.6,base+12.4,16.6);f.box(trim,7.3,.4,7.3,-8.6,31.4,16.6);f.put(new T.ConeGeometry(4.9,2.2,4).rotateY(Math.PI/4),tile,-8.6,32.7,16.6)
    for(let i=0;i<4;i++){const a=i*Math.PI/2;f.put(lancet(1.5,3.2),dark,-8.6+Math.sin(a)*3.32,26.4,16.6+Math.cos(a)*3.32,a)}
    place(f.done('Sant Vicenç de Tossa'),-1587,4672,8000)
    skyline.push({x:-1587,z:4672,top:28,radius:12,color:0xd8c3a0},{x:-1570,z:4681,top:34,radius:3.5,color:0xd8c3a0})
  }
  { // Castell d'en Plaja, over sa Caleta: pale stone, battlements, two towers.
    const k=kit(),{plan}=plaja,top=32.4,foot=low(plan)-3
    k.prism(open(plan),foot,top,sand);k.prism(grown(open(plan),.3),top-1.5,top-1.2,sand)
    plan.forEach((p,i)=>merlons(k,sand,[...p,top],[...plan[(i+1)%plan.length],top],.45));windows(k,plan,[26.5,29.6],3.6,.9,1.9)
    turret(k,-7498,6746.5,37.5,4.3,1,sand);turret(k,-7507,6738.2,40.6,1.9,1,sand)
    place(k.done('Castell d’en Plaja'),-7500,6742,9000)
    skyline.push({x:-7500,z:6742,top:38,radius:7,color:0xcbb18a})
  }
  { // Castle of Sant Joan, Lloret: the keep stands among low walls.
    const k=kit()
    turret(k,-9182,7357,78.5,3.4,0,sand)
    curtain(k,[...joanLloret,joanLloret[0]].map(([x,z]):[number,number,number]=>[x,z,ground(x,z)+2.6]),.9,sand)
    place(k.done('Castell de Sant Joan de Lloret'),-9175,7354,9000)
    skyline.push({x:-9182,z:7357,top:78.5,radius:3.5,color:0xbfa27a})
  }
  { // Sant Romà, Lloret: gable, square tower and the tiled domes of its chapels.
    const f=frame(-8500.5,6711,2.286),base=4.6
    f.gable(13,30,base-2,18.4,21.4,cream,tile);f.box(cream,23,8.6,26,0,base+4,-1);f.box(cream,13.3,17,.3,0,base+8.3,-15.2)
    f.box(dark,2.6,4.6,.3,0,base+2.3,-15.4);f.put(new T.CylinderGeometry(1.5,1.5,.3,24).rotateX(Math.PI/2),dark,0,15.4,-15.4)
    const g=kit();g.add(new T.BoxGeometry(6.4,23,6.4),cream,-8507,base+10.5,6723,2.286);g.add(new T.BoxGeometry(6.9,.4,6.9),trim,-8507,base+17.5,6723,2.286);g.add(new T.ConeGeometry(4.3,2.6,4).rotateY(Math.PI/4),glaze,-8507,28,6723,2.286)
    for(let i=0;i<4;i++){const a=2.286+i*Math.PI/2;g.add(lancet(1.4,2.8),dark,-8507+Math.sin(a)*3.12,base+18.3,6723+Math.cos(a)*3.12,a)}
    cupola(g,-8485,6716.5,base-1,25,5,cream,gold);cupola(g,-8499,6694,base-1,21,4.6,cream,glaze)
    for(const [x,z] of [[-8479.5,6712.5],[-8490.5,6719.5],[-8482,6722],[-8493.5,6690],[-8504.5,6697],[-8497,6688]])cupola(g,x,z,base-1,16,1.6,cream,x>-8492?gold:glaze)
    place(f.done('Sant Romà de Lloret'),-8500,6708,8000);place(g.done('Cúpulas de Sant Romà'),-8495,6706,8000)
    skyline.push({x:-8500,z:6709,top:22,radius:12,color:0xd3bd97})
  }
  { // Santa Cristina: dome among the pines, and the long house of the hermits.
    const k=kit(),{nave,house}=cristina,base=high(nave)
    k.prism(open(nave),low(nave)-2,47,white);hipped(k,nave,47,1.6);windows(k,nave,[base+6],6,1,2);cupola(k,-11094,8036,46,56,5,white,gold)
    k.add(new T.BoxGeometry(3,5,1),white,-11081,49.5,8049,-.62);k.prism(open(house),low(house)-2,44.4,white);hipped(k,house,44.4,2);windows(k,house,[base+1.5,base+4.5],3.4,.9,1.4)
    place(k.done('Ermita de Santa Cristina'),-11094,8030,9000)
    skyline.push({x:-11094,z:8036,top:54,radius:8,color:0xeae2d2})
  }
  { // Blanes: the keep on its hill, and Santa Maria beside its tall belfry.
    const k=kit(),base=high(joanBlanes)
    k.prism(open(joanBlanes),low(joanBlanes)-2,base+3.6,sand);turret(k,-12583.5,9001,ground(-12583.5,9001)+15.5,3.6,1,sand)
    place(k.done('Castell de Sant Joan de Blanes'),-12583,9008,14000)
    skyline.push({x:-12583.5,z:9001,top:ground(-12583.5,9001)+15.5,radius:3.7,color:0xbfa27a})
    const f=frame(-13040,9345,2.338),foot=17
    f.gable(13,38,foot,33,37.2,sand,tile,0);f.box(sand,21,12.6,36,0,foot+6,0);f.put(drum(6.4,6.4,16,8),sand,0,foot,19);f.put(new T.ConeGeometry(6.9,3.4,8),tile,0,34.6,19)
    for(const s of [-1,1])for(let i=0;i<5;i++)f.put(lancet(1.2,3.6),dark,s*6.52,28,-14+i*7,Math.PI/2)
    f.box(dark,2.8,5,.3,0,23,-19.1);f.put(new T.CylinderGeometry(1.8,1.8,.3,24).rotateX(Math.PI/2),dark,0,31,-19.1)
    const g=kit(),side:P[]=[[-13026.5,9378.5],[-13007,9361.5],[-13021,9345.5],[-13040,9362.5]]
    g.prism(side,foot,29,sand);hipped(g,side,29,2.4);g.add(new T.BoxGeometry(6.6,32,6.6),sand,-13060,32,9352.5,2.338);g.add(new T.BoxGeometry(7.2,.5,7.2),sand,-13060,43,9352.5,2.338)
    for(let i=0;i<4;i++){const a=2.338+i*Math.PI/2;g.add(lancet(1.3,3.4),dark,-13060+Math.sin(a)*3.22,43.6,9352.5+Math.cos(a)*3.22,a)}
    place(f.done('Santa Maria de Blanes'),-13040,9345,9000);place(g.done('Campanar de Blanes'),-13060,9352,11000)
    skyline.push({x:-13060,z:9352.5,top:48,radius:3.5,color:0xc4a981},{x:-13040,z:9345,top:36,radius:14,color:0xc4a981})
  }
  { // Monastery of Sant Feliu, with its two corner towers and the round one.
    const k=kit()
    for(const {plan,eaves,rise} of monestir){k.prism(open(plan),low(plan)-2,eaves,cream);hipped(k,plan,eaves,rise);windows(k,plan,[high(plan)+3,high(plan)+7.5,high(plan)+12],4.6,1.1,2)}
    for(const [x,z,top] of [[6323,-2239,30.5],[6346.5,-2220,28.4],[6334,-2173.5,31]]){const y=ground(x,z)-2,q=4.1,c=Math.cos(.47),s=Math.sin(.47),plan=[[-q,-q],[q,-q],[q,q],[-q,q]].map(([u,v]):P=>[x+u*c+v*s,z-u*s+v*c]);k.prism(plan,y,top-2.4,cream);hipped(k,plan,top-2.4,2.4);windows(k,plan,[top-4.2],3,1,1.7)}
    turret(k,6356.5,-2252,29.6,3.7,0,sand)
    place(k.done('Monestir de Sant Feliu'),6345,-2215,8000)
    skyline.push({x:6345,z:-2220,top:28,radius:24,color:0xc9b08a})
    const e=kit(),base=high(elm);e.prism(open(elm),low(elm)-2,base+5.4,white);hipped(e,elm,base+5.4,2.2);e.add(new T.BoxGeometry(2.6,4.6,.9),white,6425.5,base+7.4,-1624.5,1);windows(e,elm,[base+3],5,.9,1.6)
    place(e.done('Ermita de Sant Elm'),6420,-1627,9000);skyline.push({x:6420,z:-1627,top:base+8,radius:7,color:0xf1eee6})
  }
  { // Watchtowers over the coves.
    const k=kit();turret(k,263,2860,ground(263,2860)+6.5,2.6,0);place(k.done('Torre de Pola'),263,2860,6000)
    const g=kit();turret(g,-1882.5,4567,ground(-1882.5,4567)+9,3.1,1);place(g.done('Torre dels Moros'),-1882.5,4567,9000)
    skyline.push({x:-1882.5,z:4567,top:ground(-1882.5,4567)+9,radius:3.2,color:0x9a7c58})
  }
  { // Sant Pol: bathing huts in a row, each of its own colour.
    const k=kit(),paint=[0x5b8fae,0xd9b44a,0xb9503f,0x6f9a6b,0xe6e1d2,0x3f6f93,0xd98a62].map(c=>plain(c,.8))
    let i=0
    for(const line of huts)for(let j=1;j<line.length;j++){
      const [a,b]=line[j-1],[c,d]=line[j],l=Math.hypot(c-a,d-b),n=Math.round(l/2.3),turn=Math.atan2(-(d-b),c-a)
      for(let q=0;q<n;q++,i++){
        const t=(q+.5)/n,x=a+(c-a)*t,z=b+(d-b)*t,y=ground(x,z+1),m=paint[i*5%7],s=Math.sin(turn),o=Math.cos(turn),roof=new T.Shape([[-1.15,2.1],[1.15,2.1],[0,2.9]].map(([u,v])=>new T.Vector2(u,v)))
        k.add(new T.BoxGeometry(2.1,2.6,2),m,x-s,y+.8,z-o,turn);k.add(new T.ExtrudeGeometry(roof,{depth:2.3,bevelEnabled:false}).translate(0,0,-2.15),m,x,y,z,turn)
        k.add(new T.BoxGeometry(.9,1.8,.06),i%2?canvas:white,x+s*.03,y+.95,z+o*.03,turn)
      }
    }
    place(k.done('Casetas de Sant Pol'),8486,-3435,3000)
  }
  { // White canvas over the terraces of Tossa, Lloret and Blanes.
    const cells=new Map<string,ReturnType<typeof kit>>()
    for(const [a,b,c,d,deep] of awnings){
      const key=a>-3000?'Tossa':a>-10000?'Lloret':'Blanes',k=cells.get(key)??kit(),l=Math.hypot(c-a,d-b),turn=Math.atan2(c-a,d-b),x=(a+c)/2,z=(b+d)/2,y=Math.max(ground(a,b),ground(c,d),ground(x,z)),n=Math.round(l/4)
      cells.set(key,k)
      const s=Math.sin(turn),q=Math.cos(turn)
      k.add(new T.BoxGeometry(deep,.12,l),canvas,x,y+2.9,z,turn)
      for(const side of [-1,1]){k.add(new T.BoxGeometry(.05,.45,l),canvas,x+q*side*deep/2,y+2.65,z-s*side*deep/2,turn);for(let i=0;i<=n;i++){const u=(i/n-.5)*(l-.3);k.add(new T.BoxGeometry(.09,3,.09),trim,x+s*u+q*side*(deep/2-.1),y+1.4,z+q*u-s*side*(deep/2-.1))}}
      for(let i=0;i<n;i++){const u=((i+.5)/n-.5)*l;for(const v of [-.25,.25])k.add(new T.BoxGeometry(.9,.72,.9),wood,x+s*u+q*v*deep,y+.38,z+q*u-s*v*deep,turn)}
    }
    for(const [name,x,z] of [['Tossa',-1434,4718],['Lloret',-8360,6762],['Blanes',-13090,9620]] as const)place(cells.get(name)!.done('Terrazas de '+name),x,z,2600)
  }
  const ashore=hauled.filter(([x,z])=>ground(x,z)>.3)
  ashore.forEach(([x,z,turn,l],i)=>moored.add('playa',x,z,turn,l,i*5+1,height(x,z)))
  const clear=ashore.map(([x,z])=>({x,z,r:2.6}))
  for(const b of beaches)people.beach({...b,clear})
  const houses=townHouses(scene,height,sky,{file:'pueblos.json',name:'Casas de la Costa Brava Sur',near,reach:4200,detail:800})
  return {pads:bravaSurPads(),skyline,update(x:number,z:number,magnified:boolean){houses.update(x,z,magnified);show(x,z,magnified)}}
}
