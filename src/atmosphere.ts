import {marineSky} from './marine-sky'
import * as T from 'three/webgpu'
import {foamLight,nightLevel} from './daylight.ts'
import {nightMoon} from './express-sky.ts'
import {cloudBanks} from './marine-sky'
import {lunarVector,solarVector} from './solar'
import {starsAt} from './stars.ts'
import {presets} from './sky-studies.ts'

const here=[42.244,-8.728] as const
export function atmosphere(scene:T.Scene){
  const bg=new T.Group(),sun=new T.Vector3(),key=new T.Vector3()
  const light=new T.DirectionalLight(),ambient=new T.HemisphereLight(0xe0ecff,0x689ca8,1.76)
  const {dome,paint}=marineSky()
  bg.add(dome)
  const disc=new T.Mesh(new T.SphereGeometry(190),new T.MeshBasicMaterial({color:new T.Color(0xfff7d8).multiplyScalar(14),fog:false}))
  bg.add(disc)
  // Nine tenths of a degree: a little larger than life, as the eye remembers it.
  const moon=nightMoon()
  moon.scale.setScalar(640)
  moon.visible=false
  const stars=starField(Date.parse(presets.night.utc),presets.night.cloud)
  stars.visible=false
  bg.add(moon,stars)
  scene.add(bg,light,ambient)
  const sky=new T.Color(),glow=new T.Color(),haze=new T.Color(),lit=new T.Color(0xdde6f2),tone=new T.Color(),bolt=new T.Color(0xcfdcff)
  const fog=new T.FogExp2(haze,presets.afternoon.fog)
  let relight:((sea:T.Color,horizon:T.Color,exposure:number,ambient:number)=>void)|undefined
  let stormy=false,fill=1,direct=1,flashed=0
  function change(name:string){
    const study=presets[name]??presets.afternoon
    const night=study.look==='night',mist=study.look==='mist',evening=study.look==='evening'
    stormy=study.look==='storm'
    const direction=(night?lunarVector:solarVector)(Date.parse(study.utc),...here)
    sun.set(direction.x,direction.y,direction.z).normalize()
    // The disc on the horizon throws light almost level: decks go flat and
    // every shadow runs off the boat. The key light of a low sun is raised
    // a few degrees on the same bearing, as a photographer would wait for.
    key.copy(sun)
    const least=Math.sin((study.lift??0)*Math.PI/180)
    if(!night&&sun.y>0&&sun.y<least)key.setY(0).normalize().multiplyScalar(Math.sqrt(1-least*least)).setY(least)
    light.position.copy(key)
    disc.position.copy(sun).multiplyScalar(41000)
    disc.visible=!mist&&!night&&!stormy&&sun.y>0
    moon.position.copy(sun).multiplyScalar(41000)
    moon.visible=stars.visible=night
    nightLevel(night,study.share)
    light.color.set(study.sun)
    tone.set(study.sun)
    const horizon=new T.Color(study.horizon),zenith=new T.Color(study.zenith)
    haze.copy(horizon)
    fog.color.copy(horizon)
    fog.density=study.fog
    scene.fog=fog
    scene.background=horizon
    sky.set(study.sky)
    glow.set(study.glow)
    paint(horizon,zenith,sun,glow,study.cloud,evening,mist,night,stormy,study.veil)
    // The environment carries the skylight. Keep a trace of the hemisphere
    // for the matt distant materials that do not sample it.
    fill=ambient.intensity=study.fill*.16
    direct=light.intensity=study.direct*1.9
    foamLight.value.set(study.foam).multiplyScalar(study.froth)
    relight?.(new T.Color(study.sea),horizon,study.exposure,study.ambient)
    flashed=0
    dome.material.color.setScalar(1)
  }
  /** Lightning: for an instant the whole sky lights the sea and the boat,
      and the bolt throws its own cold light from where it falls (`from`).
      `level` goes from 0 to 1 and only counts under the storm. */
  function flash(level:number,from?:T.Vector3){
    const now=stormy?level:0
    if(now===flashed)return
    flashed=now
    dome.material.color.setScalar(1+now*1.9)
    ambient.intensity=fill*(1+now*26)
    light.intensity=direct*(1+now*3)+(from?now*2.4:0)
    light.position.copy(now&&from?from:key)
    light.color.copy(tone).lerp(bolt,now&&from?1:0)
    fog.color.copy(haze).lerp(lit,now*.55)
    ;(scene.background as T.Color).copy(fog.color)
  }
  function connect(next:NonNullable<typeof relight>,name='afternoon'){relight=next;change(name)}
  change('afternoon')
  return {bg,sun,key,sky,glow,change,flash,light,dome,connect,get stormy(){return stormy}}
}

// Real stars for the date of the night, in one draw. The moon and the haze
// near the horizon hide the faint ones, and clouds hide what they cover.
function starField(utc:number,cover:number){
  const spots:number[]=[],tones:number[]=[]
  const cold=new T.Color(0xbfd2ff),warm=new T.Color(0xffc58f),tone=new T.Color()
  for(const {x,y,z,magnitude,colour} of starsAt(utc,...here)){
    if(y<.06||(cloudBanks(x,y,z).low-.6+cover*.32)*5>0)continue
    const size=54*(1.9-Math.min(1.5,magnitude*.3))
    tone.copy(cold).lerp(warm,Math.min(1,Math.max(0,colour*.6))).multiplyScalar(10**(-.2*magnitude)*2.8*Math.min(1,y*4))
    const at=new T.Vector3(x,y,z),right=new T.Vector3(0,1,0).cross(at).normalize(),up=new T.Vector3().crossVectors(at,right)
    // A six-sided dot fading to nothing at the rim.
    for(let i=0;i<6;i++)for(const [a,r] of [[0,0],[i,1],[i+1,1]]){
      const p=at.clone().multiplyScalar(40500).addScaledVector(right,r*size*Math.cos(a*Math.PI/3)).addScaledVector(up,r*size*Math.sin(a*Math.PI/3))
      spots.push(p.x,p.y,p.z)
      tones.push(...(r?[0,0,0]:tone.toArray()))
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(spots,3))
  g.setAttribute('color',new T.Float32BufferAttribute(tones,3))
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,fog:false,transparent:true,depthWrite:false,
    side:T.DoubleSide,blending:T.AdditiveBlending}))
  mesh.name='Estrellas'
  mesh.renderOrder=-9
  mesh.frustumCulled=false
  return mesh
}
