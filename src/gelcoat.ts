import * as T from 'three/webgpu'

// Wet topsides, unlit data. R is a band of reflected ripples, G breaks
// up the water margin and B carries the short streaks left as it drains.
// The texture repeats exactly. All three components are filtered together.
let cached:T.DataTexture|undefined
export function gelcoat(){
  if(cached)return cached
  const w=256,h=128,bytes=new Uint8Array(w*h*4)
  let seed=28269
  const random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
  const {sin,cos,PI}=Math
  const strands=Array.from({length:w},()=>random()**6)
  for(let i=0;i<w;i++){
    const u=2*PI*(i+.5)/w
    const wave=sin(3*u+.5*sin(7*u))+sin(11*u-1.7)+.3*cos(25*u)
    const a=strands[i]+.35*(strands[(i+1)%w]+strands[(i+w-1)%w])
    for(let j=0;j<h;j++){
      const v=2*PI*(j+.5)/h,k=4*(j*w+i)
      const q=sin(2*v+1.54*wave+.8*sin(5*u+v))
      const r=cos(3*v-7*u+wave+.46*sin(13*u-v))
      const seam=1-Math.min(1,Math.abs(q+.44*r)*3.2)
      bytes[k]=Math.round(46+112*seam**2+55*(.5+.5*r)+25*random())
      bytes[k+1]=Math.round(119+30*wave+18*sin(v+4*u)+22*random())
      bytes[k+2]=Math.min(255,Math.round(212*a*(.65+.35*sin(2*v+wave))+23*random()))
      bytes[k+3]=255
    }
  }
  cached=new T.DataTexture(bytes,w,h)
  cached.wrapS=cached.wrapT=T.RepeatWrapping
  cached.magFilter=T.LinearFilter
  cached.minFilter=T.LinearMipmapLinearFilter
  cached.generateMipmaps=true
  cached.needsUpdate=true
  return cached
}
