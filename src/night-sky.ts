// Draws the stars, the planets and the moon of `firmament.ts`. One draw for
// the stars and another for the moon. Turning the sky only changes a matrix,
// so the hour can run in every frame.
import * as T from 'three/webgpu'
import {cameraProjectionMatrix,cameraViewMatrix,float,instancedBufferAttribute,int,mix,modelViewMatrix,screenSize,smoothstep,texture,uniform,uv,vec3,vec4} from 'three/tsl'
import {fixed,haze,moonAt,planetAt,planets,skyTurn,starColour,stars,starAt,sunAt} from './firmament.ts'
import {nightMoon} from './express-sky.ts'
import {glint} from './stars.ts'
import {cloudBanks} from './marine-sky.ts'

const far=40500
/** Half side of the square of a star, in spreads of its core. */
const reach=9
/** B-V index of each planet (Mallama, Krobusek and Pavlov 2017, table 3). */
const tints={mercurio:.97,venus:.7,marte:1.36,jupiter:.86,saturno:1.07}
export function nightSky(){
  const group=new T.Group(),count=stars.length+planets.length
  group.name='Firmamento'
  const place=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
  const paint=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
  place.setUsage(T.DynamicDrawUsage)
  paint.setUsage(T.DynamicDrawUsage)
  function shade(i:number,magnitude:number,colour:number){
    // The film of the game bleaches what shines: a deeper colour, just as
    // bright, comes out with the tint that the eye sees.
    const [r,g,b]=starColour(colour).map(v=>v**1.7),{size,light:full}=glint(magnitude),light=full/(.2126*r+.7152*g+.0722*b)
    paint.setXYZW(i,r*light,g*light,b*light,size)
  }
  stars.forEach((s,i)=>{
    place.setXYZW(i,...fixed(s),1)
    shade(i,s.magnitude,s.colour)
  })
  const turn=uniform(new T.Matrix3()),dim=uniform(1)
  const material=new T.SpriteNodeMaterial({transparent:true,depthWrite:false,fog:false,blending:T.AdditiveBlending})
  const spot=instancedBufferAttribute(place,'vec4'),ink=instancedBufferAttribute(paint,'vec4')
  const way=turn.mul(spot.xyz)
  material.positionNode=way.mul(far)
  // Sizes in pixels of a phone 844 tall: a star is a point at any zoom. The
  // spread never falls under one pixel of the drawing, or a faint star comes
  // out as a little square; what it widens it loses in light.
  const depth=modelViewMatrix.mul(vec4(way.mul(far),1)).z.negate().max(1)
  const own=ink.w.mul(.118/844),spread=own.max(float(1).div(screenSize.y)),thin=own.div(spread)
  material.scaleNode=spread.mul(2*reach*2).mul(depth).div(cameraProjectionMatrix.element(int(1)).y)
  // A round core and the soft glow that the eye puts around what shines.
  // The glow is there for every star, but only the bright ones show it.
  const d=uv().sub(.5).length().mul(2),r=d.mul(reach),q=r.mul(r)
  // Its edge fades from the inside out: a smoothstep with its limits the other
  // way round is undefined on some cards, and the halo could end in a square.
  const glow=q.div(6).add(1).pow(-1.6).mul(.075).mul(smoothstep(.3,1,d).oneMinus())
  const disc=q.mul(-.5).exp().mul(1.3).add(glow).mul(thin.mul(thin))
  // The air near the horizon dims and reddens, as `seenMagnitude` tells.
  const high=way.y.max(0),thick=float(1).div(high.add(high.mul(-11).exp().mul(.025))).sub(1)
  const air=vec3(...haze).mul(thick).mul(-.4*Math.LN10).exp().mul(smoothstep(-.004,.004,way.y))
  material.colorNode=vec4(ink.xyz.mul(disc).mul(air).mul(spot.w).mul(dim),1)
  const points=new T.Sprite(material)
  points.name='Estrellas'
  points.count=count
  points.frustumCulled=false
  points.renderOrder=-9

  // The disc of the arcade, now lit from where the sun really is.
  const old=nightMoon(),face=(old.material as T.SpriteMaterial).map!
  const toSun=uniform(new T.Vector3(0,0,1)),skin=new T.SpriteNodeMaterial({transparent:true,depthWrite:false,fog:false})
  const p=uv().mul(2.1).sub(1.05),bulge=p.dot(p).oneMinus().max(0).sqrt()
  const lit=smoothstep(-.06,.22,vec3(p.x,p.y,bulge).dot(cameraViewMatrix.mul(vec4(toSun,0)).xyz)),grain=texture(face)
  skin.colorNode=vec4(grain.rgb.mul(mix(float(.25),float(1),lit)),grain.a.mul(mix(float(.05),float(1),lit)))
  const moon=new T.Sprite(skin)
  moon.name='Luna'
  // Nine tenths of a degree: a little larger than life, as the eye remembers it.
  moon.scale.setScalar(640)
  moon.renderOrder=-8.5
  group.add(points,moon)
  group.visible=false

  const m=new T.Matrix3(),v=new T.Vector3()
  /** Puts everything where it was, or will be, at `utc`. `cover` is the cloud
      of the painted dome, which hides the stars behind it. */
  function set(utc:number,lat:number,lon:number,cover?:number){
    m.fromArray(skyTurn(utc,lat,lon)).transpose()
    turn.value.copy(m)
    m.transpose()
    planets.forEach(({id},n)=>{
      const q=planetAt(id,utc,lat,lon),i=stars.length+n
      v.set(q.x,q.y,q.z).applyMatrix3(m)
      place.setXYZW(i,v.x,v.y,v.z,1)
      shade(i,q.magnitude,tints[id])
    })
    stars.forEach((s,i)=>{
      let clear=1
      if(cover!==undefined){
        const {x,y,z}=starAt(s,utc,lat,lon)
        if(y>0)clear=Math.min(1,Math.max(0,1-(cloudBanks(x,y,z).low-.552+cover*.32)*5.6))
      }
      if(place.getW(i)!==clear)place.setW(i,clear)
    })
    place.needsUpdate=paint.needsUpdate=true
    const now=moonAt(utc,lat,lon),sun=sunAt(utc,lat,lon)
    moon.position.set(now.x,now.y,now.z).multiplyScalar(far+400)
    toSun.value.set(sun.x,sun.y,sun.z)
    moon.visible=now.altitude>-1
    // How much the moon lights: its phase and its height, from none to one.
    const power=Math.min(1,now.lit**1.6*1.03)*T.MathUtils.smoothstep(now.altitude,-.5,14)
    dim.value=1-.3*power
    return {moon:now,power}
  }
  return {group,set}
}
