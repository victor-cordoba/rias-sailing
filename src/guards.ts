import * as T from 'three/webgpu'
import {station} from './hull.ts'
import {cruiserFrame} from './sections.ts'
import type {batch} from './deck.ts'
import {sailColumns,sailRows} from './cloth-shape.ts'

type P=[number,number,number]
type Parts=ReturnType<typeof batch>

// One swept tube through each bent corner instead of two overlapping ends.
function bent(m:Parts,points:P[],r:number,color:number){
  const p=points.map(a=>new T.Vector3(...a)),path=[p[0]]
  for(let i=1;i<p.length-1;i++){
    const c=p[i],a=p[i-1].clone().sub(c),b=p[i+1].clone().sub(c)
    const d=Math.min(.095,a.length()*.42,b.length()*.42)
    a.setLength(d).add(c)
    b.setLength(d).add(c)
    for(let j=0;j<=6;j++){
      const t=j/6,g=1-t
      path.push(a.clone().multiplyScalar(g*g).addScaledVector(c,2*g*t).addScaledVector(b,t*t))
    }
  }
  path.push(p[p.length-1])
  const u=new T.Vector3(0,1,0)
  m.loft(path.map((p,i)=>{
    const t=path[Math.min(i+1,path.length-1)].clone().sub(path[Math.max(0,i-1)]).normalize(),v=u.clone().cross(t).normalize()
    u.crossVectors(t,v).normalize()
    return Array.from({length:12},(_,j):P=>{
      const a=j*Math.PI/6
      return p.clone().addScaledVector(u,r*Math.cos(a)).addScaledVector(v,r*Math.sin(a)).toArray()
    })
  }),color)
}

function railPoint(cruiser:boolean,side:number,z:number):P{
  if(cruiser){
    const f=cruiserFrame(z)
    return [side*(f.beam*.981-.047),f.deck+.62,z]
  }
  const f=station(z)
  return [side*(f.beam*.974-.063),f.sheer+.564,z]
}

export function guards(m:Parts,side:number,cruiser:boolean){
  const height=cruiser?.62:.564,spacing=cruiser?.283:.265,steel=0xc1cdd1
  const pos=(z:number)=>railPoint(cruiser,side,z)
  const drop=([x,y,z]:P,h:number):P=>[x,y-h,z]
  const posts=(cruiser?[-4.19,-3.05,-1.605,-.229,1.28,2.743,4.006]:[-2.45,-1.05,.48,1.91,3.15]).map(pos)
  const a=posts[posts.length-1],b=pos(cruiser?4.938:3.902),c:P=[side*(cruiser?.643:.48),b[1],b[2]]
  const f=pos(cruiser?-4.58:-3.57),bow=cruiser?[posts[0],f]:[posts[0],pos(-3.42),f]
  for(const rail of [bow,[a,b,c]]){
    bent(m,[...rail,drop(rail[rail.length-1],height-.038)],.013,steel)
    bent(m,rail.map(p=>drop(p,spacing)),.0105,steel)
  }
  const alloy=0x627380
  function foot([x,top,z]:P,post:boolean){
    const y=pos(z)[1]-height
    m.disc(x,y-.009,z,.032,.018,alloy)
    m.disc(x,y+.009,z,.020,.042,steel)
    m.disc(x,y+.044,z,.021,.005,alloy)
    for(let j=0;j<3;j++){
      const t=j*2*Math.PI/3
      m.box(x+.025*Math.cos(t),y+.011,z+.025*Math.sin(t),.007,.004,.007,steel)
    }
    if(post){
      m.disc(x,y+.05,z,.012,top-y-.05,steel)
      m.disc(x,top-.024,z,.016,.037,alloy)
    }
    if(cruiser||z<=-2.45||z>=3.15)m.disc(x,top-spacing-.014,z,.015,.028,alloy)
  }
  for(const p of posts)foot(p,true)
  if(!cruiser)foot(bow[1],true)
  foot(f,false);foot(c,false)
  const k=.135/(b[2]-a[2])
  foot([b[0]+k*(a[0]-b[0]),b[1]+k*(a[1]-b[1]),b[2]-.135],true)
  for(let i=1;i<posts.length;i++)for(const h of cruiser?[0,spacing]:[0]){
    const p=drop(posts[i-1],h),q=drop(posts[i],h)
    m.rod(p,q,h?.003:.0035,steel)
    // Swaged end, paired fork and locking collars. Keep the threaded
    // tensioner on the cockpit end where it can be inspected from the helm.
    if(i===posts.length-1){
      const pin=(d:number):P=>[q[0]+d*(p[0]-q[0]),q[1]+d*(p[1]-q[1]),q[2]+d*(p[2]-q[2])]
      m.rod(pin(.008),pin(.041),.0085,alloy)
      m.rod(pin(.039),pin(.132),.0105,steel)
      for(const d of [.044,.118])m.rod(pin(d),pin(d+.009),.012,alloy)
      m.rod(pin(.132),pin(.163),.006,steel)
      const [x,y,z]=pin(.024)
      m.rod([x-.012,y,z],[x+.012,y,z],.004,steel)
    }
  }
  return posts[0]
}

// Ease the loaded lower panels inboard and over the pulpit. A smooth
// half-plane for the two faces avoids snapping when the clew changes side.
// Work in hull coordinates, then return the cloth to its inclined stay.
export function skirt(cruiser:boolean){
  const rails=(cruiser?[-4.58,-4.19,-3.05,-1.605,-.229]:[-3.57,-3.42,-2.45,-1.05,.48])
    .map(z=>railPoint(cruiser,1,z))
  const point=new T.Vector3(),inverse=new T.Quaternion()
  const rows=cruiser?8:12,rowHeight=cruiser?.229:.163
  return (p:T.BufferAttribute|T.InterleavedBufferAttribute,jib:T.Object3D)=>{
    inverse.copy(jib.quaternion).invert()
    const end=sailColumns*sailRows-1
    for(let i=end-1;i>=end+1-rows*sailColumns;i--){
      if(i%sailColumns===0)continue
      const floor=i<end+1-sailColumns?p.getY(i+sailColumns)+rowHeight:0
      if(i<end+1-5*sailColumns){
        if(p.getY(i)<floor)p.setY(i,floor)
        continue
      }
      point.fromBufferAttribute(p,i).applyQuaternion(jib.quaternion).add(jib.position)
      const {x,y,z}=point
      let k=1
      while(k<rails.length-1&&z>rails[k][2])k++
      const a=rails[k-1],b=rails[k],t=(z-a[2])/(b[2]-a[2])
      const cap=a[1]+t*(b[1]-a[1])
      const ledge=Math.max(.08,a[0]+t*(b[0]-a[0]))
      const q=Math.abs(x)-ledge,h=cap-y
      const rim=(cruiser?.103:.097)+.5*(q+h-Math.hypot(q-h,.124))
      const force=T.MathUtils.smoothstep(Math.min(q,h),-.23,.04)*.5*(rim+Math.hypot(rim,.095))
      const m=(b[0]-a[0])/(b[2]-a[2]),dx=Math.min(Math.abs(x)*.83,force/(1+m*m))
      point.x-=Math.sign(x)*dx
      point.z+=m*dx
      point.y+=force
      point.sub(jib.position).applyQuaternion(inverse)
      // Preserve the original chordwise reach. Support the next rows
      // above the one below to avoid an inverted panel at wide angles.
      const dz=p.getZ(i)
      p.setXYZ(i,point.x,Math.max(point.y,floor),dz)
    }
  }
}
