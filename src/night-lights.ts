import * as T from 'three/webgpu'
import {cameraPosition,float,instancedBufferAttribute,mix,uniform,uv,vec4,screenSize} from 'three/tsl'
import {approach} from './approach.ts'
import {beacons,shining,vesselLight} from './beacons.ts'
import {warningLight} from './rande-elevacion.ts'
import {streetLamps} from './rande-calzada-luces.ts'
import {roadY} from './rande-traffic.ts'
import {rande,halfSpan,type Obstacle} from './navigation.ts'
import {isleLamps} from './simon-site.ts'
import {fleet} from './fleet.ts'
import type {Photo} from './chart-view.ts'
import {away,sheets,tileAt} from './sheets.ts'
import {galicia} from './world.ts'
import {rad,type State} from './sim.ts'
import type {Skyline} from './coast-light.ts'

export type Lamp={x:number,y:number,z:number,size:number,r:number,g:number,b:number}
type Sounding=(x:number,z:number)=>number
const tones={white:[1,.93,.78],red:[1,.08,.05],green:[.06,1,.34]} as const
// Sodium, warm LED and the few cold fixtures of a harbour town.
const streets=[[1,.56,.2],[1,.69,.36],[1,.82,.58],[.82,.92,1]] as const

/** Built-up ground: pale, greyish cells of the aerial photograph. */
export function urban(r:number,g:number,b:number){
  const high=Math.max(r,g,b),low=Math.min(r,g,b)
  return high>104&&high-low<44&&g-r<9
}
export function townLamps(plates:readonly Photo[],skyline:Skyline[],height:Sounding){
  const lamps:Lamp[]=[]
  let seed=90417
  const random=()=>{
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return seed/4294967296
  }
  const add=(x:number,y:number,z:number,size:number)=>{
    const [r,g,b]=streets[Math.floor(random()**1.6*streets.length)],power=.55+random()*.6
    lamps.push({x,y,z,size,r:r*power,g:g*power,b:b*power})
  }
  const cell=64
  function streetsOf(bounds:Photo,empty:(x:number,z:number)=>boolean){
  const w=bounds.width/cell,h=bounds.depth/cell
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const ctx=canvas.getContext('2d',{willReadFrequently:true})!
  ctx.drawImage(bounds.image,0,0,w,h)
  const pixels=ctx.getImageData(0,0,w,h).data
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=bounds.x+(i+random())*cell,z=bounds.z+(j+random())*cell,k=4*(j*w+i)
    if(empty(x,z)||!urban(pixels[k],pixels[k+1],pixels[k+2]))continue
    const ground=height(x,z)
    if(ground<1.5||ground>190||random()>.62)continue
    add(x,ground+6.5,z,.8)
  }
  }
  // The islands and the wild capes have no street lighting.
  streetsOf(plates[0],(x,z)=>galicia&&(x< -12600||x< -10200&&z<1500))
  for(const [i,b] of skyline.entries()){
    if(i%3||b.top<5)continue
    const angle=random()*2*Math.PI,x=b.x+Math.cos(angle)*(b.radius+3),z=b.z+Math.sin(angle)*(b.radius+3)
    add(x,Math.min(b.top,Math.max(0,height(x,z))+5.5),z,.7)
  }
  if(!galicia)return lamps
  // Los báculos del tablero original llevan halo. Las luces de la ampliación
  // se dibujan en el pretil, donde el propio tablero puede ocultarlas.
  const c=Math.cos((90-rande.bearing)*rad),s=Math.sin((90-rande.bearing)*rad)
  const span=(u:number,v:number,y:number,size:number,r:number,g:number,b:number)=>{
    const q=approach(u,v)
    lamps.push({x:rande.x+q.x*c+q.z*s,y:y+q.rise,z:rande.z-q.x*s+q.z*c,size,r,g,b})
  }
  streetLamps((x,z,y)=>span(x,z,roadY+y,.38,.93,.86,.76))
  for(const u of [-halfSpan,halfSpan])for(const side of [-1,1])span(u,side*11.8,warningLight,1.5,1.5,.1,.06)
  for(const [x,z] of isleLamps)lamps.push({x,y:Math.max(height(x,z),2)+4.2,z,size:.7,r:1,g:.74,b:.42})
  // Ons, Sálvora and the dunes of Corrubedo and A Lanzada stay dark too.
  const wild=sheets.flatMap(s=>s.wild)
  for(const plate of plates.slice(1))streetsOf(plate,(x,z)=>wild.includes(tileAt(x,z))||height(x,z)<2.5)
  return lamps
}

/** Camera facing glows. They never shrink below two pixels: a lamp a mile
    away stays a steady point instead of flickering between texels. */
