import {moonlit} from './daylight.ts'
import {batch} from './deck.ts'
import {buildPorta,lightPorta} from './porta.ts'
import {sanMartino,place} from './san-martino'
import {inland} from './tide'
import {nosaSenora} from './nosa'
import {rodasEdge,swimBuoys} from './rodas'
import {foamSheet,foamTexture} from './spindrift'
import {sandWater} from './sand-water'
import * as T from 'three/webgpu'
import {swash as beachClock} from './martino-land.ts'
import {martinoScene} from './martino-scene.ts'
import {coastRocks} from './coast-rocks.ts'
import {caboHomeScene} from './cabo-home.ts'

// Rodas: the coastline is queried on the same 8 m grid
// as the hull. The extent of the sandy reach was estimated from PNOA 1-4.
// No part of the wave wash is used as a depth or a tide observation.
export function buildCies(scene:T.Scene,height:(x:number,z:number)=>number){
  const island=new T.Group()
  island.name='Rodas · arenal y laderas'
  scene.add(island)
  const porta=new T.Group()
  porta.name='Faro da Porta · reconstrucción aproximada'
  island.add(porta)
  buildPorta(batch(porta,.03,.78),height)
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
  const foam:number[]=[],alpha:number[]=[],sheets:number[]=[]
  const edges:number[]=[]
  for(let i=0;i<=200;i++){
    const z=2010+i*4,x=rodasEdge(height,z)
    const taper=T.MathUtils.smoothstep(Math.min(i,200-i),0,16)
    edges.push(x)
    for(let j=0;j<3;j++){
      foam.push(x,0,z)
      alpha.push(.87,.94,.93,j===1?.66*taper:0)
      const k=i*3+j
      if(i&&j)sheets.push(k-4,k-3,k-1,k-1,k-3,k)
    }
  }
  const foamMap=foamTexture()
  function strip(points:number[],colors:number[],indices:number[],width:number){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,4))
    g.setIndex(indices)
    foamSheet(g)
    const uv=new Float32Array(points.length/3*2)
    for(let k=0;k<uv.length/2;k++){
      uv[2*k]=(k%width)/(width-1)
      uv[2*k+1]=Math.floor(k/width)*.173
    }
    g.setAttribute('uv',new T.BufferAttribute(uv,2))
    const material=moonlit(new T.MeshBasicMaterial({map:foamMap,vertexColors:true,
      transparent:true,depthWrite:false,side:T.DoubleSide}))
    const mesh=new T.Mesh(g,material)
    island.add(mesh)
    return g.getAttribute('position')
  }
  const wash=strip(foam,alpha,sheets,3)
  const south=sanMartino(height)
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
  }
  // The strand of San Martiño draws its own run-up. The strip only serves
  // its coarse distant model, before the fine tile arrives.
  const southWash=strip(swash,mist,ripples,3),southStrip=island.children.at(-1)!

  // The cove runs east-west. Its two rocky shoulders stop the wash.
  const cove=nosaSenora(height)
  const lace:number[]=[],spray:number[]=[],arcs:number[]=[]
  for(const [i,{x,z,fade}] of cove.line.entries()){
    for(let j=0;j<4;j++){
      lace.push(x,0,z)
      spray.push(.82,.98,.99,fade*[0,.71,.31,0][j]*(.6+random()*.4))
      const k=i*4+j
      if(i&&j)arcs.push(k-5,k-4,k-1,k-1,k-4,k)
    }
  }
  const coveFoam=strip(lace,spray,arcs,4)

  // Re-evaluate cross-shore distances on level changes only. The beach
  // mesh stays fixed as the water advances over the lower part of the sand.
  let lastLevel=0,martino:ReturnType<typeof martinoScene>|undefined,cliffs=coastRocks(scene,height)
  const home=caboHomeScene(scene,height)
  const live=edges.slice(),martinoEdges=south.edges.slice(),cala=cove.line.map(p=>p.z)
  function setShore(level:number){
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
    beachClock.value=time
    cliffs(x,z)
    home(x,z)
    if(!island.visible)return
    martino??=martinoScene(island,height)
    martino(x,z,cx,cz,time,level,surface)
    porta.visible=Math.hypot(x-lightPorta.x,z-lightPorta.z)<2400
    if(lastLevel!==level)setShore(level)
    foamMap.offset.y=time*.13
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
    southStrip.visible=distance>4400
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
