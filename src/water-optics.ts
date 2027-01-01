import * as T from 'three/webgpu'
import {reflector,reflectVector,reflectView,screenUV,cameraViewMatrix,
  transformDirection,normalView,positionViewDirection,positionView,atan,
  texture,uniform,smoothstep,mix,vec2,vec3,vec4} from 'three/tsl'
import type {coastLight} from './coast-light'
import {extent} from './sheets.ts'
import type {Photo} from './chart-view.ts'
import {nightfall,skyShare} from './daylight.ts'
import type {Lamp} from './night-lights.ts'
import {galicia} from './world.ts'
import {randeImage} from './rande-espejo.ts'

// The strip holds bytes. At night they span a wider range, for the lamps.
const gain=2
type Profile=ReturnType<typeof coastLight>

// An azimuth ring anchored to true north. Read the orthophoto once,
// downsampled to 64 m, never read the GPU on the rendering path.
function coastline(plates:readonly Photo[],profile:Profile,lamps:readonly Lamp[]){
  const canvas=document.createElement('canvas')
  const w=canvas.width=extent.width/64,h=canvas.height=extent.depth/64
  const ctx=canvas.getContext('2d')!
  for(const p of plates)ctx.drawImage(p.image,(p.x-extent.x)/64,(p.z-extent.z)/64,p.width/64,p.depth/64)
  const pixels=ctx.getImageData(0,0,w,h).data
  const {top,depth,colour,east,south,layers}=profile
  const bytes=new Uint8Array(top.length*layers*4)
  const strip=new T.DataTexture(bytes,top.length,layers)
  strip.magFilter=strip.minFilter=T.LinearFilter
  strip.wrapS=T.RepeatWrapping
  strip.wrapT=T.ClampToEdgeWrapping
  strip.needsUpdate=true
  const tint=new T.Color()
  let density=-1
  const shine=new Float32Array(top.length*layers*3)
  const sines=Array.from({length:layers},(_,j)=>profile.curve*j/((layers-1)*(1+profile.curve)-j)).filter(v=>v<.3)
  // Town lamps join the strip that the waves already reflect: every facet
  // then draws its own broken streak of light under the shore.
  function lightUp(x:number,z:number,level:number){
    shine.fill(0)
    for(const l of lamps){
      const dx=l.x-x,dz=l.z-z,d=Math.hypot(dx,dz)
      if(d>9000||d<20)continue
      const i=(Math.round(Math.atan2(dx,-dz)*top.length/(2*Math.PI))+top.length)%top.length
      const sine=(l.y-level)/Math.hypot(d,l.y-level),curve=profile.curve
      const row=Math.min(layers-1,Math.max(0,Math.round(sine*(layers-1)*(1+curve)/(sine+curve))))
      const k=i+top.length*row
      if(depth[k]<d-140)continue
      // Slopes too small for a pixel smear each lamp up and down, and a
      // little sideways. That smear is what the eye reads as a streak.
      for(let side=-1;side<=1;side++)for(let n=0;n<sines.length;n++){
        const power=(side?.25:.5)*200*l.size/(d+60)*Math.exp(-(((sines[n]-sine)/.085)**2))
        if(power<.004)continue
        const j=3*((i+side+top.length)%top.length+top.length*n)
        shine[j]+=l.r*power;shine[j+1]+=l.g*power;shine[j+2]+=l.b*power
      }
    }
    streaks()
  }
  // A whole town adds up to one pale wall on the still water of the port.
  // Keep what stands out from its neighbours, so dark gaps stay between the
  // streaks, and hold the brightest below the lamps themselves.
  const around=7,light=new Float32Array(top.length)
  function streaks(){
    const n=top.length
    for(let row=0;row<sines.length;row++){
      const o=3*n*row
      let sum=0
      for(let i=0;i<n;i++)light[i]=.3*shine[o+3*i]+.6*shine[o+3*i+1]+.1*shine[o+3*i+2]
      for(let i=-around;i<=around;i++)sum+=light[(i+n)%n]
      for(let i=0;i<n;i++){
        const own=light[i],mean=sum/(2*around+1)
        sum+=light[(i+around+1)%n]-light[(i-around+n)%n]
        if(!own)continue
        const kept=.05*own+.7*Math.max(0,own-mean),share=kept/(1+kept/.4)/own
        for(let c=0;c<3;c++)shine[o+3*i+c]*=share
      }
    }
  }
  function update(x:number,z:number,level:number,fog:T.FogExp2){
    const moved=profile.update(x,z,level)
    if(!moved&&density===fog.density)return
    density=fog.density
    const night=nightfall.value>0,share=night?skyShare.value:1
    if(night)lightUp(x,z,level)
    for(let i=0;i<top.length;i++){
      // By night the band of streaks climbs above the skyline.
      const rise=night?Math.max(top[i],top[i]>0?.2:0):top[i]
      // Alpha still carries the exact silhouette, including thin headlands.
      const alpha=Math.round(255*Math.sqrt(rise/Math.hypot(rise,1)))
      let last=Infinity,paint=0,red=0,green=0,blue=0
      for(let n=i;n<depth.length;n+=top.length){
        const d=depth[n],k=4*n
        // Above the last visible row, extend its colour into the existing
        // smooth skyline mask. No extra terrain ray or texture fetch.
        if((d!==last||paint!==colour[n])&&Number.isFinite(d)){
          last=d;paint=colour[n]
          if(paint)tint.setHex(paint).multiplyScalar(.49)
          else{
            const u=Math.floor((x+d*east[i]-extent.x)/64)
            const v=Math.floor((z+d*south[i]-extent.z)/64)
            const j=4*(u+v*w)
            if(u>=0&&v>=0&&u<w&&v<h)tint.setHex((pixels[j]<<16)|(pixels[j+1]<<8)|pixels[j+2])
            else tint.setHex(0x375549)
            tint.multiplyScalar(.71)
          }
          tint.multiplyScalar(share).lerp(fog.color,1-Math.exp(-((d*density)**2)))
          red=255*tint.r;green=255*tint.g;blue=255*tint.b
        }
        bytes[k+3]=alpha
        if(night){
          const j=3*n
          // Over the hills there is sky, not more hill.
          if((n-i)/top.length>0&&sines[(n-i)/top.length]>top[i]){red=255*fog.color.r;green=255*fog.color.g;blue=255*fog.color.b}
          bytes[k]=Math.min(255,Math.round((red+255*shine[j])/gain))
          bytes[k+1]=Math.min(255,Math.round((green+255*shine[j+1])/gain))
          bytes[k+2]=Math.min(255,Math.round((blue+255*shine[j+2])/gain))
        }else{
          bytes[k]=Math.round(red);bytes[k+1]=Math.round(green);bytes[k+2]=Math.round(blue)
        }
      }
    }
    strip.needsUpdate=true
  }
  return {update,strip}
}

