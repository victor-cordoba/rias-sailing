import {crewShadowLayer} from './crew-visor.ts'
import * as T from 'three/webgpu'
import {Fn,agxToneMapping,mix,pow,smoothstep,uniform,vec3} from 'three/tsl'

type Tone=ReturnType<typeof agxToneMapping>
const filmic=Fn(([colour,exposure]:[Tone,Tone])=>{
  const flat=agxToneMapping(colour,exposure)
  const print=pow(flat.max(0),vec3(1.22)).mul(1.1)
  const grey=print.dot(vec3(.2126,.7152,.0722))
  // Deep water has hardly any red. Pushing it below zero cut grey islands
  // out of the blue, so let the extra colour fade out there.
  const least=print.r.min(print.g).min(print.b).div(grey.add(.0001))
  const vivid=mix(vec3(grey),print,smoothstep(.05,.6,least).mul(.2).add(1.06)).clamp(0,2)
  // Roll the brightest tones off like film. A hard cut burnt the glitter
  // and the sunlit sails into flat white.
  const over=vivid.sub(.78).max(0)
  return vivid.min(.78).add(over.div(over.mul(4.6).add(1)))
})

// Foam is drawn without shading. Its whiteness follows the hour.
export const foamLight=uniform(new T.Color(1,1,1))

// Everything else that shines by itself in daylight: thin leaves, bounced
// light on rock and unlit paint. At night only a trace of it remains.
export const skyShare=uniform(1)
export const nightfall=uniform(0)
/** Where the key light comes from, for the shade that openings and eaves
 *  throw on a wall drawn flat, and how much of it gets through the air. */
export const sunward=uniform(new T.Vector3(.25,.93,.27)),sunShare=uniform(1)
type Unlit=T.MeshBasicMaterial|T.MeshStandardMaterial
const unlit=new Map<Unlit,()=>void>()
export function moonlit<M extends Unlit>(material:M){
  const base=material.color.clone(),own=material instanceof T.MeshStandardMaterial?material.emissiveIntensity:0
  const apply=()=>{
    if(material instanceof T.MeshStandardMaterial)material.emissiveIntensity=own*skyShare.value
    else material.color.copy(base).multiplyScalar(skyShare.value)
  }
  apply()
  unlit.set(material,apply)
  material.addEventListener('dispose',()=>unlit.delete(material))
  return material
}
/** `share` is how much of the daylight is left for what shines by itself:
    all of it under a clear sky, less under a storm, a trace at night. */
export function nightLevel(night:boolean,share=night?.05:1){
  nightfall.value=night?1:0
  skyShare.value=share
  for(const apply of unlit.values())apply()
}

// Image based light, camera response and the sun's shadow. The sky dome is
// the only light source besides the sun, so gelcoat, steel, cloth and skin
// all receive the colour of the same clouds that the player sees.
export const shadowReach=15

export function daylight(renderer:T.WebGPURenderer,scene:T.Scene,light:T.DirectionalLight,dome:T.Mesh){
  // AgX holds the hue of the glitter and the white hull. The look on top
  // restores the contrast and saturation of a print.
  renderer.library.addToneMapping(filmic,T.CustomToneMapping)
  renderer.toneMapping=T.CustomToneMapping
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  light.shadow.mapSize.set(2048,2048)
  light.shadow.bias=-.0004
  light.shadow.normalBias=.018
  const lens=light.shadow.camera
  lens.layers.enable(crewShadowLayer)
  lens.near=1
  lens.far=80
  light.castShadow=true
  scene.add(light.target)

  // A private copy of the dome, closed underneath by the colour of the sea.
  const studio=new T.Scene(),sky=new T.Mesh(dome.geometry,dome.material)
  const water=new T.MeshBasicMaterial({side:T.BackSide,fog:false,vertexColors:true})
  const below=new T.Mesh(new T.SphereGeometry(45000,48,40,0,Math.PI*2,Math.PI*.5,Math.PI*.5),water)
  const wash=new T.Float32BufferAttribute(new Float32Array(below.geometry.attributes.position.count*3),3)
  below.geometry.setAttribute('color',wash)
  // Scene kilometres become metres: the filter returns black at 46 km.
  sky.scale.setScalar(.001)
  below.scale.setScalar(.001)
  studio.add(sky,below)
  const filter=new T.PMREMGenerator(renderer)
  let target:T.RenderTarget|undefined
  function relight(sea:T.Color,horizon:T.Color,exposure:number,ambient:number){
    renderer.toneMappingExposure=exposure
    // A ray that dips under the horizon meets another wave and leaves
    // upwards. Fade the sky into the sea without a hard edge.
    const p=below.geometry.attributes.position,tone=new T.Color()
    for(let i=0;i<p.count;i++){
      const dip=T.MathUtils.smoothstep(-p.getY(i)/45000,0,.42)
      tone.copy(horizon).lerp(sea,dip)
      wash.setXYZ(i,tone.r,tone.g,tone.b)
    }
    wash.needsUpdate=true
    // Refill the same target. Materials keep one binding through every
    // change of light and never sample a disposed texture.
    target=filter.fromScene(studio,0,.1,100,{renderTarget:target??null})
    target.texture.pmremVersion=(target.texture.pmremVersion??0)+1
    scene.environment=target.texture
    scene.environmentIntensity=ambient
  }

  // Follow the boat in steps of whole texels: a sliding map would shimmer.
  const right=new T.Vector3(),up=new T.Vector3(),focus=new T.Vector3()
  function follow(boat:T.Object3D,sun:T.Vector3,reach:number,height:number,active:boolean,distance=40){
    // Keep the light casting: switching it off frees the depth map that the
    // compiled materials still sample, and the next frame fails.
    light.shadow.intensity=active?1:0
    light.shadow.autoUpdate=active
    if(!active){
      // Without a boat in view the rays still need their direction: a change
      // of hour moves the light but not the point it looks at.
      light.target.position.copy(boat.position)
      light.position.copy(boat.position).addScaledVector(sun,40)
      light.target.updateMatrixWorld()
      return
    }
    // Near Rande the sun must look past the road before it reaches the
    // mast. Extra depth needs no extra texels. Preserve bias in metres.
    if(lens.right!==reach||lens.far!==distance+40){
      lens.far=distance+40
      light.shadow.bias=-.0004*79/(lens.far-lens.near)
      lens.left=lens.bottom=-reach
      lens.right=lens.top=reach
      lens.updateProjectionMatrix()
    }
    right.set(0,1,0).cross(sun).normalize()
    up.crossVectors(sun,right)
    focus.copy(boat.position)
    focus.y+=height
    const texel=2*reach/light.shadow.mapSize.x
    const a=focus.dot(right),b=focus.dot(up)
    focus.addScaledVector(right,Math.round(a/texel)*texel-a).addScaledVector(up,Math.round(b/texel)*texel-b)
    light.target.position.copy(focus)
    light.position.copy(focus).addScaledVector(sun,distance)
    light.target.updateMatrixWorld()
    boat.traverse(o=>{
      if(!(o instanceof T.Mesh)||o.userData.lit)return
      o.userData.lit=true
      const m=o.material
      const clear=!Array.isArray(m)&&(m.transparent&&!m.alphaTest||m instanceof T.MeshBasicMaterial)
      o.castShadow=!clear
      o.receiveShadow=true
    })
  }
  return {relight,follow}
}
