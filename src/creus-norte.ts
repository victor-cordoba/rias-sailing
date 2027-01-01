import * as T from 'three/webgpu'
import {attribute,mix,smoothstep,texture,vec3} from 'three/tsl'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {barracks,beasts,church,hall,keepers,quays,seawall,tower} from './creus-site.ts'
import {graniteColour} from './martino-land.ts'
import {masonry} from './quay-finish.ts'
import {stamped} from './assets.ts'
import {geodata} from './world.ts'
import type {Skyline} from './coast-light.ts'

// The lighthouse of Cap de Creus with the old barracks beside it, the animal
// rocks of Tudela, and the church and quays of Port de la Selva. Compared
// with photographs; what they do not show is scenery.
type Height=(x:number,z:number)=>number
type Plan=readonly (readonly [number,number])[]
const names=['white','pink','brown','iron','dark','ochre','cream','slate','clay','stone','lens','glass','granite'] as const
type Skin=typeof names[number]

export function readBeasts(data:ArrayBuffer){
  const v=new DataView(data),out:{position:Float32Array,skin:Float32Array,index:Uint16Array}[]=[]
  if(v.getUint32(0)!==0x414e4931)throw Error('Rocas ANI1')
  for(let o=4;o<v.byteLength;){
    const n=v.getUint16(o,true),m=v.getUint16(o+2,true)
    o+=4
    const position=Float32Array.from({length:3*n},(_,i)=>v.getInt16(o+2*i,true)/100)
    o+=6*n
    const skin=Float32Array.from({length:2*n},(_,i)=>v.getUint8(o+i)/255)
    o+=2*n
    const index=Uint16Array.from({length:3*m},(_,i)=>v.getUint16(o+2*i,true))
    o+=6*m
    out.push({position,skin,index})
  }
  return out
}

