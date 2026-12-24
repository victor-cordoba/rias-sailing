import * as T from 'three/webgpu'
import {float,materialColor,mix,normalMap,positionWorld,smoothstep,texture,uv,vec2,vec3} from 'three/tsl'
import {landImage} from './land-cover.ts'
import {mottle} from './martino-land.ts'
import {curtain,outwork,spur} from './monterreal-trace.ts'
import {clubGrounds,clubMasonry} from './club-walls.ts'

type Height=(x:number,z:number)=>number
type Point=[number,number,number]
// Stone is 3.5 m to the tile. Every face carries metres, so the courses
// stay level and of one size on walls, towers and battlements.
export function wallGeometry(height:Height){
  const xyz:number[]=[],st:number[]=[]
  function quad(a:Point,b:Point,c:Point,d:Point,u:number,v:number,w:number,h:number){
    for(const [p,s,t] of [[a,0,0],[b,w,0],[c,w,h],[a,0,0],[c,w,h],[d,0,h]] as [Point,number,number][]){
      xyz.push(...p);st.push((u+s)/3.5,(v+t)/3.5)
    }
  }
  // An upright face from p to q, seen with the ground at its feet.
  function face(p:number[],q:number[],lowP:number,lowQ:number,highP:number,highQ:number,u:number,span:number){
    const low=Math.min(lowP,lowQ),i=xyz.length/3
    quad([p[0],lowP,p[1]],[q[0],lowQ,q[1]],[q[0],highQ,q[1]],[p[0],highP,p[1]],u,low,span,1)
    const heights=[lowP,lowQ,highQ,lowP,highQ,highP]
    heights.forEach((y,k)=>{st[2*(i+k)+1]=y/3.5})
  }
  function flat(a:number[],b:number[],c:number[],d:number[],ya:number,yb:number,u:number,span:number,depth:number){
    quad([a[0],ya,a[1]],[b[0],yb,b[1]],[c[0],yb,c[1]],[d[0],ya,d[1]],u,0,span,depth)
  }
  function block(x:number,z:number,angle:number,w:number,d:number,low:number,top:number,batter=0){
    const c=Math.cos(angle),s=Math.sin(angle)
    const at=(u:number,v:number)=>[x+c*u-s*v,z+s*u+c*v]
    const up=[at(-w/2,-d/2),at(w/2,-d/2),at(w/2,d/2),at(-w/2,d/2)]
    const e=batter*(top-low),down=[at(-w/2-e,-d/2-e),at(w/2+e,-d/2-e),at(w/2+e,d/2+e),at(-w/2-e,d/2+e)]
    for(let i=0;i<4;i++){
      const j=(i+1)%4,span=i%2?d:w
      quad([down[j][0],low,down[j][1]],[down[i][0],low,down[i][1]],[up[i][0],top,up[i][1]],[up[j][0],top,up[j][1]],x+z+i,low,span,top-low)
    }
    quad([up[3][0],top,up[3][1]],[up[2][0],top,up[2][1]],[up[1][0],top,up[1][1]],[up[0][0],top,up[0][1]],x,z,w,d)
  }
  function battlements(p:number[],q:number[],yp:number,yq:number,depth:number){
    const dx=q[0]-p[0],dz=q[1]-p[1],length=Math.hypot(dx,dz),n=Math.max(1,Math.floor(length/2.05))
    for(let k=0;k<n;k++){
      const t=(k+.5)/n,y=yp+(yq-yp)*t
      block(p[0]+dx*t,p[1]+dz*t,Math.atan2(dz,dx),1.25,depth,y-.05,y+.92)
    }
  }
  function sweep(line:number[][],closed:boolean){
    const n=line.length,out:number[][]=[],lip:number[][]=[],back:number[][]=[]
    line.forEach((p,i)=>{
      const a=closed||i?line[(i-1+n)%n]:p,b=closed||i<n-1?line[(i+1)%n]:p
      const unit=(u:number[],v:number[])=>{const x=v[0]-u[0],z=v[1]-u[1],l=Math.hypot(x,z)||1;return [x/l,z/l]}
      const s=a===p?unit(p,b):unit(a,p),t=b===p?s:unit(p,b)
      let nx=s[1]+t[1],nz=-s[0]-t[0]
      const l=Math.hypot(nx,nz)||1;nx/=l;nz/=l
      const open=Math.min(2.2,1/Math.max(.3,nx*t[1]-nz*t[0]))
      const shift=(k:number)=>[p[0]+nx*k*open,p[1]+nz*k*open]
      out.push(shift(.6));lip.push(shift(0));back.push(shift(-2.2))
    })
    let run=0
    for(let i=0;i<(closed?n:n-1);i++){
      const j=(i+1)%n,p=line[i],q=line[j],span=Math.hypot(q[0]-p[0],q[1]-p[1])
      // Follow the ground between two corners, so no wall floats on a rise.
      const parts=Math.max(1,Math.ceil(span/9)),mid=(a:number[],b:number[],t:number)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
      for(let k=0;k<parts;k++){
        const s=k/parts,t=(k+1)/parts,u=run+span*s,w=span/parts
        const oa=mid(out[i],out[j],s),ob=mid(out[i],out[j],t),la=mid(lip[i],lip[j],s),lb=mid(lip[i],lip[j],t)
        const ba=mid(back[i],back[j],s),bb=mid(back[i],back[j],t)
        const ta=p[2]+(q[2]-p[2])*s,tb=p[2]+(q[2]-p[2])*t
        const foot=(o:number[],y:number)=>Math.min(height(o[0],o[1]),y-2)-1.6
        // Seen from outside the winding runs against the sweep.
        face(ob,oa,foot(ob,tb),foot(oa,ta),tb,ta,u,w)
        flat(oa,ob,lb,la,ta,tb,u,w,.6)
        face(la,lb,ta-1.1,tb-1.1,ta,tb,u,w)
        flat(la,lb,bb,ba,ta-1.1,tb-1.1,u,w,2.2)
        face(ba,bb,foot(ba,ta),foot(bb,tb),ta-1.1,tb-1.1,u,w)
      }
      battlements(mid(out[i],lip[i],.5),mid(out[j],lip[j],.5),p[2],q[2],.6)
      run+=span
    }
  }
  sweep(curtain,true);sweep(outwork,false);sweep(spur,false)

  // Towers at the corners read on the photograph: centre, plan, turn, rise
  // over the wall walk. The land gate carries the clock, the tallest.
  const at=(x:number,z:number)=>[x-10624,z+12640]
  const towers:[number,number,number,number,number,number][]=[
    [480,347,9,8,-.5,2.6],[588,448,9,8.6,.9,2.4],[628,508,8,8,.9,2.4],[775,614,9,9,-.78,3.6],
    [660,659,13,12,-.5,9.5],[541,782,10,11,.1,9],[839,583,10,10,.2,5.5]
  ]
  for(const [px,pz,w,d,angle,rise] of towers){
    const [x,z]=at(px,pz)
    const wall=[...curtain,...spur].reduce((a,b)=>Math.hypot(a[0]-x,a[1]-z)<Math.hypot(b[0]-x,b[1]-z)?a:b)
    let low=Infinity
    for(const u of [-.7,0,.7])for(const v of [-.7,0,.7])low=Math.min(low,height(x+u*w,z+v*d))
    const top=(px===541?height(x,z)+3:wall[2])+rise,c=Math.cos(angle),s=Math.sin(angle)
    block(x,z,angle,w,d,Math.max(0,low)-2,top-1.1,.03)
    const corner=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+c*a*(w/2-.1)-s*b*(d/2-.1),z+s*a*(w/2-.1)+c*b*(d/2-.1)])
    corner.forEach((p,i)=>{
      const q=corner[(i+1)%4],length=Math.hypot(q[0]-p[0],q[1]-p[1])
      block((p[0]+q[0])/2,(p[1]+q[1])/2,Math.atan2(q[1]-p[1],q[0]-p[0]),length+.6,.6,top-1.15,top)
      battlements(p,q,top,top,.6)
    })
  }
  // Domed sentry boxes on the seaward angles.
  function sentry(x:number,z:number,y:number){
    const rings:[number,number][]=[[.35,-2.6],[1.35,-1.2],[1.35,2],[1.55,2.02],[1.55,2.25],[1.28,2.7],[.8,3.5],[.22,4.05],[.2,4.5],[0,4.6]]
    for(let i=0;i<rings.length-1;i++)for(let k=0;k<10;k++){
      const [r,a]=rings[i],[q,b]=rings[i+1],f=k*Math.PI/5,g=(k+1)*Math.PI/5
      quad([x+r*Math.cos(g),y+a,z+r*Math.sin(g)],[x+r*Math.cos(f),y+a,z+r*Math.sin(f)],
        [x+q*Math.cos(f),y+b,z+q*Math.sin(f)],[x+q*Math.cos(g),y+b,z+q*Math.sin(g)],k*.85,y+a,.85,Math.max(.05,b-a))
    }
  }
  for(const [px,pz] of [[437,373],[794,529],[808,566],[484,695],[486,789],[570,419]]){
    const [x,z]=at(px,pz),wall=[...curtain,...outwork].reduce((a,b)=>Math.hypot(a[0]-x,a[1]-z)<Math.hypot(b[0]-x,b[1]-z)?a:b)
    sentry(x,z,wall[2])
  }
  // A level triangle of paving. Its courses run along the given bearing.
  function flag(turn:number,...corners:Point[]){
    const c=Math.cos(turn),s=Math.sin(turn)
    for(const p of corners){xyz.push(...p);st.push((p[0]*c+p[2]*s)/3.5,(p[2]*c-p[0]*s)/3.5)}
  }
  clubMasonry({quad,flag,battlements,sentry,height})
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(st,2))
  g.computeVertexNormals()
  return g
}

