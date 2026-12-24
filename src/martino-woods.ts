import {skyShare} from './daylight.ts'
import * as T from 'three/webgpu'
import {attribute,cameraPosition,cameraViewMatrix,floor,mix,mod,positionGeometry,step,texture,uv,varying,vec2,vec3,vec4} from 'three/tsl'
import {landImage} from './land-cover.ts'
import {along,region,smooth,type MartinoField} from './martino-field.ts'
import {noise} from './noise.ts'

// Cells of the atlas (scripts/costa/playa/vegetacion.py): 0-2 pines, 3 a
// eucalyptus, 4 a mixed grove, 5 a burnt pine, 6 gorse, 7 marram and reeds.
export type Plant={x:number,y:number,z:number,w:number,h:number,cell:number,tint:number}
export const house={x:-14385,z:4868,angle:.42}
export const ruins={x:-14404,z:4886}

export function martinoPlants(f:MartinoField){
  let seed=90217
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
  const list:Plant[]=[]
  const built=(x:number,z:number,r:number)=>Math.hypot(x-house.x,z-house.z)<r||Math.hypot(x-ruins.x,z-ruins.z)<r+3||Math.hypot(x+14473,z-4872)<r
  function plant(x:number,z:number,w:number,h:number,cell:number,tint:number,sink=.02){
    list.push({x,z,y:f.surface(x,z,f.ground(x,z))-h*sink,w,h,cell,tint})
  }
  for(let v=region.z0+20;v<region.south-20;v+=10.5)for(let u=region.x0+20;u<region.east-20;u+=10.5){
    const x=u+random()*10.5,z=v+random()*10.5,a=random(),b=random(),c=random()
    const inland=-f.offshore(x,z),t=along(x,z)
    if(inland<14||f.sand(x,z)>.05)continue
    const y=f.ground(x,z),bare=f.rock(x,z),patch=noise(x/47,z/43)*.65+noise(x/17,z/15)*.35
    // Dense wood on the southeast hill, open pines behind the strand and a
    // few survivors of the fire on the northwest spur, as photographed.
    const spur=1-smooth(t+30*(patch-.5),-190,-70),wood=smooth(t+250*(noise(x/120+3,z/110)-.36)+60*(patch-.5)+.55*(inland-60),120,185)*(1-spur)
    const tint=(.36+.42*c)*(.75+.5*patch)
    if(built(x,z,13))continue
    if(wood>.5){
      if(bare>.65||inland<24+14*patch)continue
      const front=inland<62
      if(front&&a<.55)plant(x,z,13+5*b,15+7*c,a<.4?Math.floor(a*7.4):3,tint)
      else if(!front)plant(x,z,16+9*b,14+9*c,a<.80?4:a<.92?Math.floor(b*3):3,tint*.95)
    }else{
      const density=(.60-.46*spur)*smooth(patch,.28,.60)*smooth(inland,24,66)
      if(a<density){
        const h=(9+7*c)*(1-.2*spur)
        plant(x,z,h*.86,h,b<(.10+.22*spur)?5:Math.floor(b*17)%3,tint)
      }
    }
  }
  // Low cover: gorse on the slopes, marram on the edge of the dune.
  for(let v=region.z0+90;v<5060;v+=5.6)for(let u=-14900;u<-14180;u+=5.6){
    const x=u+random()*5.6,z=v+random()*5.6,a=random(),b=random(),c=random()
    const inland=-f.offshore(x,z)
    if(inland<9||inland>150)continue
    const sand=f.sand(x,z),strand=f.strand(x,z),edge=inland-f.width(along(x,z))
    if(sand>.4)continue
    if(strand>.4&&edge<17){if(a<.72)plant(x,z,1.8+1.6*b,.7+.5*c,7,.66+.22*c,.06);continue}
    if(f.rock(x,z)>.55)continue
    const cover=noise(x/12,z/13)*.6+noise(x/33,z/35)*.4
    if(built(x,z,7)||a>smooth(cover,.36,.62)*.8)continue
    plant(x,z,3.4+4*b,1.5+2.2*c*b+.5,6,.62+.4*c,.10)
  }
  // Reed bed and tall gorse between the ruins and the sand.
  for(let i=0;i<46;i++){
    const u=random()*25-7,d=6+random()*8
    const x=ruins.x-.64*u-.77*d,z=ruins.z+.77*u-.64*d
    if(f.sand(x,z)<.2)plant(x,z,3.4+2*random(),i%3?2.2+random():1.5+random(),i%3?7:6,.52+.2*random(),.07)
  }
  return list
}

