import * as T from 'three/webgpu'
import {normalView,positionViewDirection,smoothstep,texture,vec3} from 'three/tsl'

type Direct=Parameters<T.PhysicalLightingModel['direct']>

// Thin woven sheet. Scatter the irradiance arriving from the reverse
// face using the printed transmission map. Direct light already includes
// the sun colour, cloud attenuation and the shadows of spars and sails.
class ClothLighting extends T.PhysicalLightingModel{
  private readonly through:T.Texture
  private readonly share:number
  constructor(through:T.Texture,share:number){
    super()
    this.through=through
    this.share=share
  }
  direct(input:Direct[0],builder:Direct[1]){
    super.direct(input,builder)
    const {lightDirection,lightColor,reflectedLight}=input as unknown as {
      lightDirection:ReturnType<typeof vec3>,lightColor:ReturnType<typeof vec3>,
      reflectedLight:{directDiffuse:{addAssign(node:unknown):void}}}
    const incidence=normalView.dot(lightDirection).negate().clamp(0,1)
    const exit=smoothstep(.015,.24,normalView.dot(positionViewDirection).abs())
    const transmitted=texture(this.through).rgb.mul(lightColor).mul(incidence).mul(exit)
    reflectedLight.directDiffuse.addAssign(transmitted.mul(this.share/Math.PI))
  }
}

export class SailMaterial extends T.MeshStandardNodeMaterial{
  /** Light that crosses the cloth. Spinnaker nylon is far thinner. */
  translucence=.35
  setupLightingModel(){
    return new ClothLighting(this.emissiveMap!,this.translucence)
  }
}
