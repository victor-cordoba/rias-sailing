import * as T from 'three/webgpu'
import {Fn,abs,cameraPosition,clamp,color,dot,exp,float,max,mix,mx_fractal_noise_float,mx_noise_float,normalize,
  positionWorld,pow,reflect,sin,smoothstep,time,vec2,vec3} from 'three/tsl'
import {bodyFor,retryBody} from './crew-body.ts'
import {greetTime,type Role} from './crew-greet.ts'
import {onFeet,handsFor,type Standing} from './crew-stand.ts'
import {dolphin} from './dolphin.ts'
import {noise} from './noise.ts'
import {boatLocker} from './player-boat.ts'
import {start} from './sim.ts'
import type {SkipperId} from './skipper.ts'
import {crewSign} from './crew-sign.ts'
import {lookNumber,looks} from './crew-looks.ts'

// The pontoon at sundown, with the Cíes behind: the same picture as the
// badge. It borrows the renderer while the sailing scene waits in memory.
export const gapBetween=1.42
// Metres from the boards to the top of each greeting, with some air.
const stature:Record<SkipperId,number>={nemo:1.86,gabi:1.88,infiesta:1.96,patoso:1.94,capitan:1.88,gaspar:2.15}
type Vec=ReturnType<typeof vec3>
// The sun hangs low behind the islands, to the right of the line-up.
export const sunset=new T.Vector3(.50,.075,-1).normalize()
const sunward=vec3(sunset.x,sunset.y,sunset.z)
const ridge=(angle:ReturnType<typeof float>,seed:number)=>
  mx_fractal_noise_float(vec2(angle.mul(5.2).add(seed),seed),5,2.1,.52,1)

// Sky and islands in one function, so the water mirrors what stands there.
const heaven=Fn(([ray,sharp]:[Vec,ReturnType<typeof float>])=>{
  const up=max(ray.y,0),glow=max(dot(ray,sunward),0)
  const low=mix(color(0xffa35c),color(0xf7c79a),smoothstep(.0,.16,up))
  const high=mix(color(0x7f9fb4),color(0x1f4a68),smoothstep(.22,.85,up))
  const sky=mix(low,high,smoothstep(.03,.36,up)).toVar()
  // Bars of cloud, lit from below on the side of the sun.
  const flat=ray.xz.div(up.add(.12))
  const bank=mx_fractal_noise_float(vec2(flat.x.mul(.55),flat.y.mul(1.5)),4,2.1,.5,1)
  const cloud=smoothstep(.02,.48,bank).mul(smoothstep(.015,.10,up)).mul(.62)
  sky.assign(mix(sky,mix(color(0x6d6d80),color(0xffb27c),clamp(glow.mul(1.1).sub(.1),0,1)),cloud))
  sky.addAssign(color(0xff8a3c).mul(pow(glow,9).mul(.55)))
  sky.addAssign(color(0xffd9a0).mul(pow(glow,160).mul(1.6)))
  sky.addAssign(color(0xfff3dc).mul(smoothstep(.99984,.9999,glow).mul(14).mul(sharp)))
  // Monteagudo, Faro and San Martiño, two depths of haze.
  const angle=ray.x.div(max(abs(ray.z),.05))
  const hump=(at:number,width:number,height:number)=>exp(pow(angle.sub(at).div(width),2).negate()).mul(height)
  const shape=max(max(hump(-.46,.22,.070),hump(-.12,.13,.058)),hump(.27,.16,.050))
  const near=shape.add(ridge(angle,3.1).mul(shape).mul(.32)).sub(.006)
  const far=float(.020).add(ridge(angle.mul(.6),8.7).mul(.013))
  const front=smoothstep(0,.04,ray.z.negate())
  const edge=mix(float(.012),float(.0011),sharp)
  sky.assign(mix(sky,color(0x9d7f79),smoothstep(edge.negate(),edge,far.sub(ray.y)).mul(front).mul(.72)))
  const rock=mix(color(0x57505a),color(0x5d4a4b),clamp(ray.y.mul(12),0,1)).mul(mx_noise_float(vec2(angle.mul(38),ray.y.mul(95))).mul(.16).add(mx_noise_float(vec2(angle.mul(130),ray.y.mul(240))).mul(.10)).add(1))
  sky.assign(mix(sky,rock,smoothstep(edge.negate(),edge,near.sub(ray.y)).mul(front)))
  return sky
})

