import * as T from 'three/webgpu'
import type {batch} from './deck.ts'

type Point=[number,number,number]
type Parts=ReturnType<typeof batch>
const steel=0xc1cdd2,alloy=0x65747e,black=0x1a252c

// Seamless over-under braid, including a coloured tracer every fourth pair.
// A 12 mm line repeats its cover over roughly 48 mm, not along the whole rope.
let yarn:T.DataTexture|undefined
export function braid(){
  if(yarn)return yarn
  const n=128,data=new Uint8Array(n*n*4)
  for(let j=0,p=0;j<n;j++)for(let i=0;i<n;i++,p+=4){
    const a=i/n*8+j/n*6,b=i/n*8-j/n*6
    const strand=(Math.floor(a)+Math.floor(b))&1?a:b
    const f=strand-Math.floor(strand)
    const sheen=.57+.39*Math.sin(f*Math.PI)+.034*Math.sin(f*8*Math.PI)
    const tracer=(Math.floor(strand)&3)===1
    data[p]=(tracer?158:255)*sheen
    data[p+1]=(tracer?179:252)*sheen
    data[p+2]=(tracer?197:243)*sheen
    data[p+3]=255
  }
  const texture=new T.DataTexture(data,n,n)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.magFilter=T.LinearFilter
  texture.generateMipmaps=true
  texture.anisotropy=4
  texture.needsUpdate=true
  yarn=texture
  return texture
}

export function cord(color=0xffffff,repeats=3){
  const map=braid().clone()
  map.repeat.y=repeats
  map.needsUpdate=true
  const mat=new T.MeshStandardMaterial({color,map,bumpMap:map,bumpScale:.00036,roughness:.69})
  mat.name='Trenza'
  return mat
}

// Parallel transport around a drum preserves the lay through successive
// turns. Fixed lines in each assembly share one indexed mesh.
export function lines(group:T.Group){
  const xyz:number[]=[],uv:number[]=[],rgb:number[]=[],normals:number[]=[],faces:number[]=[]
  const paint=new T.Color()
  function run(points:Point[],color:number,r=.006){
    const axis=new T.Vector3(),normal=new T.Vector3(),binormal=new T.Vector3(),radial=new T.Vector3()
    const p=new T.Vector3(),previous=new T.Vector3(),n=8
    paint.setHex(color)
    let length=0
    for(let j=0;j<points.length;j++){
      p.set(...points[j])
      const a=points[Math.max(0,j-1)],b=points[Math.min(points.length-1,j+1)]
      axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
      if(!j)normal.set(0,Math.abs(axis.y)<.91?1:0,Math.abs(axis.y)<.91?0:1)
      else length+=p.distanceTo(previous)
      binormal.crossVectors(axis,normal).normalize()
      normal.crossVectors(binormal,axis).normalize()
      const first=xyz.length/3
      for(let i=0;i<=n;i++){
        const angle=i*2*Math.PI/n
        radial.copy(normal).multiplyScalar(Math.cos(angle)).addScaledVector(binormal,Math.sin(angle))
        xyz.push(p.x+r*radial.x,p.y+r*radial.y,p.z+r*radial.z)
        normals.push(radial.x,radial.y,radial.z)
        uv.push(i/n,length/(8*r))
        rgb.push(paint.r,paint.g,paint.b)
        if(j&&i<n){
          const k=first+i,back=k-n-1
          faces.push(back,back+1,k,k,back+1,k+1)
        }
      }
      previous.copy(p)
    }
  }
  function finish(){
    const geometry=new T.BufferGeometry()
    for(const [key,values,size] of [['position',xyz,3],['normal',normals,3],['uv',uv,2],['color',rgb,3]] as const){
      geometry.setAttribute(key,new T.Float32BufferAttribute(values,size))
    }
    geometry.setIndex(faces)
    const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({map:braid(),bumpMap:braid(),bumpScale:.00036,vertexColors:true,roughness:.69}))
    mesh.name='Cabos de labor'
    mesh.material.name='Trenza'
    group.add(mesh)
  }
  return {run,finish}
}

type Lines=ReturnType<typeof lines>
export function sheetLead(cruiser:boolean,side:number):Point{
  return cruiser?[side*.91,1.75,-.69]:[side*.607,1.095,-.17]
}

export function fairlead(metal:Parts,[x,y,z]:Point,floor:number){
  metal.box(x,floor+.009,z,.064,.018,.189,alloy)
  for(const sign of [-1,1]){
    const px=x+sign*.021
    metal.box(px,(floor+y)*.5,z,.008,y-floor,.073,steel)
    metal.rod([px-.004,y,z],[px+.004,y,z],.037,alloy)
    metal.disc(x,floor+.018,z+sign*.075,.007,.004,steel)
  }
  metal.rod([x-.017,y,z],[x+.017,y,z],.028,black)
  metal.rod([x-.03,y,z],[x+.03,y,z],.009,steel)
}

