import * as T from 'three/webgpu'
import {attribute,smoothstep,texture,uv,vec2,vec3,vec4} from 'three/tsl'
import {bubbles} from './bubbles.ts'
import {foamLight} from './daylight.ts'
import type {State} from './sim.ts'

// Sand stirred up by a keel or a hull that ploughs the bottom. It hangs in the
// water, spreads and settles. Drawn just over the surface, which it follows.
type Puff={x:number,z:number,born:number,force:number,seed:number}
const puffs=5,cells=10,life=11,row=cells+1
export function sandCloud(scene:T.Scene){
  const g=new T.BufferGeometry(),count=puffs*row*row,faces:number[]=[]
  const position=new T.BufferAttribute(new Float32Array(3*count),3).setUsage(T.DynamicDrawUsage)
  const state=new T.BufferAttribute(new Float32Array(2*count),2).setUsage(T.DynamicDrawUsage)
  const at=new T.BufferAttribute(new Float32Array(2*count),2)
  for(let p=0;p<puffs;p++)for(let j=0;j<=cells;j++)for(let i=0;i<=cells;i++){
    const k=p*row*row+j*row+i
    at.setXY(k,2*i/cells-1,2*j/cells-1)
    if(i<cells&&j<cells)faces.push(k,k+row,k+1,k+1,k+row,k+row+1)
  }
  g.setIndex(faces)
  g.setAttribute('position',position)
  g.setAttribute('uv',at)
  // Density of each cloud, and a seed so that no two look alike.
  g.setAttribute('stir',state)
  const material=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:T.DoubleSide} as T.MeshBasicNodeMaterialParameters)
  const stir=attribute('stir','vec2'),p=uv()
  const coarse=texture(bubbles(),p.mul(.11).add(vec2(stir.y,stir.y.mul(.37)))).g
  const fine=texture(bubbles(),p.mul(.17).add(vec2(stir.y.mul(.71),stir.y))).g
  // The rim is eaten away by the same slow noise that mottles the middle.
  const edge=p.length().add(coarse.mul(.5)).add(fine.mul(.28)).sub(.3)
  const cover=smoothstep(.18,.92,edge).oneMinus().mul(stir.x).mul(fine.mul(.4).add(.68))
  material.colorNode=vec4(foamLight.mul(vec3(.56,.47,.32)),cover)
  const mesh=new T.Mesh(g,material)
  mesh.name='Arena levantada'
  mesh.frustumCulled=false
  mesh.visible=false
  scene.add(mesh)
  let clouds:Puff[]=[],last:Puff|undefined,seen:object|undefined

  function raise(s:State,force:number){
    last={x:s.x,z:s.z,born:s.time,force,seed:(s.x*.137+s.z*.071)%1}
    clouds.unshift(last)
    clouds.length=Math.min(puffs,clouds.length)
  }
  return (s:State,cx:number,cz:number,surface:(x:number,z:number)=>number)=>{
    clouds=clouds.filter(c=>s.time>=c.born&&s.time-c.born<life&&Math.hypot(c.x-s.x,c.z-s.z)<150)
    const a=s.aground
    if(a?.sand&&a.freed===undefined){
      if(a!==seen){
        seen=a
        if(a.closing>.4)raise(s,Math.min(1,.45+a.closing*.22))
      }else if(last&&Math.hypot(s.x-last.x,s.z-last.z)>1.6)raise(s,.55)
    }
    mesh.visible=clouds.length>0
    if(!mesh.visible)return
    mesh.position.set(cx,0,cz)
    for(let n=0;n<puffs;n++){
      const c=clouds[n],base=n*row*row
      const age=c?s.time-c.born:0
      const size=c?(1.6+4.6*(1-Math.exp(-age/2.4)))*(.7+.4*c.force):0
      const dense=c?.82*c.force*Math.min(1,age/.35)*(1-age/life)**1.3:0
      for(let k=0;k<row*row;k++){
        const i=base+k,x=c?c.x-cx+size*at.getX(i):0,z=c?c.z-cz+size*at.getY(i):0
        position.setXYZ(i,x,c?surface(x,z)+.025:0,z)
        state.setXY(i,dense,c?.seed??0)
      }
    }
    position.needsUpdate=state.needsUpdate=true
  }
}
