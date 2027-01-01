import * as T from 'three/webgpu'
import {float,mix,positionLocal,smoothstep,texture,uv,vec2,vec3} from 'three/tsl'
import {masonry} from './quay-finish.ts'
import {stoneMap} from './granite.ts'
import {grown,kit} from './formentera.ts'
import {palmGeometry,palmSkins} from './antoni.ts'
import {stamped} from './assets.ts'
import {geodata,type Far} from './world.ts'
import type {P} from './formentera-site.ts'
import type {Skyline} from './coast-light.ts'
import {clothGeometry,dice,person,type People} from './beach-people.ts'

// What tells one town of Creus or Ibiza from the next: the castle of the
// Trinitat over Roses, the tower of Llançà, the white church of the Puig de
// Missa, the watchtowers of the coast, and the palms and parasols of four
// beaches. Plans of OpenStreetMap, heights of the national LiDAR, and shapes
// compared with photographs; what these do not show is scenery.
type Height=(x:number,z:number)=>number
export const trinitat:{outer:P[],keep:P[],tower:P[]}={
  outer:[[-8344.4,4162.3],[-8343.2,4185],[-8356.9,4203.5],[-8329,4204.5],[-8317.2,4214.5],[-8315.2,4194.3],[-8299,4171.1],[-8315.7,4169.8],[-8314,4156.8],[-8312.5,4146.1],[-8336.2,4165.8]],
  keep:[[-8355.4,4202.8],[-8341.9,4185.3],[-8342.9,4174.1],[-8329.2,4184.5],[-8323.8,4191.5],[-8327.6,4204.7]],
  tower:[[-8334,4198],[-8324.5,4195.5],[-8321.5,4206],[-8331.5,4208]]
}
export const puig={x:10304,z:-7111,turn:.23,length:24.5,width:12.6,eaves:11.6,ridge:13.8}
/** Round watchtowers against the raiders of the 16th to 18th centuries. */
export const towers:readonly {name:string,x:number,z:number,r:number,h:number}[]=[
  {name:'Torre de Portinatx',x:8512.2,z:-21341,r:5.3,h:9.6},{name:'Torre des Molar',x:2105,z:-18537,r:4.8,h:8.8},
  {name:'Torre d’en Valls',x:18087,z:-12745,r:4.9,h:9},{name:'Torre des Carregador',x:-518,z:5205,r:5.4,h:10},
  {name:'Torre de ses Portes',x:-362,z:9765,r:4.9,h:10},{name:'Torre des Savinar',x:-15713,z:5095,r:4.8,h:9.6},
  {name:'Torre d’en Rovira',x:-15535,z:-5865,r:5.2,h:9.8},{name:'Torre de sa Gavina',x:-2407,z:22509,r:4.7,h:8.8},
  {name:'Torre des Garroveret',x:-1160,z:30723,r:4.8,h:9},{name:'Torre de sa Punta Prima',x:5253,z:21918,r:4.8,h:9},
  {name:'Torre des Pi des Català',x:3586,z:25893,r:4.8,h:9}
]
type Promenade={palmeras:number[],sombrillas:number[]}
export function readPromenade({palmeras:p,sombrillas:s}:Promenade){
  const palms=[] as {x:number,z:number,h:number}[],shades=[] as {x:number,z:number,turn:number,thatch:boolean}[]
  for(let i=0;i+2<p.length;i+=3)palms.push({x:p[i]/10,z:p[i+1]/10,h:p[i+2]/10})
  for(let i=0;i+2<s.length;i+=3)shades.push({x:s[i]/10,z:s[i+1]/10,turn:(s[i+2]>>1)*Math.PI/180,thatch:!!(s[i+2]&1)})
  return {palms,shades}
}
const rnd=(a:number,b:number)=>Math.abs(Math.sin(a*12.9898+b*78.233)*43758.5453)%1

