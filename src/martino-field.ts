import {noise} from './noise.ts'

// San Martiño, recreated from the 8 m MDT of the hull and ten photos by the
// owner. Pure numbers: the scene, the sea and the tests share this field.
// The seabed is a visual estimate for the colour of the water, never a sounding.
type Height=(x:number,z:number)=>number
// The lone dark boulder of the photos, at the edge of the swash.
export const darkBoulder:[number,number]=[-14441,4806]
export const region={x0:-14976,z0:4256,east:-13920,south:5440}
export const bay={x0:-14776,z0:4400,size:640}
const k=Math.SQRT1_2,cx=-14560,cz=4684,cell=4
export function smooth(v:number,a:number,b:number){
  const t=Math.min(1,Math.max(0,(v-a)/(b-a)))
  return t*t*(3-2*t)
}
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
export function inRegion(x:number,z:number){
  return x>=region.x0&&x<=region.east&&z>=region.z0&&z<=region.south
}
// Along the beach towards the southeast, and across it towards the sea.
export function along(x:number,z:number){return (x-cx+z-cz)*k}

// Squared distance to the nearest marked cell (Felzenszwalb), in cells.
function distances(mask:Uint8Array,w:number,h:number){
  const f=new Float64Array(w*h)
  for(let i=0;i<f.length;i++)f[i]=mask[i]?0:1e9
  const line=(n:number,at:(i:number)=>number)=>{
    const g=Float64Array.from({length:n},(_,i)=>f[at(i)]),v=new Int32Array(n),z=new Float64Array(n+1)
    let c=0;z[0]=-Infinity;z[1]=Infinity
    for(let q=1;q<n;q++){
      let s=0
      do{const p=v[c];s=(g[q]+q*q-g[p]-p*p)/(2*q-2*p)}while(s<=z[c]&&--c>=0)
      c++;v[c]=q;z[c]=s;z[c+1]=Infinity
    }
    c=0
    for(let q=0;q<n;q++){while(z[c+1]<q)c++;f[at(q)]=(q-v[c])**2+g[v[c]]}
  }
  for(let i=0;i<w;i++)line(h,j=>j*w+i)
  for(let j=0;j<h;j++)line(w,i=>j*w+i)
  return f
}

function blur(a:Float32Array,w:number,h:number,passes:number){
  const b=new Float32Array(a.length)
  for(let n=0;n<passes;n++){
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const o=j*w
      b[o+i]=(a[o+Math.max(0,i-1)]+2*a[o+i]+a[o+Math.min(w-1,i+1)])/4
    }
    for(let j=0;j<h;j++)for(let i=0;i<w;i++)
      a[j*w+i]=(b[Math.max(0,j-1)*w+i]+2*b[j*w+i]+b[Math.min(h-1,j+1)*w+i])/4
  }
  return a
}

