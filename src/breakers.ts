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
    }
  }
  // Place clusters in two dimensions. Seeding the same offsets on each
  // transect made artificial contour lines visible from the Freu.
  let seed=4509
  function random(){
    seed=Math.imul(seed,1664525)+1013904223|0
    return (seed>>>0)/4294967296
  }
  for(let a=-15640;a< -14700;a+=6)for(let b=2710;b<3670;b+=6){
    const x=a+6*random(),z=b+6*random(),y=height(x,z)
    if(!(y>1.5&&y<151)||(x> -15308&&z<3350))continue
    const sx=height(x+6,z)-height(x-6,z),sz=height(x,z+6)-height(x,z-6)
    const slope=Math.hypot(sx,sz)/12
    const patch=noise((x+.34*y)/33,(z-.57*y)/19)
    if(slope<.31||random()>.018+.54*patch**2+.095*Math.min(1,slope))continue
    const r=1.8+random()**1.65*6.4
    if(y<=r||[[r,0],[-r,0],[0,r],[0,-r]].some(([a,b])=>!(height(x+a,z+b)>0)))continue
    const tint=patch<.34?0x887f76:patch<.58?0xafa894:0x999082
    rocks.push({x,z,y,r,tilt:.2+patch*.59,tint})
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
    obj.position.set(x,y-r*.29,z)
    obj.scale.set(r*1.56,r*(1.39+.54*Math.cos(z)),r*1.25)
    obj.rotation.set(-tilt,.5+Math.sin(x)*.4,-.34+.37*Math.cos(z*.9))
    obj.updateMatrix()
    mesh.setMatrixAt(i,obj.matrix)
    mesh.setColorAt(i,stone.setHex(tint).multiplyScalar(.6+.6*Math.min(1,y/18)+Math.sin(z)*.13))
  })
  mesh.computeBoundingSphere()
  group.add(mesh)
  const g=new T.BufferGeometry(),w=13
  const pos=new T.Float32BufferAttribute(new Float32Array(coast.length*w*3),3)
  const colors=new T.Float32BufferAttribute(new Float32Array(coast.length*w*4),4)
  const uv=new T.Float32BufferAttribute(new Float32Array(coast.length*w*2),2)
  const faces:number[]=[]
  coast.forEach((p,i)=>{
    const prev=coast[i-1]
    const join=prev&&prev.west===p.west&&Math.hypot(p.x-prev.x,p.z-prev.z)<18
    for(let j=0;j<w;j++){
      const k=i*w+j
      // A dense crest with an irregular, thinner streak farther out.
      uv.setXY(k,j<=6?j/6:(j-7)/5,i*.076+(j>6?.32:0))
      if(j&&j!==7&&join)faces.push(k-w-1,k-w,k-1,k-1,k-w,k)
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
      const pulse=Math.cos(phase*2.1+time*.61)
      const width=9+surge*12+3*pulse
      const spread=13+10*Math.sin(phase*.33+time*.42)+5*surge
      for(let j=0;j<w;j++){
        const k=i*w+j,t=j<=6?j/6:(j-7)/5
        const d=.35+(j<=6?width*t:width+spread*t)
        const u=west?x-d:x,v=west?z:z+d
        pos.setXYZ(k,u,.095+(sample(u-cx,v-cz)??0),v)
        const opacity=j<=6?(.74+.26*surge)*(1-.27*t):(.25+.2*pulse)*(1-.48*t)
        colors.setXYZW(k,.84,.96,1,opacity)
      }
    })
    pos.needsUpdate=colors.needsUpdate=true
  }
}
