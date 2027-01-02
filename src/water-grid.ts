import * as T from 'three/webgpu'

type Wave=(x:number,z:number,time:number,chop:number,size:number)=>number

// One water surface for the displayed triangles and the objects floating
// on them. Update in world metres and read back in camera-relative metres.
export function waterGrid(){
  const water=new T.PlaneGeometry(1,1,170,170),pos=water.attributes.position
  const stretch=(v:number)=>v*(85+Math.pow(v,4)*22000)+Math.sign(v)*Math.max(0,(Math.abs(v)-.39)/.11)**3*30000
  for(let i=0;i<pos.count;i++)pos.setXYZ(i,stretch(pos.getX(i)),0,-stretch(pos.getY(i)))
  // The material solves the slope of the same waves at every pixel. The
  // mesh starts upright. Only the response at a solid wall adds a slope.
  for(let i=0;i<pos.count;i++)water.attributes.normal.setXYZ(i,0,1,0)
  // The stretched grid is monotonic in X and Z. Interpolate the exact
  // PlaneGeometry triangle beneath a floating object, including distant cells.
  const segments=water.parameters.widthSegments, stride=segments+1
  const spacing=Float32Array.from({length:stride},(_,i)=>
    Math.max(i?pos.getX(i)-pos.getX(i-1):0,i<segments?pos.getX(i+1)-pos.getX(i):0))
  const footprint=Float32Array.from({length:pos.count},(_,i)=>
    Math.max(spacing[i%stride],spacing[Math.floor(i/stride)]))
  const lines={xs:Float64Array.from({length:stride},(_,i)=>pos.getX(i)),
    zs:Float64Array.from({length:stride},(_,i)=>pos.getZ(i*stride)),
    wide:Float64Array.from(spacing),deep:Float64Array.from(spacing)}
  function cell(value:number,axis:'x'|'z'){
    const samples=axis==='x'?lines.xs:lines.zs
    // The waterline and the wet rail ask for hundreds of nearby samples.
    // Within eight metres the stretch adds less than one half-metre cell.
    // Check the actual boundary on either side of the regular-grid guess.
    if(Math.abs(value)<=8){
      const k=segments/2+Math.floor(2*value)
      return value<samples[k]?k-1:value>=samples[k+1]?k+1:k
    }
    let lo=0,hi=segments
    while(hi-lo>1){
      const mid=(lo+hi)>>1
      if(samples[mid]<=value)lo=mid
      else hi=mid
    }
    return lo
  }
  function surfaceY(x:number,z:number){
    const a=cell(z,'z')*stride+cell(x,'x'), b=a+stride, d=a+1, c=b+1
    const u=(x-pos.getX(a))/(pos.getX(d)-pos.getX(a))
    const v=(z-pos.getZ(a))/(pos.getZ(b)-pos.getZ(a))
    if(u<0 || u>1 || v<0 || v>1)return undefined
    return u+v<=1
      ? (1-u-v)*pos.getY(a)+u*pos.getY(d)+v*pos.getY(b)
      : (u+v-1)*pos.getY(c)+(1-u)*pos.getY(b)+(1-v)*pos.getY(d)
  }
  function update(wave:Wave,cx:number,cz:number,time:number,chop:number){
    for(let i=0;i<pos.count;i++)pos.setY(i,wave(cx+pos.getX(i),cz+pos.getZ(i),time,chop,footprint[i]))
    pos.needsUpdate=true
  }
  // Wakes only lift the fine triangles around the boat. Further away the
  // slope solved per pixel is all that can be seen of them.
  const reach=34,inner=Array.from({length:stride},(_,i)=>i).filter(i=>Math.abs(pos.getX(i))<=reach)
  function raiseWakes(cx:number,cz:number,height:(x:number,z:number)=>number){
    for(const j of inner){
      const z=pos.getZ(j*stride),row=Math.min(1,(reach-Math.abs(z))/6)
      for(const i of inner){
        const x=pos.getX(i),k=j*stride+i,y=height(cx+x,cz+z)
        if(y)pos.setY(k,pos.getY(k)+y*Math.max(0,row*Math.min(1,(reach-Math.abs(x))/6)))
      }
    }
  }
  return {water,pos,stride,footprint,cell,surfaceY,update,raiseWakes,lines}
}
