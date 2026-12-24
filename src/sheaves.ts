import * as T from 'three/webgpu'

// Every turning wheel of one boat shares a single instanced draw. The
// caller gives the hub and the axis in hull coordinates each frame, so a
// block keeps working after another module moves it.
// Unit geometry: the bottom of the groove is at radius 1 and the axis is Y.
export const flange=1.3,cheek=.34
const metal=0xb9c3c8,dark=0x20282d,bore=0x0d1215

function wheel(){
  const half:[number,number][]=[[.2,cheek],[flange,cheek],[flange,.27],[1.03,.07],[1,0]]
  const profile=half.concat(half.slice(0,-1).reverse().map(([r,h]):[number,number]=>[r,-h]))
  const rim=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),20)
  const xyz:number[]=[],normals:number[]=[],rgb:number[]=[],faces:number[]=[]
  const tint=new T.Color(),v=new T.Vector3()
  function add(part:T.BufferGeometry,colour:(i:number)=>number){
    const first=xyz.length/3,{position:p,normal:n}=part.attributes
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i)
      xyz.push(v.x,v.y,v.z)
      v.fromBufferAttribute(n,i)
      normals.push(v.x,v.y,v.z)
      tint.setHex(colour(i))
      rgb.push(tint.r,tint.g,tint.b)
    }
    const index=part.index!
    for(let i=0;i<index.count;i++)faces.push(first+index.getX(i))
    part.dispose()
  }
  // Pale flanges with a dark groove, as on a moulded ball-bearing sheave.
  add(rim,i=>{const k=i%profile.length;return k>=2&&k<=6?dark:metal})
  // Five lightening holes and one painted index mark on each face. They
  // are the only parts that show whether the wheel is turning.
  for(const side of [-1,1]){
    for(let i=0;i<5;i++){
      const a=i*2*Math.PI/5,hole=new T.CircleGeometry(.13,10)
      hole.rotateX(-side*Math.PI/2)
      hole.translate(.78*Math.cos(a),side*(cheek+.004),.78*Math.sin(a))
      add(hole,()=>bore)
    }
    const mark=new T.CircleGeometry(.06,8)
    mark.rotateX(-side*Math.PI/2)
    mark.translate(1.08*Math.cos(.63),side*(cheek+.004),1.08*Math.sin(.63))
    add(mark,()=>0xd9482f)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geometry.setIndex(faces)
  return geometry
}

/** Turn of a wheel, in radians, after `length` metres of rope ran over it. */
export const turnOf=(length:number,radius:number)=>length/radius

export function sheaves(parent:T.Object3D,count:number,name:string){
  const material=new T.MeshStandardMaterial({metalness:.32,roughness:.42,vertexColors:true})
  const mesh=new T.InstancedMesh(wheel(),material,count)
  mesh.name=name
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  parent.add(mesh)
  const pose=new T.Object3D(),up=new T.Vector3(0,1,0),spin=new T.Quaternion()
  // Hide the wheels that a boat has not placed yet.
  pose.scale.setScalar(0)
  pose.updateMatrix()
  for(let i=0;i<count;i++)mesh.setMatrixAt(i,pose.matrix)
  /** `radius` is the bottom of the groove and `width` the whole wheel. */
  function set(i:number,hub:T.Vector3,axis:T.Vector3,radius:number,turn:number,width=radius*2*cheek){
    pose.position.copy(hub)
    pose.quaternion.setFromUnitVectors(up,axis).multiply(spin.setFromAxisAngle(up,turn))
    pose.scale.set(radius,width/(2*cheek),radius)
    pose.updateMatrix()
    mesh.setMatrixAt(i,pose.matrix)
    mesh.instanceMatrix.needsUpdate=true
  }
  return {mesh,set}
}

// Two side plates, the axle and a pin at each end of the plates. One
// instanced draw per boat, for the blocks that swivel with their rope.
// Unit geometry as above, with the head of the block towards +X.
function shell(){
  const parts:T.BufferGeometry[]=[]
  for(const side of [-1,1]){
    const plate=new T.BoxGeometry(3.5,.08,.62)
    plate.translate(0,side*(cheek+.1),0)
    parts.push(plate)
  }
  parts.push(new T.CylinderGeometry(.27,.27,2*cheek+.36,12))
  for(const x of [-1.62,1.62]){
    const pin=new T.CylinderGeometry(.15,.15,2*cheek+.3,8)
    pin.translate(x,0,0)
    parts.push(pin)
  }
  const xyz:number[]=[],normals:number[]=[],faces:number[]=[]
  for(const part of parts){
    const first=xyz.length/3
    xyz.push(...part.attributes.position.array)
    normals.push(...part.attributes.normal.array)
    const index=part.index!
    for(let i=0;i<index.count;i++)faces.push(first+index.getX(i))
    part.dispose()
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  geometry.setIndex(faces)
  return geometry
}

export function shells(parent:T.Object3D,count:number,name:string,color=0x2a343a){
  const mesh=new T.InstancedMesh(shell(),new T.MeshStandardMaterial({color,metalness:.25,roughness:.5}),count)
  mesh.name=name
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  parent.add(mesh)
  const m=new T.Matrix4(),x=new T.Vector3(),y=new T.Vector3(),z=new T.Vector3()
  m.makeScale(0,0,0)
  for(let i=0;i<count;i++)mesh.setMatrixAt(i,m)
  /** `head` points from the hub to the fitting that carries the block. */
  function set(i:number,hub:T.Vector3,axis:T.Vector3,head:T.Vector3,radius:number,width=radius*2*cheek){
    y.copy(axis).normalize()
    x.copy(head).addScaledVector(y,-head.dot(y)).normalize()
    z.crossVectors(x,y)
    const w=width/(2*cheek)
    m.set(x.x*radius,y.x*w,z.x*radius,hub.x,
      x.y*radius,y.y*w,z.y*radius,hub.y,
      x.z*radius,y.z*w,z.z*radius,hub.z,0,0,0,1)
    mesh.setMatrixAt(i,m)
    mesh.instanceMatrix.needsUpdate=true
  }
  return {mesh,set}
}