function teak(){
  const w=512,h=128,shade=new Uint8Array(w*h*4),rough=new Uint8Array(w*h*4)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    // Rows of grain drawn out along the plank, darkened in the pores.
    const wrap=(f:(u:number)=>number)=>{const t=x/w,q=Math.max(0,(t-.85)/.15);return f(t)*(1-q)+f(t-1)*q}
    const grain=wrap(u=>noise(u*7+3,y*.42)),fine=wrap(u=>noise(u*46+9,y*1.35)),wide=wrap(u=>noise(u*2.4+1,y*.07))
    const v=.50+.26*grain+.15*fine+.22*wide,k=4*(y*w+x),salt=.10*wide
    shade.set([Math.min(255,255*(v*.80+salt)),Math.min(255,255*(v*.66+salt)),Math.min(255,255*(v*.53+salt)),255],k)
    const r=255*Math.min(1,.55+.35*fine+.12*grain)
    rough.set([r,r,r,255],k)
  }
  return [shade,rough].map((data,i)=>{
    const map=new T.DataTexture(data,w,h)
    if(!i)map.colorSpace=T.SRGBColorSpace
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.magFilter=T.LinearFilter
    map.minFilter=T.LinearMipmapLinearFilter
    map.anisotropy=8
    map.generateMipmaps=map.needsUpdate=true
    return map
  })
}