export function creusNorte(scene:T.Scene,height:Height,sky:T.Color){
  const ashlar=new T.MeshStandardNodeMaterial({roughness:.95})
  // The red of the tile is how light each stone is.
  ashlar.colorNode=vec3(.47,.42,.34).mul(texture(masonry()).r.mul(1.3).add(.45))
  const plain=(color:number,roughness=.92,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide})
  const skins:Record<Skin,T.Material>={
    white:plain(0xefece3),pink:plain(0xc79a82),brown:plain(0x7a6652),iron:plain(0x1f2426,.55,.4),dark:plain(0x23282a,.5),
    ochre:plain(0xd2a04f),cream:plain(0xe6d6b4),slate:plain(0x8a7560,1),clay:plain(0xa5644a,.95),stone:plain(0xb7ab97,.95),
    lens:new T.MeshStandardMaterial({color:0xcfe3da,roughness:.15,metalness:.2}),
    glass:new T.MeshPhysicalMaterial({color:sky.clone().lerp(new T.Color(0xffffff),.6),roughness:.06,transparent:true,opacity:.26,side:T.DoubleSide,depthWrite:false}),
    granite:ashlar
  }
  const sites:{group:T.Group,x:number,z:number,reach:number}[]=[]
  function site(name:string,x:number,z:number,reach:number){
    const group=new T.Group(),parts=new Map<Skin,T.BufferGeometry[]>()
    group.name=name
    group.visible=false
    scene.add(group)
    sites.push({group,x,z,reach})
    const add=(g:T.BufferGeometry,skin:Skin,x=0,y=0,z=0,turn=0)=>{
      if(turn)g.rotateY(turn)
      const flat=(g.index?g.toNonIndexed():g).translate(x,y,z)
      parts.has(skin)?parts.get(skin)!.push(flat):parts.set(skin,[flat])
    }
    return {add,done(){
      for(const [skin,list] of parts){
        const mesh=new T.Mesh(mergeGeometries(list),skins[skin])
        mesh.castShadow=skin!=='glass'
        mesh.receiveShadow=true
        group.add(mesh)
      }
    }}
  }
  type Add=ReturnType<typeof site>['add']
  const box=(add:Add,skin:Skin,w:number,h:number,d:number,x:number,y:number,z:number,turn=0)=>add(new T.BoxGeometry(w,h,d),skin,x,y,z,turn)
  const turned=(points:[number,number][],sides=40)=>new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),sides)
  /** Upright solid on a closed plan. */
  function prism(plan:Plan,low:number,top:number){
    const s=new T.Shape(plan.map(([x,z])=>new T.Vector2(x,-z)))
    return new T.ExtrudeGeometry(s,{depth:top-low,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,low,0)
  }
  /** Wall of a given thickness along a line. */
  function wall(add:Add,skin:Skin,line:Plan,low:number,top:number,thick:number){
    for(let i=1;i<line.length;i++){
      const [a,b]=line[i-1],[c,d]=line[i],l=Math.hypot(c-a,d-b)
      const g=new T.BoxGeometry(l+thick*.6,top-low,thick),uv=g.getAttribute('uv')
      for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*l/12,uv.getY(k)*(top-low)/6)
      add(g,skin,(a+c)/2,(low+top)/2,(b+d)/2,Math.atan2(b-d,c-a))
    }
  }
  const strut=(add:Add,skin:Skin,a:T.Vector3,b:T.Vector3,r:number)=>{
    const d=b.clone().sub(a),g=new T.CylinderGeometry(r,r,d.length(),6)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()))
    add(g,skin,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2)
  }

  // ---------------------------------------------------------- Lighthouse
  {
    const {add,done}=site('Faro de Cap de Creus',tower.x,tower.z,9000),{x,z,roof}=tower
    for(const k of keepers){
      const low=Math.min(...k.plan.map(([a,b])=>height(a,b)||0))-1.5
      add(prism(k.plan,low,k.top),'white')
      add(prism(k.plan.map(([a,b])=>[a+(2536-a)*.03,b+(-3770-b)*.03]),k.top-.05,k.top+.06),'pink')
      wall(add,'white',[...k.plan,k.plan[0]],k.top-.3,k.top+k.edge,.28)
    }
    // Low hipped roof under the tower, its vaulted skylight and the vents.
    const hip=new T.ConeGeometry(8.4,1.1,4).rotateY(Math.PI/4).scale(1.45,1,.95)
    add(hip,'pink',2538.5,roof+.5,-3773.5)
    add(new T.CylinderGeometry(1.1,1.1,4.4,18,1,false,0,Math.PI).rotateX(Math.PI/2).rotateZ(Math.PI/2),'cream',2536.9,roof+.6,-3774.6,Math.PI/2)
    add(turned([[0,roof-5],[.85,roof-5],[.85,roof+2.6],[.7,roof+2.7],[0,roof+2.7]],14),'slate',2521,0,-3766.5)
    add(turned([[0,roof-5],[.3,roof-5],[.3,roof+.9],[0,roof+.9]],12),'stone',2519.5,0,-3774)
    // Windows of the long wall over the rocks, and the doors of the yard.
    for(const t of [-3778,-3773,-3767.5])box(add,'dark',.12,1.1,1.5,2528.35+(t+3781)*.06,roof-1.7,t)
    for(const t of [-3776.5,-3771.5,-3766.5]){box(add,'dark',.12,1.9,1.05,2549.84,roof-2.5,t);box(add,'cream',.08,2.1,1.3,2549.83,roof-2.45,t)}
    // Square base with its cornice, drum, two railed galleries and lantern.
    const a=roof+1.75,b=a+3.05,c=b+.95
    box(add,'white',4.3,a-roof+2,4.3,x,(a+roof-2)/2,z)
    add(new T.CylinderGeometry(3.42,3.06,.34,4).rotateY(Math.PI/4),'brown',x,a+.02,z)
    box(add,'brown',4.9,.14,4.9,x,a+.24,z)
    add(turned([[1.75,a],[1.72,b-.7],[1.78,b-.55],[2.1,b-.2],[2.34,b-.02],[2.34,b+.14],[0,b+.14]]),'white',x,0,z)
    add(turned([[1.5,b+.1],[1.5,c-.1],[1.6,c],[0,c]]),'cream',x,0,z)
    const rail=(r:number,y:number,n:number,square:boolean)=>{
      const at=(i:number)=>{
        const t=i/n*4,k=Math.floor(t)%4,u=(t%1)*2-1
        return square?[[u,-1],[1,u],[-u,1],[-1,-u]][k].map(v=>v*r):[r*Math.cos(t*Math.PI/2),r*Math.sin(t*Math.PI/2)]
      }
      for(let i=0;i<n;i++){
        const [px,pz]=at(i),[qx,qz]=at(i+1)
        strut(add,'iron',new T.Vector3(x+px,y,z+pz),new T.Vector3(x+px,y+1.05,z+pz),.018)
        for(const h of [.08,1.05])strut(add,'iron',new T.Vector3(x+px,y+h,z+pz),new T.Vector3(x+qx,y+h,z+qz),.028)
      }
    }
    rail(2.38,a+.3,56,true)
    rail(2.26,b+.14,48,false)
    // Cylindrical lantern of crossed bars under a ribbed glass dome.
    const R=1.42,h=1.75,top=c+h
    add(turned([[R+.08,c-.02],[R+.1,c+.2],[R,c+.24]]),'iron',x,0,z)
    add(turned([[R-.02,c+.2],[R-.02,top]]),'glass',x,0,z)
    add(turned([[R+.13,top-.07],[R+.17,top+.02],[R+.13,top+.11],[R-.05,top+.1],[R-.05,top-.07]]),'iron',x,0,z)
    const ring=(t:number,y:number,r=R)=>new T.Vector3(x+r*Math.cos(t),y,z+r*Math.sin(t)),n=8
    for(let i=0;i<n;i++){
      const t=i*2*Math.PI/n,u=t+2*Math.PI/n,m=(t+u)/2
      strut(add,'iron',ring(t,c+.2),ring(m,top),.035);strut(add,'iron',ring(u,c+.2),ring(m,top),.035)
      for(let k=0;k<5;k++){
        const p=k*.27,q=p+.27,f=(w:number)=>ring(t,top+.05+Math.sin(w)*1.25,R*Math.cos(w))
        strut(add,'iron',f(p),f(q),.032)
      }
    }
    add(turned(Array.from({length:9},(_,i)=>[Math.max(.2,R*.97*Math.cos(i*.17)),top+.05+Math.sin(i*.17)*1.22] as [number,number])),'glass',x,0,z)
    add(turned([[.36,top+1.18],[.4,top+1.3],[.3,top+1.42],[.34,top+1.5],[.36,top+1.75],[.25,top+1.95],[.06,top+2.05],[.04,top+2.2],[0,top+2.2]],20),'iron',x,0,z)
    strut(add,'iron',new T.Vector3(x,top+2.1,z),new T.Vector3(x,top+3.6,z),.03)
    for(const t of [0,Math.PI/2])strut(add,'iron',new T.Vector3(x-.45*Math.cos(t),top+2.75,z-.45*Math.sin(t)),new T.Vector3(x+.45*Math.cos(t),top+2.75,z+.45*Math.sin(t)),.022)
    box(add,'iron',.34,.22,.03,x+.3,top+3.3,z)
    add(turned([[0,c+.1],[.55,c+.2],[.62,c+.6],[.5,c+1.15],[.3,c+1.5],[0,c+1.6]],20),'lens',x,0,z)
    // Mast of the weather station.
    strut(add,'iron',new T.Vector3(2533,roof,-3788),new T.Vector3(2533,roof+4.2,-3788),.05)
    for(const k of [3.1,3.7])strut(add,'iron',new T.Vector3(2532.4,roof+k,-3788),new T.Vector3(2533.6,roof+k,-3788),.03)
    done()
  }
  // ------------------------------------------------ Barracks, now an inn
  {
    const {x,z,w,d,top}=barracks,{add,done}=site('Cuartel de Cap de Creus',x,z,9000)
    const low=Math.min(height(x-w/2,z-d/2),height(x+w/2,z-d/2),height(x-w/2,z+d/2),height(x+w/2,z+d/2))-1.5,floor=top-7
    box(add,'ochre',w,top-low,d,x,(top+low)/2,z)
    box(add,'cream',w+.3,.28,d+.3,x,top-.7,z)
    box(add,'cream',w+.2,.2,d+.2,x,floor+3.3,z)
    wall(add,'ochre',[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2],[x-w/2,z-d/2]],top-.2,top+.55,.35)
    for(const i of [-1,1])for(const j of [-1,0,1]){box(add,'ochre',.8,1.5,.8,x+i*w/2,top+.45,z+j*d/2);box(add,'cream',1,.16,1,x+i*w/2,top+1.25,z+j*d/2)}
    for(const s of [-1,1])for(const y of [floor+.9,floor+4.3]){
      for(let i=0;i<6;i++){const v=z-d/2+(i+.5)*d/6;box(add,'cream',.1,2.1,1.45,x+s*(w/2+.02),y+.9,v);box(add,'dark',.1,1.75,1,x+s*(w/2+.05),y+.9,v)}
      for(let i=0;i<3;i++){const u=x-w/2+(i+.5)*w/3;box(add,'cream',1.45,2.1,.1,u,y+.9,z+s*(d/2+.02));box(add,'dark',1,1.75,.1,u,y+.9,z+s*(d/2+.05))}
    }
    for(const [u,v] of [[-2,-6],[2.5,4]])box(add,'ochre',.8,1.8,.8,x+u,top+.9,z+v)
    done()
  }
  // ------------------------------------ Santa Maria de les Neus, its tower
  {
    const c=church,{add,done}=site('Santa Maria de les Neus',c.x,c.z,7000),cos=Math.cos(c.turn),sin=Math.sin(c.turn)
    const at=(u:number,v:number):[number,number]=>[c.x+cos*u+sin*v,c.z-sin*u+cos*v],low=8
    const put=(skin:Skin,w:number,y0:number,y1:number,d:number,u:number,v:number)=>{const [x,z]=at(u,v);box(add,skin,w,y1-y0,d,x,(y0+y1)/2,z,c.turn)}
    const gable=(w:number,d:number,y:number,rise:number,u:number,v:number,skin:Skin,across=false)=>{
      const s=new T.Shape().moveTo(-d/2,0).lineTo(0,rise).lineTo(d/2,0).closePath()
      const g=new T.ExtrudeGeometry(s,{depth:w,bevelEnabled:false}).translate(0,0,-w/2)
      if(!across)g.rotateY(Math.PI/2)
      const [x,z]=at(u,v);add(g,skin,x,y,z,c.turn)
    }
    put('slate',c.length,low,c.eaves,c.width*.62,0,0)
    gable(c.length,c.width*.62+.2,c.eaves-.1,c.ridge-c.eaves,0,0,'slate')
    gable(c.length+.5,c.width*.62+1,c.eaves+.12,c.ridge-c.eaves+.1,0,0,'clay')
    for(const s of [-1,1]){
      put('slate',c.length,low,21,3.6,0,s*(c.width/2-1.8))
      for(let i=0;i<5;i++){put('slate',.9,low,c.eaves-.8,2.6,(i/4-.5)*(c.length-1.2),s*(c.width/2-2.6))}
      for(let i=0;i<4;i++)put('dark',.9,20.6,23,.12,(i/3-.5)*c.length*.7,s*(c.width*.31+.03))
    }
    // Transept and apse under red tile.
    const [ax,az]=at(c.apse.x-c.x,c.apse.z-c.z)
    put('slate',9,low,c.apse.top-3,21,c.length/2+4,0)
    gable(21.5,9.6,c.apse.top-3.1,3,c.length/2+4,0,'clay',true)
    add(new T.CylinderGeometry(6.2,6.2,c.apse.top-5-low,8),'slate',ax+4.5,(c.apse.top-5+low)/2,az+1)
    add(new T.ConeGeometry(6.8,2.4,8),'clay',ax+4.5,c.apse.top-3.8,az+1)
    // White bell tower: base, belfry with two arches a side and a pyramid
    // between four pinnacles.
    const t=c.tower,body=t.top-4.2,tu=(t.x-c.x)*cos-(t.z-c.z)*sin,tv=(t.x-c.x)*sin+(t.z-c.z)*cos
    put('white',t.side,low,body,t.side,tu,tv)
    for(const y of [body-6.2,body-.1])put('cream',t.side+.5,y,y+.35,t.side+.5,tu,tv)
    for(const k of [-1,1])for(const s of [-1,1])for(const across of [false,true]){
      const arch=new T.Shape().moveTo(-.62,0).lineTo(-.62,2.5).absarc(0,2.5,.62,Math.PI,0,true).lineTo(.62,0).closePath()
      const g=new T.ExtrudeGeometry(arch,{depth:.1,bevelEnabled:false}).translate(0,0,-.05),o=t.side/2+.02
      if(across)g.rotateY(Math.PI/2)
      const [x,z]=at(tu+(across?s*o:k*1.35),tv+(across?k*1.35:s*o));add(g,'dark',x,body-5.2,z,c.turn)
    }
    for(const i of [-1,1])for(const j of [-1,1]){
      const [x,z]=at(tu+i*(t.side/2-.3),tv+j*(t.side/2-.3))
      add(new T.ConeGeometry(.42,1.7,4).rotateY(Math.PI/4),'white',x,body+1.1,z,c.turn)
    }
    {const [x,z]=at(tu,tv);add(new T.ConeGeometry(t.side*.62,4.1,4).rotateY(Math.PI/4),'white',x,body+2.2,z,c.turn)}
    done()
  }
  // ------------------------------------------------- Quays of the harbour
  {
    const {add,done}=site('Muelles de Port de la Selva',-6830,-6050,3600)
    for(const q of quays){
      // Wide enough to hide the stepped edge of the relief behind it.
      wall(add,'granite',q.line,-2.5,q.top,4)
      wall(add,'stone',q.line,q.top,q.top+.1,4.2)
    }
    // The hall: white walls, tall doors towards the quay and hipped tiles.
    const cx=-6718,cz=-5909.5,a=-.19,cos=Math.cos(a),sin=Math.sin(a)
    add(prism(hall.plan,-1,hall.eaves),'white')
    add(prism(hall.plan.map(([x,z])=>[x+(x-cx)*.02,z+(z-cz)*.04]),hall.eaves-.05,hall.eaves+.22),'cream')
    for(const [v,d] of [[-8.5,16],[8,16.5]]){
      const L=29,R=hall.ridge-hall.eaves,D=d/2+.3,p=[[-L,0,-D],[L,0,-D],[L,0,D],[-L,0,D],[-L+D*.8,R,0],[L-D*.3,R,0]]
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute([0,4,5,0,5,1,2,5,4,2,4,3,1,5,2,3,4,0].flatMap(i=>p[i]),3))
      g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(36),2))
      g.computeVertexNormals()
      add(g,'clay',cx+sin*v,hall.eaves+.2,cz+cos*v,a)
    }
    const side=(line:Plan,n:number,w:number,h:number,y:number)=>{
      const [[x,z],[u,v]]=line,t=Math.atan2(z-v,u-x)
      for(let i=0;i<n;i++){const k=(i+.5)/n;box(add,'dark',w,h,.16,x+(u-x)*k,y+h/2,z+(v-z)*k,t)}
    }
    side([hall.plan[0],hall.plan[1]],9,2.5,3,1.7);side([hall.plan[0],hall.plan[1]],12,1.1,1.3,5.7)
    side([hall.plan[2],hall.plan[3]],8,2.7,3.1,1.5);side([hall.plan[2],hall.plan[3]],12,1.1,1.3,5.7)
    side([hall.plan[4],hall.plan[0]],4,2.4,3,1.6);side([hall.plan[4],hall.plan[0]],5,1.1,1.3,5.7)
    wall(add,'granite',seawall,0,3.5,.9)
    wall(add,'stone',seawall,3.5,3.66,1.15)
    done()
  }
  // ---------------------------------------------------------- Animal rocks
  {
    const m=new T.MeshStandardNodeMaterial({roughness:.97}),skin=attribute('skin','vec2')
    const grain=graniteColour(false).colour.dot(vec3(.33)).mul(3.1).clamp(.45,1.7)
    const pale=vec3(.40,.32,.215),orange=vec3(.46,.215,.062)
    m.colorNode=mix(pale,orange,smoothstep(.62,.95,skin.y).mul(.75)).mul(grain).mul(skin.x.mul(1.05).add(.05))
    const group=new T.Group()
    group.name='Rocas de Tudela'
    scene.add(group)
    sites.push({group,x:1250,z:-4650,reach:2600})
    let asked=false
    const load=()=>{
      if(asked)return
      asked=true
      void fetch(stamped(geodata+'animales.bin')).then(r=>{if(!r.ok)throw Error(String(r.status));return r.arrayBuffer()}).then(data=>{
        readBeasts(data).forEach((p,i)=>{
          const b=beasts[i],g=new T.BufferGeometry()
          // Foot on the lowest ground under it, so that no edge hangs.
          let foot=height(b.x,b.z)
          for(let k=0;k<8;k++)foot=Math.min(foot,height(b.x+1.4*Math.cos(k*Math.PI/4),b.z+1.4*Math.sin(k*Math.PI/4))+.6)
          g.setAttribute('position',new T.BufferAttribute(p.position,3))
          g.setAttribute('skin',new T.BufferAttribute(p.skin,2))
          g.setIndex(new T.BufferAttribute(p.index,1))
          // The drawn face is +Z of the piece; south is +Z of the map.
          g.scale(b.scale,b.scale,b.scale).rotateY(Math.PI-b.face).translate(b.x,foot-b.sink,b.z)
          g.computeVertexNormals()
          const mesh=new T.Mesh(g,m)
          mesh.name=b.name
          mesh.castShadow=mesh.receiveShadow=true
          group.add(mesh)
        })
      }).catch(()=>console.warn('Sin las rocas de Tudela'))
    }
    sites[sites.length-1].group.userData.load=load
  }
  const pads=[
    {x:2538,z:-3772,r:14},{x:2536,z:-3786,r:10},{x:2522,z:-3755,r:20},{x:barracks.x,z:barracks.z,r:14},
    {x:-6735,z:-5912,r:16},{x:-6718,z:-5909,r:16},{x:-6700,z:-5905,r:16},
    {x:church.x,z:church.z,r:10},{x:church.tower.x,z:church.tower.z,r:5},{x:church.apse.x,z:church.apse.z,r:8}
  ]
  const skyline:Skyline[]=[
    {x:tower.x,z:tower.z,top:91,radius:2.2,color:0xf1eee6},{x:barracks.x,z:barracks.z,top:barracks.top,radius:8,color:0xd2a04f},
    {x:church.tower.x,z:church.tower.z,top:church.tower.top,radius:3.5,color:0xf1eee6}
  ]
  return {pads,skyline,update(x:number,z:number,magnified:boolean){
    for(const s of sites){
      s.group.visible=Math.hypot(s.x-x,s.z-z)<s.reach*(magnified?2:1)
      if(s.group.visible)s.group.userData.load?.()
    }
  }}
}
