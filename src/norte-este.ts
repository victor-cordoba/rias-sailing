import * as T from 'three/webgpu'
import {materialColor,texture,uniform,uv,vec2,vec3} from 'three/tsl'
import {skyShare} from './daylight.ts'
import {masonry} from './quay-finish.ts'
import {stoneMap} from './granite.ts'
import {fleetGeometry} from './hull.ts'
import {grown,kit} from './formentera.ts'
import {limestone} from './far-fine.ts'
import {benirras,bernat,bernatRing,conillera,parasolSpots,tagomago} from './norte-este-site.ts'
import type {P} from './formentera-site.ts'
import type {Far} from './world.ts'
import type {Skyline} from './coast-light.ts'

// North and east of Ibiza: the lighthouse, house and landing of Tagomago, the
// round lighthouse of sa Conillera, and the cove of Benirràs with Es Cap
// Bernat, its taverns and the boat shelters. Shapes after photographs of each
// place; what these do not show, like the backs of the houses, is scenery.
type Height=(x:number,z:number)=>number
type Kit=ReturnType<typeof kit>
const noise=(a:number,b:number,c:number)=>{
  const h=(x:number,y:number,z:number)=>Math.abs(Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453)%1
  const i=Math.floor(a),j=Math.floor(b),k=Math.floor(c),s=(v:number)=>v*v*(3-2*v),u=s(a-i),v=s(b-j),w=s(c-k)
  const m=(p:number,q:number,t:number)=>p+(q-p)*t
  return 2*m(m(m(h(i,j,k),h(i+1,j,k),u),m(h(i,j+1,k),h(i+1,j+1,k),u),v),m(m(h(i,j,k+1),h(i+1,j,k+1),u),m(h(i,j+1,k+1),h(i+1,j+1,k+1),u),v),w)-1
}

/** Es Cap Bernat: rings of the outline, broken along upright joints. */
export function bernatGeometry(sides=120,rows=110){
  const {a,b,h,turn}=bernat,n=(sides+1)*(rows+1),pos=new Float32Array(3*n),cleft=new Float32Array(n),idx:number[]=[]
  for(let j=0;j<=rows;j++){
    const t=-.14+1.14*j/rows,{size,shift}=bernatRing(t)
    for(let i=0;i<=sides;i++){
      const f=2*Math.PI*(i%sides)/sides,c=Math.cos(f),s=Math.sin(f),y=t*h
      // A rounded box rather than an ellipse.
      const r=1/Math.pow(Math.abs(c)**3.2+Math.abs(s)**3.2,1/3.2)
      // Upright joints, ledges that lean, and the grain of the stone.
      const joint=1-Math.abs(noise(c*2.6+9,y*.11+c*.5,s*2.6)),crack=Math.max(0,joint-.86)/.14
      const ledge=noise(c*1.4,y*.42+c*.9,s*1.4+5),grain=noise(c*9,y*.7,s*9)+.5*noise(c*19,y*1.5,s*19+3)
      const push=(.085*noise(c*1.9,y*.11,s*1.9+2)+.045*ledge+.045*grain-.085*crack)*(t>.97?.5:1)
      const u=(c*r*size*(1+push/Math.max(.45,size))+shift)*a,v=(s*r*size*(1+push/Math.max(.45,size))*(t>.505?1.1:1)-shift*.8)*b
      const k=j*(sides+1)+i
      // The shoulder is not level: it climbs to the foot of the finger.
      const lift=t>.4&&t<.56?(u/a)*1.5+.5*noise(u*.5,3,v*.5):t>.95?.9*noise(u*.6,7,v*.6):0
      pos.set([bernat.x+u*Math.cos(turn)+v*Math.sin(turn),y+lift,bernat.z-u*Math.sin(turn)+v*Math.cos(turn)],3*k)
      cleft[k]=Math.min(1,crack*1.1-.35*Math.max(0,-push*6)+Math.max(0,-push*3.5))
      if(i<sides&&j<rows)idx.push(k,k+sides+1,k+1,k+1,k+sides+1,k+sides+2)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(2*n).fill(.5),2))
  g.setAttribute('cleft',new T.BufferAttribute(cleft,1))
  g.setIndex(idx);g.computeVertexNormals()
  // The seam shares its normal, or it would show as a scar.
  const q=g.getAttribute('normal') as T.BufferAttribute,p=new T.Vector3(),o=new T.Vector3()
  for(let j=0;j<=rows;j++){
    const k=j*(sides+1),e=k+sides
    p.fromBufferAttribute(q,k).add(o.fromBufferAttribute(q,e)).normalize()
    q.setXYZ(k,p.x,p.y,p.z);q.setXYZ(e,p.x,p.y,p.z)
  }
  return g
}

