import {gelcoat} from './gelcoat.ts'
import * as T from 'three/webgpu'
import {grainTexture} from './teak.ts'
import {gripTexture} from './deck-grip.ts'
import {Fn,attribute,cameraPosition,mix,float,texture,output,positionLocal,positionWorld,positionViewDirection,
  reflectVector,smoothstep,normalView,uniform,vec2,vec3,vec4} from 'three/tsl'
import type {BoatId} from './fleet.ts'

// Project a deformed panel's actual head, tack and clew towards the deck.
// The inverse basis is computed once per sail, not for every fragment.
export function projectedShade(){
  const origin=uniform(new T.Vector3()),r=uniform(new T.Vector3())
  const s=uniform(new T.Vector3()),distance=uniform(new T.Vector3()),gain=uniform(0)
  const u=new T.Vector3(),v=new T.Vector3(),n=new T.Vector3()
  function update(a:T.Vector3,b:T.Vector3,c:T.Vector3,sun:T.Vector3,direct:number){
    origin.value.copy(a)
    u.subVectors(b,a)
    v.subVectors(c,a)
    n.crossVectors(u,v)
    const den=n.dot(sun)
    if(Math.abs(den)<.0001||sun.y<=0){gain.value=0;return}
    gain.value=direct*T.MathUtils.smoothstep(Math.abs(den)/n.length(),.05,.14)
    r.value.crossVectors(v,sun).multiplyScalar(1/den)
    s.value.crossVectors(sun,u).multiplyScalar(1/den)
    distance.value.copy(n).multiplyScalar(-1/den)
  }
  function shade(){
    const q=positionWorld.sub(origin)
    const x=q.dot(r),y=q.dot(s)
    const edge=x.min(y).min(x.add(y).oneMinus())
    return smoothstep(-.014,.014,edge).mul(smoothstep(.01,.10,q.dot(distance))).mul(gain)
  }
  return {update,shade,clear(){gain.value=0}}
}

// Feet of paired winches, mast and fittings. The darkening belongs to
// the fixed deck batch and never moves independently of the boat.
const feet={
  j80:[[.779,.8,.26,.094],[0,1.036,-.65,.127],[0,.66,2.93,.109]],
  oceanis:[[1.345,1.787,2.97,.112],[.596,1.695,.87,.112],[0,1.084,1.76,.093],[0,1.084,2.51,.093]],
  ilca:[[0,.055,.29,.053],[0,.24,-1.22,.071],[.225,.2,1.74,.072]]
}
function contact(id:BoatId){
  const p=vec3(positionLocal.x.abs(),positionLocal.y,positionLocal.z)
  const values=feet[id].map(([x,y,z,r])=>{
    const q=p.sub(vec3(x,y,z)).mul(vec3(1,2,1))
    return smoothstep(.76*r*r,(r+.065)**2,q.dot(q)).oneMinus()
  })
  return values.reduce((a,b)=>a.max(b))
}