export function crewStage(renderer:T.WebGPURenderer,crew:readonly SkipperId[],names:readonly string[]){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(27,1,1.4,4000)
  const trash:{dispose():void}[]=[]
  const keep=<X extends {dispose():void}>(x:X)=>{trash.push(x);return x}
  const mesh=(g:T.BufferGeometry,m:T.Material,parent:T.Object3D=scene)=>{
    const o=new T.Mesh(keep(g),m)
    o.castShadow=o.receiveShadow=true
    parent.add(o)
    return o
  }
  const {toneMappingExposure}=renderer
  renderer.toneMappingExposure=1.02

  const skyMat=keep(new T.MeshBasicNodeMaterial({side:T.BackSide,fog:false,depthWrite:false}))
  skyMat.colorNode=heaven(normalize(positionWorld.sub(cameraPosition)),float(1))
  const dome=mesh(new T.SphereGeometry(1800,48,32),skyMat)
  dome.castShadow=dome.receiveShadow=false
  dome.renderOrder=-1

  // Image based light from the same sky, closed below with the sea.
  const studio=new T.Scene(),lamp=keep(new T.MeshBasicNodeMaterial({side:T.BackSide,fog:false}))
  const ray=normalize(positionWorld)
  lamp.colorNode=mix(color(0x3a4a50),heaven(ray,float(0)),smoothstep(-.06,.02,ray.y))
  studio.add(new T.Mesh(keep(new T.SphereGeometry(50,32,24)),lamp))
  const filter=keep(new T.PMREMGenerator(renderer)),light=keep(filter.fromScene(studio,.02,.1,100))
  scene.environment=light.texture
  scene.environmentIntensity=.86

  // Low sun from behind for the rim, the bright sky of the open side of
  // the ría on the faces. Only that one draws shadows.
  const rim=new T.DirectionalLight(0xffb27c,1.7)
  rim.position.copy(sunset).setY(.34).multiplyScalar(10)
  const key=new T.DirectionalLight(0xffe2c2,3.5)
  key.castShadow=true
  key.shadow.mapSize.set(1024,1024)
  key.shadow.bias=-.0006
  key.shadow.normalBias=.02
  key.shadow.radius=5
  Object.assign(key.shadow.camera,{left:-2.6,right:2.6,top:2.6,bottom:-2.2,near:1,far:16})
  scene.add(rim,rim.target,key,key.target)

  const water=keep(new T.MeshBasicNodeMaterial({fog:false}))
  water.colorNode=Fn(()=>{
    const p=positionWorld.xz,eye=positionWorld.sub(cameraPosition),far=eye.length(),view=eye.div(far)
    const calm=float(1).div(far.mul(.055).add(1))
    type Spot=T.TSL.ShaderNodeObject<T.Node>
    const swell=(q:Spot,s:number,v:number)=>mx_noise_float(vec3(q.mul(s),time.mul(v)))
    const slope=(q:Spot)=>swell(q,.55,.35).mul(.5).add(swell(q.add(17),1.9,.6).mul(.17)).add(swell(q.add(41),6.1,1.1).mul(.045))
    const e=.06,h=slope(p),tilt=vec2(slope(p.add(vec2(e,0))).sub(h),slope(p.add(vec2(0,e))).sub(h)).div(e).mul(.17).mul(calm)
    const normal=normalize(vec3(tilt.x.negate(),1,tilt.y.negate()))
    const bounce=reflect(view,normal),up=normalize(vec3(bounce.x,abs(bounce.y).add(.012),bounce.z))
    const facing=clamp(dot(view.negate(),normal),0,1),fresnel=pow(float(1).sub(facing),5).mul(.96).add(.035)
    const glint=pow(max(dot(up,sunward),0),420).mul(5)
    const body=mix(color(0x0b2b33),color(0x1c4a4d),clamp(h.add(.4),0,1))
    return mix(body,heaven(up,float(0)),fresnel).add(color(0xffc587).mul(glint))
  })()
  // Small triangles by the pontoon: across a single huge one the depth loses
  // the few centimetres between the water and Gaspar's foam.
  const lake=new T.RingGeometry(.5,1,40,26).rotateX(-Math.PI/2),spots=lake.attributes.position
  for(let i=0;i<spots.count;i++){
    const x=spots.getX(i),z=spots.getZ(i),r=Math.hypot(x,z),k=(r-.5)*2,far=k<.001?0:1700**k
    spots.setXYZ(i,x/r*far+3,0,z/r*far+2)
  }
  const sea=mesh(lake,water)
  sea.castShadow=sea.receiveShadow=false
  const level=-.46
  sea.position.y=level

  // Teak pontoon: separate boards with a dark gap, a rubbing strake, floats.
  const last=crew.indexOf('gaspar')<0?crew.length:crew.indexOf('gaspar')
  const left=-9.4,right=(last-1)*gapBetween+1.02,front=1.35,back=-1.35
  const [grain,pores]=teak().map(keep)
  const wood=keep(new T.MeshStandardMaterial({map:grain,bumpMap:grain,bumpScale:1.1,roughnessMap:pores,roughness:1,vertexColors:true}))
  {
    const xyz:number[]=[],uv:number[]=[],rgb:number[]=[],index:number[]=[],tone=new T.Color()
    const width=.142,n=Math.floor((right-left)/width)
    for(let i=0;i<n;i++){
      const a=left+i*width+.004,b=left+(i+1)*width-.004,c=.006,y=.0025*Math.sin(i*12.9),v=.62+.4*noise(i*3.1,2)
      tone.setRGB(v*1.02,v*(.98+.04*Math.sin(i*7)),v*.95)
      const rows:[number,number][]=[[a,-.035],[a,y-c],[a+c,y],[b-c,y],[b,y-c],[b,-.035]]
      const s=xyz.length/3
      rows.forEach(([x,h],j)=>{
        for(const z of [back,front]){
          xyz.push(x,h,z)
          uv.push((z-back)/1.7+i*.37,(j<3?0:.245)+(x-a)*.3+i*.271)
          const k=h<y-c-.001?.25:1
          rgb.push(tone.r*k,tone.g*k,tone.b*k)
        }
        if(j)index.push(s+2*j-2,s+2*j-1,s+2*j,s+2*j,s+2*j-1,s+2*j+1)
      })
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.setIndex(index)
    g.computeVertexNormals()
    mesh(g,wood).name='Pantalán'
  }
  const steel=keep(new T.MeshStandardMaterial({color:0xb9c0c2,metalness:.9,roughness:.32}))
  const rubber=keep(new T.MeshStandardMaterial({color:0x14181b,roughness:.8}))
  const alloy=keep(new T.MeshStandardMaterial({color:0x8d9698,metalness:.75,roughness:.5}))
  const concrete=keep(new T.MeshStandardMaterial({color:0x7d7a72,roughness:.95}))
  const long=right-left,mid=(left+right)/2
  const slab=(w:number,h:number,d:number,x:number,y:number,z:number,m:T.Material)=>mesh(new T.BoxGeometry(w,h,d),m).position.set(x,y,z)
  slab(long,.03,2.66,mid,-.06,0,rubber)
  for(const z of [front+.03,back-.03]){
    slab(long,.17,.055,mid,-.095,z,alloy)
    slab(long,.05,.035,mid,-.06,z+Math.sign(z)*.04,rubber)
  }
  slab(.055,.17,2.76,right+.03,-.095,0,alloy)
  for(let x=right-1.1;x>left;x-=2.5)slab(1.9,.42,2.3,x,-.39,0,concrete)
  // Galvanised cleats and a coiled mooring line.
  function cleat(x:number,z:number){
    const g=new T.Group()
    g.position.set(x,0,z)
    scene.add(g)
    const bar=mesh(new T.CapsuleGeometry(.017,.23,6,12).rotateZ(Math.PI/2),steel,g)
    bar.position.y=.068
    for(const k of [-1,1])mesh(new T.CylinderGeometry(.014,.024,.07,12),steel,g).position.set(k*.05,.034,0)
    mesh(new T.BoxGeometry(.2,.008,.07),steel,g).position.y=.006
  }
  const rope=keep(new T.MeshStandardMaterial({color:0xe9dfc8,roughness:.92,bumpMap:grain,bumpScale:.8}))
  function coil(x:number,z:number){
    const points=Array.from({length:150},(_,i)=>{
      const a=i*.31,r=.055+.0011*i
      return new T.Vector3(x+r*Math.cos(a),.013+(i>120?(i-120)*.0004:0),z+r*Math.sin(a))
    })
    mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),420,.0115,7),rope)
  }
  for(let i=0;i<last;i++)cleat((i+.5)*gapBetween-.12,back+.14)
  cleat(-1.5,front-.16)
  coil(gapBetween*1.5+.1,back+.42)
  coil(-1.05,back+.5)
  // Piles that hold the pontoon, with a white cap.
  const pile=keep(new T.MeshStandardMaterial({color:0x4a4642,roughness:.88,bumpMap:pores,bumpScale:2}))
  const white=keep(new T.MeshStandardMaterial({color:0xe8e4da,roughness:.6}))
  for(const x of [-2.6,gapBetween*2.52]){
    mesh(new T.CylinderGeometry(.135,.14,3.1,24),pile).position.set(x,.35,back-.3)
    mesh(new T.ConeGeometry(.16,.16,24),white).position.set(x,1.98,back-.3)
    mesh(new T.TorusGeometry(.175,.02,8,28).rotateX(Math.PI/2),steel).position.set(x,-.05,back-.3)
  }

  // The J/80 of the free sailing scene lies alongside, sails up.
  const berth=new T.Group()
  berth.name='J/80 amarrado'
  berth.position.set(-1.0,level,-4.6)
  berth.rotation.y=-Math.PI/2+.16
  scene.add(berth)
  const moored=start('j80')
  moored.heading=0
  moored.boom=14
  boatLocker(berth)(moored,0,.12,0,'nemo',true,false)
  berth.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false})

  // Gaspar treads water off the end of the pontoon, chest to the player.
  const guest=crew.includes('gaspar')?dolphin(true):undefined
  let surfaced=false
  const pool=new T.Group(),ring=keep(new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false}))
  const berthX=(i:number)=>crew[i]==='gaspar'?right+1.12:i*gapBetween
  if(guest){
    guest.body.rotation.order='YXZ'
    guest.music.visible=true
    void guest.ready.finally(()=>surfaced=true)
    pool.position.set(berthX(crew.indexOf('gaspar')),level,.35)
    scene.add(pool)
    pool.add(guest.body)
    ring.colorNode=color(0xf4ead9)
    ring.opacityNode=Fn(()=>{
      const q=positionWorld.xz.sub(vec2(pool.position.x,pool.position.z)),r=q.length()
      const beat=sin(r.mul(15).sub(time.mul(3.4))).mul(.5).add(.5)
      const lace=mx_noise_float(vec3(q.mul(9),time.mul(.8))).mul(.5).add(.5)
      return smoothstep(.16,.24,r).mul(smoothstep(.36,1.05,r).oneMinus()).mul(beat.mul(lace).mul(.6).add(smoothstep(.27,.44,r).oneMinus().mul(lace.add(.35))).min(1))
    })()
    const foam=mesh(new T.PlaneGeometry(2.4,2.4).rotateX(-Math.PI/2),ring,pool)
    foam.position.y=.03
    foam.castShadow=foam.receiveShadow=false
  }

  // Each name stands at its own berth and only the one on show is lit.
  const look=looks[lookNumber()]
  const shown=look?names.map((name,i)=>{
    const sign=look.sign(i,name,berthX(i))
    scene.add(sign.object)
    return sign
  }):[]
  if(look)berth.visible=look.boat
  const signs=look?[]:names.map((name,i)=>{
    const sign=crewSign(name)
    sign.mesh.position.set(berthX(i)+.05,0,-.95)
    sign.mesh.renderOrder=2
    scene.add(sign.mesh)
    return sign
  })
  const foot=(id:SkipperId)=>id==='gaspar'?1.06:stature[id]-.22
  const crown=(i:number)=>look?look.top(i):Math.max(crew[i]==='gaspar'?2.03:stature[crew[i]],foot(crew[i])+signs[i].height+.02)

  const people=new Map<Role,Standing>(),asked=new Set<Role>()
  function person(id:Role){
    const ready=people.get(id)
    if(ready)return ready
    const body=bodyFor(id),own=handsFor(id)
    if(!body&&!asked.has(id)){
      asked.add(id)
      setTimeout(()=>{asked.delete(id);retryBody(id)},2500)
    }
    if(!body||!own)return
    const made=onFeet(id,body,own)
    made.group.position.x=berthX(crew.indexOf(id))
    made.group.rotation.y=Math.PI
    scene.add(made.group)
    people.set(id,made)
    return made
  }

  type View={chosen:number,slide:number,clock:number,since:number,turn:number,company:boolean}
  // The free part of the window, in pixels, that the panels leave.
  type Room={x:number,y:number,width:number,height:number}
  function draw(v:View,room:Room,w:number,h:number){
    let ready=false
    crew.forEach((id,i)=>{
      const mine=i===v.chosen,near=Math.abs(i-v.slide)
      if(id==='gaspar'){
        if(!guest)return
        pool.visible=surfaced&&(near<2.4||v.company)
        if(mine)ready=surfaced
        // Up out of the water with the greeting, then bobbing.
        const t=mine?v.since:9,rise=mine?T.MathUtils.smoothstep(t,0,.75):.72
        const over=mine?Math.exp(-Math.max(0,t-.6)*2.4)*Math.sin(Math.max(0,t-.6)*6)*.12:0
        const hail=mine?T.MathUtils.smoothstep(t,.7,1)*(1-T.MathUtils.smoothstep(t,2.9,3.4)):0
        const y=-1.25+1.78*rise+over+.03*Math.sin(v.clock*1.7)
        guest.body.position.set(0,y,0)
        guest.body.rotation.set(1.02+.03*Math.sin(v.clock*1.1),Math.PI+(mine?v.turn:0)+.16*hail*Math.sin(t*7),0)
        guest.body.rotation.z=.05*Math.sin(v.clock*.9)+.12*hail*Math.sin(t*7)
        guest.flex(v.clock*2.4,.55)
        // Nods to show the cap and laughs while he waves the flippers.
        guest.gesture(.8+.1*hail*Math.sin(t*9.5)+.03*Math.sin(v.clock*1.3),.8+.2*hail*Math.sin(t*14)+.06*Math.sin(v.clock*.8))
        return
      }
      // A phone never holds more people than it shows.
      const wanted=mine||near<.98||v.company
      const it=wanted?person(id):people.get(id)
      if(!it)return
      it.group.visible=wanted
      if(!wanted)return
      it.group.rotation.y=Math.PI+(mine?v.turn:0)
      it.pose(mine&&v.since<greetTime[id]?v.since:-1,v.clock)
      if(mine)ready=true
    })
    shown.forEach((sign,i)=>{
      const lit=T.MathUtils.clamp(1.6-Math.abs(i-v.slide)*2.6,0,1)
      sign.object.visible=lookNumber()===3?i===Math.round(v.slide):lit>0
      sign.update(i===v.chosen?v.since+.3:9,lit)
    })
    signs.forEach((sign,i)=>{
      const near=Math.abs(i-v.slide),lit=T.MathUtils.clamp(1.6-near*2.6,0,1)
      sign.mesh.visible=lit>0
      ;(sign.mesh.material as T.MeshBasicNodeMaterial).opacity=lit
      // It rises from behind the person and settles with a bounce.
      sign.mesh.scale.set(sign.width,sign.height,1)
      const t=i===v.chosen?Math.max(0,v.since+.3):9,rise=1-Math.exp(-t*9)*Math.cos(t*13)
      sign.mesh.position.y=foot(crew[i])+sign.height*(.5-.30*(1-rise))
    })
    const from=Math.floor(v.slide),to=Math.min(crew.length-1,from+1),part=v.slide-from
    const x=T.MathUtils.lerp(berthX(from),berthX(to),part)-(look?.aside??0)
    const dive=T.MathUtils.lerp(crew[from]==='gaspar'?1:0,crew[to]==='gaspar'?1:0,part)
    // Frame a person of two metres, arm up, inside the free room.
    const tall=T.MathUtils.lerp(crown(from),crown(to),part),wide=(look?.wide??1.6)+.12*dive,tan=Math.tan(camera.fov*Math.PI/360)
    const d=Math.max(tall*h/room.height,wide*h/room.width)/(2*tan)*(1+.05*Math.sin(Math.PI*Math.min(1,Math.abs(v.slide-v.chosen))))
    const cx=room.x+room.width/2-w/2,cy=room.y+room.height/2-h/2
    camera.aspect=w/h
    camera.setViewOffset(w,h,-cx,-cy,w,h)
    camera.updateProjectionMatrix()
    const eye=tall/2-.03-.07*dive
    camera.position.set(x-.04*d,eye+.12-.42*dive,d)
    camera.lookAt(x,eye-.52*dive,0)
    key.target.position.set(x,.8,0)
    key.position.set(x-3.6,4.9,6.2)
    renderer.render(scene,camera)
    return ready
  }
  // The other pages of the wardrobe leave the graphics memory with the scene.
  function dispose(){
    renderer.toneMappingExposure=toneMappingExposure
    for(const p of people.values())p.dispose()
    guest?.dispose()
    for(const s of signs)s.dispose()
    for(const s of shown)s.dispose()
    berth.traverse(o=>{
      if(!(o instanceof T.Mesh))return
      o.geometry.dispose()
      for(const m of [o.material].flat())m.dispose()
    })
    key.dispose()
    for(const t of trash)t.dispose()
  }
  return {draw,dispose,warm:person}
}
export type Stage=ReturnType<typeof crewStage>
