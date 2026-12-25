import * as T from 'three/webgpu'
import {attribute,cameraWorldMatrix,positionLocal,smoothstep,texture,uv,vec2,vec3,vec4} from 'three/tsl'
import {bubbles} from './bubbles.ts'
import {foamLight} from './daylight.ts'
import {foamSheet} from './spindrift.ts'
import type {Impact} from './seaway.ts'

// The white water thrown up when the bow drops into a wave. In regatta
// footage it is a cloud that opens to both sides, taller to leeward, and
// is gone within a second. Between two blows the bow runs almost clean.
// Each blow keeps its own seeds, so a paused game holds the same spray.
// The stern does the same with less strength: it sits down, and the water
// spills out across the whole transom instead of flying off a sharp stem.
export function bowBurst(parent:T.Object3D,rival=false,stern=false){
  const blows=stern?2:rival?2:4,puffs=stern?64:rival?20:96,count=blows*puffs
  const g=new T.BufferGeometry(),faces:number[]=[]
  const buffer=(size:number)=>new T.BufferAttribute(new Float32Array(count*4*size),size).setUsage(T.DynamicDrawUsage)
  const p=buffer(3),puff=buffer(4),corner=buffer(2)
  for(let i=0;i<count;i++){
    const k=4*i,seed=i*.7548777%1,turn=seed*6.283
    faces.push(k,k+1,k+2,k,k+2,k+3)
    for(let j=0;j<4;j++){
      const a=j*Math.PI/2+Math.PI/4
      corner.setXY(k+j,Math.SQRT1_2*Math.cos(a)*2,Math.SQRT1_2*Math.sin(a)*2)
      puff.setW(k+j,turn)
    }
  }
  g.setIndex(faces)
  g.setAttribute('position',p)
  // Half size, stretch along the flight, opacity and a fixed seed.
  g.setAttribute('puff',puff)
  g.setAttribute('uv',corner)
  const material=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true} as T.MeshBasicNodeMaterialParameters)
  const data=attribute('puff','vec4'),at=uv()
  const flat=vec2(at.x.mul(data.x),at.y.mul(data.y))
  material.positionNode=positionLocal.add(cameraWorldMatrix.mul(vec4(flat,0,0)).xyz)
  const grain=texture(bubbles(),at.mul(.34).add(vec2(data.w.mul(.31),data.w.mul(.17)))).r
  const body=at.dot(at).oneMinus().max(0)
  // It tears from the rim inwards as it thins out: rags, never round balls.
  const torn=data.z.oneMinus().mul(.62).add(.3)
  const cover=smoothstep(torn,torn.add(.58),body.mul(.62).add(grain.mul(.62))).mul(data.z.mul(.7).add(.3)).mul(smoothstep(0,.25,body)).mul(smoothstep(0,.05,data.z))
  material.colorNode=vec4(foamLight.mul(vec3(.9,.97,.98)).mul(grain.mul(.2).add(.8)),cover)
  const mesh=new T.Mesh(foamSheet(g),material)
  mesh.name=stern?'Golpe de mar · popa':'Golpe de mar · proa'
  mesh.frustumCulled=false
  mesh.visible=false
  parent.add(mesh)
  const dice=(i:number,k:number)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v)}

  return (impacts:readonly Impact[],now:number,scale:number,offset:number,surface:(x:number,z:number)=>number,
    entry:(aft:number,side:number)=>number)=>{
    let live=false
    for(let b=0;b<blows;b++){
      const hit=impacts[b],age=hit?now-hit.time:9
      const root=Math.sqrt(scale)
      for(let i=0;i<puffs;i++){
        const k=4*(b*puffs+i),r=dice(i,1),q=dice(i,2),w=dice(i,3),late=.12*q
        // Blows differ: the clock of each one shuffles who flies higher.
        const luck=hit?dice(i,hit.time%97):0,t=age-late,force=hit?.35+.65*hit.strength:0
        const up=(1.2+3.1*luck*luck+.7*w)*force*root,life=.34+up/5
        if(!hit||t<=0||t>=life){
          for(let j=0;j<4;j++)puff.setXYZ(k+j,0,0,0)
          continue
        }
        live=true
        const side=i%2?1:-1,lee=1+.75*Math.max(-.6,Math.min(.6,-side*hit.side*2))
        const fine=w>.5,drag=(1-Math.exp(-1.6*t))/1.6
        const f=t/life,radius=scale*(fine?.014+.026*luck:(.1+.17*r)*(.55+1.2*Math.sqrt(f)))*(.7+.45*force)
        const along=hit.speed*.62*drag+scale*(.1-1.15*q*q)
        // The hull keeps coming: the water is pushed out by its side.
        const wall=entry(Math.max(0,hit.speed*t-along),side)+.45*radius
        const out=side*(wall+(.4+1.9*r)*force*lee*root*drag)
        if(stern){
          // Across the transom, lower to windward, left behind by the boat.
          const wide=entry(0,side),at=side*wide*Math.sqrt(q)*1.04,low=Math.min(1.35,lee)
          const back=.2*scale+(.4+1.6*r)*force*root*drag,ride=hit.speed*drag
          const spill=side*(.25+.7*w)*force*root*drag*Math.sqrt(q)
          const px=hit.x+hit.dx*(ride*.72-back)-hit.dz*(at+spill+offset),pz=hit.z+hit.dz*(ride*.72-back)+hit.dx*(at+spill+offset)
          const rise=.7*up*low**.5,py=surface(px,pz)+.17*scale*(1-f)+Math.max(-.05,rise*t-4.9*t*t)
          const size=radius*(fine?1.15:.62),cover=wide<.02?0:Math.min(1,t*14)*(1-f)**.9*(fine?1:.8)*Math.min(1,.35+hit.strength)*low/1.35
          for(let j=0;j<4;j++){
            p.setXYZ(k+j,px,py,pz)
            puff.setXYZ(k+j,size,size*(fine?1.6:.85+.4*luck),cover)
          }
          continue
        }
        const x=hit.x+hit.dx*along-hit.dz*(out+offset),z=hit.z+hit.dz*along+hit.dx*(out+offset)
        const y=surface(x,z)+.03+Math.max(0,up*lee**.5*t-4.9*t*t)
        const alpha=Math.min(1,t*16)*(1-f)**.9*(fine?1:.85)*Math.min(1,.6+hit.strength)
        for(let j=0;j<4;j++){
          p.setXYZ(k+j,x,y,z)
          puff.setXYZ(k+j,radius,radius*(fine?1.7:.8+.5*luck),alpha)
        }
      }
    }
    mesh.visible=live
    if(live)p.needsUpdate=puff.needsUpdate=true
  }
}
