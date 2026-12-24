import {marineSky} from './marine-sky'
import * as T from 'three/webgpu'
import {foamLight,nightLevel} from './daylight.ts'
import {nightMoon} from './express-sky.ts'
import {cloudBanks} from './marine-sky'
import {lunarVector,solarVector} from './solar'
import {starsAt} from './stars.ts'

// Reproducible lighting studies, independent of live weather or the tide clock.
const presets={
  afternoon:{utc:'2026-09-05T18:15:00Z',fog:.000054,cloud:.31},
  noon:{utc:'2026-06-21T12:30:00Z',fog:.000042,cloud:.21},
  mist:{utc:'2026-06-21T08:00:00Z',fog:.00038,cloud:.93},
  sunset:{utc:'2026-09-21T18:27:00Z',fog:.000048,cloud:.54},
  // The harvest moon of 2026, two hours after it rises behind Vigo.
  night:{utc:'2026-09-26T20:30:00Z',fog:.00005,cloud:.08}
}
const here=[42.244,-8.728] as const
export function atmosphere(scene:T.Scene){
  const bg=new T.Group(),sun=new T.Vector3()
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
  const sky=new T.Color(),glow=new T.Color()
  let relight:((sea:T.Color,horizon:T.Color,exposure:number,ambient:number)=>void)|undefined
  function change(name:string){
    const {utc,fog,cloud}=presets[name as keyof typeof presets]??presets.afternoon
    const evening=name==='sunset',mist=name==='mist',night=name==='night'
    const direction=(night?lunarVector:solarVector)(Date.parse(utc),...here)
    sun.set(direction.x,direction.y,direction.z).normalize()
    light.position.copy(sun)
    disc.position.copy(sun).multiplyScalar(41000)
    disc.visible=!mist&&!night&&sun.y>0
    moon.position.copy(sun).multiplyScalar(41000)
    moon.visible=stars.visible=night
    nightLevel(night)
    light.color.set(night?0xb8ceff:evening?0xffb978:name==='noon'?0xfff6e3:0xffe5c7)
    light.intensity=night?.3:mist?.62:evening?2.1:2.62
    ambient.intensity=night?.3:mist?2.02:evening?1.38:1.84
    const horizon=new T.Color(night?0x1d2b42:evening?0xffb897:mist?0xc8d0d4:0xc7dbee)
    const zenith=new T.Color(night?0x070f20:evening?0x555b8a:mist?0x95a5b2:0x377bb1)
    scene.fog=new T.FogExp2(horizon,fog)
    scene.background=horizon
    sky.set(night?0x0d1626:evening?0x787a96:mist?0x97adb1:0x79a9c8)
    glow.set(night?0x33476a:evening?0xff9e52:mist?0x94a9b3:0xffc289)
    paint(horizon,zenith,sun,glow,cloud,evening,mist,night)
    // The environment carries the skylight. Keep a trace of the hemisphere
    // for the matt distant materials that do not sample it.
    ambient.intensity*=.16
    light.intensity*=1.9
    foamLight.value.set(night?0xc4d4f4:evening?0xffd2b4:mist?0xe4ecee:0xfffaf2).multiplyScalar(night?.07:evening?.62:mist?.74:1.25)
    relight?.(new T.Color(night?0x060c16:evening?0x2c3344:mist?0x4a5c66:0x173f52),horizon,night?1.7:evening?1.35:mist?1.2:1.12,night?1.4:evening?.9:.85)
  }
  function connect(next:NonNullable<typeof relight>,name='afternoon'){relight=next;change(name)}
  change('afternoon')
  return {bg,sun,sky,glow,change,light,dome,connect}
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
