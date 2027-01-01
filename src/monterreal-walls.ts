import * as T from 'three/webgpu'
import {attribute,float,floor,fract,fwidth,materialColor,mix,normalMap,positionWorld,smoothstep,texture,uv,vec2,vec3} from 'three/tsl'
import {landImage} from './land-cover.ts'
import {mottle,shoreLevel} from './martino-land.ts'
import {skyShare} from './daylight.ts'
import {curtain,outwork,spur} from './monterreal-trace.ts'
import {clubGrounds,clubMasonry} from './club-walls.ts'
import {coping,lookout,type Stone} from './monterreal-acabado.ts'

type Height=(x:number,z:number)=>number
type Point=[number,number,number]
// Stone is 3.5 m to the tile. Every face carries metres, so the courses
// stay level and of one size on walls, towers and battlements.
export function wallGeometry(height:Height){
  const xyz:number[]=[],st:number[]=[],exposure:number[]=[]
  const quad:Stone=(a,b,c,d,u,v,w,h,tone=1)=>{
    // The last ring of a lookout closes at one point. A second triangle
    // there would have no area and a zero normal.
    const tip=c[0]===d[0]&&c[1]===d[1]&&c[2]===d[2]
    const vertices:[Point,number,number][]=[[a,0,0],[b,w,0],[c,tip?w/2:w,h]]
    if(!tip)vertices.push([a,0,0],[c,w,h],[d,0,h])
    for(const [p,s,t] of vertices){
      xyz.push(...p);st.push((u+s)/3.5,(v+t)/3.5)
      exposure.push(0,0,0,Math.round(tone*128))
    }
  }
  // Decimetres under a coping and over a foot. Slightly less staining
  // on the battered faces of the towers.
  function exposed(vertex:number,depth:number,rise:number,strength=255){
    const j=4*vertex
    exposure[j]=strength
    exposure[j+1]=Math.min(255,Math.round(depth*10))
    exposure[j+2]=Math.min(255,Math.round(rise*10))
  }
  // An upright face from p to q, seen with the ground at its feet.
  function face(p:number[],q:number[],lowP:number,lowQ:number,highP:number,highQ:number,u:number,span:number,outer=false){
    const low=Math.min(lowP,lowQ),i=xyz.length/3
    quad([p[0],lowP,p[1]],[q[0],lowQ,q[1]],[q[0],highQ,q[1]],[p[0],highP,p[1]],u,low,span,1)
    const heights=[lowP,lowQ,highQ,lowP,highQ,highP]
    heights.forEach((y,k)=>{
      st[2*(i+k)+1]=y/3.5
      if(!outer)return
      const left=k===0||k===3||k===5
      exposed(i+k,(left?highP:highQ)-y,y-(left?lowP:lowQ))
    })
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
      if(batter)for(let k=xyz.length/3-6;k<xyz.length/3;k++){
        const y=xyz[k*3+1]
        exposed(k,top-y,y-low,211)
      }
    }
    quad([up[3][0],top,up[3][1]],[up[2][0],top,up[2][1]],[up[1][0],top,up[1][1]],[up[0][0],top,up[0][1]],x,z,w,d)
  }
  function battlements(p:number[],q:number[],yp:number,yq:number,depth:number){
    const dx=q[0]-p[0],dz=q[1]-p[1],length=Math.hypot(dx,dz),n=Math.max(1,Math.floor(length/2.05))
    // Span the fall over half a merlon, leaving 5 cm of stone embedded
    // even at the downhill end. Its upper surface stays level.
    const width=1.25,bed=.05+.5*width*Math.abs(yq-yp)/Math.max(length,.01)
    for(let k=0;k<n;k++){
      const t=(k+.5)/n,y=yp+(yq-yp)*t
      block(p[0]+dx*t,p[1]+dz*t,Math.atan2(dz,dx),width,depth,y-bed,y+.92)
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
        // Reverse the station too, or the photograph jumps at every 9 m cut.
        face(ob,oa,foot(ob,tb),foot(oa,ta),tb,ta,-u-w,w,true)
        flat(oa,ob,lb,la,ta,tb,u,w,.6)
        face(la,lb,ta-1.1,tb-1.1,ta,tb,u,w)
        flat(la,lb,bb,ba,ta-1.1,tb-1.1,u,w,2.2)
        face(ba,bb,foot(ba,ta),foot(bb,tb),ta-1.1,tb-1.1,u,w)
      }
      if(line===curtain&&i>=12&&i<17){
        // The terrace and the lower battery have a continuous stone cap.
        coping(quad,out[i],out[j],lip[i],lip[j],p[2],q[2],run,span,i<15)
      }else battlements(mid(out[i],lip[i],.5),mid(out[j],lip[j],.5),p[2],q[2],.6)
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
    if(px===794||px===808)lookout(quad,x,z,wall[2])
    else sentry(x,z,wall[2])
  }
  // A level triangle of paving. Its courses run along the given bearing.
  function flag(turn:number,...corners:Point[]){
    const c=Math.cos(turn),s=Math.sin(turn)
    for(const p of corners){xyz.push(...p);st.push((p[0]*c+p[2]*s)/3.5,(p[2]*c-p[0]*s)/3.5);exposure.push(0,0,0,128)}
  }
  clubMasonry({quad,flag,battlements,sentry,height})
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(st,2))
  g.setAttribute('stoneBand',new T.Uint8BufferAttribute(exposure,4,true))
  g.computeVertexNormals()
  return g
}

