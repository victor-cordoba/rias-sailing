import * as T from 'three/webgpu'
import {reflector,reflectVector,reflectView,screenUV,cameraViewMatrix,
  transformDirection,normalView,positionViewDirection,positionView,atan,
  texture,uniform,smoothstep,mix,vec2,vec3,vec4} from 'three/tsl'
import type {coastLight} from './coast-light'
import {bounds} from './terrain'

type Profile=ReturnType<typeof coastLight>

// An azimuth ring anchored to true north. Read the orthophoto once,
// downsampled to 64 m, never read the GPU on the rendering path.
function coastline(atlas:HTMLImageElement,profile:Profile){
  const canvas=document.createElement('canvas')
  const w=canvas.width=bounds.width/64,h=canvas.height=bounds.depth/64
  const ctx=canvas.getContext('2d')!
  ctx.drawImage(atlas,0,0,w,h)
  const pixels=ctx.getImageData(0,0,w,h).data
  const {top,range,tints,east,south}=profile
  const bytes=new Uint8Array(top.length*4)
  const strip=new T.DataTexture(bytes,top.length,1)
  strip.magFilter=strip.minFilter=T.LinearFilter
  strip.wrapS=T.RepeatWrapping
  strip.needsUpdate=true
  const tint=new T.Color()
  let density=-1
  function update(x:number,z:number,level:number,fog:T.FogExp2){
    const moved=profile.update(x,z,level)
    if(!moved&&density===fog.density)return
    density=fog.density
    for(let i=0;i<top.length;i++){
      const d=range[i],k=i*4
      if(!Number.isFinite(d)){bytes.fill(0,k,k+4);continue}
      if(tints[i])tint.setHex(tints[i]).multiplyScalar(.49)
      else{
        const u=Math.floor((x+d*east[i]-bounds.x)/64)
        const v=Math.floor((z+d*south[i]-bounds.z)/64)
        const j=4*(u+v*w)
        if(u>=0&&v>=0&&u<w&&v<h)tint.setHex((pixels[j]<<16)|(pixels[j+1]<<8)|pixels[j+2])
        else tint.setHex(0x375549)
        tint.multiplyScalar(.71)
      }
      tint.lerp(fog.color,1-Math.exp(-((d*density)**2)))
      bytes[k]=Math.round(255*tint.r)
      bytes[k+1]=Math.round(255*tint.g)
      bytes[k+2]=Math.round(255*tint.b)
      // Square root encoding preserves the distant profile of Cíes.
      bytes[k+3]=Math.round(255*Math.sqrt(top[i]/Math.hypot(top[i],1)))
    }
    strip.needsUpdate=true
  }
  return {update,strip}
}

// The normal from the PBR sea includes both the geometric wave and the
// short ripples. The same ray samples either a skyline or a mirrored camera.
export function waterOptics(atlas:HTMLImageElement,profile:Profile,sky:T.Color){
  const diffuseSky=uniform(sky).mul(.62)
  const coast=coastline(atlas,profile)
  const focal=uniform(new T.Vector2()),strength=uniform(0)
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
  mirror.uvNode=projected.clamp(.001,.999)
  function sample(cinematic:boolean){
    const view=normalView.dot(positionViewDirection).abs().min(1)
    const fresnel=view.oneMinus().pow(5).mul(.979).add(.021)
    const positive=cinematic?smoothstep(-.095,.038,reflectVector.y):smoothstep(-.048,.017,reflectVector.y)
    if(cinematic){
      const edge=projected.min(projected.oneMinus())
      // If the reflected ray leaves the screen or hits another wave,
      // retain a diffuse share of the current sky instead of a dark frame.
      const visible=smoothstep(.005,.078,edge.x.min(edge.y)).mul(positive)
      const reflected=mix(diffuseSky,mirror.rgb,visible)
      const amount=visible.mul(.38).add(.62)
      // Approximate unresolved slope variance across a pixel with the
      // curvature of the fifth-power Fresnel term. Fade its contribution
      // near grazing incidence to keep the reflected fraction below one.
      const spread=view.oneMinus().pow(3).mul(.109).mul(fresnel.oneMinus())
      return vec4(reflected,amount.mul(fresnel.add(spread)).mul(.98))
    }
    const azimuth=atan(reflectVector.x,reflectVector.z.negate().add(1e-6)).div(2*Math.PI)
    const sector=texture(coast.strip,vec2(azimuth.add(.5/profile.top.length),.5))
    const slope=sector.a.mul(sector.a)
    const land=smoothstep(-.007,.011,slope.sub(reflectVector.y))
      .mul(smoothstep(.001,.008,slope)).mul(positive)
    return vec4(sector.rgb,land.mul(fresnel).mul(strength))
  }
  function update(camera:T.PerspectiveCamera,x:number,z:number,level:number,fog:T.FogExp2,quality:number){
    strength.value=quality>1?.71:0
    if(quality>2){
      const projection=camera.projectionMatrix.elements
      focal.value.set(projection[0],projection[5])
      mirror.target.position.y=level
    }else if(quality>1)coast.update(x,z,level,fog)
  }
  return {target:mirror.target,sample,update}
}
