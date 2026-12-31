import * as T from 'three/webgpu'
import {noise} from './noise.ts'

// Equal-angle sky panorama. Project the direction onto two wind-stretched
// strata, not the UV plane, so the clouds meet across the azimuth seam.
const w=1536,h=384,arc=Math.PI*.5+.035
const clamp=(v:number)=>Math.min(1,Math.max(0,v))
const smooth=(v:number)=>{const t=clamp(v);return t*t*(3-2*t)}
export function cloudBanks(x:number,y:number,z:number){
  const scale=1/(.125+Math.max(0,y))
  let u=2.2*x*scale+1.9,v=1.41*z*scale-.53
  const swell=noise(.67*u+3,.72*v)
  const streak=noise(u*3.3+.53*swell,v*1.54+.31*swell)
  u+=swell*.45
  v+=streak*.33
  let f=0,weight=.45
  for(let octave=0;octave<6;octave++){
    f+=weight*noise(u,v)
    const a=1.92*u+.76*v
    v=1.91*v-.76*u
    u=a
    weight*=.575
  }
  return {low:clamp(f*.89+swell*.11),high:streak}
}

export function marineSky(){
  const data=new Uint8Array(4*w*h),cloud=new Uint8Array(w*h*2)
  const map=new T.DataTexture(data,w,h)
  map.wrapS=T.RepeatWrapping
  map.colorSpace=T.SRGBColorSpace
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  const dome=new T.Mesh(new T.SphereGeometry(46000,144,52,0,Math.PI*2,0,arc),
    new T.MeshBasicMaterial({map,side:T.BackSide,fog:false,depthWrite:false}))
  dome.renderOrder=-10
  const east=new Float32Array(w),south=new Float32Array(w)
  for(let i=0;i<w;i++){
    const phi=(i+.5)*Math.PI*2/w
    east[i]=-Math.cos(phi)
    south[i]=Math.sin(phi)
  }
  // A single colour conversion for the upload. Reuse coverage and the
  // same GPU texture when the player changes the lighting study.
  const encode=Uint8Array.from({length:4097},(_,i)=>{
    const v=i/4096
    return Math.round((v<.0031308?12.92*v:1.055*v**(1/2.4)-.055)*255)
  })
  const gamma=(v:number)=>encode[Math.round(clamp(v)*4096)]
  // Cache the coverage, then sample the illuminated side of each bank
  // along the projected sun vector. Both taps wrap at the meridian.
  for(let j=0;j<h;j++){
    const theta=arc*(1-(j+.5)/h),r=Math.sin(theta),y=Math.max(0,Math.cos(theta))
    for(let i=0;i<w;i++){
      const {low,high}=cloudBanks(east[i]*r,y,south[i]*r)
      const k=2*(j*w+i)
      cloud[k]=Math.round(255*low)
      cloud[k+1]=Math.round(255*high)
    }
  }
  const coverage=(x:number,y:number)=>cloud[2*((x+w)%w+w*Math.max(0,Math.min(h-1,y)))]/255
  function paint(horizon:T.Color,zenith:T.Color,sun:T.Vector3,glow:T.Color,
    cover:number,evening:boolean,mist:boolean,night=false,storm=false,veil=0){
    const shade=new T.Color(storm?0x20262c:night?0x0b1220:evening?0x544d70:mist?0x9da9b3:0x8196aa)
    const rim=new T.Color(storm?0x87929a:night?0x4b5c7c:evening?0xf7ac8b:0xfffaf2)
    const solar=new T.Color(night?0x7f95bd:0xfff2cc)
    const air=new T.Color(),tint=new T.Color(),layer=new T.Color()
    for(let j=0;j<h;j++){
      const theta=arc*(1-(j+.5)/h)
      const r=Math.sin(theta),y=Math.max(0,Math.cos(theta))
      const haze=smooth(y/.19)
      const bank=smooth((y-.004)/.062)
      air.copy(horizon).lerp(zenith,1-Math.exp(-y*(evening?6.5:4.5)))
      for(let i=0;i<w;i++){
        const k=j*w+i
        const solarPlane=sun.x*east[i]+sun.z*south[i]
        const align=clamp(r*solarPlane+y*sun.y)
        const a2=align*align,a4=a2*a2,a8=a4*a4,a16=a8*a8
        const halo=a16*a16
        const f=cloud[k*2]/255,shear=cloud[k*2+1]/255
        tint.copy(air)
        if(!mist&&!storm)tint.lerp(glow,.58*halo).lerp(solar,.98*halo**13)
        const high=(cover<-1?0:.25)*haze*smooth((shear+.23*f-.56)*2.1)
        tint.lerp(rim,high)
        const body=smooth((f-.645+cover*.32)*5.1)
        const fringe=smooth((f-.552+cover*.32)*5.6)
        const over=(sun.x*south[i]-sun.z*east[i])/Math.max(.17,r)
        const up=r*sun.y-y*solarPlane
        const edge=coverage(i+Math.round(over*3),j+Math.round(up*3))
        const soft=coverage(i+Math.round(over*13),j+Math.round(up*13))
        // Broad, diffuse response underneath and a brighter windward lip.
        const contrast=Math.min(.28,Math.max(-.29,(f-edge)*1.57+(f-soft)*.71))
        // Under a storm the light comes from the gaps: bellies dark, edges pale.
        const brightness=storm?.3+contrast*1.5:mist?.32:(evening?.14+.46*halo:.49+.26*y+.1*halo)+contrast
        layer.copy(shade).lerp(rim,clamp(brightness+.28*(1-body)-.44*(f-.56)))
        const strength=bank*(.47+.53*haze)*(.29*fringe+.7*body)
        tint.lerp(layer,strength)
        // Fog hides the clouds too: only a hint of them is left overhead.
        if(veil)tint.lerp(horizon,veil)
        const t=k*4
        data[t]=gamma(tint.r);data[t+1]=gamma(tint.g);data[t+2]=gamma(tint.b);data[t+3]=255
      }
    }
    map.needsUpdate=true
  }
  return {dome,paint}
}
