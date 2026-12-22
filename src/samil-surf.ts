import * as T from 'three/webgpu'
import {samilSurface,sandEdge} from './samil-site.ts'
import {noise} from './noise.ts'
import {foamSheet,foamTexture} from './spindrift.ts'

type Height=(x:number,z:number)=>number
type Sea=(x:number,z:number)=>number|undefined
const north=3216,south=4336,step=4
const count=1+(south-north)/step
const ease=(v:number)=>v<=0?0:v>=1?1:v*v*(3-2*v)

// Trace the selected level on the actual triangles. A change of tide
// performs this search once. All water vertices reuse the same 281 cuts.
export function samilWater(height:Height){
  const lines=new Float32Array(count)
  let previous=NaN
  function setLevel(level:number){
    if(level===previous)return
    previous=level
    for(let i=0;i<count;i++){
      const z=north+i*step,x=sandEdge(z)
      let a=x-4,b=x+36
      for(let j=0;j<13;j++){
        const u=(a+b)/2
        if(height(u,z)>level)b=u
        else a=u
      }
      lines[i]=a
    }
  }
  function tint(x:number,z:number){
    if(z<=north||z>=south||x< -4630||x> -3870)return 0
    const a=(z-north)/step,i=Math.floor(a)
    const w=lines[i]+(a-i)*(lines[i+1]-lines[i])-x
    if(w<=-10||w>=258)return 0
    return ease((w+10)/10)*ease(Math.min(z-north,south-z)/68)*(1-ease(w/(220+32*Math.cos(z*.011))))
  }
  return {lines,tint,setLevel}
}

// An advancing lace and a thinner fringe of backwash share a draw call.
// The sampled wave crest pushes the line up the actual slope. White water
// and colour are illustrative, not measured run-up or mapped bathymetry.
export function samilSurf(scene:T.Scene,height:Height){
  const {lines,tint,setLevel}=samilWater(height)
  const width=11,n=count*width
  const g=new T.BufferGeometry()
  const pos=new T.BufferAttribute(new Float32Array(3*n),3).setUsage(T.DynamicDrawUsage)
  const rgba=new T.BufferAttribute(new Float32Array(4*n),4).setUsage(T.DynamicDrawUsage)
  const uv=new T.BufferAttribute(new Float32Array(2*n),2)
  const faces:number[]=[],energy=new Float32Array(count),slope=new Float32Array(count)
  for(let i=0;i<count;i++){
    const z=north+step*i
    energy[i]=ease(Math.min(i,count-1-i)/17)*(.56+.44*noise(19,i/6))
    slope[i]=(sandEdge(z+1)-sandEdge(z-1))*.5
    for(let j=0;j<width;j++){
      const k=i*width+j
      uv.setXY(k,j<6?j/5:(j-6)/4,(j<6?.044:.031)*z+.23*noise(i/8,5))
      if(i&&j&&j!==6)faces.push(k-width-1,k-width,k-1,k-1,k-width,k)
    }
  }
  g.setIndex(faces)
  g.setAttribute('position',pos)
  g.setAttribute('color',rgba)
  g.setAttribute('uv',uv)
  const foam=foamTexture(true)
  const material=new T.MeshBasicMaterial({map:foam,transparent:true,depthWrite:false,vertexColors:true,side:T.DoubleSide})
  const mesh=new T.Mesh(foamSheet(g),material)
  mesh.name='Samil · retorno del agua'
  mesh.frustumCulled=false
  mesh.visible=false
  scene.add(mesh)

  function update(cx:number,cz:number,time:number,level:number,from:number,chop:number,sea:Sea,visibility:number){
    mesh.visible=visibility>0
    if(!mesh.visible)return
    material.opacity=visibility
    setLevel(level)
    const angle=from*Math.PI/180,dx=-Math.sin(angle),dz=Math.cos(angle)
    const power=ease(chop/1.46)
    foam.offset.y=time*.046
    for(let i=0;i<count;i++){
      const z=north+i*step,x=lines[i],m=slope[i]
      const onshore=Math.max(0,(dx-dz*m)/Math.hypot(1,m))
      const strength=(.18+.82*onshore)*power
      const run=(sea(x-3-cx,z-cz)??level)-level
      const crest=ease(.48+run*1.87)
      const spread=.7+strength*(1.4+crest*1.83)+crest*.78
      const rise=.27+Math.max(-.82,Math.min(2.5,run*7.8))+spread*.38
      const opacity=energy[i]*(.2+.8*strength)*(.47+.53*crest)
      for(let j=0;j<width;j++){
        const k=i*width+j,inner=j<6,w=inner?j/5:(j-6)/4
        const u=x+(inner?rise-spread*(w*1.7):-.6-spread*(.44+1.75*w))
        const water=sea(u-cx,z-cz)??level
        // Height used for contact clamps the sea to zero. At a trough
        // sample the signed beach skirt instead of truncating the ribbon.
        const ground=height(u,z)
        const y=Math.max(water,ground>0?ground:samilSurface(u,z,0))
        pos.setXYZ(k,u,y+.043+(inner?.055*strength*Math.sin(w*Math.PI):0),z)
        rgba.setXYZW(k,.83,.94,.93,opacity*(inner?1:.47)*(1-w*.26))
      }
    }
    pos.needsUpdate=rgba.needsUpdate=true
  }
  return {mesh,update,tint}
}