// The normal from the PBR sea includes both the geometric wave and the
// short ripples. The same ray samples either a skyline or a mirrored camera.
export function waterOptics(plates:readonly Photo[],profile:Profile,lamps:readonly Lamp[]=[]){
  const coast=coastline(plates,profile,lamps)
  const bridge=galicia?randeImage():undefined
  const focal=uniform(new T.Vector2()),strength=uniform(0),rough=uniform(0)
  const mirror=reflector({resolutionScale:.38,samples:0,generateMipmaps:true,bounces:true})
  mirror.target.rotation.x=-Math.PI/2
  const up=transformDirection(cameraViewMatrix,vec3(0,1,0))
  const flat=screenUV.flipX()
  const ray=reflectView.reflect(up)
  const uv=vec2(.5).sub(ray.xy.mul(focal).mul(.5).div(ray.z.negate().max(.15)))
  // Near-field objects stay close to their contact line. Bound the offset
  // before sampling, avoiding stretched columns at the edge of the view.
  const distance=positionView.length()
  const bend=smoothstep(2,68,distance).mul(.66).add(.245)
  // A component-wise clamp produces straight-edged plateaus on a
  // rolling facet. Compress the radius continuously. Let the gradients
  // select a coarser mip for subpixel images of the hull and rigging.
  const delta=uv.sub(flat)
  const limit=delta.dot(delta).mul(1/(.145*.145)).add(1).sqrt()
  const projected=flat.add(delta.mul(bend).div(limit))
  // Past the sides of the picture the image folds back on itself. Fading it
  // out there drew a dark band down both edges of an upright phone.
  const folded=vec2(projected.x.abs().oneMinus().abs().oneMinus(),projected.y)
  mirror.uvNode=folded.clamp(.001,.999)
  function sample(cinematic:boolean){
    const view=normalView.dot(positionViewDirection).abs().min(1)
    const fresnel=view.oneMinus().pow(5).mul(.979).add(.021)
    const positive=cinematic?smoothstep(-.095,.038,reflectVector.y):smoothstep(-.048,.017,reflectVector.y)
    if(cinematic){
      const edge=projected.y.min(projected.y.oneMinus())
      // If the reflected ray leaves the screen or hits another wave,
      // keep the prefiltered sky already present in the sea material.
      // Far away a pixel holds many facets. One sharp sample of the mirror
      // would leave dark flecks there, so the filtered sky takes over.
      // In a seaway those facets lean every way and no image of the shore is
      // left. Calm water keeps the long reflections of the towns.
      const blur=mix(smoothstep(25,210,distance).mul(.86),smoothstep(14,120,distance),rough)
      const visible=smoothstep(.005,.078,edge).mul(positive).mul(blur.oneMinus())
      // Approximate unresolved slope variance across a pixel with the
      // curvature of the fifth-power Fresnel term. Fade its contribution
      // near grazing incidence to keep the reflected fraction below one.
      const spread=view.oneMinus().pow(3).mul(.109).mul(fresnel.oneMinus())
      return vec4(mirror.rgb,visible.mul(fresnel.add(spread)).mul(.98))
    }
    const azimuth=atan(reflectVector.x,reflectVector.z.negate().add(1e-6)).div(2*Math.PI)
    // Project to texel centres. Only azimuth wraps. A ray below the
    // horizon always samples the nearest row, never the highest ridge.
    const rise=reflectVector.y.max(0)
    const row=rise.mul((profile.layers-1)*(1+profile.curve)/profile.layers)
      .div(rise.add(profile.curve)).add(.5/profile.layers)
    const sector=texture(coast.strip,vec2(azimuth.add(.5/profile.top.length),row))
    const slope=sector.a.mul(sector.a)
    const land=smoothstep(-.09,.06,slope.sub(reflectVector.y))
      .mul(smoothstep(.001,.008,slope)).mul(positive)
    const coastRGB=sector.rgb.mul(nightfall.mul(gain-1).add(1))
    if(!bridge)return vec4(coastRGB,land.mul(fresnel).mul(strength))
    // The reflected bridge obscures the distant strip, never the reverse.
    const steel=bridge.sample().toVar()
    const weight=land.mul(strength).mul(steel.a.oneMinus()).add(steel.a)
    return vec4(mix(coastRGB,steel.rgb,steel.a.div(weight.max(.0001))),weight.mul(fresnel))
  }
  function update(camera:T.PerspectiveCamera,x:number,z:number,level:number,fog:T.FogExp2,quality:number,chop=0){
    bridge?.update(x,z,quality,fog.density,chop)
    rough.value=T.MathUtils.smoothstep(chop,.3,1)
    strength.value=quality>1?.36*(1-.6*rough.value):0
    if(quality>2){
      const projection=camera.projectionMatrix.elements
      focal.value.set(projection[0],projection[5])
      mirror.target.position.y=level
    }else if(quality>1)coast.update(x,z,level,fog)
  }
  return {target:mirror.target,sample,update}
}
