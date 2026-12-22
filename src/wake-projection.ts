import * as T from 'three/webgpu'
import {foamSheet} from './spindrift.ts'

// Clip a convex polygon against a half-plane. Carry two weights from the
// original foam triangle through every cut so turns and texture phase are
// preserved, even for a nearly degenerate ribbon as the boat stops.
function clip(src:Float64Array,n:number,out:Float64Array,nx:number,nz:number,d:number){
  if(n<12)return 0
  let m=0,last=n-4
  let a=nx*src[last]+nz*src[last+1]+d
  for(let j=0;j<n;j+=4){
    const b=nx*src[j]+nz*src[j+1]+d
    if(a*b<0){
      const t=a/(a-b)
      for(let k=0;k<4;k++)out[m++]=src[last+k]+t*(src[j+k]-src[last+k])
    }
    if(b>=0)for(let k=0;k<4;k++)out[m++]=src[j+k]
    last=j
    a=b
  }
  return m
}

// Split the wake at the actual stretched water edges AND the b–d diagonal.
// Merely sampling the endpoints bridges wave troughs and buries whole
// patches inside crests. The grid is local, the source trail is world-fixed.
export function projectWake(grid:T.PlaneGeometry,source:T.BufferGeometry){
  const n=grid.parameters.widthSegments,stride=n+1,sea=grid.getAttribute('position')
  const xs=Float32Array.from({length:stride},(_,i)=>sea.getX(i))
  const zs=Float32Array.from({length:stride},(_,i)=>sea.getZ(i*stride))
  const {position:p,color:c,uv}=source.attributes,indices=source.index!
  const poly=()=>new Float64Array(8*4)
  const tri=poly(),scratch=poly(),column=poly(),square=poly(),half=poly()
  const geometry=new T.BufferGeometry()
  let capacity=0,used=0,drawn=0
  const attribute=(size:number)=>new T.BufferAttribute(new Float32Array(capacity*size),size).setUsage(T.DynamicDrawUsage)
  let pos:T.BufferAttribute,tone:T.BufferAttribute,tex:T.BufferAttribute,index:T.BufferAttribute
  function reserve(){
    if(capacity)geometry.dispose()
    capacity=capacity?capacity*2:12288
    geometry.setAttribute('position',pos=attribute(3))
    geometry.setAttribute('color',tone=attribute(4))
    geometry.setAttribute('uv',tex=attribute(2))
    index=new T.BufferAttribute(capacity>65535?new Uint32Array(3*capacity):new Uint16Array(3*capacity),1)
    geometry.setIndex(index.setUsage(T.DynamicDrawUsage))
    foamSheet(geometry)
    geometry.setDrawRange(0,0)
  }
  reserve()

  function cell(axis:Float32Array,q:number){
    let lo=0,hi=n
    while(lo+1<hi){
      const mid=(lo+hi)>>1
      if(axis[mid]<=q)lo=mid
      else hi=mid
    }
    return lo
  }
  function flush(a:T.BufferAttribute,count:number){
    a.clearUpdateRanges()
    a.addUpdateRange(0,count*a.itemSize)
    a.needsUpdate=true
  }
  function update(cx:number,cz:number):void{
    used=drawn=0
    for(let k=0;k<source.drawRange.count;k+=3){
      const i=indices.getX(k),j=indices.getX(k+1),l=indices.getX(k+2)
      if(c.getW(i)+c.getW(j)+c.getW(l)===0)continue
      tri[0]=p.getX(i)-cx;tri[1]=p.getZ(i)-cz
      tri[4]=p.getX(j)-cx;tri[5]=p.getZ(j)-cz;tri[6]=1
      tri[8]=p.getX(l)-cx;tri[9]=p.getZ(l)-cz;tri[11]=1
      const right=Math.max(tri[0],tri[4],tri[8])
      for(let x=cell(xs,Math.min(tri[0],tri[4],tri[8]));x<n&&xs[x]<right;x++){
        const a=clip(tri,12,scratch,1,0,-xs[x])
        const b=clip(scratch,a,column,-1,0,xs[x+1])
        if(b<12)continue
        let north=Infinity,south=-Infinity
        for(let v=1;v<b;v+=4){
          north=Math.min(north,column[v])
          south=Math.max(south,column[v])
        }
        const sx=1/(xs[x+1]-xs[x])
        for(let z=cell(zs,north);z<n&&zs[z]<south;z++){
          const d=clip(column,b,scratch,0,1,-zs[z])
          const e=clip(scratch,d,square,0,-1,zs[z+1])
          if(e<12)continue
          const sz=1/(zs[z+1]-zs[z]),diagonal=1+xs[x]*sx+zs[z]*sz
          const id=x+z*stride
          const h0=sea.getY(id),h1=sea.getY(id+1),h2=sea.getY(id+stride),h3=sea.getY(id+stride+1)
          for(let side=-1;side<=1;side+=2){
            const m=clip(square,e,half,side*sx,side*sz,-side*diagonal)
            if(m<12)continue
            if(used+m/4>capacity){reserve();return update(cx,cz)}
            const first=used
            for(let v=0;v<m;v+=4){
              const px=half[v],pz=half[v+1],u=(px-xs[x])*sx,w=(pz-zs[z])*sz
              const y=side<0?h0+u*(h1-h0)+w*(h2-h0):h3+(1-u)*(h2-h3)+(1-w)*(h1-h3)
              const r=half[v+2],s=half[v+3],t=1-r-s
              pos.setXYZ(used,px+cx,y+.007,pz+cz)
              tex.setXY(used,t*uv.getX(i)+r*uv.getX(j)+s*uv.getX(l),t*uv.getY(i)+r*uv.getY(j)+s*uv.getY(l))
              tone.setXYZW(used,c.getX(i),c.getY(i),c.getZ(i),t*c.getW(i)+r*c.getW(j)+s*c.getW(l))
              if(v>=8){
                index.setX(drawn++,first)
                index.setX(drawn++,used-1)
                index.setX(drawn++,used)
              }
              used++
            }
          }
        }
      }
    }
    geometry.setDrawRange(0,drawn)
    if(drawn){
      flush(pos,used);flush(tone,used);flush(tex,used);flush(index,drawn)
    }
  }
  return {geometry,update}
}
