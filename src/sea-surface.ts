import * as T from 'three/webgpu'
import {foamLight} from './daylight.ts'
import {attribute,cameraPosition,float,mix,normalMap,normalWorldGeometry,positionWorld,
  smoothstep,texture,uniform,uv,vec2,vec3,vec4} from 'three/tsl'

// Four scales of the same baked spectrum, turned against each other so
// their tiles never line up. Metres per tile, turn, weight of the slope and
// drift relative to the wind ripples. World anchored, like the buoyancy.
export const trains=[
  {span:14,turn:0,weight:1,drift:1},
  {span:4.37,turn:.61,weight:.62,drift:.71},
  {span:53,turn:-.43,weight:.85,drift:1.63},
  {span:1.37,turn:1.13,weight:.5,drift:.48}
] as const

export function rippleOffset(train:typeof trains[number],cx:number,cz:number,dx:number,dz:number){
  const x=cx-dx*train.drift,y=dz*train.drift-cz
  const c=Math.cos(train.turn),s=Math.sin(train.turn)
  return [((c*x-s*y)/train.span)%1,((s*x+c*y)/train.span)%1] as const
}

// Broken bubbles around the cells of a periodic Worley pattern. R holds the
// strands, G a coarser patchiness. Baked once.
let lace:T.DataTexture|undefined
function bubbles(){
  if(lace)return lace
  const n=256,data=new Uint8Array(4*n*n)
  let seed=4409
  const random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
  const layer=(cells:number)=>{
    const p=Array.from({length:cells*cells},()=>[random(),random()])
    return (u:number,v:number)=>{
      const x=u*cells,y=v*cells,i=Math.floor(x),j=Math.floor(y)
      let a=9,b=9
      for(let k=-1;k<=1;k++)for(let l=-1;l<=1;l++){
        const q=p[(i+k+cells)%cells+cells*((j+l+cells)%cells)]
        const d=Math.hypot(i+k+q[0]-x,j+l+q[1]-y)
        if(d<a){b=a;a=d}else if(d<b)b=d
      }
      return b-a
    }
  }
  const big=layer(7),mid=layer(17),fine=layer(41)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=i/n,v=j/n,k=4*(j*n+i)
    const net=(1-Math.min(1,big(u,v)*2.1))*.5+(1-Math.min(1,mid(u,v)*1.9))*.34+(1-Math.min(1,fine(u,v)*1.7))*.24
    data[k]=Math.round(255*Math.min(1,net))
    data[k+1]=Math.round(255*(.5+.25*Math.sin(2*Math.PI*(u+.3*Math.sin(2*Math.PI*v)))+.25*Math.cos(2*Math.PI*(2*v-u))))
    data[k+3]=255
  }
  lace=new T.DataTexture(data,n,n)
  lace.wrapS=lace.wrapT=T.RepeatWrapping
  lace.magFilter=T.LinearFilter
  lace.minFilter=T.LinearMipmapLinearFilter
  lace.generateMipmaps=true
  lace.anisotropy=4
  lace.needsUpdate=true
  return lace
}

// Unlit decals over the sea, lit by the hour and broken into bubbles that
// stay put in the world while the boat draws away from them.
export function foamMaterial(settings:T.MeshBasicMaterialParameters&{map:T.Texture},torn=false){
  const mat=new T.MeshBasicNodeMaterial(settings as T.MeshBasicNodeMaterialParameters)
  const paint=texture(settings.map)
  const near=texture(bubbles(),positionWorld.xz.div(1.15)).r,wide=texture(bubbles(),positionWorld.xz.div(4.3)).r
  const net=smoothstep(.12,.72,near.mul(.62).add(wide.mul(.6)))
  mat.colorNode=vec4(paint.rgb.mul(foamLight),torn?paint.a.mul(net.mul(.95).add(.22)).min(1):paint.a)
  return mat
}

