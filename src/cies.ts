import {sanMartino,place} from './san-martino'
import {inland} from './tide'
import {nosaSenora} from './nosa'
import {rodasEdge,swimBuoys} from './rodas'
import {sandWater} from './sand-water'
import * as T from 'three/webgpu'

// Rodas: the coastline is queried on the same 8 m grid
// as the hull. The extent of the sandy reach was estimated from PNOA 1-4.
// No part of the wave wash is used as a depth or a tide observation.
export function buildCies(scene:T.Scene,height:(x:number,z:number)=>number){
  const island=new T.Group()
  island.name='Rodas · arenal y laderas'
  scene.add(island)
  let seed=35971
  function random(){
    seed=Math.imul(1664525,seed)+1013904223|0
    return (seed>>>0)/4294967296
  }
  const markers=swimBuoys(height)
  const floats=new T.InstancedMesh(new T.SphereGeometry(.44,12,8),
    new T.MeshStandardMaterial({color:0xffc324,roughness:.47}),markers.length)
  floats.instanceMatrix.setUsage(T.DynamicDrawUsage)
  floats.name='Rodas · boyas de baño simuladas'
  const buoyMatrix=new T.Matrix4()
  floats.frustumCulled=false
  island.add(floats)
  const sand:number[]=[],tones:number[]=[],faces:number[]=[]
  const foam:number[]=[],alpha:number[]=[],sheets:number[]=[]
  const edges:number[]=[]
  const dry=new T.Color(0xe7d8b4),damp=new T.Color(0x98876c)
  for(let i=0;i<=200;i++){
    const z=2010+i*4,x=rodasEdge(height,z)
    const taper=T.MathUtils.smoothstep(Math.min(i,200-i),0,16)
    edges.push(x)
    // Fade into the high beach, keeping the two headlands visible.
    for(let j=0;j<=16;j++){
      const u=x-3.2*j,y=height(u,z)
      const opacity=taper*(1-T.MathUtils.smoothstep(y,3,6))*
        (1-T.MathUtils.smoothstep(j,10,16))
      const color=damp.clone().lerp(dry,T.MathUtils.smoothstep(y,.04,.92))
      color.multiplyScalar(.93+random()*.1)
      tones.push(color.r,color.g,color.b,opacity)
      sand.push(u,y+.052,z)
      const k=i*17+j
      if(i&&j)faces.push(k-18,k-17,k-1,k-1,k-17,k)
    }
    for(let j=0;j<3;j++){
      foam.push(x,0,z)
      alpha.push(.87,.94,.93,j===1?.66*taper:0)
      const k=i*3+j
      if(i&&j)sheets.push(k-4,k-3,k-1,k-1,k-3,k)
    }
  }
  const wetSand:((level:number)=>void)[]=[]
  function strip(points:number[],colors:number[],indices:number[],lit:boolean){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,4))
    if(lit){
      const tint=g.getAttribute('color')
      wetSand.push(level=>{
        for(let i=0;i<tint.count;i++){
          const rise=points[i*3+1]-level
          const wet=level===0?0:1-T.MathUtils.smoothstep(rise,.12,1.12)
          tint.setXYZ(i,colors[i*4]*(1-.47*wet),colors[i*4+1]*(1-.48*wet),colors[i*4+2]*(1-.5*wet))
        }
        tint.needsUpdate=true
      })
    }
    g.setIndex(indices)
    g.computeVertexNormals()
    const parameters={vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}
    const material=lit?new T.MeshStandardMaterial({...parameters,roughness:.97}):
      new T.MeshBasicMaterial(parameters)
    const mesh=new T.Mesh(g,material)
    island.add(mesh)
    return g.getAttribute('position')
  }
  strip(sand,tones,faces,true)
  const wash=strip(foam,alpha,sheets,false)
  const south=sanMartino(height)
  const beach:number[]=[],sandTint:number[]=[],triangles:number[]=[]
  const swash:number[]=[],mist:number[]=[],ripples:number[]=[]
  for(let i=0;i<south.edges.length;i++){
    const t=i*4-200
    const fade=1-T.MathUtils.smoothstep(Math.abs(t),154,200)
    for(let j=0;j<3;j++){
      const {x,z}=place(t,south.edges[i])
      swash.push(x,0,z)
      mist.push(.8,.98,.96,j===1?fade*(.48+.28*random()):0)
      const n=i*3+j
      if(i&&j)ripples.push(n-4,n-3,n-1,n-1,n-3,n)
    }
    for(let j=0;j<=10;j++){
      const {x,z}=place(t,south.edges[i]-j*3.2),y=height(x,z)
      const opacity=fade*(1-T.MathUtils.smoothstep(y,2.2,5))*(1-T.MathUtils.smoothstep(j,6,10))
      const shade=damp.clone().lerp(dry,T.MathUtils.smoothstep(y,.08,1.05))
      shade.multiplyScalar(.89+.14*random())
      beach.push(x,y+.055,z)
      sandTint.push(shade.r,shade.g,shade.b,opacity)
      const n=i*11+j
      if(i&&j)triangles.push(n-12,n-11,n-1,n-1,n-11,n)
    }
  }
  strip(beach,sandTint,triangles,true)
  const southWash=strip(swash,mist,ripples,false)

  // The cove runs east-west. Its two rocky shoulders stop the wash.
  const cove=nosaSenora(height)
  const strand:number[]=[],grain:number[]=[],beds:number[]=[]
  const lace:number[]=[],spray:number[]=[],arcs:number[]=[]
  for(const [i,{x,z,fade}] of cove.line.entries()){
    for(let j=0;j<=11;j++){
      const v=z-j*2,y=height(x,v)
      const opacity=fade*(1-T.MathUtils.smoothstep(y,2,5))*(1-T.MathUtils.smoothstep(j,7,11))
      const shade=damp.clone().lerp(dry,T.MathUtils.smoothstep(y,.04,1.24))
      shade.multiplyScalar(.92+.13*random())
      grain.push(shade.r,shade.g,shade.b,opacity)
      strand.push(x,y+.06,v)
      const k=i*12+j
      if(i&&j)beds.push(k-13,k-12,k-1,k-1,k-12,k)
    }
    for(let j=0;j<4;j++){
      lace.push(x,0,z)
      spray.push(.82,.98,.99,fade*[0,.71,.31,0][j]*(.6+random()*.4))
      const k=i*4+j
      if(i&&j)arcs.push(k-5,k-4,k-1,k-1,k-4,k)
    }
  }
  strip(strand,grain,beds,true)
  const coveFoam=strip(lace,spray,arcs,false)

  // Re-evaluate cross-shore distances on level changes only. The beach
  // mesh stays fixed as the water advances over the lower part of the sand.
  let lastLevel=0
  const live=edges.slice(),martinoEdges=south.edges.slice(),cala=cove.line.map(p=>p.z)
  function setShore(level:number){
    for(const recolor of wetSand)recolor(level)
    for(let i=0;i<edges.length;i++){
      live[i]=edges[i]-inland(height,edges[i],2010+i*4,-1,0,level,47)
    }
    for(let i=0;i<south.edges.length;i++){
      const {x,z}=place(i*4-200,south.edges[i])
      martinoEdges[i]=south.edges[i]-inland(height,x,z,-Math.SQRT1_2,Math.SQRT1_2,level,32)
    }
    for(const [i,{x,z}] of cove.line.entries())cala[i]=z-inland(height,x,z,0,-1,level,22)
    lastLevel=level
  }
  function animate(x:number,z:number,time:number,cx:number,cz:number,
    surface:(x:number,z:number)=>number|undefined,level=0){
    const distance=Math.hypot(x+14300,z-2400)
    island.visible=distance<4700
    if(!island.visible)return
    if(lastLevel!==level)setShore(level)
    // Soft floats follow the same triangle as the wake and the school
    // buoy at any tide level. Keep their centres tied to chart coordinates.
    floats.visible=distance<1800
    if(floats.visible){
      for(let i=0;i<markers.length;i++){
        const b=markers[i]
        const y=surface(b.x-cx,b.z-cz)??level
        floats.setMatrixAt(i,buoyMatrix.makeTranslation(b.x,y+.13,b.z))
      }
      floats.instanceMatrix.needsUpdate=true
    }
    for(let i=0;i<edges.length;i++){
      const v=2010+i*4
      const front=1.8+1.2*Math.sin(time*1.6+v*.075)+.48*Math.sin(time*3+v*.31)
      for(let j=0;j<3;j++){
        const u=live[i]+front+(j-1)*(1.2+.5*Math.sin(time+v))
        wash.setXYZ(i*3+j,u,(surface(u-cx,v-cz)??0)+.07,v)
      }
    }
    wash.needsUpdate=true
    for(let i=0;i<south.edges.length;i++){
      const t=i*4-200
      const pulse=Math.sin(time*1.21+t*.031)+.42*Math.sin(t*.19-time*1.49)
      for(let j=0;j<3;j++){
        const {x:u,z:v}=place(t,martinoEdges[i]+2.9+1.14*pulse+(j-1)*2.1)
        southWash.setXYZ(i*3+j,u,(surface(u-cx,v-cz)??0)+.084,v)
      }
    }
    southWash.needsUpdate=true
    for(const [i,{x:u}] of cove.line.entries()){
      const pulse=.93*Math.sin(1.32*time+.076*u)+.49*Math.sin(.21*u-.86*time)
      for(let j=0;j<4;j++){
        const v=cala[i]+1.65+pulse+j*(.82+.27*Math.sin(time+u*.26))
        coveFoam.setXYZ(i*4+j,u,(surface(u-cx,v-cz)??0)+.083,v)
      }
    }
    coveFoam.needsUpdate=true
  }
  const rodas=sandWater(live)
  return {animate,tint:(x:number,z:number)=>z<3000?rodas(x,z):z<3500?cove.tint(x,z,cala):south.tint(x,z,martinoEdges)}
}