export function norteEste(scene:T.Scene,far:Far,height:Height,sky:T.Color){
  const pads:{x:number,z:number,r:number}[]=[],skyline:Skyline[]=[],sites:{group:T.Object3D,x:number,z:number,reach:number}[]=[]
  const place=(group:T.Object3D,x:number,z:number,reach:number)=>{group.visible=false;scene.add(group);sites.push({group,x,z,reach})}
  // Sunlit ground and sea warm the walls in the shade, as on the houses.
  const warm=vec3(.34,.25,.145).mul(vec3(uniform(sky)).dot(vec3(.3,.6,.1))).mul(skyShare)
  const plain=(color:number,roughness=.92,metalness=0)=>{
    const m=new T.MeshStandardNodeMaterial({color,roughness,metalness,side:T.DoubleSide})
    m.emissiveNode=materialColor.rgb.mul(warm)
    return m
  }
  const lime=plain(0xf3f0e8),worn=plain(0xdcd8cd,.95),grey=plain(0x8b8578,.95),dark=plain(0x252c2f,.5),metal=plain(0x6d7678,.5,.4),clay=plain(0xad5f43,.95),tin=plain(0xa4a9a6,.6,.2)
  const wood=plain(0x94816a,.95),old=plain(0x8a7c6b,1),pink=plain(0xb9857a,.95),pane=plain(0x3c525c,.15,.2),blue=plain(0x2f8fae,.7),water=plain(0x49b3c4,.08)
  const courses=masonry();courses.wrapT=T.RepeatWrapping
  const rubble=new T.MeshStandardNodeMaterial({roughness:.96,side:T.DoubleSide})
  const course=texture(courses,uv().mul(vec2(2.2,1.9))).r.mul(1.9).add(.25).mul(vec3(.60,.50,.37)).mul(texture(stoneMap()).r.mul(.4).add(.75))
  rubble.colorNode=course;rubble.emissiveNode=course.mul(warm)
  const glass=new T.MeshPhysicalMaterial({color:sky.clone().lerp(new T.Color(0xffffff),.6),roughness:.08,transparent:true,opacity:.34,side:T.DoubleSide})
  const lens=plain(0xfff2cc,.2)
  const low=(plan:readonly P[])=>Math.min(...plan.map(([x,z])=>height(x,z)||0)),high=(plan:readonly P[])=>Math.max(...plan.map(([x,z])=>height(x,z)||0))
  const ring=(k:Kit,x:number,y:number,z:number,r:number)=>{
    for(let i=0;i<20;i++){const a=i*Math.PI/10;k.add(new T.CylinderGeometry(.022,.022,1.05,5),metal,x+r*Math.cos(a),y+.52,z+r*Math.sin(a))}
    for(const h of [.35,.7,1.05])k.add(new T.TorusGeometry(r,.022,5,40).rotateX(Math.PI/2),metal,x,y+h,z)
  }
  const lantern=(k:Kit,x:number,y:number,z:number,r:number,h:number,cap:T.Material)=>{
    k.lathe([[r,0],[r,h]],glass,x,y,z)
    for(let i=0;i<10;i++){const a=i*Math.PI/5;k.add(new T.CylinderGeometry(.035,.035,h,5),metal,x+r*Math.cos(a),y+h/2,z+r*Math.sin(a))}
    k.lathe([[0,.1],[r*.45,.15],[r*.52,h*.5],[r*.42,h-.1],[0,h-.05]],lens,x,y,z,20)
    k.lathe([[r*1.2,h],[r*1.18,h+.14],[r*.95,h+.2+r*.3],[r*.55,h+.2+r*.62],[r*.17,h+.2+r*.78],[r*.19,h+.42+r*.78],[0,h+.6+r*.78]],cap,x,y,z)
    k.add(new T.CylinderGeometry(.02,.03,1.7,5),metal,x,y+h+1.3+r*.78,z)
  }
  /** Hipped roof of tile over a plan of four corners. */
  const hipped=(k:Kit,plan:readonly P[],y:number,rise:number)=>{
    const p=grown(plan,.4),d=(i:number,j:number)=>Math.hypot(p[i][0]-p[j][0],p[i][1]-p[j][1]),o=d(0,1)>=d(1,2)?0:1
    const q=[0,1,2,3].map(i=>p[(i+o)%4]),l=d(o,(o+1)%4),w=d((o+1)%4,(o+2)%4),cx=q.reduce((s,v)=>s+v[0],0)/4,cz=q.reduce((s,v)=>s+v[1],0)/4
    const ux=(q[1][0]-q[0][0])/l,uz=(q[1][1]-q[0][1])/l,s=Math.max(.3,(l-w)/2),A=[cx-ux*s,cz-uz*s],B=[cx+ux*s,cz+uz*s]
    const v=[...q.map(([x,z])=>[x,y,z]),[A[0],y+rise,A[1]],[B[0],y+rise,B[1]]],g=new T.BufferGeometry()
    const f=[[0,1,5],[0,5,4],[2,3,4],[2,4,5],[1,2,5],[3,0,4]].map(t=>{
      const e=v[t[1]].map((n,i)=>n-v[t[0]][i]),h=v[t[2]].map((n,i)=>n-v[t[0]][i])
      return e[2]*h[0]-e[0]*h[2]>0?t:[t[0],t[2],t[1]]
    })
    g.setAttribute('position',new T.Float32BufferAttribute(f.flatMap(t=>t.flatMap(i=>v[i])),3))
    g.setAttribute('uv',new T.Float32BufferAttribute(f.flatMap(t=>t.flatMap(i=>[v[i][0]/2,v[i][2]/2])),2))
    g.computeVertexNormals()
    k.add(g,clay)
    k.prism(p,y-.18,y+.02,grey)
  }
  /** Openings along every wall of a plan, a frame and a pane each. */
  const openings=(k:Kit,plan:readonly P[],y:number,every:number,w:number,h:number,frame:T.Material|undefined,leaf:T.Material,least=3.4,which=(_:number)=>true)=>{
    const turn=plan.reduce((s,[x,z],i)=>{const [a,b]=plan[(i+1)%plan.length];return s+x*b-a*z},0)>0?1:-1
    plan.forEach((a,i)=>{
      const b=plan[(i+1)%plan.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.floor(l/every+.35)
      if(l<least||!which(i))return
      const nx=turn*(b[1]-a[1])/l,nz=-turn*(b[0]-a[0])/l,yaw=Math.atan2(nx,nz)
      for(let j=0;j<Math.max(1,n);j++){
        const t=(j+.5)/Math.max(1,n),x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t
        if(frame)k.add(new T.BoxGeometry(w+.45,h+.45,.12),frame,x+nx*.02,y,z+nz*.02,yaw)
        k.add(new T.BoxGeometry(w,h,.14),leaf,x+nx*.04,y,z+nz*.04,yaw)
      }
    })
  }
  const wall=(k:Kit,line:readonly P[],h:number,m:T.Material)=>{
    for(let i=1;i<line.length;i++){
      const [a,b]=line[i-1],[c,d]=line[i],l=Math.hypot(c-a,d-b),n=Math.max(1,Math.ceil(l/4))
      for(let j=0;j<n;j++){
        const t=(j+.5)/n,x=a+(c-a)*t,z=b+(d-b)*t,g=new T.BoxGeometry(l/n+.1,h+1.6,.5),uv=g.getAttribute('uv')
        for(let q=0;q<uv.count;q++)uv.setXY(q,uv.getX(q)*.7,uv.getY(q)*.5)
        k.add(g,m,x,(height(x,z)||0)+h/2-.8,z,Math.atan2(b-d,c-a))
      }
    }
  }
  const eight=(rows:P[])=>{const g=new T.LatheGeometry(rows.map(([r,y])=>new T.Vector2(r,y)),8).toNonIndexed();g.computeVertexNormals();return g}
  const shine=(name:string,y:number)=>{const b=far.beacons.find(b=>b.name===name);if(b)b.y=y}

  {
    // Tagomago: an eight-sided tower, raised in the sixties over the first
    // one with its dark corner stones, between two houses of one floor.
    const k=kit(),{x,z}=tagomago,all=[...tagomago.houses.flat(),[x,z] as P],g=high(all),deep=low(all)-2
    for(const plan of tagomago.houses){
      k.prism(plan,deep,g+5.6,worn);k.prism(grown(plan,.12),deep,g+.7,grey);k.prism(grown(plan,.14),g+4.5,g+4.8,grey)
      for(const [a,b] of plan)k.add(new T.BoxGeometry(.75,5.6,.75),grey,a,g+2.8,b)
      openings(k,plan,g+2.4,4.2,1.05,1.9,grey,dark)
      hipped(k,plan,g+5.7,2.5)
    }
    k.prism(tagomago.link,deep,g+4.2,worn);k.prism(grown(tagomago.link,.1),g+4.1,g+4.35,grey)
    k.prism([[20684.5,-12535.5],[20705,-12535],[20704.6,-12501.5],[20684,-12502]],deep,g+.12,grey,4)
    const turned=(g:T.BufferGeometry)=>g.rotateY(Math.PI/8)
    k.add(turned(eight([[3.1,-2],[3.1,1.2],[2.9,1.35],[2.15,11.2]])),lime,x,g,z)
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4+Math.PI/8
      for(let y=1.6,j=0;y<11;y+=.62,j++){const r=2.9+(2.15-2.9)*(y-1.35)/9.85;k.add(new T.BoxGeometry(j%2?.5:.85,.6,.34),grey,x+Math.sin(a)*(r-.06),g+y,z+Math.cos(a)*(r-.06),a)}
    }
    k.add(turned(eight([[2.15,11.1],[2.5,11.3],[2.5,11.75],[2.1,11.9]])),grey,x,g,z)
    k.add(turned(eight([[2.1,11.8],[2.05,16.1],[2.75,16.5],[2.75,16.8],[0,16.8]])),lime,x,g,z)
    ring(k,x,g+16.8,z,2.6)
    k.add(turned(eight([[1.75,16.8],[1.75,19.3],[2.6,19.7],[2.6,20],[0,20]])),lime,x,g,z)
    ring(k,x,g+20,z,2.45)
    k.lathe([[1.5,20],[1.5,20.7],[0,20.7]],lime,x,g,z)
    lantern(k,x,g+20.7,z,1.4,2.3,tin)
    for(const [y,a] of [[13.8,0],[13.8,Math.PI],[18.2,Math.PI/2],[6,Math.PI],[3,Math.PI]])k.add(new T.BoxGeometry(.55,.95,.5),dark,x+Math.sin(a)*(y>16?1.6:y>11?1.85:2.3),g+y,z+Math.cos(a)*(y>16?1.6:y>11?1.85:2.3),a)
    for(const line of tagomago.walls)wall(k,line,1.1,rubble)
    shine('Tagomago',g+21.9)
    pads.push({x,z,r:22})
    skyline.push({x,z,top:g+23,radius:2.2,color:0xf3f0e8},{x:20694,z:-12519,top:g+7,radius:9,color:0xd8cbbb})
    place(k.done('Faro de Tagomago'),x,z,11000)
  }
  {
    // Can Domingo: white flat volumes, long panes and the pool to the south.
    const k=kit(),{villa,upper,terrace,pool}=tagomago,g=(low(villa)+high(villa))/2,deep=Math.min(low(villa),low(terrace))-1.5
    k.prism(villa,deep,g+3.5,lime);k.prism(upper,g+3.4,g+6.4,lime)
    k.prism(grown(villa,.25),g+3.35,g+3.65,lime);k.prism(grown(upper,.55),g+6.3,g+6.6,lime)
    k.prism(terrace,deep,g+.1,lime);k.prism(pool,deep,g+.16,water)
    openings(k,villa,g+1.5,4.6,3.2,2.3,undefined,pane,4.5)
    openings(k,upper,g+4.9,5,3.7,2,undefined,pane,5)
    // Porch of slender posts over the terrace.
    k.prism([[20183,-13027],[20196,-13027],[20196,-13021],[20183,-13021]],g+3,g+3.2,lime)
    for(const x of [20183.3,20187.5,20191.7,20195.7])k.add(new T.BoxGeometry(.22,3,.22),lime,x,g+1.5,-13021.3)
    pads.push({x:20186,z:-13036,r:27},{x:20170,z:-13040,r:12},{x:20206,z:-13036,r:14})
    skyline.push({x:20186,z:-13037,top:g+6,radius:14,color:0xf3f0e8})
    place(k.done('Tagomago · Can Domingo'),20186,-13030,6500)
    const h=kit()
    for(const [x,z,l,w,turn] of tagomago.huts){
      const y=height(x,z)||0
      h.add(new T.BoxGeometry(l,4.6,w),z>-12600?rubble:worn,x,y+.5,z,turn)
      if(z< -12600){h.add(new T.BoxGeometry(l+.4,.18,w+.4),grey,x,y+2.85,z,turn);h.add(new T.BoxGeometry(1,1.9,w+.1),old,x,y+1,z,turn)}
      pads.push({x,z,r:6})
    }
    place(h.done('Tagomago · casetas del embarcadero'),20010,-12960,3200)
  }
  {
    // Sa Conillera: a round house of one floor with the tower in its middle,
    // and the two wings of 1908 under hipped roofs.
    const k=kit(),{x,z,r}=conillera,all=[...conillera.houses.flat(),[x,z] as P],g=height(x,z)||0,deep=low(all)-2
    k.lathe([[r+.25,deep-g],[r+.25,.6],[r,.7],[r,4.9],[r+.35,5.1],[r+.35,5.4],[r+.05,5.5],[r+.05,6.1],[r-.35,6.1],[r-.35,5.3],[0,5.5]],lime,x,g,z,64)
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8+.2,s=Math.sin(a),c=Math.cos(a)
      k.add(new T.BoxGeometry(.7,4.3,.3),lime,x+s*r,g+2.75,z+c*r,a)
      const b=a+Math.PI/16,door=i%4===1
      k.add(new T.BoxGeometry(1.5,door?3:2.3,.2),worn,x+Math.sin(b)*r,g+(door?1.5:2.5),z+Math.cos(b)*r,b)
      k.add(new T.BoxGeometry(1.05,door?2.6:1.8,.3),dark,x+Math.sin(b)*r,g+(door?1.3:2.5),z+Math.cos(b)*r,b)
    }
    for(const plan of conillera.houses){
      k.prism(plan,deep,g+4,lime);openings(k,plan,g+1.9,4,.95,1.6,worn,dark);hipped(k,plan,g+4.15,2)
    }
    k.lathe([[3.05,5.4],[2.95,6.2],[2.75,12],[3.3,12.35],[3.35,12.7],[0,12.7]],lime,x,g,z,48)
    ring(k,x,g+12.7,z,3.2)
    k.lathe([[2.3,12.7],[2.25,14.3],[2.7,14.5],[2.7,14.8],[0,14.8]],lime,x,g,z,40)
    ring(k,x,g+14.8,z,2.6)
    k.lathe([[1.65,14.8],[1.65,15.4],[0,15.4]],lime,x,g,z,32)
    lantern(k,x,g+15.4,z,1.55,2.1,lime)
    for(const [y,a] of [[9.6,.4],[9.6,.4+Math.PI]])k.add(new T.BoxGeometry(.7,1.15,.5),dark,x+Math.sin(a)*2.72,g+y,z+Math.cos(a)*2.72,a)
    for(const line of conillera.walls)wall(k,line,1.3,worn)
    shine('Sa Conillera',g+16.4)
    pads.push({x,z,r:20})
    skyline.push({x,z,top:g+17.5,radius:2.9,color:0xf3f0e8},{x,z,top:g+6,radius:9,color:0xf3f0e8})
    place(k.done('Faro de sa Conillera'),x,z,11000)
  }
  {
    // The rock takes the finish of the cliffs, over a photograph of one tone.
    const tone=new T.DataTexture(new Uint8Array([176,162,140,255]),1,1)
    tone.colorSpace=T.SRGBColorSpace;tone.needsUpdate=true
    const mesh=new T.Mesh(bernatGeometry(),limestone(tone,{name:'bernat',islet:true,bare:true,pale:[.50,.455,.39],warm:[.44,.36,.275]},sky))
    mesh.name='Es Cap Bernat';mesh.castShadow=mesh.receiveShadow=true
    skyline.push({x:bernat.x,z:bernat.z,top:13,radius:9,color:0xa99a84},{x:bernat.x+2,z:bernat.z-2,top:27,radius:4,color:0xa99a84})
    place(mesh,bernat.x,bernat.z,9000)
  }
  {
    const k=kit()
    for(const {p,h} of benirras.taverns){
      const g=high(p),deep=low(p)-1.5
      k.prism(p,deep,g+h,lime);k.prism(grown(p,.2),g+h-.1,g+h+.25,lime)
      openings(k,p,g+1.55,3.6,2.3,2.1,undefined,pane,4)
      const c=p.reduce((s,v)=>[s[0]+v[0]/p.length,s[1]+v[1]/p.length],[0,0])
      pads.push({x:c[0],z:c[1],r:17})
    }
    // Pergolas of reed on the side of the sand.
    const porch=(x:number,z:number,w:number,d:number,turn:number,m:T.Material)=>{
      const c=Math.cos(turn),s=Math.sin(turn),at=(u:number,v:number):P=>[x+c*u+s*v,z-s*u+c*v],y=Math.max(...[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([u,v])=>{const [a,b]=at(u,v);return height(a,b)||0}))
      for(let u=-w/2+.15;u<=w/2;u+=(w-.3)/Math.max(2,Math.round(w/3.4)))for(const v of [-d/2+.15,d/2-.15]){const [a,b]=at(u,v);k.add(new T.CylinderGeometry(.09,.1,4,7),wood,a,y+.9,b)}
      for(let i=0;i<Math.round(w/.42);i++){const [a,b]=at(-w/2+(i+.5)*.42,0);k.add(new T.BoxGeometry(.30,.07,d+.5),m,a,y+2.9+.05*noise(i,1,x),b,turn)}
      return y
    }
    porch(3788.5,-18943.8,22,5,.564,wood);porch(3829.8,-18865.2,13,6,1.47,worn)
    // Shelters: crooked posts, roof of weathered poles, slip of round timbers
    // and the boat half out of it.
    const hull=fleetGeometry().clone(),paints=[plain(0xf1efe8,.5),plain(0x2f6d8f,.5),plain(0xe8e4d8,.5),plain(0xc4502e,.5)]
    hull.setAttribute('uv',new T.BufferAttribute(new Float32Array(2*hull.getAttribute('position').count),2))
    benirras.sheds.forEach(([x,z,turn,w,d],n)=>{
      const c=Math.cos(turn),s=Math.sin(turn),at=(u:number,v:number):P=>[x+c*u+s*v,z-s*u+c*v],y=Math.max(1.3,height(...at(0,-d/2))||0,height(x,z)||0),h=2.5+.3*noise(n,2,5)
      for(const u of [-w/2+.15,0,w/2-.15])for(const v of [-.2,-d*.5,-d+.2]){const [a,b]=at(u,v);k.add(new T.CylinderGeometry(.08,.1,h+3,6),old,a,y+h/2-1.5,b,n)}
      for(let i=0;i<Math.round(w/.2);i++){
        const [a,b]=at(-w/2+(i+.5)*.2,-d/2),g=new T.CylinderGeometry(.065,.075,d+.9+.5*noise(i,n,2),5).rotateX(Math.PI/2+.07)
        k.add(g,i%3?wood:old,a,y+h+.06*noise(i,n,9),b,turn+.03*noise(i,n,4))
      }
      for(const v of [-.2,-d+.2]){const [a,b]=at(0,v);k.add(new T.CylinderGeometry(.09,.09,w+.5,6).rotateZ(Math.PI/2),old,a,y+h-.16,b,turn)}
      // Back and one side closed with boards or dry stone.
      const back=at(0,-d+.1),side=at((n%2?1:-1)*(w/2-.05),-d/2)
      const boards=(u0:number,v0:number,long:number,along:number)=>{
        for(let i=0;i<Math.round(long/.24);i++){
          const t=(i+.5)*.24-long/2,[a,b]=along?at(u0,v0+t):at(u0+t,v0),tall=h+1.3+.35*noise(i,n,along+3)
          k.add(new T.BoxGeometry(along?.05:.21,tall,along?.21:.05),[wood,old,grey][Math.floor(2.99*Math.abs(noise(i*1.7+.3,n+.4,7)))],a,y+h-tall/2-.12,b,turn)
        }
      }
      if(n%3)boards(0,-d+.1,w,0);else k.add(new T.BoxGeometry(w,h+1.5,.3),rubble,back[0],y+h/2-.75,back[1],turn)
      if(n%3===1)boards((n%2?1:-1)*(w/2-.05),-d/2,d,1);else k.add(new T.BoxGeometry(.3,h*.7+1.3,d),rubble,side[0],y+h*.35-.8,side[1],turn)
      // A footing of dry stone levels the floor over the rock.
      const floor=at(0,-d/2-.2);k.add(new T.BoxGeometry(w+.5,3,d-.2),rubble,floor[0],y-1.45,floor[1],turn)
      // Slip down to the water.
      const foot=at(0,4.2),fall=Math.atan2(y+.05,5.6)
      for(const u of [-.55,.55]){const [a,b]=at(u,2);k.add(new T.CylinderGeometry(.08,.08,8.6,6).rotateX(Math.PI/2+fall),old,a,y*.55,b,turn)}
      for(let i=0;i<8;i++){const t=(i+.5)/8,[a,b]=at(0,-1.8+t*7.6);k.add(new T.CylinderGeometry(.05,.05,1.7,5).rotateZ(Math.PI/2),wood,a,y*.55-Math.tan(fall)*(-1.8+t*7.6-2)+.08,b,turn)}
      if(n%4!==2){const [a,b]=at(0,-1.1);k.add(hull.clone().scale(1.95,.95,4.7).rotateX(-.06),paints[n%4],a,y+.42,b,turn+Math.PI)}
      pads.push({x:foot[0],z:foot[1],r:5},{x,z,r:6})
    })
    for(const [x,z,w,d,turn,kind] of benirras.huts){
      const y=Math.max(height(x,z)||0,1.2),m=kind===0?pink:kind===1?rubble:lime
      k.add(new T.BoxGeometry(w,5,d),m,x,y+.5,z,turn);k.add(new T.BoxGeometry(w+.4,.2,d+.4),kind?wood:worn,x,y+3.05,z,turn)
      for(const u of [-.28,.05,.3]){
        // Their front looks at the sand, to the north-west.
        const a=turn-Math.PI/2,p=w/2+.05,cx=x+Math.sin(a)*p+Math.cos(a)*u*d,cz=z+Math.cos(a)*p-Math.sin(a)*u*d
        k.add(new T.BoxGeometry(u===.05?1:.8,u===.05?2.1:1,.12),u===.05?old:blue,cx,y+(u===.05?1.05:1.6),cz,a)
      }
      if(kind)porch(x-Math.cos(turn)*(w/2+1.7),z+Math.sin(turn)*(w/2+1.7),d,3.2,turn+Math.PI/2,wood)
      pads.push({x,z,r:8})
    }
    {
      const {x,z}=benirras.guard,y=height(x,z)||0
      for(const u of [-1,1])for(const v of [-1,1])k.add(new T.BoxGeometry(.18,5.6,.18),wood,x+u,y+2.6,z+v)
      k.add(new T.BoxGeometry(2.9,.16,2.9),wood,x,y+2.5,z)
      for(const [a,b,w,d] of [[0,-1.1,2.2,.08],[0,1.1,2.2,.08],[1.1,0,.08,2.2]])k.add(new T.BoxGeometry(w,1.05,d),wood,x+a,y+3.1,z+b)
      k.add(new T.ConeGeometry(2.2,.75,4).rotateY(Math.PI/4),old,x,y+5.7,z)
      for(let i=0;i<8;i++)k.add(new T.BoxGeometry(.12,.06,1),wood,x+1.3+i*.17,y+2.3-i*.3,z)
      k.add(new T.CylinderGeometry(.03,.03,2.4,5),metal,x-1,y+6.6,z+1);k.add(new T.BoxGeometry(.03,.55,.85),plain(0x2f9f6a,.8),x-1,y+7.5,z+1.45)
    }
    place(k.done('Cala Benirràs · restaurantes y varaderos'),benirras.x,benirras.z,4500)
  }
  {
    // Cream parasols in loose rows, a pair of beds under each.
    const spots=parasolSpots().map(s=>({...s,y:height(s.x,s.z)||0})).filter(s=>s.y>.5&&s.y<5),group=new T.Group(),o=new T.Object3D(),tone=new T.Color()
    const cloth=plain(0xefe8d6,.9),beds=new T.BoxGeometry(.66,.1,1.9)
    const parts=[[new T.ConeGeometry(1.35,.5,8,1,true).translate(0,2.3,0),cloth],[new T.CylinderGeometry(.035,.035,2.4,5).translate(0,1.2,0),wood],
      [beds.clone().translate(-.95,.33,.35),cloth],[beds.clone().translate(.95,.33,.35),cloth]] as const
    for(const [g,m] of parts){
      const mesh=new T.InstancedMesh(g,m,Math.max(1,spots.length))
      spots.forEach((s,i)=>{o.position.set(s.x,s.y,s.z);o.rotation.set(0,s.turn,0);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,tone.setScalar(.86+.16*s.h))})
      mesh.count=spots.length;mesh.castShadow=true;mesh.computeBoundingSphere();group.add(mesh)
    }
    group.name='Cala Benirràs · sombrillas'
    place(group,benirras.x,benirras.z,1300)
  }
  return {pads,skyline,update(x:number,z:number,magnified:boolean){
    for(const s of sites)s.group.visible=Math.hypot(s.x-x,s.z-z)<s.reach*(magnified?2:1)
  }}
}