// Filter both the joint and the colour of an individual stone out once
// the course is too small to resolve. Differentiating the stagger itself
// would flicker each time the camera crossed a horizontal joint.
function courses(){
  const metres=uv().mul(3.5),size=fwidth(metres)
  const layer=metres.y.div(.46),row=floor(layer),shift=fract(row.mul(.618))
  const scale=shift.mul(.38).add(.78),stone=metres.x.mul(scale).add(shift)
  const joint=(at:ReturnType<typeof float>,width:ReturnType<typeof float>,gap:number)=>{
    const edge=float(.5).sub(fract(at).sub(.5).abs())
    return smoothstep(gap,float(gap).add(width.mul(.53).max(.0001)),edge).oneMinus().mul(smoothstep(.10,.47,width).oneMinus())
  }
  const w=size.x.mul(scale),h=size.y.div(.46)
  const mortar=joint(stone,w,.012).max(joint(layer,h,.019))
  const tone=fract(floor(stone).mul(.387).add(row.mul(.617))).sub(.5)
  return tone.mul(.29).mul(smoothstep(.2,.62,w.max(h)).oneMinus()).add(1).mul(mortar.mul(.43).oneMinus())
}

export function monterrealWalls(height:Height){
  const load=(name:string)=>{const m=landImage(name);m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=4;return m}
  const map=load('muralla'),relief=load('muralla-relieve')
  map.colorSpace=T.SRGBColorSpace
  const material=new T.MeshStandardNodeMaterial({map,roughness:.96,side:T.DoubleSide})
  // Metres along the curtain and world height keep the stains upright at
  // each turn. The sloping coping and ground supply their own distances.
  const band=attribute('stoneBand','vec4'),along=uv().x.mul(3.5),y=positionWorld.y
  const depth=band.y.mul(25.5),above=band.z.mul(25.5)
  const broad=mottle(vec2(along.mul(.47),y.mul(.7)))
  const runs=mottle(vec2(along.mul(2.3),y.mul(.29)))
  const bloom=mottle(vec2(along.mul(4.1),y.mul(3.7)))
  const far=texture(map,uv().div(7.3)).g.sub(.204).mul(5.4).add(1).clamp(.61,1.39)
  const grain=materialColor.g.sub(.204).mul(3).add(1).clamp(.56,1.28)
  const granite=materialColor.rgb.mul(vec3(1.19,.95,.75)).mul(grain).mul(far)
  const pale=smoothstep(.13,.69,broad)
  const stone=granite.mul(mix(1.8,2.7,band.x)).mul(mix(.71,1.27,pale)).mul(mix(1,courses(),band.x))
  const spot=smoothstep(.53,.81,bloom),lichen=spot.mul(smoothstep(.42,.71,runs)).mul(.54)
  const weathered=mix(stone.mul(spot.mul(.32).add(1)),vec3(.53,.31,.12),lichen)
  // Occlusion under the coping, runoff, and damp at the foot. Only the
  // low quay by the club gets the wet sheen of the moving tide.
  const eave=smoothstep(.03,.57,depth).oneMinus().mul(.6)
  const drips=smoothstep(.24,.77,runs).mul(smoothstep(1.7,11,depth).oneMinus()).mul(.46)
  const foot=smoothstep(1.52,4.5,above.add(bloom.mul(1.4))).oneMinus().mul(.7)
  const shade=eave.max(drips).max(foot).mul(band.x).oneMinus().mul(band.w.mul(255/128))
  const wet=smoothstep(.52,1.48,y.sub(shoreLevel).add(bloom.mul(.63))).oneMinus()
  const stoneColour=weathered.mul(shade).mul(mix(vec3(1),vec3(.28,.34,.22),wet)).min(1)
  material.colorNode=stoneColour
  // The sheltered curtain receives a little warm sky light bounced off the
  // weathered granite of the slope below, following day and night.
  material.emissiveNode=stoneColour.mul(vec3(.063,.009,.003)).mul(skyShare).mul(band.x)
  material.roughnessNode=wet.mul(-.43).add(.92)
  material.normalNode=normalMap(texture(relief,uv()),vec2(.9,.9))
  const mesh=new T.Mesh(wallGeometry(height),material)
  mesh.name='Monterreal · muralla'
  mesh.add(clubGrounds())
  return mesh
}
