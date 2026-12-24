import * as T from 'three/webgpu'
import {attribute,bumpMap,float,fwidth,mix,normalLocal,positionLocal,smoothstep,texture,vec2,vec3,vec4} from 'three/tsl'
import type {BoatId} from './fleet.ts'
import atlas from './deck-atlas.json' with {type:'json'}
import {wearTexture} from './weather-wear.ts'
import {winchZ} from './sheet-route.ts'

const contacts=new Map<BoatId,T.Texture>()
let metal:T.Texture|undefined,resin:T.Texture|undefined
export let veneer:T.Texture|undefined
let loading:Promise<void[]>|undefined
export function prepareFinishes(){
  if(loading)return loading
  const loader=new T.TextureLoader()
  async function read(name:string,save:(map:T.Texture)=>void,repeat=false){
    try{
      const map=await loader.loadAsync('./j80/'+name+'.webp')
      if(repeat)map.wrapS=map.wrapT=T.RepeatWrapping
      map.anisotropy=4
      save(map)
    }catch{ /* Fall back to the analytic finish for this channel alone. */ }
  }
  // Load at the same time as terrain, including when starting in pause.
  loading=Promise.all([
    read('veneer',map=>veneer=map,true),
    read('satin',map=>metal=map,true),read('polyester',map=>resin=map,true),
    ...(Object.keys(atlas) as BoatId[]).map(id=>
      read(id==='j80'?'contact':'contact-'+id,map=>contacts.set(id,map)))
  ])
  return loading
}

// Tangent slopes from the registered photogrammetric sample. Blend two
// projections in boat space so heel and the camera never drag the scuffs.
export function polish(){
  if(!resin)return
  const p=positionLocal,n=normalLocal
  const top=texture(resin,p.xz.mul(1.54))
  const side=texture(resin,vec2(p.z.add(p.x.mul(.47)),p.y).mul(1.54))
  const mask=n.y.mul(n.y)
  const a=side.rg.sub(.5),b=top.rg.sub(.5)
  const slope=mix(vec3(a.x.mul(.47),a.y,a.x),vec3(b.x,0,b.y),mask)
  return {slope:slope.mul(.093),haze:mix(side.b,top.b,mask).sub(.5)}
}

// Orthographic visibility of fixed fittings only. The sole has its own
// rotated coordinate frame. Do not stamp the rug or mast foot on a side.
export function deckContact(id:BoatId,wood:boolean){
  const map=contacts.get(id)
  if(!map)return
  const {span,length,bottom,top}=atlas[id]
  const p=positionLocal
  const aft=wood?float(1.61).sub(p.y):p.z
  const shade=texture(map,vec2(p.x.div(span).add(.5),aft.div(-length).add(.5)))
  const coverage=wood?float(1):smoothstep(.34,.9,normalLocal.y)
    .mul(smoothstep(bottom-.05,bottom,p.y)).mul(smoothstep(top,top+.05,p.y).oneMinus())
  return shade.r.mul(coverage).min(.68).oneMinus()
}

// Steel and anodised aluminium have no hue of their own: the blue of a
// fitting is the sky it mirrors. Tinting it as well turns it to plastic.
// Painted and coloured parts keep their pigment.
export function bareMetal(){
  const raw=attribute('color','vec3')
  const high=raw.r.max(raw.g).max(raw.b),low=raw.r.min(raw.g).min(raw.b)
  const bare=smoothstep(.43,.62,high.sub(low).div(high.max(.001))).oneMinus().mul(smoothstep(.03,.10,high))
  return mix(raw,vec3(1.045,1,.93).mul(raw.dot(vec3(.2126,.7152,.0722))),bare)
}

// Satin stainless steel, dark anodised jaws and machined crowns share
// one metal batch. Use physical radii in the frame of each winch. Suppress
// the fine turning marks beyond their Nyquist limit.
export function stainless(surface:T.MeshStandardNodeMaterial,sport:boolean,cruiser=false){
  const p=positionLocal
  const local=vec2(p.x.abs().sub(.779),p.z.sub(winchZ))
  const r=local.length()
  const top=smoothstep(.934,.95,p.y).mul(smoothstep(.088,.092,r).oneMinus())
  const turned=r.mul(450)
  const rings=turned.mul(2*Math.PI).sin().mul(smoothstep(.13,.52,fwidth(turned)).oneMinus())
  const dust=texture(wearTexture(),p.xz.mul(5).add(p.y.mul(2.7))).r.sub(.5)
  const silver=smoothstep(.042,.37,attribute('color','vec3').g)
  // Spars are extruded and anodised: even in tone, with no scuffs of a
  // fitting that people step on. Everything above the coachroof is one,
  // and on the cruiser, whose rails stand higher, what surrounds the mast.
  const spar=cruiser?smoothstep(2.3,2.6,p.y).max(smoothstep(.13,.18,vec2(p.x,p.z.add(1.1)).length()).oneMinus())
    :smoothstep(1.05,1.3,p.y)
  const gloss=float(.27).sub(silver.mul(.112)).add(dust.mul(.18))
    .add(sport?top.mul(rings.mul(.054).add(.028)):0).clamp(.107,.42)
  const tint=bareMetal()
  surface.roughnessNode=gloss
  surface.metalnessNode=silver.mul(.44).add(.48)
  if(metal){
    // Project the brush direction along the fitting. The horizontal
    // crown uses XZ, the drum/work faces use height for the second axis.
    const side=normalLocal.y.abs().oneMinus()
    const coord=vec2(p.x.add(p.z.mul(.56)),mix(p.z,p.y,side)).mul(3.6)
    const finish=texture(metal,coord)
    surface.vertexColors=false
    surface.colorNode=vec4(tint.mul(finish.b.sub(.5).mul(mix(float(.77),float(.10),spar)).add(1)),1)
    surface.normalNode=bumpMap(finish.r,mix(float(.11),float(.012),spar))
    surface.roughnessNode=mix(gloss.add(finish.g.sub(.5).mul(.52)).clamp(.095,.5),float(.36).add(finish.g.sub(.5).mul(.12)),spar)
  }
}
