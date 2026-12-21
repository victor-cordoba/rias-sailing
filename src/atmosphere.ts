import * as T from 'three/webgpu'
import {solarVector} from './solar'

// Reproducible lighting studies, independent of live weather or the tide clock.
const presets={
  afternoon:{utc:'2026-09-05T18:15:00Z',fog:.000054,cloud:.31},
  noon:{utc:'2026-06-21T12:30:00Z',fog:.000042,cloud:.21},
  mist:{utc:'2026-06-21T08:00:00Z',fog:.00038,cloud:.93},
  sunset:{utc:'2026-09-21T18:27:00Z',fog:.000069,cloud:.4}
}
function noise(x:number,y:number){
  const i=Math.floor(x),j=Math.floor(y)
  const ease=(v:number)=>v*v*(3-2*v)
  const a=ease(x-i),b=ease(y-j)
  function value(m:number,n:number){
    let h=Math.imul(m,1442695041)^Math.imul(n,1013904223)
    h=Math.imul(h^(h>>>16),0x45d9f3b)
    return ((h^(h>>>16))>>>0)/4294967296
  }
  return ((1-a)*value(i,j)+a*value(i+1,j))*(1-b)
    +((1-a)*value(i,j+1)+a*value(i+1,j+1))*b
}

export function atmosphere(scene:T.Scene){
  const bg=new T.Group(),sun=new T.Vector3()
  const light=new T.DirectionalLight(),ambient=new T.HemisphereLight(0xe0ecff,0x689ca8,1.76)
  const dome=new T.SphereGeometry(46000,256,112)
  const p=dome.attributes.position
  const colors=new T.Float32BufferAttribute(new Float32Array(p.count*3),3)
  dome.setAttribute('color',colors)
  bg.add(new T.Mesh(dome,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,fog:false})))
  const disc=new T.Mesh(new T.SphereGeometry(290),new T.MeshBasicMaterial({color:0xfff7d8,fog:false}))
  bg.add(disc)
  scene.add(bg,light,ambient)
  const sky=new T.Color(),glow=new T.Color()
  function change(name:string){
    const {utc,fog,cloud}=presets[name as keyof typeof presets]??presets.afternoon
    const evening=name==='sunset',mist=name==='mist'
    const direction=solarVector(Date.parse(utc),42.244,-8.728)
    sun.set(direction.x,direction.y,direction.z).normalize()
    light.position.copy(sun)
    disc.position.copy(sun).multiplyScalar(41000)
    disc.visible=!mist&&sun.y>0
    light.color.set(evening?0xffb978:name==='noon'?0xfff6e3:0xffe5c7)
    light.intensity=mist?.62:evening?2.1:2.62
    ambient.intensity=mist?2.02:evening?1.38:1.84
    const horizon=new T.Color(evening?0xffc19e:mist?0xc8d0d4:0xc7dbee)
    const zenith=new T.Color(evening?0x565e83:mist?0x95a5b2:0x377bb1)
    scene.fog=new T.FogExp2(horizon,fog)
    scene.background=horizon
    sky.set(evening?0x787a96:mist?0x97adb1:0x79a9c8)
    glow.set(evening?0xff9e52:mist?0x94a9b3:0xffc289)
    const sunlight=new T.Color(0xfff6d4),tint=new T.Color()
    const clouds=new T.Color(evening?0xf3b299:0xf2f5f5)
    for(let i=0;i<p.count;i++){
      const x=p.getX(i)/46000,y=Math.max(0,p.getY(i)/46000),z=p.getZ(i)/46000
      const align=Math.max(0,x*sun.x+y*sun.y+z*sun.z)
      tint.copy(horizon).lerp(zenith,1-Math.exp(-y*4.8))
      if(!mist)tint.lerp(glow,.76*align**23).lerp(sunlight,align**420)
      // Layered marine cloud cover on the sky dome, evaluated only on change.
      const u=2.1*x/(y+.14),v=3.6*z/(y+.14)
      const f=.53*noise(u,v)+.29*noise(u*2.1,v*2.1)+.18*noise(u*5,v*5)
      const density=T.MathUtils.smoothstep(f,.68-cloud*.42,.89-cloud*.23)
      tint.lerp(clouds,density*Math.min(1,y*5)*.75)
      colors.setXYZ(i,tint.r,tint.g,tint.b)
    }
    colors.needsUpdate=true
  }
  change('afternoon')
  return {bg,sun,sky,glow,change}
}
