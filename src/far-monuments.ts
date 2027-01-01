import * as T from 'three/webgpu'
import {texture,vec3} from 'three/tsl'
import {masonry} from './quay-finish.ts'
import type {Work} from './far-works.ts'
import type {Far} from './world.ts'
import type {Skyline} from './coast-light.ts'

// City walls on their plan of OpenStreetMap and the churches that close the
// view of each town. Heights and details are an interpretation, not a survey.
type Height=(x:number,z:number)=>number
export function monuments(scene:T.Scene,far:Far,height:Height,works:readonly Work[]){
  const pads:{x:number,z:number,r:number}[]=[],skyline:Skyline[]=[],sites:{mesh:T.Object3D,x:number,z:number,reach:number}[]=[]
  const courses=masonry()
  courses.wrapT=T.RepeatWrapping
  const ashlar=new T.MeshStandardNodeMaterial({roughness:.95,side:T.DoubleSide})
  // The red of the tile is how light each stone is.
  ashlar.colorNode=vec3(.60,.465,.285).mul(texture(courses).r.mul(1.35).add(.42))
  const lime=new T.MeshStandardMaterial({color:0xf6f3eb,roughness:.92}),clay=new T.MeshStandardMaterial({color:0xb06f4c,roughness:.95,side:T.DoubleSide})
  const dark=new T.MeshStandardMaterial({color:0x2b2f30,roughness:.7})
  for(const {c,a,p} of works){
    // Dalt Vila has its own survey, in eivissa-town.ts.
    if(c!=='muralla'||far.id==='eivissa'&&p[0]>1950&&p[0]<2600)continue
    // One station every 4 m, and the outer side by the turn of the plan.
    const line:[number,number][]=[]
    let turn=0
    for(let i=2;i<p.length;i+=2){
      const n=Math.max(1,Math.round(Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1])/4))
      for(let k=0;k<n;k++)line.push([p[i-2]+(p[i]-p[i-2])*k/n,p[i-1]+(p[i+1]-p[i-1])*k/n])
      turn+=p[i-2]*p[i+1]-p[i]*p[i-1]
    }
    line.push([p[p.length-2],p[p.length-1]])
    if(line.length<6)continue
    const out=turn>0?1:-1,n=line.length,tall=far.id==='eivissa'?11:5.5
    const floor=line.map(([x,z])=>height(x,z)||0)
    // The walk along the top is level over each bastion.
    const top=floor.map((_,i)=>{
      let sum=0,w=0
      for(let k=-5;k<=5;k++){const j=a?(i+k+n)%n:Math.min(n-1,Math.max(0,i+k));sum+=floor[j]*(6-Math.abs(k));w+=6-Math.abs(k)}
      return sum/w+tall
    })
    const pos:number[]=[],uv:number[]=[],idx:number[]=[]
    let run=0
    for(let i=0;i<n;i++){
      const before=line[a?(i-1+n-1)%(n-1):Math.max(0,i-1)],after=line[a?(i+1)%(n-1):Math.min(n-1,i+1)]
      const dx=after[0]-before[0],dz=after[1]-before[1],l=Math.hypot(dx,dz)||1,nx=out*dz/l,nz=-out*dx/l,[x,z]=line[i]
      if(i)run+=Math.hypot(x-line[i-1][0],z-line[i-1][1])
      const foot=Math.min(height(x+nx*6,z+nz*6)||0,floor[i])-2.5,y=top[i],lean=(y-foot)*.13
      // Battered face, string course, parapet, walk and the back of the wall.
      const ring:[number,number][]=[[lean,foot],[.35,y-1.5],[.62,y-1.42],[.62,y-1.12],[.3,y-1.05],[.3,y],[-.75,y],[-.75,y-1.1],[-4.5,y-1.15],[-4.5,floor[i]-2]]
      let v=0
      ring.forEach(([o,h],k)=>{
        if(k)v+=Math.hypot(o-ring[k-1][0],h-ring[k-1][1])
        pos.push(x+nx*o,h,z+nz*o);uv.push(run/7,v/7)
      })
      const m=ring.length
      if(i)for(let k=0;k<m-1;k++){const q=(i-1)*m+k;idx.push(q,q+m,q+1,q+1,q+m,q+m+1)}
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(idx)
    const flat=g.toNonIndexed()
    flat.computeVertexNormals()
    // Both faces are drawn: the lit side must be the one that looks outwards.
    const mesh=new T.Mesh(flat,ashlar)
    mesh.name='Muralla'
    mesh.castShadow=mesh.receiveShadow=true
    scene.add(mesh)
    const [x,z]=line[n>>1]
    sites.push({mesh,x,z,reach:7000})
  }
  for(const c of far.churches??[]){
    if(c.name==='Catedral de Ibiza'){skyline.push({x:c.x,z:c.z,top:104,radius:9,color:0xd6c193});continue}
    const group=new T.Group(),skin=c.stone?ashlar:lime,g=height(c.x,c.z)||0
    const {length:l,width:w,height:h,tower:t}=c
    const add=(q:T.BufferGeometry,m:T.Material,x=0,y=0,z=0)=>{
      const o=new T.Mesh(q,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;group.add(o);return o
    }
    const block=(a:number,b:number,d:number)=>{
      const q=new T.BoxGeometry(a,b,d),uv=q.getAttribute('uv')
      for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.max(a,d)/7,uv.getY(i)*b/7)
      return q
    }
    const gable=(a:number,b:number,rise:number)=>{
      const s=new T.Shape().moveTo(-a/2,0).lineTo(0,rise).lineTo(a/2,0).closePath()
      return new T.ExtrudeGeometry(s,{depth:b,bevelEnabled:false}).translate(0,0,-b/2)
    }
    // Nave along Z, two lower aisles with buttresses, apse and bell tower.
    add(block(w*.56,h+6,l),skin,0,h/2-3)
    const tile=c.stone?ashlar:clay
    add(gable(w*.56+.8,l+.6,w*.15),tile,0,h)
    for(const k of [-1,1]){
      add(block(w*.22,h*.66+6,l*.9),skin,k*w*.39,h*.33-3)
      const roof=add(new T.BoxGeometry(w*.25,.25,l*.92),tile,k*w*.39,h*.66+.3)
      roof.rotation.z=-k*.24
      for(let i=0;i<5;i++)add(block(1.1,h*.62+4,1),skin,k*w*.52,h*.31-2,(i/4-.5)*l*.82)
      for(let i=0;i<4;i++)add(new T.CylinderGeometry(.55,.55,.2,18).rotateZ(Math.PI/2),dark,k*w*.281,h*.85,(i/3-.5)*l*.7)
    }
    add(new T.CylinderGeometry(w*.28,w*.28,h*.8+6,20),skin,0,h*.4-3,-l/2)
    add(new T.ConeGeometry(w*.3,w*.12,20),tile,0,h*.8+w*.06,-l/2)
    const face=l/2
    add(new T.BoxGeometry(2.3,4,.2),dark,0,2,face+.03)
    add(new T.CylinderGeometry(1.5,1.5,.24,28).rotateX(Math.PI/2),dark,0,h*.72,face+.03)
    const s=w*.27,tx=w*.36,tz=face-s/2-.3
    add(block(s,t+6,s),skin,tx,t/2-3,tz)
    for(const y of [t*.62,t*.995])add(block(s+.6,.45,s+.6),skin,tx,y,tz)
    for(const [ox,oz,r] of [[0,s/2+.02,0],[0,-s/2-.02,0],[s/2+.02,0,1],[-s/2-.02,0,1]] as const)for(const k of [-1,1]){
      const o=new T.Group(),arch=new T.Shape()
      arch.moveTo(-.55,0).lineTo(-.55,2.4).absarc(0,2.4,.55,Math.PI,0,true).lineTo(.55,0).closePath()
      const m=new T.Mesh(new T.ExtrudeGeometry(arch,{depth:.08,bevelEnabled:false}).translate(0,0,-.04),dark)
      o.add(m);o.position.set(tx+ox+(r?0:k*s*.22),t*.71,tz+oz+(r?k*s*.22:0));o.rotation.y=r?Math.PI/2:0
      group.add(o)
    }
    add(new T.ConeGeometry(s*.72,s*(c.stone?.95:.55),4).rotateY(Math.PI/4),c.stone?skin:clay,tx,t+s*(c.stone?.47:.27)+.2,tz)
    group.position.set(c.x,g,c.z)
    group.rotation.y=c.turn
    group.name=c.name
    scene.add(group)
    pads.push({x:c.x,z:c.z,r:w*.5})
    skyline.push({x:c.x,z:c.z,top:g+t,radius:w*.4,color:c.stone?0xd6c193:0xf4f1e8})
    sites.push({mesh:group,x:c.x,z:c.z,reach:7000})
  }
  return {pads,skyline,update(x:number,z:number,magnified:boolean){
    for(const s of sites)s.mesh.visible=Math.hypot(s.x-x,s.z-z)<s.reach*(magnified?2:1)
  }}
}
