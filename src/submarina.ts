import * as T from 'three/webgpu'
import {cameraPosition,mix,modelPosition,output,positionLocal,positionWorld,smoothstep,texture,uniform,vec2,vec3,vec4} from 'three/tsl'
import type {Flow} from './shader-node.ts'
import type {seaSurface} from './sea-surface.ts'
import {bubbles} from './bubbles.ts'
import {photoTile} from './martino-land.ts'
import {groundAt,submergedChart} from './seabed.ts'
import {skyShare,sunShare} from './daylight.ts'
import {galicia} from './world.ts'
import {criticalCos,immersion,seabedLimit,veil,waterColumn,waterIndex} from './submarina-luz.ts'

type Sea=T.Mesh<T.BufferGeometry,T.MeshPhysicalNodeMaterial>
type Surface=ReturnType<typeof seaSurface>
type Context={camera:T.PerspectiveCamera,level:number,height:number,time:number}

// Built on the first dive. This adds no surface pass, framebuffer, network
// request or new simulation clock. Other cameras keep the normal atmosphere.
export function belowWater(scene:T.Scene,sea:Sea,surface:Surface,light:T.Vector3){
  const extinction=uniform(new T.Vector3()),water=uniform(new T.Color())
  const tide=uniform(0),clock=uniform(0),sun=uniform(light),amount=uniform(1)
  const span=positionWorld.sub(cameraPosition),range=span.length().max(.001).toVar()
  const ray=span.div(range).toVar()
  const depth=tide.sub(positionWorld.y).max(0)
  // Water is brighter towards the surface. The downwelling light loses
  // red on the way to the object and once again on the path to the eye.
  const forward=ray.dot(sun).max(0).pow(6)
  const scattering=water.mul(ray.y.mul(.69).add(1).add(forward.mul(sunShare).mul(.96)))
  const pass=extinction.mul(range.negate()).exp()
  function travel(lightAtObject:Flow){
    return mix(scattering,lightAtObject,pass)
  }
  // Focused sunlight drifts over the hull, rudders and stones in world
  // coordinates. Each point samples the surface along the refracted sun.
  const through=sun.xz.div(waterIndex)
  const projected=positionWorld.xz.add(through.mul(depth.div(through.dot(through).oneMinus().sqrt())))
  const drift=vec2(clock.mul(.021),clock.mul(.013))
  const pool=texture(bubbles(),projected.div(5.3).add(drift)).r
  const net=texture(bubbles(),projected.div(4.1).sub(drift.yx).add(.37)).r
  const gather=pool.min(net).mul(smoothstep(.1,.7,depth)).mul(smoothstep(3,9,depth).oneMinus()).mul(sunShare)
  const down=extinction.mul(depth.negate()).exp().mul(gather.mul(1.4).add(.78))
  const colour=travel(output.rgb.mul(down))
  const volume=vec4(mix(output.rgb,colour,amount),output.a)

  const underside=surface.material('balanced',normal=>{
    // Snell's window. Each individual facet can refract the sky or
    // totally reflect the water below. Preserve ripples at the edge.
    const n=normal.toVar(),ci=n.dot(ray).clamp(0,1).toVar()
    const ct=ci.mul(ci).oneMinus().mul(waterIndex**2).oneMinus().max(0).sqrt().toVar()
    const air=ray.mul(waterIndex).add(n.mul(ct.sub(ci.mul(waterIndex))))
    const mirror=ray.sub(n.mul(ci.mul(2)))
    const fresnel=(a:Flow,b:Flow)=>a.sub(b).div(a.add(b).max(.001)).pow(2)
    const loss=fresnel(ci.mul(waterIndex),ct).add(fresnel(ci,ct.mul(waterIndex))).mul(.5)
    const open=smoothstep(criticalCos-.012,criticalCos+.012,ci).mul(loss.oneMinus())
    const align=air.dot(sun).clamp(0,1).toVar()
    const disc=align.pow(500).mul(3.6).add(align.pow(28).mul(.33)).mul(sunShare)
    const sky=mix(vec3(.76,.87,.91),vec3(.23,.51,.75),air.y.clamp(0,1)).mul(skyShare)
    const window=sky.add(vec3(1,.94,.76).mul(disc))
    const inside=water.mul(mirror.y.mul(.63).add(1.04))
    return travel(mix(inside,window,open))
  })

  // A local bottom, sampled in metres from the same chart as the anchor.
  // The lattice snaps by a whole cell. Triangle edges stay in the same
  // place when the camera moves. The terminal shell closes distant rays.
  const floorMat=new T.MeshBasicNodeMaterial()
  const floorGeometry=new T.PlaneGeometry(192,192,128,128).rotateX(-Math.PI/2)
  const point=positionLocal.xz.add(modelPosition.xz)
  const ground=submergedChart(point)
  const relief=ground.stones.g.pow(2).mul(ground.sand.oneMinus()).mul(.39)
  floorMat.positionNode=vec3(positionLocal.x,ground.depth.negate().add(relief),positionLocal.z)
  const bottom=submergedChart(positionWorld.xz)
  // Orient the ripples of real sand across the swell. A second rotated
  // sample and flow around stones break up the repeated small features.
  const x=positionWorld.x,z=positionWorld.z
  const swath=vec2(x.mul(.84).add(z.mul(.54)),z.mul(.84).sub(x.mul(.54)))
  const drifted=swath.add(bottom.stones.gb.mul(.21)).add(texture(bubbles(),swath.div(17.4)).rg.mul(.27))
  const beach=photoTile('arena')
  const grain=texture(beach,drifted.div(3.8)).rgb.div(vec3(.595,.454,.32))
  const driftSand=texture(beach,vec2(z.mul(.93).sub(x.mul(.37)),x.mul(.93).add(z.mul(.37))).div(10.7)).g
  const ridges=grain.sub(1).mul(.88).add(1).mul(driftSand.mul(1.4).add(.364)).max(.18)
  const stone=mix(vec3(.105,.088,.064),vec3(.054,.081,.037),bottom.stones.b).mul(bottom.stones.r.pow(2).mul(2.8).add(.14))
  const pale=vec3(.385,.318,.228).mul(ridges)
  const sand=smoothstep(.17,.78,bottom.sand.sub(bottom.stones.g.mul(.24)))
  const occlusion=surface.shade.fromBelow(projected,depth)
  floorMat.colorNode=mix(stone,pale,sand).mul(skyShare).mul(occlusion.oneMinus())
  const floor=new T.Mesh(floorGeometry,floorMat)
  floor.name='Inmersión · fondo de la carta'
  const horizonMat=new T.MeshBasicNodeMaterial({side:T.BackSide,fog:false})
  horizonMat.colorNode=scattering
  const reach=86
  const shell=new T.Mesh(new T.SphereGeometry(reach,32,16),horizonMat)
  shell.name='Inmersión · luz dispersada'
  const group=new T.Group()
  group.name='Inmersión'
  group.add(shell,floor)
  group.visible=false
  scene.add(group)

  return function enter({camera,level,height,time}:Context){
    const eye=camera.position,originalY=eye.y
    const chart=groundAt(eye.x,eye.z,level)
    eye.y=seabedLimit(eye.y,level,chart.depth)
    const wet=immersion(eye.y,height)
    if(!wet){
      eye.y=originalY
      return
    }
    const column=waterColumn(eye.x,galicia),mist=column.turbid
    extinction.value.set(column.red,column.green,column.blue)
    const gain=veil(level-eye.y,column.green*.8)*skyShare.value
    water.value.setRGB(.006-.002*mist,.126-.037*mist,galicia?.154-.084*mist:.207).multiplyScalar(gain)
    amount.value=wet
    tide.value=level
    clock.value=time
    const {far,near}=camera,previous=scene.fogNode,top=sea.material
    camera.far=reach+2
    camera.near=.025
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    shell.position.copy(eye)
    floor.position.set(Math.round(eye.x/1.5)*1.5,0,Math.round(eye.z/1.5)*1.5)
    group.visible=true
    scene.fogNode=volume
    if(height>eye.y)sea.material=underside
    return ()=>{
      group.visible=false
      scene.fogNode=previous
      sea.material=top
      eye.y=originalY
      camera.far=far
      camera.near=near
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
    }
  }
}