export function places(scene:T.Scene,far:Far,height:Height,sky:T.Color,people?:People){
  const pads:{x:number,z:number,r:number}[]=[],skyline:Skyline[]=[],sites:{group:T.Object3D,x:number,z:number,reach:number}[]=[]
  const place=(group:T.Object3D,x:number,z:number,reach:number)=>{group.visible=false;scene.add(group);sites.push({group,x,z,reach})}
  const plain=(color:number,roughness=.92)=>new T.MeshStandardMaterial({color,roughness,side:T.DoubleSide})
  const courses=masonry()
  courses.wrapT=T.RepeatWrapping
  const wall=texture(courses).r.mul(1.9).add(.2)
  const rubble=new T.MeshStandardNodeMaterial({roughness:.96,side:T.DoubleSide})
  rubble.colorNode=vec3(.60,.43,.255).mul(wall)
  const dark=plain(0x23282a,.6),clay=plain(0xb4694a,.95)
  const low=(plan:readonly P[])=>Math.min(...plan.map(([x,z])=>height(x,z)||0))

  /** Battered wall on a closed plan, with a crest that time has gnawed. */
  function rampart(plan:readonly P[],foot:number,top:number,lean:number,bite:number){
    const pos:number[]=[],st:number[]=[],idx:number[]=[],up=grown(plan,-lean),back=grown(plan,-lean-1.9)
    let run=0
    plan.forEach((a,i)=>{
      const j=(i+1)%plan.length,l=Math.hypot(plan[j][0]-a[0],plan[j][1]-a[1]),n=Math.max(1,Math.round(l/1.3))
      for(let k=0;k<=n;k++){
        const t=k/n,at=(p:readonly P[])=>[p[i][0]+(p[j][0]-p[i][0])*t,p[i][1]+(p[j][1]-p[i][1])*t] as const
        const [x,z]=at(plan),[ux,uz]=at(up),[bx,bz]=at(back),edge=k===0||k===n
        const y=top-(edge?0:bite*Math.max(0,rnd(Math.floor(run/4+t*l/4),i)-.35)*(.6+.8*rnd(k,i)))
        for(const [X,Y,Z,v] of [[x,foot,z,0],[ux,y,uz,y-foot],[bx,y-.1,bz,y-foot+2],[bx,top-3.4,bz,y-foot+5]]){pos.push(X,Y,Z);st.push((run+t*l)/6,v/6)}
        const q=pos.length/3-8
        if(k)for(let m=0;m<3;m++)idx.push(q+m,q+m+4,q+m+1,q+m+1,q+m+4,q+m+5)
      }
      run+=l
    })
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(st,2));g.setIndex(idx)
    const flat=g.toNonIndexed();flat.computeVertexNormals()
    return flat
  }

  if(far.id==='creus'){
    // Old rubble, a ruined tower at the point, and the pale boards of the
    // concrete that closes the western bastion and the upper terrace.
    const k=kit(),base=Math.min(low(trinitat.outer),low(trinitat.keep)),outer=base+13,keep=base+15
    const shell=new T.MeshStandardNodeMaterial({roughness:.95,side:T.DoubleSide}),concrete=new T.MeshStandardNodeMaterial({roughness:.95,side:T.DoubleSide})
    const stain=texture(stoneMap(),uv().mul(.55)).r,west=positionLocal.xz.sub(vec2(-8356,4203)).length()
    const seam=positionLocal.y.sub(base+12.6).max(float(15).sub(west)).add(stain.sub(.5).mul(9)).add(positionLocal.x.add(positionLocal.z).mul(.31).sin().mul(1.4))
    const pale=vec3(.64,.55,.42).mul(stain.mul(.35).add(.82)).mul(float(1).sub(smoothstep(.0,.08,uv().y.mul(5).fract()).oneMinus().mul(.3))),old=vec3(.60,.43,.25).mul(wall)
    shell.colorNode=mix(old,pale,smoothstep(-.35,.35,seam));concrete.colorNode=pale
    k.add(rampart(trinitat.outer,base-3,outer,1.5,2.4),shell)
    k.add(rampart(trinitat.keep,base,keep,.6,.5),concrete)
    k.add(rampart(trinitat.tower,base,base+20.5,.9,4.2),rubble)
    k.prism(grown(trinitat.outer,-2.6),base-2,outer-3,rubble,6)
    k.prism(grown(trinitat.keep,-1.6),base,keep-1.2,concrete,6)
    k.prism(grown(trinitat.tower,-2),base,base+16,rubble,6)
    // Gate to the north-east, embrasures and the steel lookout of the point.
    const gun=(x:number,y:number,z:number,turn:number,w=1.1,h=1)=>k.add(new T.BoxGeometry(w,h,.6),dark,x,y,z,turn)
    gun(-8312.9,base+7.5,4151.5,Math.PI/2,1.9,3)
    gun(-8323.5,base+10,4156.3,.69);gun(-8308,base+10,4183.8,2.19+Math.PI);gun(-8316.9,base+10,4203,Math.PI/2);gun(-8336.5,base+7.5,4204.3,0,2.4,1.5);gun(-8331.3,base+7.7,4204.5,0,1.7,1.4)
    k.lathe([[1.15,0],[1.15,2.5],[1.25,2.55],[1.25,2.7],[0,2.8]],plain(0x8b9294,.45),-8357,outer-2.4,4203.6,20)
    pads.push({x:-8329,z:4184,r:30})
    skyline.push({x:-8326,z:4180,top:outer,radius:20,color:0xcdbb98},{x:-8328,z:4202,top:base+20,radius:5,color:0xcdbb98})
    place(k.done('Castell de la Trinitat'),-8329,4182,9000)
  }
  if(far.id==='creus'){
    // The bell tower that stands alone in the square of Llançà.
    const k=kit(),x=-10944,z=-8718,g=low([[x-3,z-3],[x+3,z+3]])
    k.prism([[x-2.6,z-2.6],[x+2.6,z-2.6],[x+2.6,z+2.6],[x-2.6,z+2.6]],g-2,g+15.5,rubble,7)
    k.prism([[x-2.85,z-2.85],[x+2.85,z-2.85],[x+2.85,z+2.85],[x-2.85,z+2.85]],g+15.5,g+15.9,rubble,7)
    k.add(new T.ConeGeometry(4.1,1.5,4).rotateY(Math.PI/4),clay,x,g+16.6,z)
    for(const turn of [0,1,2,3])for(const s of [-1,1]){
      const a=turn*Math.PI/2
      k.add(new T.BoxGeometry(1,2.3,.1),dark,x+Math.sin(a)*2.62+Math.cos(a)*s*1.05,g+13,z+Math.cos(a)*2.62-Math.sin(a)*s*1.05,a)
    }
    pads.push({x,z,r:4});skyline.push({x,z,top:g+17,radius:2.6,color:0xc9b591})
    place(k.done('Torre de la Plaça de Llançà'),x,z,6000)
  }
  if(far.id==='eivissa'){
    const marl=new T.MeshStandardNodeMaterial({roughness:.96})
    marl.colorNode=vec3(.66,.49,.31).mul(wall)
    for(const t of towers){
      const k=kit(),{x,z,r,h}=t,g=Math.min(...[0,1,2,3].map(i=>height(x+r*Math.cos(i*Math.PI/2),z+r*Math.sin(i*Math.PI/2))||0))
      // The sea side, where the ground falls, has no door.
      let door=0,best=-1e9
      for(let i=0;i<12;i++){const a=i*Math.PI/6,y=height(x+Math.sin(a)*24,z+Math.cos(a)*24)||0;if(y>best){best=y;door=a}}
      const body=new T.LatheGeometry(([[r,-4],[r*.97,0],[r*.86,h*.52],[r*.885,h*.53],[r*.885,h*.55],[r*.85,h*.56],[r*.79,h-1],[r*.83,h-.9],[r*.83,h-.7],[r*.79,h-.6],[r*.78,h],[r*.62,h],[r*.62,h-1.1],[0,h-1.1]] as P[]).map(([a,b])=>new T.Vector2(a,b)),40)
      const st=body.getAttribute('uv'),p=body.getAttribute('position')
      for(let i=0;i<st.count;i++)st.setXY(i,st.getX(i)*6,p.getY(i)/6)
      k.add(body,marl,x,g,z)
      for(const [a,y,w,q] of [[door,h*.6,1,1.7],[door+2.2,h*.68,.45,.6],[door-2.2,h*.68,.45,.6]])k.add(new T.BoxGeometry(w,q,.5),dark,x+Math.sin(a)*r*.75,g+y+q/2,z+Math.cos(a)*r*.75,a)
      pads.push({x,z,r:r+1});skyline.push({x,z,top:g+h,radius:r*.85,color:0xd4c19c})
      place(k.done(t.name),x,z,7000)
    }
  }
  if(far.id==='eivissa'){
    // Puig de Missa: one tall blind nave of lime, its round bastion to the
    // south, the domed chapel and the arcade on the side of the yard.
    const k=kit(),lime=plain(0xf3f0e7,.94),shade=plain(0xd9d5c9,.95),{x:cx,z:cz,turn,length:L,width:W,eaves:E,ridge:R}=puig
    const c=Math.cos(turn),s=Math.sin(turn),at=(u:number,v:number):P=>[cx+c*u+s*v,cz-s*u+c*v]
    const corners=([[-W/2,-L/2],[W/2,-L/2],[W/2,L/2],[-W/2,L/2]] as P[]).map(([u,v])=>at(u,v)),g=Math.max(...corners.map(([a,b])=>height(a,b)||0)),deep=low(corners)-3
    const put=(geometry:T.BufferGeometry,m:T.Material,u:number,y:number,v:number,spin=0)=>{const [x,z]=at(u,v);k.add(geometry,m,x,g+y,z,turn+spin)}
    const block=(m:T.Material,u:number,v:number,w:number,d:number,top:number,from=deep-g)=>put(new T.BoxGeometry(w,top-from,d),m,u,(top+from)/2,v)
    const gable=(w:number,d:number,rise:number)=>new T.ExtrudeGeometry(new T.Shape().moveTo(-w/2,0).lineTo(0,rise).lineTo(w/2,0).closePath(),{depth:d,bevelEnabled:false}).translate(0,0,-d/2)
    block(lime,0,0,W,L,E);put(gable(W,L,R-E),lime,0,E,0)
    put(gable(W+.5,L+.5,R-E+.1),shade,0,E+.12,0)
    for(const k of [-1,1])for(const v of [-7.6,-1,5.6])block(lime,k*(W/2+.55),v,1.1,1.5,E-1.6)
    // Bastion, bell gable over the door and its two openings.
    put(new T.CylinderGeometry(5.7,6.5,E+5,36),lime,.8,(E-5)/2,L/2+.3);put(new T.CylinderGeometry(6,6,.4,36),lime,.8,E-.2,L/2+.3)
    block(lime,0,-L/2+.6,4.2,.9,R+3.4,E);put(gable(4.2,.9,1.3),lime,0,R+3.4,-L/2+.6)
    for(const u of [-1,1])put(new T.BoxGeometry(.95,1.9,1),dark,u,R+2,-L/2+.6)
    put(new T.BoxGeometry(1.9,3,.2),dark,0,1.5,-L/2-.03);put(new T.BoxGeometry(1,1.3,.2),dark,0,8.4,-L/2-.03)
    // Chapel under a dome of red tile with its white lantern.
    block(lime,-W/2-4,2.5,8,9,6.2);put(new T.CylinderGeometry(3.3,3.4,1.5,8),lime,-W/2-4,6.9,2.5)
    put(new T.SphereGeometry(3.3,28,10,0,2*Math.PI,0,Math.PI/2).scale(1,.8,1),clay,-W/2-4,7.6,2.5)
    put(new T.CylinderGeometry(.62,.62,1.5,12),lime,-W/2-4,10.8,2.5);put(new T.ConeGeometry(.8,.6,12),clay,-W/2-4,11.8,2.5)
    // Arcade of the porch.
    const arcade=new T.Shape().moveTo(-7,0).lineTo(-7,4.4).lineTo(7,4.4).lineTo(7,0).lineTo(6.3,0)
    for(let i=3;i>=0;i--){const a=-5.1+i*3.4;arcade.lineTo(a+1.25,0).lineTo(a+1.25,1.9).absarc(a,1.9,1.25,0,Math.PI,false).lineTo(a-1.25,0)}
    arcade.lineTo(-7,0)
    for(const d of [-L/2-7,-L/2-3.6])put(new T.ExtrudeGeometry(arcade,{depth:.55,bevelEnabled:false}),lime,0,0,d)
    put(new T.BoxGeometry(14.4,.3,7.4),shade,0,4.5,-L/2-3.5)
    for(const u of [-7,7])block(lime,u,-L/2-3.5,.6,7,4.4)
    block(lime,0,-L/2-3.5,14.4,7.6,-.05)
    // Houses of the priest on the west edge, and the white wall of the yard.
    for(const [x,z,w,d,h] of [[10276.6,-7119,9,8,5.6],[10279,-7109,7,12,4.6],[10278,-7094,8.5,14,5.2],[10294,-7069,14,9,4.4]]){
      const y=height(x,z)||0
      k.add(new T.BoxGeometry(w,h+4,d),lime,x,y+h/2-2,z);k.add(gable(w+.5,d+.5,1.2),clay,x,y+h,z)
      for(const e of [-1,1])for(const v of [-.25,.25]){k.add(new T.BoxGeometry(.12,1.2,.85),dark,x+e*w/2,y+h*.55,z+v*d);k.add(new T.BoxGeometry(.85,1.2,.12),dark,x+v*w,y+h*.55,z+e*d/2)}
      pads.push({x,z,r:7})
    }
    const yard:P[]=[[10262,-7102],[10265,-7124],[10278,-7141],[10300,-7147],[10324,-7148]]
    for(let i=1;i<yard.length;i++){
      const [a,b]=yard[i-1],[e,f]=yard[i],l=Math.hypot(e-a,f-b),n=Math.ceil(l/5)
      for(let j=0;j<n;j++){
        const t=(j+.5)/n,x=a+(e-a)*t,z=b+(f-b)*t
        k.add(new T.BoxGeometry(l/n+.3,3.6,.4),lime,x,(height(x,z)||0)-.3,z,Math.atan2(b-f,e-a))
      }
    }
    pads.push({x:cx,z:cz,r:19})
    skyline.push({x:cx,z:cz,top:g+R,radius:8,color:0xf3f0e7})
    place(k.done('Església del Puig de Missa'),cx,cz,8000)
  }

  // Palms and parasols arrive when the boat comes near, in squares of 240 m.
  let asked=false
  const groves:{group:T.Object3D,x:number,z:number,reach:number}[]=[]
  const near=far.id==='creus'?[[-8800,2900],[-10200,-9600],[-13680,16150],[-12500,17700],[-7000,25700]]:far.id==='brava'?[]:far.id==='maresme'?[[3600,-1350],[-14050,7330]]:far.id==='barcelona'?[[-9200,7600],[-9640,8600],[-8300,6450],[-7700,5600],[-10300,7900]]:far.id==='garraf'?[[-5600,1550],[-6400,1850],[-12700,3850],[2000,-500]]:far.id==='daurada'?[[12500,-5300],[-3950,650],[-14250,2950]]:far.id==='dauradasur'?[[12700,-10700],[13600,-10500],[6700,-9600],[7600,-9700]]:far.id==='delta'?[[-9000,7000],[700,-14650],[-14200,14150]]:far.id==='bravasur'?[[-8300,6720],[-7850,6690],[-13100,9600],[-1360,4520],[-5560,6190]]:[[10600,-6800],[9290,-21130],[-15060,-2250],[-16060,700],[-16030,3350],[-15300,-1125],[-14745,-5370],[-12250,-5190],[-10355,-8030],[10990,-20875],[9575,-21566],[15770,-17310],[2630,-17825],[15895,-14820],[15090,-10610],[14830,-9780],[12720,-8120],[9500,-3660],[-8150,5770]]
  async function plant(){
    const r=await fetch(stamped(geodata+'paseos.json'))
    if(!r.ok)throw Error(String(r.status))
    const {palms,shades}=readPromenade(await r.json())
    const {trunk,crown}=palmGeometry(),{bark,leaf}=palmSkins(sky),o=new T.Object3D(),tone=new T.Color()
    function strew<V extends {x:number,z:number}>(list:readonly V[],parts:readonly (readonly [T.BufferGeometry,T.Material])[],reach:number,set:(v:V)=>number){
      const cells=new Map<string,V[]>()
      for(const v of list)if(height(v.x,v.z)>.35){const c=Math.floor(v.x/240)+','+Math.floor(v.z/240);cells.has(c)?cells.get(c)!.push(v):cells.set(c,[v])}
      for(const cell of cells.values()){
        const group=new T.Group()
        for(const [g,m] of parts){
          const mesh=new T.InstancedMesh(g,m,cell.length)
          cell.forEach((v,i)=>{const light=set(v);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,tone.setScalar(light))})
          mesh.computeBoundingSphere();mesh.castShadow=reach<1000;group.add(mesh)
        }
        group.visible=false;scene.add(group)
        groves.push({group,x:cell.reduce((s,v)=>s+v.x,0)/cell.length,z:cell.reduce((s,v)=>s+v.z,0)/cell.length,reach})
      }
    }
    strew(palms,[[trunk,bark],[crown,leaf]],1500,({x,z,h})=>{
      o.position.set(x,height(x,z)-.15,z);o.rotation.set(0,rnd(x,z)*6.28,0);o.scale.set(9.5,h*1.02,9.5)
      return .8+.35*rnd(z,x)
    })
    // Somebody on one bed in three, over its mattress.
    if(people)for(const {x,z,turn} of shades){
      const roll=dice(Math.round(x*7+z*13))
      for(const s of [-1,1])if(roll()<.34&&height(x,z)>.35){
        const u=s*.95,v=.35,c=Math.cos(turn),q=Math.sin(turn)
        people.add(person(roll()<.7?'boca-arriba':'boca-abajo',x+c*u+q*v,z-q*u+c*v,turn+(roll()-.5)*.1,roll,.38))
      }
    }
    const pole=plain(0x9c8a6c,.9),thatch=plain(0xa88f63,1),cloth=plain(0xf1eee4,.9),bed=plain(0xeeece4,.8)
    const beds=new T.BoxGeometry(.66,.1,1.9).translate(0,.33,0),pair=[-1,1].map(s=>beds.clone().translate(s*.95,0,.35))
    for(const woven of [true,false])strew(shades.filter(s=>s.thatch===woven),[
      [woven?new T.ConeGeometry(1.3,.75,9,1,true).translate(0,2.35,0):clothGeometry('sombrilla').scale(1.2,1.08,1.2),woven?thatch:cloth],
      [new T.CylinderGeometry(.04,.04,2.3,5).translate(0,1.15,0),pole],...pair.map(g=>[g,bed] as const)
    ],900,({x,z,turn})=>{o.position.set(x,height(x,z),z);o.rotation.set(0,turn,0);o.scale.setScalar(1);return .85+.2*rnd(x,z)})
  }
  return {pads,skyline,update(x:number,z:number,magnified:boolean){
    if(!asked&&near.some(([a,b])=>Math.hypot(a-x,b-z)<2600)){asked=true;void plant().catch(()=>console.warn('Paseos sin palmeras ni sombrillas'))}
    for(const s of sites)s.group.visible=Math.hypot(s.x-x,s.z-z)<s.reach*(magnified?2:1)
    for(const g of groves)g.group.visible=Math.hypot(g.x-x,g.z-z)<g.reach*(magnified?2.2:1)
  }}
}
