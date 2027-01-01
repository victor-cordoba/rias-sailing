import * as T from 'three/webgpu'
import {attribute,cameraWorldMatrix,positionLocal,smoothstep,texture,uv,vec2,vec3,vec4} from 'three/tsl'
import {bubbles} from './bubbles.ts'
import {foamLight} from './daylight.ts'
import {foamSheet} from './spindrift.ts'
import {rad,type State} from './sim.ts'

// El agua que levanta A Voadora. A 70 nudos recorre 36 m por segundo: los
// golpes sueltos de la proa de un velero saldrían a saltos. Aquí cada copo
// nace en un punto del casco, se queda con el agua y vuelve a nacer, de modo
// que los dos abanicos y el chorro de popa son continuos a cualquier velocidad.
const sheets=560,jet=300,count=sheets+jet,life=.95
const dice=(i:number,k:number)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v)}

export function launchSpray(parent:T.Object3D){
  const g=new T.BufferGeometry(),faces:number[]=[]
  const buffer=(size:number)=>new T.BufferAttribute(new Float32Array(count*4*size),size).setUsage(T.DynamicDrawUsage)
  const p=buffer(3),puff=buffer(4),corner=buffer(2)
  for(let i=0;i<count;i++){
    const k=4*i
    faces.push(k,k+1,k+2,k,k+2,k+3)
    for(let j=0;j<4;j++){
      corner.setXY(k+j,j===0||j===3?1:-1,j<2?1:-1)
      puff.setW(k+j,i*.7548777%1*6.283)
    }
  }
  g.setIndex(faces)
  g.setAttribute('position',p)
  g.setAttribute('puff',puff)
  g.setAttribute('uv',corner)
  const material=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true} as T.MeshBasicNodeMaterialParameters)
  const data=attribute('puff','vec4'),at=uv()
  material.positionNode=positionLocal.add(cameraWorldMatrix.mul(vec4(vec2(at.x.mul(data.x),at.y.mul(data.y)),0,0)).xyz)
  const grain=texture(bubbles(),at.mul(.3).add(vec2(data.w.mul(.31),data.w.mul(.17)))).r
  const body=at.dot(at).oneMinus().max(0),torn=data.z.oneMinus().mul(.6).add(.2)
  const cover=smoothstep(torn,torn.add(.92),body.mul(.66).add(grain.mul(.58))).mul(data.z).mul(smoothstep(0,.35,body))
  material.colorNode=vec4(foamLight.mul(vec3(.9,.97,.98)).mul(grain.mul(.2).add(.8)),cover)
  const mesh=new T.Mesh(foamSheet(g),material)
  mesh.name='Espuma · A Voadora'
  mesh.frustumCulled=false
  mesh.visible=false
  parent.add(mesh)
  // Birth of each flake: where, how it leaves and when.
  const born=new Float64Array(count).fill(-9),seed=new Float32Array(count*7)
  let last:{x:number,z:number,time:number}|undefined
  function clear(){
    born.fill(-9)
    last=undefined
    mesh.visible=false
  }
  /** `rise` es cuánto vuela el casco y `plane`, cuánto va fuera del agua. */
  function draw(s:State,plane:number,surface:(x:number,z:number)=>number){
    const now=s.time,speed=Math.abs(s.speed),dt=last?now-last.time:0
    if(!last||dt<0||dt>.6){born.fill(-9);last={x:s.x,z:s.z,time:now}}
    // Nothing in the air; a slap throws twice the water.
    const l=s.launch!,slap=l.blow*Math.exp(-5*l.slap)
    const force=l.air>.45?0:Math.min(1,Math.max(0,speed-2.5)/20)*(1+.75*slap),h=s.heading*rad,dx=Math.sin(h),dz=-Math.cos(h)
    const fast=Math.min(1.5,.55+speed/45),bank=s.heel*rad
    // The blink after a slap: every flake is born again, all along the landing.
    const burst=dt>0&&l.slap<=dt+1/60&&l.blow>.1
    // Very fast, the plume travels with her instead of staying behind as dots.
    const tow=.42*Math.min(1,Math.max(0,speed-36)/90)
    let live=false
    for(let i=0;i<count;i++){
      const phase=i/count*life*7.31%life,due=burst?now-dt*(i*.618%1):Math.floor((now-phase)/life)*life+phase
      if(born[i]<due-.001&&due>last!.time-.0001&&force>.02){
        // Born between two frames, where the hull was at that very moment.
        const k=dt>0?Math.min(1,Math.max(0,(due-last!.time)/dt)):1,n=Math.floor(now/life)
        const a=dice(i,n%89+1),b=dice(i,n%83+91),c=dice(i,n%79+181)
        const bx=last!.x+(s.x-last!.x)*k,bz=last!.z+(s.z-last!.z)*k
        let side:number,aft:number,out:number,up:number,carry:number,size:number
        if(i<sheets){
          const hand=i%2?1:-1
          // Leaning on one side, that sheet grows and the other fades.
          const lean=Math.max(.25,1+1.9*hand*bank)
          aft=-1.6+3.4*plane+2.1*a
          side=hand*(1.02+.22*a)
          out=hand*(1.6+4.6*b)*force*lean
          up=(.7+2.7*c*c+.6*b)*force*Math.sqrt(lean)*fast
          carry=.5-.22*a+tow
          size=.11+.15*c
        }else{
          aft=4.75
          side=(a-.5)*1.9
          out=side*(.5+1.1*b)*force
          up=(1.1+4.1*c*Math.sqrt(1-Math.abs(a-.5)*1.6))*force*fast
          carry=.34+.12*b+tow
          size=.15+.17*b
        }
        // Two in five are drops, not mist: small, bright and thrown further.
        const drop=i*.7320508%1<.4
        if(drop){size*=.17;up*=1.3;out*=1.25}
        if(burst){out=out*(1.3+1.2*l.blow)+(b-.5)*4*l.blow;up*=1+.45*l.blow*c}
        const at=i*7
        seed[at]=bx-aft*dx-side*dz
        seed[at+1]=bz-aft*dz+side*dx
        seed[at+2]=dx*s.speed*carry-dz*out
        seed[at+3]=dz*s.speed*carry+dx*out
        seed[at+4]=up
        seed[at+5]=size*(.7+.5*force)*(1+1.1*tow)
        seed[at+6]=Math.min(1,.35+force)
        born[i]=due
      }
      const age=now-born[i],q=4*i
      if(age<0||age>=life){
        for(let j=0;j<4;j++)puff.setXYZ(q+j,0,0,0)
        continue
      }
      live=true
      const at=i*7,f=age/life,drag=(1-Math.exp(-2.1*age))/2.1
      const x=seed[at]+seed[at+2]*drag,z=seed[at+1]+seed[at+3]*drag
      const y=surface(x,z)+.06+Math.max(-.02,seed[at+4]*age-4.4*age*age)
      const radius=seed[at+5]*(i*.7320508%1<.4?1:.6+1.9*Math.sqrt(f)),cover=(i*.7320508%1<.4?1:.7)*Math.min(1,age*18)*(1-f)**1.25*seed[at+6]
      for(let j=0;j<4;j++){
        p.setXYZ(q+j,x,y,z)
        puff.setXYZ(q+j,radius,radius*.86,cover)
      }
    }
    last={x:s.x,z:s.z,time:now}
    mesh.visible=live
    if(live)p.needsUpdate=puff.needsUpdate=true
  }
  return {draw,clear}
}