export function monterrealWalls(height:Height){
  const load=(name:string)=>{const m=landImage(name);m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=4;return m}
  const map=load('muralla'),relief=load('muralla-relieve')
  map.colorSpace=T.SRGBColorSpace
  const material=new T.MeshStandardNodeMaterial({map,roughness:.96,side:T.DoubleSide})
  // Weathered granite: pale bands, dark runs of damp from the top of the
  // wall and the orange lichen of the battlements.
  const p=positionWorld,broad=mottle(vec2(p.x.add(p.z).mul(.31),p.y.mul(.5)))
  const runs=mottle(vec2(p.x.add(p.z.mul(.7)).mul(1.7),p.y.mul(.4)))
  const far=texture(map,uv().div(7.3)).rgb.dot(vec3(.33)).div(.45)
  const base=materialColor.rgb.mul(mix(1.7,2.3,broad)).mul(vec3(1.13,1,.82)).mul(far.mul(.45).add(.55))
  const damp=smoothstep(.45,.75,runs).mul(.2)
  const spot=smoothstep(.62,.8,mottle(vec2(p.x.sub(p.z).mul(1.9),p.y.mul(2.3))))
  const lichen=spot.mul(smoothstep(.4,.7,broad)).mul(.35)
  material.colorNode=mix(base.mul(float(1).sub(damp)),vec3(.52,.33,.10),lichen)
  material.normalNode=normalMap(texture(relief,uv()),vec2(.9,.9))
  const mesh=new T.Mesh(wallGeometry(height),material)
  mesh.name='Monterreal · muralla'
  mesh.add(clubGrounds())
  return mesh
}
