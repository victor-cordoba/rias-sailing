import {identification} from './hull-names.ts'
import {bareMetal,deckContact,polish,stainless,veneer} from './j80-finish.ts'
import type {sailLight} from './sail-light.ts'
import {wearTexture} from './weather-wear.ts'
import {gelcoat} from './gelcoat.ts'
import {netRange,sunNetTile} from './sun-net.ts'
import * as T from 'three/webgpu'
import {grainTexture} from './teak.ts'
import {gripTexture} from './deck-grip.ts'
import {Fn,attribute,cameraPosition,mix,float,fwidth,texture,output,positionLocal,positionWorld,positionViewDirection,
  reflectVector,transformNormalToView,smoothstep,normalView,normalLocal,uniform,vec2,vec3,vec4} from 'three/tsl'
import type {BoatId} from './fleet.ts'

// Project a deformed panel's actual head, tack and clew towards the deck.
// The inverse basis is computed once per sail, not for every fragment.
export function projectedShade(){
  const origin=uniform(new T.Vector3()),r=uniform(new T.Vector3())
  const s=uniform(new T.Vector3()),distance=uniform(new T.Vector3()),gain=uniform(0)
  const u=new T.Vector3(),v=new T.Vector3(),n=new T.Vector3()
  const plane=uniform(new T.Vector3()),across=uniform(new T.Vector3()),along=uniform(new T.Vector3())
  function update(panel:ReturnType<typeof sailLight>,sun:T.Vector3,direct:number){
    origin.value.copy(panel.origin)
    u.copy(panel.u)
    v.copy(panel.v)
    n.copy(panel.n)
    plane.value.copy(n).normalize()
    across.value.copy(panel.left).multiplyScalar(panel.inv)
    along.value.copy(panel.right).multiplyScalar(panel.inv)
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
  function mirror(){
    // The reflected eye ray must intersect the front half-line. Limit
    // the denominator even on pixels parallel to an edge-on sail.
    const q=positionWorld.sub(origin),ray=reflectVector
    const den=plane.dot(ray)
    const t=q.dot(plane).negate().mul(den.sign()).div(den.abs().max(.0001))
    const hit=q.add(ray.mul(t)),x=hit.dot(across),y=hit.dot(along)
    const edge=x.min(y).min(x.add(y).oneMinus())
    return smoothstep(-.025,.025,edge).mul(smoothstep(.03,.16,t))
      .mul(smoothstep(17,30,t).oneMinus()).mul(smoothstep(.0001,.008,den.abs()))
  }
  return {update,shade,mirror,clear(){gain.value=0;plane.value.setScalar(0)}}
}

// Feet of paired winches, mast and fittings. The darkening belongs to
// the fixed deck batch and never moves independently of the boat.
import {winchZ} from './sheet-route.ts'
const feet={
  j80:[[.779,.8,winchZ,.094],[0,1.036,-.65,.127]],
  oceanis:[[1.345,1.787,2.97,.112],[.596,1.695,1.59,.112],[0,1.084,2.14,.093],[0,1.084,2.68,.093]],
  cat16:[[1,.314,-.455,.078],[1,.36,1.62,.078],[0,.61,-.455,.086]],
  ilca:[[0,.207,.1,.053],[0,.24,-1.22,.071],[.089,.235,-.74,.044]]
}
function contact(id:BoatId){
  const p=vec3(positionLocal.x.abs(),positionLocal.y,positionLocal.z)
  const values=feet[id].map(([x,y,z,r])=>{
    const q=p.sub(vec3(x,y,z)).mul(vec3(1,2,1))
    return smoothstep(.76*r*r,(r+.065)**2,q.dot(q)).oneMinus()
  })
  return values.reduce((a,b)=>a.max(b))
}

// Moulded nonslip of the J/80: separate panels with rounded corners. Smooth
// gelcoat is left for water to run along the gunwale, the centreline and the
// joints. Distances in metres, in the frame of the boat.
const joints=[-3.42,-2.32,-1.18,.02,1.22,2.42,3.62]
function nonslip(){
  const half=attribute('deckHalf','float'),{x,z}=positionLocal
  const across=float(.034).sub(x.abs()).max(x.abs().sub(half).add(.088))
  const along=joints.map(j=>z.sub(j).abs()).reduce((a,b)=>a.min(b)).oneMinus().sub(1-.026)
    .max(z.abs().sub(3.62-.026))
  const r=.045,q=vec2(across,along).add(r).max(0)
  const outside=q.length().sub(r).add(across.max(along).add(r).min(0))
  const soft=fwidth(outside).max(.002)
  return smoothstep(soft.negate(),soft,outside).oneMinus()
    .mul(smoothstep(.9,.97,normalLocal.y)).mul(smoothstep(.2,.3,half))
}

export function rigLight(){
  const sky=uniform(new T.Vector3()),seen=new WeakSet<T.Group>()
  const main=projectedShade(),jib=projectedShade()
  // Without a shadow map the sails and the mast are projected instead.
  const analytic=uniform(1)
  // Local sky occlusion belongs to the materials aboard. It must leave
  // hills, clouds, instruments and the bridge itself at their own exposure.
  const openSky=uniform(1),sunThrough=uniform(1)
  const clock=uniform(0),datum=uniform(0),sunlight=uniform(1)
  // Share of the sun that the water returns, and the stretch of its pattern.
  const thrown=uniform(0),rake=uniform(1)
  const azimuth=uniform(new T.Vector3(1,0,0)),incident=uniform(new T.Vector3())
  function finish(mesh:T.Mesh,base:T.MeshStandardMaterial,id:BoatId,deck:boolean){
    const metal=base.metalness>=.24
    const hull=typeof document!=='undefined'&&mesh.userData.topsides===true
    // Only the exterior shell needs a second specular lobe. Small
    // fittings keep the standard shader and all existing draw batches.
    const Material=hull?T.MeshPhysicalNodeMaterial:T.MeshStandardNodeMaterial
    const surface=new Material({vertexColors:base.vertexColors,side:base.side,alphaTest:base.alphaTest,
      roughness:base.roughness,metalness:base.metalness,map:base.map,
      color:base.color,bumpMap:base.bumpMap,bumpScale:base.bumpScale,
      normalMap:base.normalMap,roughnessMap:base.roughnessMap})
    const j80=id==='j80'&&typeof document!=='undefined'
    const sole=j80&&!!base.roughnessMap&&!!base.normalMap
    if(typeof document!=='undefined'&&base.metalness>.4&&base.vertexColors&&!base.map)
      stainless(surface,base.name==='Inox J/80',id==='oceanis')
    else if(metal&&base.vertexColors&&!base.map){surface.vertexColors=false;surface.colorNode=vec4(bareMetal(),1)}
    const grip=mesh.geometry.hasAttribute('deckHalf')?nonslip():mesh.geometry.hasAttribute('deckGrip')?attribute('deckGrip','float'):undefined
    const wood=mesh.geometry.hasAttribute('plank')?attribute('plank','vec4'):undefined
    const acrylic=mesh.geometry.hasAttribute('acrylic')?attribute('acrylic','float'):undefined
    const ash=mesh.geometry.hasAttribute('laminate')?attribute('laminate','vec2'):undefined
    if(ash){
      // Alternating 9.5 mm veneers. Fade the pattern towards its average
      // when less than two fragments span a pair, including grazing views.
      const t=ash.x.div(.019)
      const contrast=smoothstep(.18,.5,fwidth(t)).oneMinus()
      const band=smoothstep(-.16,.16,t.mul(Math.PI*2).cos()).sub(.5).mul(contrast).add(.5)
      const layers=mix(vec3(.42,.32,.23),vec3(1.1,1.09,.94),band)
      const coord=vec2(positionLocal.x.add(ash.x.mul(.71)).mul(5.6),positionLocal.z.mul(-.61))
      const grain=texture(grainTexture(),coord)
      const pores=grain.r.sub(.49).mul(.79).sub(grain.b.mul(.056))
      surface.colorNode=vec4(mix(vec3(1),layers.mul(pores.add(1)),ash.y),1)
      surface.roughnessNode=mix(float(base.roughness),float(.245),ash.y)
      surface.metalnessNode=mix(float(base.metalness),float(0),ash.y)
    }
    if(deck){
      // Polyester is never optically flat: long waves in the mould bend the
      // horizon, dust dulls the gloss and rain draws runs down the topsides.
      const side=positionLocal.x.sign().mul(.37)
      const flank=normalLocal.y.abs().oneMinus()
      const flat=texture(wearTexture(),positionLocal.xz.mul(.71)).mul(flank.oneMinus())
      // Only the topsides, out in the rain and the spray, keep long runs. A
      // coaming or a pedestal is wiped by hand: broad, even and nearly clean.
      const tall=texture(wearTexture(),vec2(positionLocal.z.add(hull?0:positionLocal.x).mul(hull?.83:.37).add(side),positionLocal.y.mul(hull?.31:.43))).mul(flank)
      const wear=flat.add(tall)
      const paint=hull?identification(id):base.vertexColors?attribute('color','vec3'):vec3(base.color.r,base.color.g,base.color.b)
      const soil=wear.b.sub(.42).max(0).mul(.55).add(tall.g.mul(hull?.075:0)).add(wear.r.sub(.5).mul(.07))
      const scum=smoothstep(.02,.3,positionLocal.y).oneMinus().mul(flank).mul(wear.r.add(.4)).mul(.34)
      surface.vertexColors=false
      surface.colorNode=vec4(paint.mul(mix(vec3(1),vec3(.62,.55,.42),soil.add(scum).clamp(0,.6))),1)
      const gloss=float(id==='cat16'||id==='ilca'?.2:.15).add(wear.r.mul(.16)).add(soil.mul(.5))
      const baseGloss=gloss.max(float(base.roughness).sub(.27).max(0).add(.12))
      const p=positionLocal.mul(vec3(3.1,4.3,2.2))
      const fair=vec3(p.z.add(p.y).sin(),p.x.add(p.z.mul(1.7)).sin(),p.y.sub(p.z.mul(.6)).cos()).mul(.007)
      const finish=polish()
      const formed=normalLocal.add(fair)
      const detail=finish?formed.add(finish.slope):formed
      surface.normalNode=transformNormalToView(detail.normalize())
      surface.roughnessNode=finish?baseGloss.add(finish.haze.mul(.28)).clamp(.135,.87):baseGloss
      if(surface instanceof T.MeshPhysicalNodeMaterial){
        const buffed=grip?grip.oneMinus():float(1)
        const wet=smoothstep(.02,.29,positionWorld.y.sub(datum)).oneMinus()
        surface.clearcoatNode=buffed.mul(wet.mul(.38).add(.34))
        const clear=finish?finish.haze.mul(.21).add(.16):float(.16)
        surface.clearcoatRoughnessNode=mix(clear.clamp(.086,.31),float(.085),wet)
        surface.clearcoatNormalNode=surface.normalNode
      }
    }
    // Registered fibres, hand rub and gloss on all 57 boards. Offsets
    // depend on the board centre, never the observer or the wave phase.
    const boards=wood?texture(veneer??grainTexture(),positionLocal.xz.div(vec2(.61,2.56))
      .add(positionLocal.xz.sub(wood.xy).yx.mul(vec2(.713,2.972)))):undefined
    if(wood&&boards){
      const covered=smoothstep(0,.01,wood.z)
      const rough=veneer?boards.b.sub(.5).mul(.36).add(.58):float(.76)
      surface.roughnessNode=mix(surface.roughnessNode??float(base.roughness),rough,covered)
      if(veneer){
        const slope=boards.g.sub(.5).mul(.135).mul(covered)
        const sanded=transformNormalToView(normalLocal.add(vec3(slope,0,0)).normalize())
        surface.normalNode=mix(surface.normalNode??normalView,sanded,covered)
      }
    }
    // Nonslip is moulded in a second gelcoat, greyer than the borders.
    if(grip&&deck&&surface.colorNode)surface.colorNode=vec4((surface.colorNode as unknown as ReturnType<typeof vec4>).rgb.mul(mix(vec3(1),vec3(.60,.635,.65),grip)),1)
    if(grip)surface.roughnessNode=mix(surface.roughnessNode??float(base.roughness),float(.73),grip)
    if(acrylic){
      const rough=surface.roughnessNode??float(base.roughness)
      surface.roughnessNode=mix(rough,float(.133),acrylic)
    }
    if(base.name==='Trenza'&&base.map){
      // Tint the cover before introducing the pale pick. Multiplying the
      // pale yarn by the sheet colour would make it disappear on dark rope.
      surface.vertexColors=false
      const cover=texture(base.map)
      const tint=base.vertexColors?attribute('color','vec3'):vec3(base.color.r,base.color.g,base.color.b)
      const pick=cover.b.sub(cover.r).max(0).mul(1.24)
      surface.colorNode=vec4(cover.rgb.mul(tint).add(vec3(.96,.91,.77).mul(pick)),1)
    }
    const bed=id==='cat16'&&mesh.name==='Cat 16 · Trampolín'
    const stationary=deck||sole||bed?deckContact(id,sole):undefined
    surface.name=base.name
    surface.aoNode=openSky
    surface.outputNode=Fn(()=>{
      const occlusion=main.shade().max(jib.shade()).mul(.35).mul(analytic)
      const lit=output.rgb.mul(occlusion.oneMinus()).mul(sunThrough).toVar()
      if(stationary)lit.mulAssign(stationary)
      if(deck){
        if(!stationary)lit.mulAssign(contact(id).mul(.42).oneMinus())
        // Umbra and penumbra of the spar. Project the eye-independent
        // sun ray in the boat frame so heel does not detach the shadow.
        const mast=id==='cat16'?[-.455,8.72,.041]:id==='ilca'?[-1.22,6,.031]:id==='j80'?[-.65,10,.065]:[-1.1,13.9,.084]
        const ray=incident.xz,q=positionLocal.xz.sub(vec2(0,mast[0]))
        const t=q.dot(ray).negate().div(ray.dot(ray).max(.0001)).max(0)
        const range=positionLocal.y.add(incident.y.mul(t))
        const spread=t.mul(.006).add(.006)
        const edge=q.add(ray.mul(t)).length().sub(mast[2])
        const umbra=smoothstep(spread.negate(),spread,edge).oneMinus()
          .mul(smoothstep(0,.06,t)).mul(smoothstep(mast[1]-.12,mast[1],range).oneMinus())
        lit.mulAssign(umbra.mul(sunlight).mul(.43).mul(analytic).oneMinus())
      }
      if(grip){
        // 125 mm per tile, sixteen embossed diamonds along each axis.
        // Local X/Z prevents the mould from sliding when the hull rolls.
        const pad=texture(gripTexture(),positionLocal.xz.mul(8))
        const relief=pad.rg.sub(.5).dot(incident.xz).mul(.36)
        lit.mulAssign(relief.add(pad.b.sub(.6).mul(.15)).mul(grip).add(1))
      }
      if(hull){
        // The sun, returned by the sea from below. Two nets cross at the pace
        // of the ripples; the threads tighten with height and fade out.
        const alt=positionWorld.y.sub(datum),low=alt.max(0)
        const below=normalLocal.dot(vec3(incident.x,incident.y.negate(),incident.z))
        const along=positionLocal.z.add(positionLocal.x.mul(.31))
        const spot=vec2(along,alt.div(rake)).div(1.35)
        const net=(at:typeof spot)=>{
          const t=texture(sunNetTile(),at)
          return mix(t.r,t.g,smoothstep(.1,.8,low)).mul(netRange)
        }
        const a=net(spot.add(vec2(clock.mul(.083),clock.mul(-.052))))
        const b=net(spot.yx.mul(vec2(.83,.79)).add(vec2(clock.mul(-.047),clock.mul(.071))))
        const reach=smoothstep(-.05,.06,alt).mul(smoothstep(.75,2.1,alt).oneMinus()).mul(smoothstep(.02,.4,below))
        lit.mulAssign(vec3(1,.985,.93).mul(a.mul(b).sqrt()).mul(reach).mul(thrown).mul(sunlight).add(1))
      }
      if((grip||id==='cat16')&&deck){
        // The salt streaks stay on the mould. Only the short reflected
        // rays move with the water. Fade them out on the horizontal deck.
        const area=positionLocal.z.add(positionLocal.x.mul(.31)).mul(.38)
        const alt=positionWorld.y.sub(datum)
        const film=texture(gelcoat(),vec2(area,positionLocal.y.mul(1.35)))
        const wash=texture(gelcoat(),vec2(area.add(clock.mul(.061)),alt.mul(.76).add(clock.mul(.074))))
        const near=smoothstep(6,19,positionWorld.sub(cameraPosition).length()).oneMinus()
        const flank=smoothstep(.06,.42,incident.y.abs().add(.27)).mul(near)
          .mul(smoothstep(id==='cat16'?.18:id==='ilca'?.11:id==='j80'?.52:.87,id==='cat16'?.31:id==='ilca'?.18:id==='j80'?.65:1.04,positionLocal.y).oneMinus())
        const lip=smoothstep(.08,.34,alt.sub(film.g.mul(.12))).oneMinus()
        const glint=wash.r.mul(.42).add(film.b.mul(.05)).mul(sunlight)
        const bounce=vec3(.46,.89,1).mul(glint).sub(vec3(.13,.069,.045))
        lit.mulAssign(bounce.mul(lip).sub(film.b.mul(.053)).mul(flank).add(1))
      }
      if(wood&&boards){
        const grain=boards
        const strength=grain.r.sub(.49).mul(veneer?1.74:.96).add(grain.g.sub(.5).mul(incident.x).mul(.44))
        const rim=wood.zw.sub(wood.xy.abs())
        const edge=smoothstep(0,.0028,rim.x.min(rim.y)).oneMinus()
        // Flush 11 mm end plugs sit 38 mm in from the cut ends.
        const centre=vec2(wood.x,rim.y.sub(.038))
        const plug=smoothstep(.0035,.0063,centre.length()).oneMinus()
        const detail=strength.sub(edge.mul(.29)).sub(plug.mul(.24)).sub(grain.b.mul(.08))
        const near=smoothstep(2.6,6.4,positionWorld.sub(cameraPosition).length()).oneMinus()
        const board=smoothstep(0,.01,wood.z)
        lit.mulAssign(detail.mul(board).mul(near).add(1))
      }
      // Sky, clouds and horizon arrive through the environment. Only the
      // sails, absent from that map, are traced for polished surfaces.
      if(!metal&&!acrylic)return vec4(lit,output.a)
      const view=positionViewDirection.dot(normalView).abs().min(1)
      const edge=view.oneMinus().pow(5)
      const cloth=main.mirror().max(jib.mirror())
      const canvas=sky.mul(vec3(1.43,1.28,1.04)).mul(sunlight.mul(.56).add(.58))
      // Black anodising returns a small part of what bright steel does, so
      // the sail overhead must not paint a dark crown white.
      const tone=attribute('color','vec3')
      const sheen=base.vertexColors&&mesh.geometry.hasAttribute('color')
        ?smoothstep(.03,.10,tone.r.max(tone.g).max(tone.b)).mul(.92).add(.08):float(1)
      const weight=acrylic?acrylic.mul(edge.mul(.9).add(.05)):edge.mul(.3).add(.5).mul(sheen)
      return vec4(mix(lit,canvas,cloth.mul(weight)),output.a)
    })()
    mesh.material=surface
    base.dispose()
  }
  const inverse=new T.Quaternion()
  function attach(group:T.Group,colour:T.Color,id:BoatId,sun:T.Vector3,time=0,level=0,direct=1,mapped=false,ambient=1,beam=1){
    openSky.value=ambient
    sunThrough.value=mapped?1:1-(1-beam)*direct
    analytic.value=mapped?0:1
    clock.value=time
    datum.value=level
    sunlight.value=direct
    // Fresnel for a rough sea, gathered by the crests facing the hull.
    thrown.value=sun.y<=0?0:1.9*(.04+.32*(1-sun.y)**4)*T.MathUtils.smoothstep(sun.y,.002,.012)
    rake.value=T.MathUtils.clamp(sun.y/Math.hypot(sun.x,sun.z),.4,1.3)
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
      const teak=mesh.parent===group&&!mat.vertexColors&&mat.map&&(mat.normalMap||mat.bumpMap===mat.map)
      if(deck||teak||mesh.geometry.hasAttribute('laminate')||mat.name==='Trenza'||mat.vertexColors&&!mat.map&&(mat.metalness>=.24||mat.roughness<=.36))
        finish(mesh,mat,id,deck)
    })
  }
  return {attach,main,jib}
}