export function rigLight(){
  const sky=uniform(new T.Vector3()),seen=new WeakSet<T.Group>()
  const main=projectedShade(),jib=projectedShade()
  const clock=uniform(0),datum=uniform(0),sunlight=uniform(1)
  const azimuth=uniform(new T.Vector3(1,0,0)),incident=uniform(new T.Vector3())
  function finish(mesh:T.Mesh,base:T.MeshStandardMaterial,id:BoatId,deck:boolean){
    const metal=base.metalness>=.24
    const surface=new T.MeshStandardNodeMaterial({vertexColors:base.vertexColors,side:base.side,
      roughness:base.roughness,metalness:base.metalness,map:base.map,
      color:base.color,bumpMap:base.bumpMap,bumpScale:base.bumpScale})
    const grip=mesh.geometry.hasAttribute('deckGrip')?attribute('deckGrip','float'):undefined
    const wood=mesh.geometry.hasAttribute('plank')?attribute('plank','vec4'):undefined
    if(wood)surface.roughnessNode=mix(float(base.roughness),float(.76),smoothstep(0,.01,wood.z))
    if(grip)surface.roughnessNode=mix(float(base.roughness),float(.73),grip)
    surface.name=base.name
    surface.outputNode=Fn(()=>{
      const occlusion=main.shade().max(jib.shade()).mul(.35)
      const lit=output.rgb.mul(occlusion.oneMinus()).toVar()
      if(deck){
        lit.mulAssign(contact(id).mul(.42).oneMinus())
        // Umbra and penumbra of the spar. Project the eye-independent
        // sun ray in the boat frame so heel does not detach the shadow.
        const mast=id==='ilca'?[-1.22,6,.031]:id==='j80'?[-.65,10,.065]:[-1.1,13.9,.084]
        const ray=incident.xz,q=positionLocal.xz.sub(vec2(0,mast[0]))
        const t=q.dot(ray).negate().div(ray.dot(ray).max(.0001)).max(0)
        const range=positionLocal.y.add(incident.y.mul(t))
        const spread=t.mul(.006).add(.006)
        const edge=q.add(ray.mul(t)).length().sub(mast[2])
        const umbra=smoothstep(spread.negate(),spread,edge).oneMinus()
          .mul(smoothstep(0,.06,t)).mul(smoothstep(mast[1]-.12,mast[1],range).oneMinus())
        lit.mulAssign(umbra.mul(sunlight).mul(.43).oneMinus())
      }
      if(grip){
        // 125 mm per tile, sixteen embossed diamonds along each axis.
        // Local X/Z prevents the mould from sliding when the hull rolls.
        const pad=texture(gripTexture(),positionLocal.xz.mul(8))
        const relief=pad.rg.sub(.5).dot(incident.xz).mul(.36)
        lit.mulAssign(relief.add(pad.b.sub(.6).mul(.15)).mul(grip).add(1))
      }
      if(grip&&deck){
        // The salt streaks stay on the mould. Only the short reflected
        // rays move with the water. Fade them out on the horizontal deck.
        const area=positionLocal.z.add(positionLocal.x.mul(.31)).mul(.38)
        const alt=positionWorld.y.sub(datum)
        const film=texture(gelcoat(),vec2(area,positionLocal.y.mul(1.35)))
        const wash=texture(gelcoat(),vec2(area.add(clock.mul(.061)),alt.mul(.76).add(clock.mul(.074))))
        const near=smoothstep(6,19,positionWorld.sub(cameraPosition).length()).oneMinus()
        const flank=smoothstep(.06,.42,incident.y.abs().add(.27)).mul(near)
          .mul(smoothstep(id==='ilca'?.11:id==='j80'?.52:.87,id==='ilca'?.18:id==='j80'?.65:1.04,positionLocal.y).oneMinus())
        const lip=smoothstep(.08,.34,alt.sub(film.g.mul(.12))).oneMinus()
        const glint=wash.r.mul(.42).add(film.b.mul(.05)).mul(sunlight)
        const bounce=vec3(.46,.89,1).mul(glint).sub(vec3(.13,.069,.045))
        lit.mulAssign(bounce.mul(lip).sub(film.b.mul(.053)).mul(flank).add(1))
      }
      if(wood){
        const anchor=positionLocal.xz.sub(wood.xy)
        const uv=positionLocal.xz.div(vec2(.384,2.56)).add(anchor.yx.mul(vec2(.713,2.972)))
        const grain=texture(grainTexture(),uv)
        const strength=grain.r.sub(.49).mul(.96).add(grain.g.sub(.5).mul(incident.x).mul(.44))
        const rim=wood.zw.sub(wood.xy.abs())
        const edge=smoothstep(0,.0028,rim.x.min(rim.y)).oneMinus()
        // Flush 11 mm end plugs sit 38 mm in from the cut ends.
        const centre=vec2(wood.x,rim.y.sub(.038))
        const plug=smoothstep(.0035,.0063,centre.length()).oneMinus()
        const detail=strength.sub(edge.mul(.29)).sub(plug.mul(.24)).sub(grain.b.mul(.08))
        const near=smoothstep(.95,3.8,positionWorld.sub(cameraPosition).length()).oneMinus()
        const board=smoothstep(0,.01,wood.z)
        lit.mulAssign(detail.mul(board).mul(near).add(1))
      }
      if(!metal&&base.roughness>.42)return vec4(lit,output.a)
      const view=positionViewDirection.dot(normalView).abs().min(1)
      const edge=view.oneMinus().pow(4)
      const h=reflectVector.y
      const horizon=smoothstep(-.058,.058,h)
      const high=smoothstep(.09,.92,h)
      const upper=sky.mul(mix(vec3(1.47,1.34,1.16),vec3(.46,.65,.85),high))
      const lower=mix(vec3(.242,.24,.208),vec3(.017,.068,.082),smoothstep(-.67,-.15,h))
      let reflected=mix(lower,upper,horizon)
      if(metal){
        // On a vertical drum height alone is constant around the axis.
        // Broad dark sectors and a narrow skylight move with the eye.
        const a=reflectVector.dot(azimuth).abs()
        const b=reflectVector.x.mul(azimuth.z).sub(reflectVector.z.mul(azimuth.x)).abs()
        const band=smoothstep(.018,.165,a).oneMinus()
        const shade=smoothstep(.04,.38,b).mul(.64).add(.36)
        const turned=reflected.mul(shade).add(sky.mul(band).mul(.82))
        reflected=mix(reflected,turned,smoothstep(.72,.98,h.abs()).oneMinus())
      }
      // Keep rubber dark without switching off the sky in shaded steel.
      const sheen=metal?edge.mul(.31).add(.46):edge.mul(.29).add(.034)
      const strength=metal?smoothstep(.04,.42,attribute('color','vec3').dot(vec3(.2126,.7152,.0722))).mul(.92).add(.08):
        lit.mul(2.4).add(.08).min(vec3(1,1,1))
      const clear=grip?grip.mul(.82).oneMinus():1
      const rgb=lit.add(reflected.mul(sheen).mul(strength).mul(clear))
      const peak=rgb.r.max(rgb.g).max(rgb.b).max(.0001)
      const over=peak.sub(.72).max(0)
      const capped=peak.min(.72).add(over.mul(.28).div(over.add(.28)))
      return vec4(rgb.mul(capped.div(peak)),output.a)
    })()
    mesh.material=surface
    base.dispose()
  }
  const inverse=new T.Quaternion()
  function attach(group:T.Group,colour:T.Color,id:BoatId,sun:T.Vector3,time=0,level=0,direct=1){
    clock.value=time
    datum.value=level
    sunlight.value=direct
    azimuth.value.set(sun.x,0,sun.z).normalize()
    inverse.copy(group.parent?.quaternion??group.quaternion).invert()
    incident.value.copy(sun).applyQuaternion(inverse)
    sky.value.set(colour.r,colour.g,colour.b)
    main.clear();jib.clear()
    if(seen.has(group))return
    seen.add(group)
    group.traverse((mesh:T.Object3D)=>{
      if(!(mesh instanceof T.Mesh)||!(mesh.material instanceof T.MeshStandardMaterial))return
      const mat=mesh.material
      const deck=mesh.parent===group&&mat.vertexColors&&!mat.map&&mat.metalness<.24
      const teak=mesh.parent===group&&!mat.vertexColors&&mat.map&&mat.bumpMap===mat.map
      if(deck||teak||mat.name==='Trenza'||mat.vertexColors&&!mat.map&&(mat.metalness>=.24||mat.roughness<=.36))
        finish(mesh,mat,id,deck)
    })
  }
  return {attach,main,jib}
}