export type MartinoField=ReturnType<typeof martinoField>
export function martinoField(height:Height){
  const w=(region.east-region.x0)/cell+1,h=(region.south-region.z0)/cell+1
  const raw=new Float32Array(w*h),land=new Uint8Array(w*h),sea=new Uint8Array(w*h)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const y=height(region.x0+i*cell,region.z0+j*cell),n=j*w+i
    raw[n]=y>0?y:0
    if(y>.4)land[n]=1;else sea[n]=1
  }
  const toLand=distances(land,w,h),toSea=distances(sea,w,h)
  // Positive over water. The two half cells cancel at the waterline.
  const shore=new Float32Array(w*h)
  for(let n=0;n<shore.length;n++)shore[n]=cell*(Math.sqrt(toLand[n])-Math.sqrt(toSea[n]))
  blur(shore,w,h,7)
  // The MDT arrives rounded to whole metres. Two passes remove its terraces.
  blur(raw,w,h,3)
  function sample(a:Float32Array,x:number,z:number){
    const u=Math.min(w-1.001,Math.max(0,(x-region.x0)/cell)),v=Math.min(h-1.001,Math.max(0,(z-region.z0)/cell))
    const i=Math.floor(u),j=Math.floor(v),n=j*w+i,f=u-i,g=v-j
    return (a[n]*(1-f)+a[n+1]*f)*(1-g)+(a[n+w]*(1-f)+a[n+w+1]*f)*g
  }
  const offshore=(x:number,z:number)=>sample(shore,x,z)
  const ground=(x:number,z:number)=>sample(raw,x,z)
  // 1 on the strand and the water in front of it, 0 on the two rocky ends.
  function strand(x:number,z:number){
    const t=along(x,z)+5*(noise(x/9,z/9)-.5)
    return smooth(t,-166,-138)*(1-smooth(t,178,190))
  }
  // How far the dry sand reaches inland, wider at the southeast end.
  const width=(t:number)=>mix(17,58,smooth(t,-150,130))
  function sand(x:number,z:number){
    const inland=-offshore(x,z),t=along(x,z),edge=width(t)+9*(noise(x/13,z/11)-.5)+3*(noise(x/3.1,z/3.4)-.5)
    return strand(x,z)*(1-smooth(inland,edge-2.5,edge+2.5))
  }
  function rock(x:number,z:number){
    const inland=-offshore(x,z),y=ground(x,z)
    const reach=15+20*noise(x/31+4,z/27)
    const shoreRock=(1-smooth(inland,reach*.55,reach))*(1-strand(x,z))
    // Bare slabs among the heath of the northwest spur, as in the photos.
    const slope=Math.hypot(ground(x+4,z)-ground(x-4,z),ground(x,z+4)-ground(x,z-4))/8
    const crag=smooth(noise(x/19,z/15)*.62+noise(x/7,z/6)*.38+.42*slope,.68,.85)*smooth(y,4,9)
    const burnt=1-smooth(along(x,z),-150,-60)
    return Math.min(1,Math.max(shoreRock,crag*(.35+.65*burnt)))
  }
  // The strata dip towards the southeast: long steps with a steep face.
  function strata(x:number,z:number){
    const bend=5*noise(x/23,z/21)+1.7*noise(x/6,z/7)
    const step=(v:number)=>{const f=v-Math.floor(v);return f<.78?f/.78:(1-f)/.22}
    return 1.25*step((.83*x+.36*z)/5.7+bend*.5)+.7*step((.52*z-.61*x)/3.1+bend*.8)+.8*noise(x/2.6,z/2.3)-1.25
  }
  function seabed(x:number,z:number){
    const d=Math.max(0,offshore(x,z)),b=strand(x,z)
    const gentle=.055*d+1.9*smooth(d,34,92)+4.5*smooth(d,75,170)+.10*(noise(x/14,z/14)-.5)*Math.min(1,d/8)
    const steep=.30*Math.min(d,14)+.09*d+.9*(noise(x/5.5,z/5.5)-.5)*Math.min(1,d/4)
    // The rocky toe gives way to sand further out.
    return mix(steep,gentle,b+(1-b)*.55*smooth(d,30,75))
  }
  // Weed and submerged slabs: beside the two ends and in deeper patches.
  function weed(x:number,z:number){
    const d=offshore(x,z),ends=1-strand(x,z),n=.62*noise(x/17,z/15)+.38*noise(x/5,z/5.3)
    return Math.max(ends*(1-smooth(d,26,62))*smooth(n,.27,.47),smooth(n,.42,.80)*smooth(d,62,130)*.8)
  }
  // Slabs and boulders under the water: thick at the rocky ends, thinning out
  // for thirty metres over the sand, as at the foot of the old jetty.
  function reef(x:number,z:number){
    const d=offshore(x,z),t=along(x,z)+16*(noise(x/11,z/12)-.5)
    const ends=Math.max(1-smooth(t,-160,-118),smooth(t,150,184))
    return ends*(1-smooth(d,24,70))
  }
  function surface(x:number,z:number,original:number){
    const d=offshore(x,z),inland=-d,edge=Math.min(x-region.x0,region.east-x,z-region.z0,region.south-z)
    const own=smooth(edge,0,40)
    if(own===0)return original
    let y:number
    if(d>0)y=-Math.min(2.6,seabed(x,z))
    else{
      const b=strand(x,z),base=ground(x,z)
      // Beach face at 1:9, a low berm, then the dune of the MDT.
      const face=.112*Math.min(inland,13)+.046*Math.max(0,Math.min(inland-13,34))+.05*(noise(x/5,z/5)-.5)*Math.min(1,inland/9)
      const dune=smooth(inland,24,62)
      const beach=mix(face,Math.max(face,base+.55*(noise(x/7,z/6)-.5)*dune),dune)
      const r=rock(x,z)
      const cliff=Math.min(base+.3,1.05*inland)+r*strata(x,z)*Math.min(1,inland/4)*(1-smooth(base,14,40)*.55)
      y=mix(Math.max(.05*Math.min(inland,4),cliff),beach,b)
    }
    return mix(original,y,own)
  }
  return {offshore,ground,strand,sand,rock,seabed,weed,reef,surface,width}
}

// Waves die on the shelf in front of the sand, so that a coarse triangle of
// the distant sea cannot cut the beach into steps. Built on the first query.
export function martinoShelter(height:Height){
  let field:MartinoField|undefined
  return (x:number,z:number)=>{
    if(x<bay.x0||z<bay.z0||x>bay.x0+bay.size||z>bay.z0+bay.size)return 1
    field??=martinoField(height)
    const d=field.offshore(x,z)
    return d>75?1:.10+.90*smooth(d,3,75)
  }
}
