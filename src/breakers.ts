import * as T from 'three/webgpu'
import {foamTexture} from './spindrift.ts'
import {noise} from './noise.ts'

type Land=(x:number,z:number)=>number
type Site={x:number,z:number,west:boolean,phase:number}
type Rock={x:number,z:number,y:number,r:number,tilt:number,tint:number}
export function cliffSites(height:Land){
  const coast:Site[]=[],rocks:Rock[]=[]
  // Trace two exposed faces of Illa do Faro from open water. Break strips
  // at gaps, isolated islets and abrupt turns rather than spanning a cove.
  for(const west of [true,false]){
    const end=west?3480:-14730
    for(let a=west?2770:-15540;a<end;a+=4){
      let x=west?-15700:a,z=west?a:3830
      const dx=west?1:0,dz=west?0:-1
      let i=0
      while(i<240&&height(x,z)===0){x+=4*dx;z+=4*dz;i++}
      if(i>=240||!(height(x,z)>0))continue
      for(let d=0;d<8&&height(x,z)>0;d++){x-=dx*.5;z-=dz*.5}
      coast.push({x,z,west,phase:a*.082+2.7*noise(x/42,z/29)})
      for(const m of [7,14,24,39,55]){
        const u=x+dx*m,v=z+dz*m,y=height(u,v)
        const r=1.8+noise(u/6,v/5)*4
        if(!(y>r&&y<110)||height(u+dx*5,v+dz*5)-height(u-dx*5,v-dz*5)<2.7)continue
        if([[r,0],[-r,0],[0,r],[0,-r]].some(([a,b])=>!(height(u+a,v+b)>0)))continue
        const patch=noise(u/31,v/25)
        rocks.push({x:u,z:v,y,r,tilt:patch*.69+.17,tint:patch<.35?0x918276:patch<.6?0x696761:0xa79a87})
      }
    }
  }
  return {coast,rocks}
}

// A band of broken white water floats on the rendered sea triangles.
// Phase and width are illustrative. No seabed or tidal heights are inferred.
export function breakers(scene:T.Scene,height:Land){
  const {coast,rocks}=cliffSites(height)
  const group=new T.Group()
  group.name='Illa do Faro · acantilado atlántico'
  const mesh=new T.InstancedMesh(new T.DodecahedronGeometry(.55),
    new T.MeshStandardMaterial({roughness:.94}),rocks.length)
  const obj=new T.Object3D(),stone=new T.Color()
  rocks.forEach(({x,y,z,r,tilt,tint},i)=>{
    obj.position.set(x,y-r*.23,z)
    obj.scale.set(r*1.32,r*1.61,r*.92)
    obj.rotation.set(-tilt,.5+Math.sin(x)*.4,-.43)
    obj.updateMatrix()
    mesh.setMatrixAt(i,obj.matrix)
    mesh.setColorAt(i,stone.setHex(tint).multiplyScalar(.62+.55*Math.min(1,y/24)))
  })
  mesh.computeBoundingSphere()
  group.add(mesh)
  const g=new T.BufferGeometry(),w=7
  const pos=new T.Float32BufferAttribute(new Float32Array(coast.length*w*3),3)
  const colors=new T.Float32BufferAttribute(new Float32Array(coast.length*w*4),4)
  const uv=new T.Float32BufferAttribute(new Float32Array(coast.length*w*2),2)
  const faces:number[]=[]
  coast.forEach((p,i)=>{
    const prev=coast[i-1]
    const join=prev&&prev.west===p.west&&Math.hypot(p.x-prev.x,p.z-prev.z)<18
    for(let j=0;j<w;j++){
      const k=i*w+j
      uv.setXY(k,j/(w-1),i*.076)
      if(j&&join)faces.push(k-w-1,k-w,k-1,k-1,k-w,k)
    }
  })
  g.setIndex(faces)
  g.setAttribute('position',pos);g.setAttribute('color',colors);g.setAttribute('uv',uv)
  const foam=new T.Mesh(g,new T.MeshBasicMaterial({map:foamTexture(),transparent:true,
    vertexColors:true,depthWrite:false,side:T.DoubleSide}))
  foam.frustumCulled=false
  group.add(foam)
  scene.add(group)
  return (time:number,cx:number,cz:number,sample:(x:number,z:number)=>number|undefined)=>{
    group.visible=Math.hypot(cx+15380,cz-3290)<2850
    if(!group.visible)return
    coast.forEach(({x,z,west,phase},i)=>{
      const surge=.5+.5*Math.sin(time*1.17+phase)
      const width=7+surge*8+2*Math.cos(phase*2.1+time*.61)
      for(let j=0;j<w;j++){
        const k=i*w+j,t=j/(w-1)
        const d=.35+width*t
        const u=west?x-d:x,v=west?z:z+d
        pos.setXYZ(k,u,.095+(sample(u-cx,v-cz)??0),v)
        colors.setXYZW(k,.84,.96,1,(.6+.38*surge)*(1-.48*t))
      }
    })
    pos.needsUpdate=colors.needsUpdate=true
  }
}
