import * as T from 'three/webgpu'
import {noise} from './noise.ts'
import {plots} from './coruxo-index.ts'
import {coruxoEdge,coruxoSand} from './coruxo-site.ts'
import {vaoEdge,vaoWidth} from './vao-site.ts'

type Height=(x:number,z:number)=>number
type Kind='box'|'hip'|'house'|'ashlar'|'tree'|'balcony'|'pane'|'ledge'|'slab'|'cobble'
type Area=(x:number,z:number,a:number)=>{
  put:(tint:number,x:number,y:number,z:number,w:number,h:number,d:number,kind?:Kind,storeys?:number)=>void
}
type Stone={x:number,z:number,y:number,w:number,h:number,d:number,a:number,kind:'ledge'|'slab'|'cobble'}
type Plants={x:number,z:number,y:number,h:number,w:number}
const cache=new WeakMap<Height,ReturnType<typeof inspect>>()

// Pines, dune scrub and granite. The houses come from homes.ts.
function inspect(height:Height){
  const trees:Plants[]=[],stones:Stone[]=[]
  const {rows,step,west,north}=plots
  function field(x:number,z:number){
    // The previous sector already owns these cottages and pines.
    if(x< -5056&&z<vaoEdge(x)+vaoWidth(x)+219)return false
    return x< -5056||x>=-4448||z>coruxoEdge(x)+59
  }
  for(let j=0;j<rows.length;j++)for(let i=0;i<rows[j].length;i++){
    const c=rows[j][i],s=noise(i*3,j*7)
    if(c==='T'?s<.31:c!=='t'||s<.77)continue
    const x=west+i*step+(noise(i,17*j)-.5)*15,z=north+j*step+(noise(j,5*i)-.5)*15
    if(!field(x,z))continue
    const y=height(x,z)
    if(y<2.9)continue
    const h=(c==='T'?10:4.7)+noise(i+7,j)*7+noise(x/94,z/85)*6
    trees.push({x,z,y,h,w:h*(.83+.65*noise(i*8,j))})
  }
  // Small garden and dune vegetation below the tree classification
  // threshold. Vary heights by clump, preserving the beach access.
  for(let i=0;i<129;i++)for(let j=0;j<37;j++){
    const x=-5069+i*5.24+noise(i,j)*4.64
    const d=42+j*5.1+noise(j,i)*4.15
    const z=coruxoEdge(x)+d,y=height(x,z)
    if(y<2.8||x< -5056||x> -4448)continue
    if(d<101&&Math.abs(x+4851-(d-48)*.42)<4.25)continue
    const patch=noise(x/25,z/18),r=noise(i,7*j)
    if((d>75&&r<.58)||patch<.5||r<.8)continue
    const h=(.82+patch*patch*6.1)*Math.min(1.83,.35+(d-42)/46)*(.74+r*.67)
    trees.push({x,z,y,h,w:Math.min(h*2.4,2.8+1.17*h)})
  }
  // Keep the seaward face of the granite within the solid coast. The
  // simulated beach and its towing strip remain clear of decorative stone.
  for(let i=0;i<310;i++){
    const x=-5049+1.91*i,q=coruxoEdge(x)
    for(let j=0;j<10;j++){
      const z=q-7+j*3.44+1.9*noise(i,j),y=height(x,z)
      if(y<=.18||y>4.2||coruxoSand(x,z,y)>.16)continue
      const s=noise(i+33,j)
      if(y>2.28&&noise(x/7,z/4)>.78){
        const h=.87+3.84*noise(j,15*i)
        trees.push({x,z,y,h,w:h*1.4})
        continue
      }
      if(y>3.25||s<.43)continue
      const a=.26+1.17*noise(x/18,z/21),w=1.16+3.2*noise(i+4,j+52)
      const d=w*(.51+.44*noise(i-9,j))
      const h=(.24+.48*noise(j,i))*w
      const ca=Math.cos(a),sa=Math.sin(a)
      if([[-1,-1],[-1,1],[1,1],[1,-1]].some(([u,v])=>
        height(x+.52*(u*ca*w+v*sa*d),z+.52*(v*ca*d-u*sa*w))<=0))continue
      stones.push({x,z,y,w,d,h,a,kind:s>.82?'ledge':s>.64?'slab':'cobble'})
    }
  }
  return {trees,stones}
}
export function coruxoPlots(height:Height){
  const sites=cache.get(height)??inspect(height)
  cache.set(height,sites)
  return sites
}

export function buildCoruxo(area:Area,height:Height){
  const {trees,stones}=coruxoPlots(height)
  const land=area(0,0,0)
  for(const {x,y,z,h,w} of trees){
    land.put(h<5?0xc6bf91:h>15?0x94abad:0xd6cfab,x,y+h*.414,z,w,h,w,'tree')
  }
  for(const {x,y,z,w,h,d,a,kind} of stones){
    const tint=y<.8?0x80796b:y<1.6?0x93897b:noise(x,z)>.5?0xb6ab97:0xa79883
    area(x,z,a).put(tint,0,y-.07*h,0,w,h,d,kind)
  }
}

// Wind- and wave-rounded granite blocks with sloping fracture planes.
// A buried ring avoids a bright underside visible from a low camera.
export function beachBoulder(seed:number){
  const xyz:number[]=[],tones:number[]=[],uv:number[]=[],idx:number[]=[]
  const n=8
  for(let j=0;j<4;j++)for(let i=0;i<n;i++){
    const a=i*Math.PI*2/n+.19*noise(seed,i)
    const r=[.41,.5,.435,.32][j]*(.81+.19*noise(i+17,seed))
    const x=Math.sin(a)*r+.052*(j-1),z=Math.cos(a)*r
    const y=[-.64,.02,.32,.47][j]+(noise(seed,j+4*i)-.5)*.16+x*.24+z*.07
    const grey=(.39+.22*j)*(.8+.27*noise(i,j+seed))
    xyz.push(x,y,z)
    tones.push(grey,grey,.975*grey)
    uv.push(.8+x*1.3+y*.51,.72+z*1.1-y*.65)
    const k=j*n+i,next=j*n+(i+1)%n
    if(j<3)idx.push(k,next,k+n,next,next+n,k+n)
    if(j===0&&i>0&&i<n-1)idx.push(0,i+1,i,3*n,3*n+i,3*n+i+1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(tones,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