// Bottom of the drum at y. Feed tangentially, follow the barrel upwards,
// then strip the tail through the jaws. Keep the socket open for a handle.
export function winch(metal:Parts,rig:Lines,centre:Point,r:number,feed:Point[],color:number,turns:number){
  const [x,y,z]=centre,entry=feed[feed.length-1],radius=r+.00645
  const dx=entry[0]-x,dz=entry[2]-z,full=2*Math.PI
  const start=Math.atan2(dz,dx)+Math.acos(radius/Math.hypot(dx,dz))
  const sweep=full*turns+((-start+9*full)%full)
  const count=Math.ceil(sweep*5)
  const level=y+(turns===3?.116:.122)
  for(let i=0;i<=count;i++){
    const a=start+sweep*i/count,turn=sweep*i/(count*full)
    // Allow for the sagitta of an inscribed 0.2 rad cord segment. Lead
    // the final turn outside the jaw before lifting it into the groove.
    const u=1-sweep*(1-i/count)/2.68
    const lift=T.MathUtils.smoothstep(u,.19,.76)
    const h=y+.011+turn*.013
    const w=radius+.029*T.MathUtils.smoothstep(u,.04,.37)-.020*T.MathUtils.smoothstep(u,.79,1)
    feed.push([x+w*Math.cos(a),h+(level-.009-h)*lift,z+w*Math.sin(a)])
  }
  const side=Math.sign(x)
  feed.push([x+radius+.009,level-.009,z+.081],[x+radius+.009,level-.022,z+.145],
    [x+radius,level-.089,z+.217],[x+radius-.047*side,level-.149,z+.32])
  if(turns===4&&Math.abs(x)<1){
    // Fall into the halyard bag on the aft face of the coachroof.
    feed.push([x+.04*side,1.651,1.2],[x,1.561,1.203],[x,1.487,1.197])
  }else{
    const deck=turns===3?.772:1.506
    const centreX=side*(turns===3?.785:1.07)
    const edge=turns===3?.55:3.036
    if(turns===4&&Math.abs(x)>1){
      feed.push([x+radius-side*.074,1.8,3.35],[side*1.228,1.789,3.38],[side*1.17,1.69,3.39])
    }
    const radiusX=turns===3?.067:.078
    for(let i=0;i<=55;i++){
      const a=i*Math.PI/12
      feed.push([centreX+radiusX*Math.cos(a),deck+i*.00055,edge+.154+.143*Math.sin(a)])
    }
  }
  rig.run(feed,color)
  const lip=r+.018
  metal.disc(x,level-.025,z,lip,.009,black)
  metal.disc(x,level-.002,z,lip,.009,alloy)
  metal.disc(x,level+.007,z,r-.014,.009,steel)
  // Crown, socket and the small steel balls of the bearing race.
  metal.disc(x,level+.016,z,.029,.0015,alloy)
  metal.disc(x,level+.0175,z,.022,.001,steel)
  metal.disc(x,level+.0185,z,.018,.001,black)
  metal.disc(x,y+.0005,z,r+.005,.003,steel)
  for(let i=0;i<18;i++){
    const a=i*full/18
    const u=x+(r+.003)*Math.cos(a),v=z+(r+.003)*Math.sin(a)
    metal.rod([u,level-.017,v],[u,level-.002,v],.0027,alloy)
  }
  const arm=x-lip-.004
  metal.rod([arm,y-.001,z],[arm,level+.017,z],.008,alloy)
  metal.rod([arm,level+.017,z],[x-.037,level+.017,z+.008],.009,steel)
  for(let i=0;i<8;i++){
    const a=i*full/8
    metal.disc(x+.034*Math.cos(a),level+.016,z+.034*Math.sin(a),.0028,.0013,alloy)
    metal.box(x+.018*Math.cos(a),level+.0195,z+.018*Math.sin(a),.005,.002,.005,steel)
  }
  for(let i=0;i<24;i++){
    const a=i*full/24,u=x+lip*Math.cos(a),v=z+lip*Math.sin(a)
    metal.disc(u,level-.002,v,.002,.008,steel)
  }
}

// The clew moves with the last vertex of the actual deformed sail.
// Lead both sheets outside the mast, with slack on the windward side.
export function headsailSheets(group:T.Group,cruiser:boolean){
  const n=9,rope=new T.InstancedMesh(new T.CylinderGeometry(.006,.006,1,8,1,true),cord(),n*2)
  rope.name='Escotas de foque'
  rope.instanceMatrix.setUsage(T.DynamicDrawUsage)
  rope.frustumCulled=false
  group.add(rope)
  const tip=new T.Vector3(),p=new T.Vector3(),q=new T.Vector3(),lead=new T.Vector3(),guide=new T.Vector3()
  const pose=new T.Object3D(),up=new T.Vector3(0,1,0),dir=new T.Vector3()
  const leads=[sheetLead(cruiser,-1),sheetLead(cruiser,1)]
  const port=new T.Color(cruiser?0x9b413b:0xb64a38),starboard=new T.Color(cruiser?0x2c7690:0x23608b)
  for(let i=0;i<2*n;i++)rope.setColorAt(i,i<n?port:starboard)
  return (jib:T.Group,points:T.BufferAttribute|T.InterleavedBufferAttribute,angle:number,load:number)=>{
    tip.fromBufferAttribute(points,points.count-1).applyQuaternion(jib.quaternion).add(jib.position)
    let index=0
    for(let row=0;row<2;row++){
      lead.set(...leads[row])
      const side=2*row-1
      const gz=cruiser?-1.25:-.86
      const k=(gz-tip.z)/(lead.z-tip.z)
      guide.lerpVectors(tip,lead,k)
      guide.x=side*Math.max(.17,side*guide.x)
      const sag=.008*(1-load)+.026*(1-side*Math.tanh(angle/6))
      p.copy(tip)
      for(let i=1;i<=n;i++){
        const t=i<=5?k*i/5:k+(1-k)*(i-5)/(n-5)
        if(i<=5)q.lerpVectors(tip,guide,i/5)
        else q.lerpVectors(guide,lead,(i-5)/(n-5))
        q.y-=4*t*(1-t)*sag
        pose.position.lerpVectors(p,q,.5)
        dir.subVectors(q,p)
        pose.scale.set(1,dir.length()+.001,1)
        pose.quaternion.setFromUnitVectors(up,dir.normalize())
        pose.updateMatrix()
        rope.setMatrixAt(index++,pose.matrix)
        p.copy(q)
      }
    }
    rope.instanceMatrix.needsUpdate=true
  }
}