function material(){
  const map=landImage('martino-arboles'),relief=landImage('martino-arboles-relieve')
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=relief.anisotropy=4
  const root=attribute('stand','vec3')
  const index=varying(mod(root.z,8)).add(.5).floor(),flip=varying(step(7.5,root.z))
  const u=mix(uv().x,uv().x.oneMinus(),flip)
  const st=vec2(u,uv().y).mul(.985).add(.0075).add(vec2(mod(index,4),floor(index.div(4)).oneMinus())).div(vec2(4,2))
  const leaf=texture(map,st),bump=texture(relief,st).rgb.mul(2).sub(1)
  const m=new T.MeshStandardNodeMaterial({alphaTest:.36,roughness:1})
  m.colorNode=vec4(leaf.rgb.mul(1.55),leaf.a)
  const away=cameraPosition.xz.sub(root.xy).normalize(),across=positionGeometry.x
  m.positionNode=vec3(away.y.mul(across),positionGeometry.y,away.x.mul(across).negate())
  const facing=varying(vec3(away.x,0,away.y)),right=varying(vec3(away.y,0,away.x.negate()))
  const swell=uv().x.sub(.5).mul(.8).add(bump.x.mul(mix(1,-1,flip)))
  const bent=right.mul(swell).add(vec3(0,1,0).mul(bump.y.add(.45))).add(facing.mul(bump.z.mul(.7).max(.2)))
  m.normalNode=cameraViewMatrix.mul(vec4(bent.normalize(),0)).xyz.normalize()
  m.emissiveNode=leaf.rgb.mul(vec3(.05,.06,.03)).mul(skyShare)
  m.name='San Martiño · arbolado'
  return m
}

let shared:ReturnType<typeof material>|undefined
function stand(sites:Plant[]){
  const roots=new Float32Array(3*sites.length),o=new T.Object3D(),c=new T.Color()
  sites.forEach((p,i)=>roots.set([p.x,p.z,p.cell+(Math.abs(Math.round(p.x*3-p.z*5))%2)*8],3*i))
  const g=new T.PlaneGeometry(1,1).translate(0,.5,0)
  g.setAttribute('stand',new T.InstancedBufferAttribute(roots,3))
  const mesh=new T.InstancedMesh(g,shared??=material(),sites.length)
  sites.forEach((p,i)=>{
    o.position.set(p.x,p.y,p.z);o.scale.set(p.w,p.h,p.w);o.updateMatrix()
    mesh.setMatrixAt(i,o.matrix)
    mesh.setColorAt(i,c.setRGB(p.tint*.94,p.tint,p.tint*.96))
  })
  mesh.computeBoundingSphere()
  return mesh
}

/** The groves of the flight over the rest of the island, in the same pines
 *  and eucalyptus as the beach, so that the wood has no seam. */
export function isleWood(sites:readonly {x:number,z:number,y:number,h:number}[]){
  const mesh=stand(sites.map(p=>{
    const a=Math.abs(Math.sin(p.x*12.9898+p.z*78.233)*43758.5453)%1,b=a*7919%1,c=a*104729%1,low=p.h<6
    return low?{...p,y:p.y-.3,w:4+4*b,h:1.6+2.4*c,cell:6,tint:.62+.4*c}
      :{...p,y:p.y-.4,w:15+9*b,h:Math.max(11,p.h*1.15)+4*c,cell:a<.78?4:a<.92?Math.floor(b*3):3,tint:(.36+.42*c)*(.8+.3*noise(p.x/47,p.z/43))}
  }))
  mesh.name='San Martiño · resto del pinar'
  return mesh
}

export function martinoWoods(f:MartinoField){
  const group=new T.Group(),plants=martinoPlants(f)
  // Trees on one side, low cover on the other: the latter can leave earlier.
  for(const low of [false,true])for(const south of [false,true]){
    const sites=plants.filter(p=>(p.cell>5)===low&&(along(p.x,p.z)>90)===south)
    if(!sites.length)continue
    const mesh=stand(sites)
    mesh.name=low?'San Martiño · matorral y dunas':'San Martiño · pinar'
    mesh.userData.low=low
    group.add(mesh)
  }
  return group
}
