// The mariner's astrolabe in three dimensions: a cast bronze wheel 18 cm
// across, its alidade with two pierced vanes, shackle, ring and cord.
// Proportions measured on the photograph of a museum piece (Royal Museums
// Greenwich, object 42233): rim a quarter of the radius, arms 0.18, vanes at 0.6.
// The model is ours. Millimetres here; the group is scaled to metres.
import * as T from 'three/webgpu'
import {float,normalView,positionView,specularF90,texture,uniform,uv,vec3} from 'three/tsl'
import {mergeVertices,toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'

const R=90,inner=66,arm=8,vane=54,hang=74
/** Radius where the scale is read, the tips of the alidade and the vanes, over the outer radius. */
export const dial={rim:R,tip:86,vane}
const rad=Math.PI/180

// ---------- Engraving ----------
/** Draws the scale round (0,0), 1 unit = 1 mm, y down. Also used by the glass that enlarges it. */
export function engrave(ctx:CanvasRenderingContext2D,ink:string){
  ctx.strokeStyle=ctx.fillStyle=ink
  ctx.lineCap='round'
  for(const side of [-1,1]){
    for(let d=0;d<=90;d++){
      const long=d%10===0?8:d%5===0?5.6:3.2,a=d*rad,x=side*Math.cos(a),y=-Math.sin(a)
      ctx.lineWidth=d%10===0?.42:d%5===0?.34:.24
      ctx.beginPath()
      ctx.moveTo(x*(R-1.6),y*(R-1.6))
      ctx.lineTo(x*(R-1.6-long),y*(R-1.6-long))
      ctx.stroke()
      if(d%10===0&&!(d===90&&side>0)){
        ctx.save()
        ctx.translate(x*(R-14),y*(R-14))
        ctx.rotate(Math.atan2(y,x)+Math.PI/2)
        ctx.font='600 6.2px Georgia,"Times New Roman",serif'
        ctx.textAlign='center'
        ctx.textBaseline='middle'
        ctx.fillText(String(d),0,0)
        ctx.restore()
      }
    }
  }
  for(const [r,w] of [[R-1.6,.2],[R-4.8,.14],[R-19.5,.2],[inner+3.2,.14]]){
    ctx.lineWidth=w
    ctx.beginPath()
    ctx.arc(0,0,r,0,Math.PI*2)
    ctx.stroke()
  }
}
let seed=7
const chance=()=>(seed=seed*16807%2147483647)/2147483647
/** Old bronze: clouds of darker metal, fine scratches, spots. */
export function bronze(ctx:CanvasRenderingContext2D,size:number,dark=1){
  seed=7
  ctx.fillStyle='#b8934f'
  ctx.fillRect(0,0,size,size)
  const blot=(n:number,r:number,tones:string[],alpha:number)=>{
    for(let i=0;i<n;i++){
      const x=chance()*size,y=chance()*size,q=r*(.4+chance())*size
      const g=ctx.createRadialGradient(x,y,0,x,y,q)
      g.addColorStop(0,tones[i%tones.length]+Math.round(alpha*dark*255).toString(16).padStart(2,'0'))
      g.addColorStop(1,tones[i%tones.length]+'00')
      ctx.fillStyle=g
      ctx.fillRect(x-q,y-q,q*2,q*2)
    }
  }
  blot(70,.09,['#6d4f22','#d2ad62','#8a6a34'],.34)
  blot(240,.022,['#5b4120','#dcb970','#75562a'],.3)
  blot(420,.004,['#3a2912','#4c3516'],.5)
  for(let i=0;i<500;i++){
    const x=chance()*size,y=chance()*size,a=chance()*7,l=size*.03*chance()
    ctx.strokeStyle=i%2?'#f0d79a22':'#3a291222'
    ctx.lineWidth=size/2048
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(x+l*Math.cos(a),y+l*Math.sin(a))
    ctx.stroke()
  }
}
function sheet(size:number,paint:(ctx:CanvasRenderingContext2D)=>void,colour:boolean){
  const c=document.createElement('canvas')
  c.width=c.height=size
  paint(c.getContext('2d')!)
  const t=new T.CanvasTexture(c)
  if(colour)t.colorSpace=T.SRGBColorSpace
  t.anisotropy=8
  return t
}

// ---------- Shapes ----------
/** Extrudes a plate with a rounded edge and shares its normals, so light runs smoothly over it. */
function plate(shape:T.Shape,thick:number,round:number,smooth=100){
  const g=new T.ExtrudeGeometry(shape,{depth:thick-round*2,bevelEnabled:true,bevelThickness:round,bevelSize:round,bevelOffset:-round,bevelSegments:5,curveSegments:smooth})
  g.translate(0,0,round)
  g.deleteAttribute('uv')
  g.deleteAttribute('normal')
  const made=toCreasedNormals(mergeVertices(g,.001),42*rad),p=made.attributes.position,uv=new Float32Array(p.count*2)
  for(let i=0;i<p.count;i++){
    // The two faces are flat up to their edge. Averaged with the edge, the
    // long triangles of the face showed as facets under a low light.
    const z=p.getZ(i)
    // A hair of a dome, as cast metal filed by hand, lets the light run over it.
    if(z<.001||z>thick-.001){
      const up=z<.001?-1:1,nx=p.getX(i)/R*.16,ny=p.getY(i)/R*.16,l=Math.hypot(nx,ny,1)
      made.attributes.normal.setXYZ(i,nx/l,ny/l,up/l)
    }
    uv[i*2]=p.getX(i)/(R*2)+.5
    uv[i*2+1]=p.getY(i)/(R*2)+.5
  }
  made.setAttribute('uv',new T.BufferAttribute(uv,2))
  return made
}
/** Closed outline with every corner rounded to its own radius. */
function soft(points:readonly (readonly [number,number,number])[],path:T.Path){
  const n=points.length
  points.forEach(([x,y,r],i)=>{
    const [ax,ay]=points[(i+n-1)%n],[bx,by]=points[(i+1)%n]
    const la=Math.hypot(ax-x,ay-y),lb=Math.hypot(bx-x,by-y),q=Math.min(r,la*.5,lb*.5)
    const sx=x+(ax-x)/la*q,sy=y+(ay-y)/la*q
    if(i)path.lineTo(sx,sy)
    else path.moveTo(sx,sy)
    path.quadraticCurveTo(x,y,x+(bx-x)/lb*q,y+(by-y)/lb*q)
  })
  path.closePath()
}
function wheel(){
  const shape=new T.Shape()
  shape.absarc(0,0,R,0,Math.PI*2,false)
  // Four openings. The lower ones are smaller: the metal left there is the ballast.
  for(const [sx,sy] of [[1,1],[-1,1],[-1,-1],[1,-1]]){
    const out=sy>0?inner:inner-9,a0=Math.asin(arm/out),points:[number,number,number][]=[[arm,arm,9]]
    for(let i=0;i<=28;i++){
      const a=a0+(Math.PI/2-2*a0)*i/28
      points.push([out*Math.cos(a),out*Math.sin(a),i===0||i===28?0:.01])
    }
    // Rounds the two corners where the arms meet the rim.
    const first=points[1],last=points[points.length-1]
    const trim=points.slice(4,-3)
    const hole=new T.Path()
    soft([[arm,arm,9],[first[0]-.6,first[1],9],...trim,[last[0],last[1]-.6,9]].map(([x,y,r])=>[x*sx,y*sy,r] as const),hole)
    shape.holes.push(hole)
  }
  return plate(shape,8.5,1.5,140)
}
function alidade(){
  // Both ends run to a point on the line of the centre: the point marks the degree.
  const w=5,tip=dial.tip,h=11
  const half:[number,number,number][]=[[h+3,w,6],[vane+10,w,5],[tip,0,.5],[vane+10,-w,5],[h+3,-w,6]]
  const a=Math.asin(w/h),bow=(from:number,to:number)=>Array.from({length:13},(_,i)=>{
    const q=from+(to-from)*i/12
    return [h*Math.cos(q),h*Math.sin(q),.01] as [number,number,number]
  })
  const shape=new T.Shape()
  soft([...half,...bow(-a-.25,-Math.PI+a+.25),...half.map(([x,y,r])=>[-x,-y,r] as [number,number,number]),...bow(Math.PI-a-.25,a+.25)],shape)
  return plate(shape,3.6,.9,24)
}
function pinnule(){
  const shape=new T.Shape(),w=8.5
  // Across the alidade and standing out of it, with a rounded head.
  soft([[-w,0,1],[w,0,1],[w,15,6],[w*.5,20,7],[-w*.5,20,7],[-w,15,6]],shape)
  const hole=new T.Path()
  hole.absarc(0,11,1.5,0,Math.PI*2,true)
  shape.holes.push(hole)
  const g=plate(shape,2.8,.6,24)
  g.translate(0,0,-1.4)
  return g
}
/** A soft dark line under the alidade: without it the bar seems to float. */
function shade(){
  const c=document.createElement('canvas')
  c.width=512
  c.height=64
  const ctx=c.getContext('2d')!
  ctx.filter='blur(9px)'
  ctx.fillStyle='#000'
  ctx.fillRect(22,20,468,24)
  const t=new T.CanvasTexture(c)
  const mesh=new T.Mesh(new T.PlaneGeometry(R*2+6,22),new T.MeshBasicMaterial({map:t,transparent:true,opacity:.55,depthWrite:false,fog:false,toneMapped:false}))
  mesh.position.z=8.62
  return mesh
}

export function astrolabe(){
  const size=2048,k=size/(R*2)
  const placed=(ctx:CanvasRenderingContext2D,ink:string)=>{
    ctx.save()
    ctx.translate(size/2,size/2)
    ctx.scale(k,k)
    engrave(ctx,ink)
    ctx.restore()
  }
  const skin=sheet(size,ctx=>{bronze(ctx,size);placed(ctx,'#2a1c0b')},true)
  const relief=sheet(size,ctx=>{
    ctx.fillStyle='#999'
    ctx.fillRect(0,0,size,size)
    ctx.filter='blur(1px)'
    placed(ctx,'#222')
  },false)
  const wear=sheet(512,ctx=>{
    bronze(ctx,512,1.5)
    ctx.globalCompositeOperation='saturation'
    ctx.fillStyle='#888'
    ctx.fillRect(0,0,512,512)
  },false)
  const plain=sheet(1024,ctx=>bronze(ctx,1024,.8),true)
  // The lantern of the night hangs beside the eye, up and to the left. Worked
  // out here and not as a light of the scene, which would make every material
  // of the game compile again.
  const flame=uniform(0)
  const lit=(map:T.Texture,shine:number)=>{
    const way=vec3(-.16,.13,-.1).sub(positionView),far=way.length(),towards=way.div(far)
    const facing=normalView.dot(towards).max(0),half=towards.sub(positionView.normalize()).normalize()
    const gleam=normalView.dot(half).max(0).pow(26).mul(shine)
    const near=float(.105).div(far.mul(far).add(.02))
    return texture(map,uv()).rgb.mul(facing.mul(.35).add(gleam).add(.035)).mul(vec3(1,.74,.46)).mul(near).mul(flame)
  }
  const metal=(map:T.Texture,bump?:T.Texture)=>{
    const m=new T.MeshStandardNodeMaterial({map,roughnessMap:wear,roughness:.56,metalness:.92,bumpMap:bump??null,bumpScale:1.4})
    m.emissiveNode=lit(map,.85)
    // Seen edge on, bare metal takes the white of the sky. Old bronze is dull
    // there: without this the vanes and the inner edge looked like plaster.
    const mirror=m.setupSpecular.bind(m)
    m.setupSpecular=()=>{
      mirror()
      specularF90.assign(.3)
    }
    return m
  }
  const face=metal(skin,relief),bare=metal(plain)
  // The blue of the sky turns bronze green; its own tone is warmed to match the piece.
  face.color.set(0xffe2b4)
  bare.color.set(0xffd89a)
  face.envMapIntensity=1.55
  bare.envMapIntensity=1.75

  const root=new T.Group(),body=new T.Group(),bar=new T.Group()
  root.name='Astrolabio'
  const add=(to:T.Group,g:T.BufferGeometry,m:T.Material)=>{
    const mesh=new T.Mesh(g,m)
    to.add(mesh)
    return mesh
  }
  add(body,wheel(),face)
  // Pin with a domed head and the small wedge that locks it.
  const dome=add(body,new T.LatheGeometry([[0,6.2],[2.2,6],[4.1,5.1],[5.2,3.4],[5.6,1.4],[6.6,.9],[7,.3],[7,0]].reverse().map(([x,y])=>new T.Vector2(x,y)),48),bare)
  dome.rotation.x=Math.PI/2
  dome.position.z=12.4
  // Throne, shackle and ring.
  const neck=new T.Shape()
  soft([[-13,-3,1],[13,-3,1],[9,3,4],[5,6,3],[5,13,4.5],[-5,13,4.5],[-5,6,3],[-9,3,4]],neck)
  add(body,plate(neck,7,1.2,20),bare).position.set(0,R,.7)
  const bend=new T.CatmullRomCurve3([[0,0,-7],[0,6,-7.2],[0,13,-6],[0,17,0],[0,13,6],[0,6,7.2],[0,0,7]].map(p=>new T.Vector3(...p as [number,number,number])))
  add(body,new T.TubeGeometry(bend,48,1.9,14),bare).position.set(0,R+8.5,4.2)
  const pin=add(body,new T.CapsuleGeometry(1.9,15,8,18),bare)
  pin.rotation.x=Math.PI/2
  pin.position.set(0,R+8.5,4.2)
  const ring=add(body,new T.TorusGeometry(13,2.2,20,72),bare)
  ring.position.set(0,R+36.5,4.2)
  // Two turns of cord through the ring, then up out of sight.
  const rope=sheet(128,ctx=>{
    ctx.fillStyle='#b59b6e'
    ctx.fillRect(0,0,128,128)
    for(let i=-3;i<9;i++){
      const g=ctx.createLinearGradient(i*32,0,i*32+32,0)
      g.addColorStop(0,'#5e4a2c');g.addColorStop(.45,'#cdb588');g.addColorStop(1,'#5e4a2c')
      ctx.fillStyle=g
      ctx.beginPath()
      ctx.moveTo(i*32,0);ctx.lineTo(i*32+32,0);ctx.lineTo(i*32+96,128);ctx.lineTo(i*32+64,128)
      ctx.fill()
    }
  },true)
  rope.wrapS=rope.wrapT=T.RepeatWrapping
  rope.repeat.set(60,1)
  const twine=new T.MeshStandardNodeMaterial({map:rope,roughness:.95})
  twine.emissiveNode=lit(rope,0)
  const top=R+49.5
  for(const s of [-1,1]){
    const path=new T.CatmullRomCurve3([[0,-3.4,-3.6*s],[s*1.2,-1,-4.4*s],[s*2,5,-2*s],[s*1.7,16,0],[s*1.5,60,0],[s*1.5,hang*3,0]].map(p=>new T.Vector3(...p as [number,number,number])))
    add(body,new T.TubeGeometry(path,120,1.5,10),twine).position.set(0,top,4.2)
  }
  const knot=add(body,new T.TorusKnotGeometry(2.5,1.35,90,10,2,3),twine)
  knot.position.set(0,top+17,4.2)

  body.add(bar)
  add(bar,alidade(),bare).position.z=8.9
  const plateShape=pinnule()
  for(const s of [-1,1]){
    const v=add(bar,plateShape,bare)
    // Its width across the bar, its height out of the wheel.
    v.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0,1,0),new T.Vector3(0,0,1),new T.Vector3(1,0,0)))
    v.position.set(vane*s,0,12.2)
  }
  const under=shade()
  bar.add(under)
  // Hangs from the hand: turning `root` swings everything from there.
  const drop=top+hang
  body.position.y=-drop
  root.add(body)
  root.scale.setScalar(.001)
  root.traverse(o=>{o.frustumCulled=false})
  return {root,drop:drop/1000,radius:R/1000,
    /** Turns the alidade: degrees over the horizon of its upper end. `side`: -1 to the left. */
    turn(height:number,side:number){bar.rotation.z=(side<0?180-height:height)*rad},
    /** Light of a lantern on the metal, for the night. */
    lantern(on:boolean){
      flame.value=on?1:0
    }}
}
export type Astrolabe=ReturnType<typeof astrolabe>