export function glows(count:number,moving:boolean){
  const place=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
  const paint=new T.InstancedBufferAttribute(new Float32Array(count*3),3)
  if(moving){place.setUsage(T.DynamicDrawUsage);paint.setUsage(T.DynamicDrawUsage)}
  const density=uniform(.00005),lens=uniform(1)
  const material=new T.SpriteNodeMaterial({transparent:true,depthWrite:false,fog:false,blending:T.AdditiveBlending})
  const lamp=instancedBufferAttribute(place,'vec4'),range=lamp.xyz.distance(cameraPosition)
  // Bring the glow a little forward, clear of the wall that holds the lamp.
  material.positionNode=mix(lamp.xyz,cameraPosition,float(4).div(range).min(.3))
  const pixel=range.mul(2).div(lens.mul(screenSize.y)),glow=lamp.w.mul(3.2)
  const least=pixel.mul(5)
  material.scaleNode=glow.max(least)
  const d=uv().sub(.5).length().mul(2)
  const shape=d.mul(d).mul(-26).exp().mul(3.4).add(d.mul(d).mul(-5).exp().mul(.3)).mul(d.oneMinus().max(0))
  const air=range.mul(density).pow(2).negate().exp().mul(float(1).div(range.div(5200).add(1)))
  material.colorNode=vec4(instancedBufferAttribute(paint,'vec3').mul(shape).mul(air),1)
  const sprite=new T.Sprite(material)
  sprite.count=count
  sprite.frustumCulled=false
  sprite.renderOrder=4
  function set(i:number,l:Lamp,power=1){
    place.setXYZW(i,l.x,l.y,l.z,l.size)
    paint.setXYZ(i,l.r*power,l.g*power,l.b*power)
  }
  return {sprite,set,density,lens,send(){place.needsUpdate=paint.needsUpdate=true}}
}

export function nightLights(scene:T.Scene,lamps:Lamp[],height:Sounding,moving:Obstacle[]){
  const group=new T.Group()
  group.name='Luces de la noche'
  // The towns of each sheet go together, and out of sight together.
  const towns=sheets.map(sheet=>{
    const own=lamps.filter(l=>sheets.find(s=>!away(l.x,l.z,s))===sheet),town=glows(own.length,false)
    own.forEach((l,i)=>town.set(i,l))
    town.send()
    return {...town,sheet}
  }).filter(t=>t.sprite.count)
  // La linterna de Cangas mide unos 35 cm. De cerca su halo queda en
  // 1,6 m. En los postes de Rande, 1,28 m. De lejos glows conserva el
  // mismo mínimo en pantalla aunque las ópticas sean pequeñas.
  // En la boca norte, los dos focos de la enfilación distan menos de 4 px
  // a 4° de campo en 540p. Un halo de 7,68 m los fundía al usar prismáticos.
  const lights=beacons.map(b=>({...b,y:Math.max(b.y,height(b.x,b.z)+3),
    size:b.code==='04760'||b.code==='04761' ? .68 : b.code==='04840' ? .5 : b.quick ? .4 : 2.4}))
  const vessels=Math.floor(moving.length/3)
  const signals=glows(lights.length+vessels+5,true)
  group.add(...towns.map(t=>t.sprite),signals.sprite)
  scene.add(group)
  const at=new T.Vector3()
  function show(i:number,x:number,y:number,z:number,tone:keyof typeof tones,power:number,size=1){
    const [r,g,b]=tones[tone]
    signals.set(i,{x,y,z,size,r,g,b},power)
  }
  function update(on:boolean,camera:T.PerspectiveCamera,s:State,boat:T.Object3D,time:number,level:number,fog:number,buoy?:T.Vector3){
    group.visible=on
    if(!on)return
    for(const t of towns)t.sprite.visible=away(camera.position.x,camera.position.z,t.sheet)<18000
    for(const g of [...towns,signals]){
      g.density.value=fog*.6
      g.lens.value=camera.projectionMatrix.elements[5]
    }
    let i=0
    for(const b of lights)show(i++,b.x,b.y,b.z,b.colour,shining(b.rhythm,time)*5,b.size)
    const facing=(x:number,z:number)=>Math.atan2(camera.position.x-x,z-camera.position.z)/rad
    for(let n=0;n<vessels;n++){
      const o=moving[n*3+1],bow=moving[n*3+2]
      const heading=Math.atan2(bow.x-o.x,o.z-bow.z)/rad
      show(i++,o.x,level+3.4,o.z,vesselLight(heading,facing(o.x,o.z)),Math.abs(o.x)<9e5?1.6:0)
    }
    // Side lights at the bow and a white one astern. Dinghies carry a torch.
    const small=s.boat==='cat16'||s.boat==='ilca',half=fleet[s.boat].length/2
    const afloat=boat.visible&&!s.capsize,seen=vesselLight(s.heading,facing(s.x,s.z))
    for(const [tone,x,y,z] of [['red',-.32,1.35,-half+.5],['green',.32,1.35,-half+.5],['white',0,1.25,half]] as const){
      const lit=afloat&&!s.anchor&&(small?tone==='white':tone===seen)
      at.set(x,small?.5:y,small?z-.35:z).applyQuaternion(boat.quaternion).add(boat.position)
      show(i++,at.x,at.y,at.z,tone,lit?.8:0,.09)
    }
    // At anchor, one white light seen from all around.
    at.set(0,3.2,-half+.9).applyQuaternion(boat.quaternion).add(boat.position)
    show(i++,at.x,at.y,at.z,'white',afloat&&s.anchor?1:0,.12)
    show(i++,buoy?.x??0,(buoy?.y??0)+2.35,buoy?.z??0,'white',buoy&&time%4<.7?2:0,.3)
    signals.send()
  }
  return {update,lamps}
}
