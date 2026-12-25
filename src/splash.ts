import * as T from 'three/webgpu'
import {moonlit,skyShare} from './daylight.ts'
import {foamSheet,foamTexture} from './spindrift.ts'

type Height=(x:number,z:number)=>number

// A soft round puff for mist and blows. Built from numbers: no canvas.
let soft:T.DataTexture|undefined
export function puff(){
  if(soft)return soft
  const n=64,data=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const r=Math.hypot(x-n/2+.5,y-n/2+.5)/(n/2),k=4*(y*n+x)
    data[k]=data[k+1]=data[k+2]=255
    data[k+3]=255*Math.max(0,1-r)**1.6
  }
  soft=new T.DataTexture(data,n,n)
  soft.magFilter=soft.minFilter=T.LinearFilter
  soft.needsUpdate=true
  return soft
}

// White water where a heavy animal breaks the surface: a ring of foam
// that spreads on the water and a burst of drops. Each drop in flight is a
// thin streak along its own path, never a chip or a plate.
export function splashes(slots:number,name:string){
  const n=40,m=n+1,rows=4,drops=96,clouds=9
  const group=new T.Group()
  group.name=name+', con gotas'
  const foam=new T.BufferGeometry()
  const coords=new T.BufferAttribute(new Float32Array(slots*m*rows*2),2)
  const pos=new T.BufferAttribute(new Float32Array(slots*m*rows*3),3)
  const tint=new T.BufferAttribute(new Float32Array(slots*m*rows*4),4)
  foam.setAttribute('uv',coords)
  foam.setAttribute('position',pos)
  foam.setAttribute('color',tint)
  const idx:number[]=[]
  // One column more than segments: the map winds round without a seam.
  for(let ring=0;ring<slots;ring++)for(let k=0;k<n;k++)for(let row=0;row<rows-1;row++){
    const a=rows*(ring*m+k)+row,b=a+rows
    idx.push(a,b,a+1,b,b+1,a+1)
  }
  foam.setIndex(idx)
  foamSheet(foam)
  const rings=new T.Mesh(foam,moonlit(new T.MeshBasicMaterial({
    map:foamTexture(true),vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true
  })))
  rings.name=name
  const spray=new T.BufferGeometry()
  const at=new T.BufferAttribute(new Float32Array(slots*drops*9),3)
  const shade=new T.BufferAttribute(new Float32Array(slots*drops*12),4)
  spray.setAttribute('position',at)
  spray.setAttribute('color',shade)
  foamSheet(spray)
  const beads=new T.Mesh(spray,moonlit(new T.MeshBasicMaterial({
    vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true
  })))
  beads.name='Gotas'
  rings.frustumCulled=beads.frustumCulled=false
  group.add(rings,beads)
  // The cloud of fine spray that a heavy landing throws up and leaves behind.
  const mist=Array.from({length:slots*clouds},()=>{
    const sprite=new T.Sprite(new T.SpriteMaterial({map:puff(),transparent:true,depthWrite:false,opacity:0}))
    sprite.visible=false
    group.add(sprite)
    return sprite
  })
  const bursts=Array.from({length:slots},()=>({x:0,z:0,time:-Infinity,power:1,vx:0,vz:0}))
  /** A new splash in `slot`. `vx`, `vz` carry the spray along with the animal. */
  function burst(slot:number,x:number,z:number,time:number,power:number,vx=0,vz=0){
    const b=bursts[slot]
    if(Math.abs(time-b.time)<.05)return
    Object.assign(b,{x,z,time,power,vx,vz})
  }
  function clear(){for(const b of bursts)b.time=-Infinity}
  function draw(time:number,y:Height){
    let arcs=0,flying=0
    for(let i=0;i<slots;i++){
      const b=bursts[i],age=time-b.time,size=Math.sqrt(b.power),life=1.3+.6*b.power
      for(let k=0;k<clouds;k++){
        const sprite=mist[i*clouds+k],span=.9+.45*b.power
        sprite.visible=b.power>=1.5&&age>=0&&age<span
        if(!sprite.visible)continue
        const a=2.4*k+i,q=k/clouds,out=(.2+1.1*q)*size*Math.min(1,age*3)
        const x=b.x+out*Math.cos(a)+b.vx*.3*age,z=b.z+out*Math.sin(a)+b.vz*.3*age
        const up=(.5+1.5*((k*5)%clouds)/clouds)*size*(1-Math.exp(-age*3.2))-.6*age*age
        const wide=size*(.36+.3*q+.75*age)
        sprite.position.set(x,y(x,z)+.15+up,z)
        sprite.scale.set(wide,wide*(1.2+.7*q),1)
        sprite.material.opacity=.44*Math.min(1,age*10)*(1-age/span)**1.4
        sprite.material.color.setScalar(skyShare.value)
      }
      if(age<0||age>life)continue
      const fade=1-age/life
      // Clear at both rims and thickest between them: a patch of foam
      // with no edge that opens into a ring and thins out.
      const turns=b.power>1?3:2,opacity=Math.min(1,1.7*fade)*Math.min(1,.45+.3*b.power)
      for(let k=0;k<m;k++){
        const a=k*Math.PI*2/n,dx=Math.cos(a),dz=Math.sin(a)
        const ragged=1+.12*Math.sin(3*a+i)+.07*Math.sin(7*a+2.1*i)
        const inner=Math.max(0,.75*age*smooth(age/.9)-.2)*size*ragged
        const outer=(.5+1.25*Math.min(age,1.2)+.25*age)*size*ragged
        for(let row=0;row<rows;row++){
          const q=row/(rows-1),r=inner+(outer-inner)*q
          const x=b.x+r*dx,z=b.z+r*dz
          const l=rows*(arcs*m+k)+row
          pos.setXYZ(l,x,y(x,z)+.032,z)
          coords.setXY(l,.1+.8*q,k*turns/n+.07*i)
          tint.setXYZW(l,.88,.96,.97,opacity*(row===0?inner>0?0:1:row===rows-1?0:row===1?1:.75))
        }
      }
      arcs++
      for(let k=0;k<drops;k++){
        // Launched together, on ballistic paths, the highest in the middle.
        const a=2.399*k+i,ring=(k%8)/7
        const out=(.5+2.3*ring+.3*(k%4))*size
        const v0=(1.5+3.4*(1-ring)*(.6+.4*((k*7)%5)/4)+.35*(k%3))*size
        const vx=out*Math.cos(a)+b.vx*.55,vz=out*Math.sin(a)+b.vz*.55,vy=v0-9.81*age
        const h=.05+age*(v0-4.905*age)
        if(h<=0)continue
        const x=b.x+vx*age,z=b.z+vz*age,ground=y(x,z)
        const speed=Math.hypot(vx,vy,vz)||1,flat=Math.hypot(vx,vz)||1
        const r=(.012+.006*(k%5))*size
        // Head across the path, tail trailing behind and fading to nothing.
        const tail=Math.min(.42,r*(3+.9*speed))/speed,w=r*.5/flat
        const j=flying*3
        at.setXYZ(j,x-vx*tail,ground+h-vy*tail,z-vz*tail)
        at.setXYZ(j+1,x-vz*w,ground+h,z+vx*w)
        at.setXYZ(j+2,x+vz*w,ground+h,z-vx*w)
        const alpha=.5*Math.min(1,age*9)*Math.min(1,h*5)*Math.min(1,2.2*fade)
        shade.setXYZW(j,.86,.95,.97,0)
        shade.setXYZW(j+1,.86,.95,.97,alpha)
        shade.setXYZW(j+2,.86,.95,.97,alpha)
        flying++
      }
    }
    rings.visible=arcs>0
    beads.visible=flying>0
    if(arcs){
      pos.needsUpdate=tint.needsUpdate=coords.needsUpdate=true
      foam.setDrawRange(0,arcs*6*n*(rows-1))
    }
    if(flying){
      at.needsUpdate=shade.needsUpdate=true
      spray.setDrawRange(0,flying*3)
    }
    return {arcs,flying}
  }
  return {group,burst,clear,draw}
}
const smooth=(v:number)=>{const c=Math.max(0,Math.min(1,v));return c*c*(3-2*c)}