// Water is almost black from above and a mirror at the horizon. The body
// colour stays in the vertices. Sky, sun and foam are resolved per pixel.
export function seaSurface(ripples:T.Texture){
  const offsets=trains.map(()=>uniform(new T.Vector2())),strength=uniform(.5),rough=uniform(.07)
  const sun=uniform(new T.Vector3(0,1,0)),level=uniform(0),glow=uniform(1)
  function material(){
    const mat=new T.MeshPhysicalNodeMaterial({side:T.DoubleSide,vertexColors:true,ior:1.333,roughness:.08})
    const metres=uv().mul(14)
    const eye=positionWorld.sub(cameraPosition)
    const range=eye.length()
    const trainMaps=trains.map((train,i)=>{
      const c=Math.cos(train.turn),s=Math.sin(train.turn)
      const p=vec2(metres.x.mul(c).sub(metres.y.mul(s)),metres.x.mul(s).add(metres.y.mul(c))).div(train.span)
      return texture(ripples,p.add(offsets[i]))
    })
    // A local gust roughens the capillaries more than the long waves.
    // Cross the envelopes at different drifts to leave moving patches of
    // smooth water between broken highlights. Keep the far sea unchanged.
    const gust=trainMaps[0].a.mul(.54).add(trainMaps[1].a.mul(.28)).add(trainMaps[2].a.mul(.18))
      .sub(.5).mul(smoothstep(9,92,range).oneMinus())
    const slope=trains.map((train,i)=>{
      const c=Math.cos(train.turn),s=Math.sin(train.turn)
      const n=trainMaps[i].xy.mul(2).sub(1)
      const amplitude=gust.mul(train.span<5?1.62:train.span<20?.93:.29).add(1)
      const fade=train.span<2?smoothstep(4,34,range).oneMinus().mul(train.weight):float(train.weight)
      return vec2(n.x.mul(c).add(n.y.mul(s)),n.y.mul(c).sub(n.x.mul(s))).mul(fade).mul(amplitude)
    }).reduce((a,b)=>vec2(a.add(b)) as typeof a)
    // Slopes smaller than a pixel become gloss: widen the reflection with
    // distance instead of letting single ripples sparkle.
    const far=smoothstep(12,900,range)
    const tilt=slope.mul(strength).mul(far.mul(.45).oneMinus())
    mat.normalNode=normalMap(vec3(tilt,1).normalize().mul(.5).add(.5))
    const metresWorld=positionWorld.xz
    const cap=attribute('foam','float')
    const net=texture(bubbles(),metresWorld.div(3.1)),patch=texture(bubbles(),metresWorld.div(17))
    const cover=cap.mul(patch.g.mul(.5).add(.75))
    const froth=smoothstep(cover.oneMinus(),cover.oneMinus().add(.42),net.r.add(patch.r.mul(.25))).mul(smoothstep(0,.12,cap))
    const base=attribute('color','vec3')
    mat.vertexColors=false
    mat.colorNode=vec4(mix(base,vec3(.83,.88,.88),froth),1)
    mat.roughnessNode=mix(rough.add(gust.mul(.052)).add(far.mul(.2)),float(.85),froth)
    // Low sun through the thin upper part of a wave, seen against it.
    const view=eye.normalize()
    const against=view.dot(sun).max(0).pow(3).mul(1.55).add(.46)
    const crest=smoothstep(.02,.75,positionWorld.y.sub(level))
    const lean=normalWorldGeometry.xz.dot(sun.xz).negate().max(0)
    const scatter=vec3(.008,.075,.062).mul(crest.mul(.55).add(lean.mul(1.3))).mul(glow).mul(against)
    const body=vec3(.001,.014,.012).mul(foamLight).mul(normalWorldGeometry.dot(view).abs()).mul(gust.add(1))
    mat.emissiveNode=scatter.add(body).mul(froth.oneMinus()).mul(smoothstep(60,420,range).oneMinus())
    return mat
  }
  function update(cx:number,cz:number,dx:number,dz:number,breeze:number,light:T.Vector3,direct:number,tide:number){
    trains.forEach((train,i)=>offsets[i].value.set(...rippleOffset(train,cx,cz,dx,dz)))
    strength.value=.26+.34*breeze
    rough.value=.055+.03*breeze
    sun.value.copy(light)
    level.value=tide
    glow.value=direct
  }
  return {material,update}
}
