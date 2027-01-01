import * as T from 'three/webgpu'
import {noise} from './noise.ts'

// Fine relief beyond the resolution of the orthophoto. Irregular pale
// seams cross two darker sets of joints. These do not alter the MDT.
export function mineral(u:number,v:number){
  const grain=noise(89*u,89*v)
  const bend=noise(4*u,6*v)-.5
  const vein=noise(9*u+.4*bend,3*v+.3*u)
  const split=noise(3*u+2*v,11*v-4*u+.36*bend)
  const fissure=Math.max(0,1-19*Math.abs(split-.47))**2
  const quartz=Math.max(0,1-12*Math.abs(vein-.57))**2
  return Math.max(.12,Math.min(1,.46+.23*grain+.24*vein+.22*split-.42*fissure+.23*quartz))
}

let strata:T.DataTexture|undefined
export function stoneMap(){
  if(strata)return strata
  const n=192,bytes=new Uint8Array(4*n*n)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const c=Math.round(255*mineral(i/n,j/n)),k=4*(j*n+i)
    bytes[k]=bytes[k+1]=bytes[k+2]=c
    bytes[k+3]=255
  }
  strata=new T.DataTexture(bytes,n,n)
  strata.wrapS=strata.wrapT=T.MirroredRepeatWrapping
  strata.minFilter=T.LinearMipmapLinearFilter
  strata.magFilter=T.LinearFilter
  strata.generateMipmaps=true
  strata.needsUpdate=true
  return strata
}

// Two intersecting families of joints in a 31 × 23 m projection. The
// narrow cracks and reflected edges are illustrative, not survey data.
export function fracture(u:number,v:number){
  // Eroded seams terminate and branch instead of crossing a regular grid.
  const pore=noise(u*136,v*129)-.5
  const drift=noise(u*4.3,v*3.4)-.5
  const grit=noise(u*43+v*8,v*39-u*6)-.5
  const warp=drift*.72+(noise(u*15,v*14)-.5)*.38+grit*.21+pore*.074
  const along=2.6*u+5.2*v,across=9.3*u-4.4*v
  const planes=noise(across+warp,along+warp*.3)
  const faults=noise(along*2.6-warp,across*.49+warp)
  const seam=Math.max(0,1-11*Math.abs(planes-.47))**2
  const split=Math.max(0,1-16*Math.abs(faults-.52))**2
  const lichen=noise(across*2.8,along*3.7+warp)-.5
  const light=.49+.21*drift+.44*(planes-.5)+.28*lichen+.25*grit+.27*pore
  return Math.min(1,Math.max(.065,light-.26*seam-.21*split))
}

// Colour relief for long oblique joints. In a stretched, eroded Voronoi
// field, the distance to the next cell sets a dark recess and a narrow
// lip. Broken stretches keep adjacent slabs joined in places.
function jointField(){
  // One texture covers u,v in [0,1]. Include the +/-1 neighbours and
  // cell crossing at either edge. Hash 187 seeds once per texture.
  const seeds=Array.from({length:17*11},(_,k)=>{
    const i=k%17-2,j=Math.floor(k/17)-2
    return {x:i+.1+.8*noise(i,j),y:j+.1+.8*noise(i+47,j-81),tone:noise(i-13,j+7)-.5}
  })
  return (u:number,v:number)=>{
    const fleck=noise(91*u,82*v)-.5
    const cuts=noise(24*u+5*v,19*v-7*u)-.5
    const shear=noise(5*u,6*v)-.5
    const x=u*12+.61*shear+.19*cuts+.09*fleck
    const y=v*6+.38*shear-.32*cuts-.08*fleck
    let first=9,second=9,tone=0,direction=0
    for(let j=Math.floor(y)-1;j<=Math.floor(y)+1;j++){
      for(let i=Math.floor(x)-1;i<=Math.floor(x)+1;i++){
        const cell=seeds[(j+2)*17+i+2]
        const dx=x-cell.x,dy=y-cell.y
        const d=dx*dx+dy*dy
        if(d<first){
          second=first;first=d
          direction=dx-.44*dy
          tone=cell.tone
        }else if(d<second)second=d
      }
    }
    const edge=Math.sqrt(second)-Math.sqrt(first)
    // Closed dark cells looked like masonry. Weathering breaks the
    // joints into discontinuous runs across several adjacent faces.
    const wear=noise(13*u-4*v,8*v+3*u)
    const depth=Math.min(1,Math.max(0,.56+1.53*(wear-.5)+.91*cuts+.63*shear+.36*fleck))
    const groove=Math.max(0,1-edge*8.6)
    const lip=Math.max(0,1-Math.abs(edge-.18)*6)
    const face=.526+(.11+.18*depth)*tone+(.1+.13*depth)*direction
    return Math.max(.05,Math.min(1,face+depth*(.22*lip-.55*groove)))
  }
}

let joints:T.DataTexture|undefined
export function fractureMap(){
  if(joints)return joints
  const bedrock=jointField()
  const side=384,data=new Uint8Array(side*side*4)
  for(let j=0;j<side;j++)for(let i=0;i<side;i++){
    const a=fracture(i/side,j/side),k=4*(j*side+i)
    const c=Math.round(255*a)
    data[k]=c
    data[k+1]=Math.round(c*(1.04-.11*a))
    data[k+2]=Math.round(c*(1.09-.28*a))
    // Opaque material. Reuse alpha for the larger rock formation.
    data[k+3]=Math.round(255*bedrock(i/side,j/side))
  }
  joints=new T.DataTexture(data,side,side)
  joints.wrapS=joints.wrapT=T.MirroredRepeatWrapping
  joints.minFilter=T.LinearMipmapLinearFilter
  joints.magFilter=T.LinearFilter
  joints.generateMipmaps=true
  joints.needsUpdate=true
  return joints
}

// Leaning, chipped slabs. The foot recedes into shadow below the rim.
// One 32-triangle shape is instanced across the cliff, including its UVs.
/** `plain` is the same stone from half a mile: a cap and its three sides. */
export function outcrop(plain=false){
  const position:number[]=[],uv:number[]=[],tones:number[]=[],faces:number[]=[]
  const rim=[[.43,.08],[.31,.33],[-.17,.41],[-.41,.15],[-.34,-.32],[.24,-.36]]
  if(plain)faces.push(0,12,2, 2,12,14, 2,14,4, 4,14,16, 4,16,0, 0,16,12, 12,16,14)
  for(let row=0;row<3;row++){
    const gain=[.31,.67,1.07][row]
    for(let i=0;i<6;i++){
      const [x,z]=rim[i],scale=[.75,1,.67][row]
      const u=x*scale+.037*row-.05,v=z*scale+.038*row
      const y=[-.48,.13,.35][row]+(.09*Math.sin(i*4+row)+.19*x)*(row===0?.25:1)
      position.push(u,y,v)
      uv.push(u+.37*y,v-.54*y)
      tones.push(gain,gain,gain)
      const a=row*6+i,b=row*6+(i+1)%6
      if(plain)continue
      if(row<2)faces.push(a,a+6,b, b,a+6,b+6)
      if(row===0&&i>0&&i<5)faces.push(i,i+1,0, 12,13+i,12+i)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(position,3))
  g.setAttribute('color',new T.Float32BufferAttribute(tones,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}
