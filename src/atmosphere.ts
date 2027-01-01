import {world} from './world.ts'
import {marineSky} from './marine-sky'
import * as T from 'three/webgpu'
import {foamLight,nightLevel} from './daylight.ts'
import {solarVector} from './solar'
import {nightSky} from './night-sky.ts'
import {sunAt} from './firmament.ts'
import {presets} from './sky-studies.ts'

const here=[world.origin.lat,world.origin.lon] as const,nadir=new T.Vector3(0,-1,0)
export function atmosphere(scene:T.Scene){
  const bg=new T.Group(),sun=new T.Vector3(),key=new T.Vector3()
  const light=new T.DirectionalLight(),ambient=new T.HemisphereLight(0xe0ecff,0x689ca8,1.76)
  const {dome,paint}=marineSky()
  bg.add(dome)
  const disc=new T.Mesh(new T.SphereGeometry(190),new T.MeshBasicMaterial({color:new T.Color(0xfff7d8).multiplyScalar(14),fog:false}))
  bg.add(disc)
  // The real stars, planets and moon of the date.
  const stars=nightSky()
  bg.add(stars.group)
  // A sudden fog bank: a grey shell inside the dome hides sky, sun and stars.
  const shroud=new T.Mesh(new T.SphereGeometry(39000,24,12),new T.MeshBasicMaterial({side:T.BackSide,fog:false,transparent:true,depthWrite:false,opacity:0}))
  shroud.name='Banco de niebla'
  shroud.renderOrder=-8
  shroud.frustumCulled=false
  shroud.visible=false
  bg.add(shroud)
  const grey=new T.Color(),thin={fog:presets.afternoon.fog}
  let banked=0
  scene.add(bg,light,ambient)
  const sky=new T.Color(),glow=new T.Color(),haze=new T.Color(),lit=new T.Color(0xdde6f2),tone=new T.Color(),bolt=new T.Color(0xcfdcff)
  const fog=new T.FogExp2(haze,presets.afternoon.fog)
  let relight:((sea:T.Color,horizon:T.Color,exposure:number,ambient:number)=>void)|undefined
  let stormy=false,fill=1,direct=1,flashed=0
  // `today` dates the night sky; without it the study keeps its own date.
  // `open` holds the light to come back to while the bare sky is on show.
  let current='afternoon',today:number|undefined,open:{name:string,bank:number}|undefined
  /** The moment that dates the night, if there is one: a night left with an
      hour of daylight keeps the full moon of the study. */
  const dated=()=>today!==undefined&&sunAt(today,...here).altitude<0?today:undefined
  function change(name:string){
    if(open){open.name=name;return}
    current=name
    const study=presets[name]??presets.afternoon
    const night=study.look==='night',mist=study.look==='mist',evening=study.look==='evening'
    stormy=study.look==='storm'
    const utc=night?dated()??Date.parse(study.utc):Date.parse(study.utc),above=night?stars.set(utc,...here,study.cloud):undefined
    const direction=above?.moon??solarVector(utc,...here)
    sun.set(direction.x,direction.y,direction.z).normalize()
    // Without a moon the night keeps a trace of light that comes from overhead.
    const moonlit=above?above.power:1,up=!above||above.moon.altitude>0
    if(!up)sun.set(.25,.93,.27).normalize()
    // The disc on the horizon throws light almost level: decks go flat and
    // every shadow runs off the boat. The key light of a low sun is raised
    // a few degrees on the same bearing, as a photographer would wait for.
    key.copy(sun)
    const least=Math.sin((study.lift??0)*Math.PI/180)
    if(!night&&sun.y>0&&sun.y<least)key.setY(0).normalize().multiplyScalar(Math.sqrt(1-least*least)).setY(least)
    light.position.copy(key)
    disc.position.copy(sun).multiplyScalar(41000)
    disc.visible=!mist&&!night&&!stormy&&sun.y>0
    stars.group.visible=night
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
    if(above){
      for(const c of [horizon,zenith,sky,glow])c.multiplyScalar(.5+.5*moonlit)
      haze.copy(horizon)
      fog.color.copy(horizon)
    }
    paint(horizon,zenith,up?sun:nadir,glow,study.cloud,evening,mist,night,stormy,study.veil)
    // The environment carries the skylight. Keep a trace of the hemisphere
    // for the matt distant materials that do not sample it.
    fill=ambient.intensity=study.fill*.16
    direct=light.intensity=study.direct*1.9*(.1+.9*moonlit)
    foamLight.value.set(study.foam).multiplyScalar(study.froth*(.5+.5*moonlit))
    relight?.(new T.Color(study.sea),horizon,study.exposure,study.ambient)
    flashed=0
    dome.material.color.setScalar(1)
    // The bank takes the brightness of the hour: dark at night or in a storm.
    const pale=new T.Color(presets.fog.horizon),hsl={h:0,s:0,l:0},of={h:0,s:0,l:0}
    horizon.getHSL(hsl);pale.getHSL(of)
    grey.copy(pale).multiplyScalar(Math.min(1,hsl.l/of.l*1.02))
    thin.fog=study.fog
    const level=banked
    banked=0
    bank(level)
  }
  /** Dates the night of the game: its stars, planets and moon are those of
      `utc`. Without it, the full moon of the study. */
  function clock(utc?:number){
    const before=today
    // The dome is repainted every ten minutes at most: the sky moves slowly.
    if(utc!==undefined&&before!==undefined&&Math.abs(utc-before)<600000||utc===before)return false
    today=utc
    if(presets[open?.name??current]?.look!=='night')return false
    change(open?.name??current)
    return true
  }
  /** A clear, dark night with the real sky of `utc`. Light enough to be
      called in every frame: only the first call paints the dome. */
  function show(utc:number,lat:number=here[0],lon:number=here[1]){
    if(!open){
      const kept={name:current,bank:banked},study=presets.night
      bank(0)
      change('night')
      open=kept
      const horizon=new T.Color(study.horizon).multiplyScalar(.62),zenith=new T.Color(study.zenith).multiplyScalar(.5)
      haze.copy(horizon)
      fog.color.copy(horizon)
      scene.background=horizon
      sky.set(study.sky).multiplyScalar(.5)
      glow.set(study.glow).multiplyScalar(.5)
      paint(horizon,zenith,nadir,glow,-3,false,false,true)
      relight?.(new T.Color(study.sea),horizon,study.exposure,study.ambient)
    }
    const {moon,power}=stars.set(utc,lat,lon)
    if(moon.altitude>0)sun.set(moon.x,moon.y,moon.z);else sun.set(.25,.93,.27).normalize()
    key.copy(sun)
    light.position.copy(key)
    direct=light.intensity=presets.night.direct*1.9*(.1+.9*power)
  }
  /** Back to the light there was, or to the one asked for meanwhile. */
  function hide(){
    if(!open)return
    const {name,bank:level}=open
    open=undefined
    change(name)
    bank(level)
  }
  /** Sudden fog over whatever sky is set. `level` goes from 0 to 1. */
  function bank(level:number){
    if(open){open.bank=level;return}
    if(level===banked)return
    banked=level
    const thick=Math.max(thin.fog,presets.fog.fog)
    fog.density=thin.fog*(thick/thin.fog)**level
    fog.color.copy(haze).lerp(grey,level)
    ;(scene.background as T.Color).copy(fog.color)
    shroud.visible=level>0
    shroud.material.color.copy(fog.color)
    shroud.material.opacity=level
    light.intensity=direct*(1-.88*level)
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
  return {bg,sun,key,sky,glow,change,clock,dated,show,hide,flash,bank,light,dome,connect,get stormy(){return stormy}}
}
