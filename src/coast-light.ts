export type Skyline={x:number,z:number,top:number,radius:number,color?:number}

// Spend most rows close to the horizon. water-optics uses the inverse
// mapping for the sine of the reflected elevation. Terrain tests use the
// corresponding tangent, i.e. the same h/d as the skyline calculation.
const layers=32,curve=1/16
const slopes=Float64Array.from({length:layers},(_,j)=>{
  const sine=curve*j/((layers-1)*(1+curve)-j)
  return sine===1?Infinity:sine/Math.sqrt(1-sine*sine)
})

// A small angular height profile, independent of screen resolution.
// The reflected ray samples a distant silhouette, not a second scene render.
export function coastLight(height:(x:number,z:number)=>number,buildings:Skyline[],peak=Infinity){
  const count=720,scale=count/(2*Math.PI)
  const top=new Float32Array(count),range=new Float32Array(count)
  const urban=new Uint8Array(count),tints=new Uint32Array(count)
  // Keep the nearest visible material for each ray, independently of
  // whichever distant ridge happens to define the top of the skyline.
  const depth=new Float32Array(count*layers),colour=new Uint32Array(count*layers)
  const east=Float32Array.from(top,(_,i)=>Math.sin(i/scale))
  const south=Float32Array.from(top,(_,i)=>-Math.cos(i/scale))
  let lastX=Infinity,lastZ=Infinity,lastLevel=0
  function update(x:number,z:number,level=0){
    if(lastLevel===level&&(x-lastX)**2+(z-lastZ)**2<32**2)return false
    lastLevel=level
    lastX=x;lastZ=z
    top.fill(0);range.fill(Infinity);urban.fill(0);tints.fill(0)
    depth.fill(Infinity);colour.fill(0)
    for(let i=0;i<count;i++){
      let next=0
      for(let d=24;d<20800;d+=Math.max(14,Math.min(380,d*.088))){
        // The remaining terrain is farther away and nowhere higher
        // than the measured maximum. Buildings are tested separately.
        if(top[i]*d>peak-level)break
        const h=height(x+east[i]*d,z+south[i]*d)-level
        if(h>0&&h/d>top[i]){
          top[i]=h/d
          range[i]=d
          // Near-to-far march. Fill each newly visible row just once.
          while(next<layers&&slopes[next]<=top[i]){
            depth[i+count*next]=d
            next++
          }
        }
      }
    }
    for(const b of buildings){
      const dx=b.x-x,dz=b.z-z,d=Math.hypot(dx,dz)
      if(d<=1||d>4000)continue
      const mid=Math.round(Math.atan2(dx,-dz)*scale)
      const half=Math.max(1,Math.round(Math.atan2(b.radius,d)*scale))
      const rise=(b.top-level)/d
      if(rise<=0)continue
      let row=0
      while(row+1<layers&&slopes[row+1]<=rise)row++
      for(let j=mid-half;j<=mid+half;j++){
        const k=(j+count)%count
        // A low quay can be in front of a high hill. Distances decrease
        // toward the horizon, so stop at the first closer occluder.
        for(let n=k+count*row;n>=k&&d<depth[n];n-=count){
          depth[n]=d
          colour[n]=b.color??0xb6b5aa
        }
        if(rise<=top[k])continue
        top[k]=rise
        range[k]=d
        urban[k]=1
        tints[k]=b.color??0xb6b5aa
      }
    }
    return true
  }
  // Slope relative to the horizon as seen from a point on the wave.
  // Fade close to the skyline and at long range, avoiding a hard waterline.
  function cover(ray:{x:number,y:number,z:number},x:number,z:number){
    if(ray.y<0||ray.y>.65)return 0
    const i=(Math.round(Math.atan2(ray.x,-ray.z)*scale)+count)%count
    if(!top[i])return 0
    const along=x*east[i]+z*south[i]
    const d=range[i]-along
    if(d<1)return 0
    const slope=top[i]*range[i]/d
    const hit=Math.min(1,Math.max(0,(slope-ray.y/Math.sqrt(1-ray.y*ray.y))/.022))
    return hit*Math.exp(-((range[i]/11100)**2))*(urban[i]?.74:1)
  }
  return {update,cover,top,range,tints,east,south,depth,colour,layers,curve}
}
