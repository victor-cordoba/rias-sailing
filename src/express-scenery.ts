import * as T from 'three/webgpu'
import {attribute,bumpMap,cameraPosition,float,materialColor,mix,normalWorldGeometry,positionWorld,smoothstep,texture as sample,uniform,vec2,vec3} from 'three/tsl'
import {stoneMap} from './granite.ts'
import {noise} from './noise.ts'
import {photoGround} from './express-rocks.ts'
import {landTile} from './land-cover.ts'

// Flicker of the two flares on the final beach, shared by sand and stone.
export const flareLight=uniform(1)
type N=ReturnType<typeof float>

// Break the smooth surface of a boulder or a hillside with the joints of the
// stone map at two scales, in metres and on the three axes of the world.
function weathered(map:T.Texture,span:number){
  const p=positionWorld.div(span),n=normalWorldGeometry.abs()
  const w=n.mul(n).mul(n),sum=w.x.add(w.y).add(w.z)
  return sample(map,p.zy).r.mul(w.x).add(sample(map,p.xz).r.mul(w.y)).add(sample(map,p.xy).r.mul(w.z)).div(sum) as unknown as N
}

// Use the same height in metres for the coves and both sides of Augacero.
// Mineral seams break up the damp line. The underlying grain belongs to
// free sailing, while each race owns its materials.
export function wetStone(){
  const grain=stoneMap()
  const rock=new T.MeshStandardNodeMaterial({vertexColors:true,map:grain})
  const broad=weathered(grain,5.3),relief=broad.sub(.6)
  const h=positionWorld.y.add(relief.mul(1.3))
  const dry=smoothstep(.12,1.27,h)
  const tide=smoothstep(.8,1.05,h).mul(smoothstep(1.05,1.37,h).oneMinus())
  // Dark joints, pale lichen on top and a black, polished foot.
  const seams=smoothstep(.36,.74,broad).mul(.85).add(.2)
  const lichen=smoothstep(.5,.95,normalWorldGeometry.y).mul(smoothstep(.62,.78,broad)).mul(dry)
  rock.colorNode=materialColor.rgb.mul(seams).mul(mix(vec3(.17,.23,.2),vec3(.62,.63,.62),dry).add(tide.mul(.08)).add(lichen.mul(.16)))
  rock.normalNode=bumpMap(broad.mul(.5),float(1))
  rock.roughnessNode=dry.mul(.55).add(.24)
  return rock
}

// Between the stones the surf leaves a broken pale lip on dark sand.
// Reuse the albedo sample for the wash so it follows the same fissures.
export function shoreFinish(sand?:T.DataTexture){
  const coast=sand?new T.MeshStandardNodeMaterial({vertexColors:true,map:sand}):
    new T.MeshLambertNodeMaterial({vertexColors:true})
  const h=positionWorld.y.add(materialColor.r.sub(.77).mul(.96))
  const foam=smoothstep(.019,.19,h.abs()).oneMinus()
  const dry=smoothstep(.17,.92,h)
  const ground=weathered(stoneMap(),sand?9.7:6.1),patches=sample(stoneMap(),positionWorld.xz.div(47)).r
  const scrub=smoothstep(.34,.8,ground).mul(.8).add(patches.mul(.55)).mul(smoothstep(.4,3,h))
    .add(smoothstep(.4,3,h).oneMinus())
  // Behind the sand the hill grows the same scrub and granite as the ria.
  const inland=smoothstep(2.6,5.2,h.add(patches.sub(.5).mul(1.6)))
  coast.colorNode=(sand?mix(materialColor.rgb,photoGround().mul(.8),inland):photoGround()).mul(mix(vec3(.3,.37,.37),vec3(.78,.8,.82),dry).add(foam.mul(1.1))).mul(sand?mix(scrub,float(1),inland):1)
  if(coast instanceof T.MeshStandardNodeMaterial){
    coast.roughnessNode=dry.mul(.5).add(.36)
    coast.emissiveNode=vec3(1.05,.6,.2).mul(attribute('headlights','float')).mul(materialColor.r)
      .add(vec3(1.55,.115,.05).mul(attribute('signal','float')).mul(flareLight).mul(materialColor.r))
  }else coast.normalNode=bumpMap(ground.mul(.7),float(1))
  return coast
}

// Lime and concrete after some winters: blotches a few metres across, rain
// that runs down from every ledge, and weed on the quay below the tide line.
export function limewash(lime:T.Texture){
  const m=new T.MeshStandardNodeMaterial({roughness:.93}),p=positionWorld,along=p.x.add(p.z)
  const blotch=sample(landTile('roca'),vec2(along,p.y.mul(.8)).div(13)).b
  const streak=sample(landTile('roca'),vec2(along.div(3.1),p.y.div(29))).b
  const chip=sample(landTile('roca'),vec2(along,p.y).div(2.7)).b
  const upright=smoothstep(.4,.7,normalWorldGeometry.y.abs()).oneMinus()
  const age=blotch.mul(.62).add(chip.mul(.3)).add(streak.sub(.5).mul(.62).mul(upright)).add(.42)
  const weed=smoothstep(.35,1.25,p.y.add(streak.sub(.5).mul(1.1))).oneMinus()
  const skin=sample(lime).rgb.mul(age).mul(mix(vec3(1),vec3(.19,.25,.17),weed))
  m.colorNode=skin
  m.normalNode=bumpMap(chip.mul(.05),float(1))
  // The street lamps stand every 32 m along both quays (express-ria.ts).
  const lamp=p.z.add(16).div(32).fract().sub(.5).abs().sub(.5).mul(32),low=smoothstep(1,6.5,p.y)
  const pool=lamp.mul(lamp).div(mix(float(9),float(26),low)).add(1).pow(-1.5).mul(smoothstep(5.5,10.5,p.y).oneMinus()).mul(smoothstep(.4,2,p.y))
  m.emissiveNode=skin.mul(pool).mul(vec3(.5,.25,.085)).mul(mix(float(1),float(.55),upright))
  return m
}

// Rows of curved tile that run down the slope, darker in the channels, with
// lichen in patches. The gables under them are plaster, not clay.
export function clayTile(){
  const m=new T.MeshStandardNodeMaterial({roughness:.88}),p=positionWorld,n=normalWorldGeometry
  const reach=cameraPosition.sub(p).length(),fine=smoothstep(45,150,reach).oneMinus()
  // The ridge runs with the street, near enough to the axis of the ria.
  const wave=p.z.mul(26).sin(),step=p.y.mul(9).add(p.z.mul(4.14).floor().mul(2.1)).fract()
  const moss=sample(landTile('monte'),p.xz.div(9)).b,tone=sample(landTile('roca'),vec2(p.z.mul(4.14).floor().div(7.3),p.y.mul(9).floor().div(11))).b
  const rows=mix(float(.8),wave.mul(.34).add(.66).mul(smoothstep(0,.2,step).mul(.4).add(.6)),fine)
  const clay=rows.mul(tone.mul(.9).add(.5)).mul(moss.mul(.7).add(.6))
  const slope=smoothstep(.08,.2,n.y)
  m.colorNode=mix(vec3(1.05,1.25,1.45).mul(moss.mul(.4).add(.7)),vec3(clay).mul(1.35),slope)
  m.normalNode=bumpMap(wave.mul(.035).mul(fine).mul(slope),float(1))
  return m
}

export function sandMap(){
  const n=128,pixels=new Uint8Array(n*n*4)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const grit=noise(i,j),drift=noise(i/41,j/16)
    const furrow=Math.sin(j*.97+drift*4+1.3*noise(i/20,j/8))
    const c=141+46*drift+52*grit+14*furrow-(grit<.026?88:0)
    const k=(j*n+i)*4
    pixels[k]=pixels[k+1]=pixels[k+2]=c
    pixels[k+3]=255
  }
  const map=texture(n,pixels)
  map.colorSpace=T.NoColorSpace
  map.wrapS=map.wrapT=T.MirroredRepeatWrapping
  return map
}

function texture(size:number,pixels:Uint8Array){
  const map=new T.DataTexture(pixels,size,size)
  map.colorSpace=T.SRGBColorSpace
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

export function lampFalloff(){
  const data=new Uint8Array(64*64*4).fill(255)
  for(let i=0;i<4096;i++){
    const x=i%64-31.5,y=Math.floor(i/64)-31.5
    const r=Math.hypot(x,y)/32
    data[4*i+3]=Math.round(186*Math.max(0,1-r)**3/(1+8*r*r))
  }
  return texture(64,data)
}

// One pair of maritime pines. Taper the boughs with height and leave
// slits of sky between sprays, even after the first mip reductions.
export function pineMap(){
  const size=256,rgba=new Uint8Array(size*size*4)
  let seed=8012
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  function dab(x:number,y:number,r:number,h:number,tone:number,bark=false){
    const x0=Math.max(0,Math.ceil(x-r)),x1=Math.min(size-1,Math.floor(x+r))
    for(let j=Math.max(0,Math.ceil(y-h));j<=Math.min(size-1,y+h);j++)for(let i=x0;i<=x1;i++){
      if(((i-x)/r)**2+((j-y)/h)**2>1)continue
      const k=4*(j*size+i)
      rgba[k]=tone*(bark?1:.7)
      rgba[k+1]=tone*(bark?.88:1)
      rgba[k+2]=tone*(bark?.78:.83)
      rgba[k+3]=255
    }
  }
  for(const [base,peak,lean] of [[78,177,-11],[147,236,23]]){
    for(let i=0;i<peak;i++)dab(base+lean*(i/peak)**2,i,3.6-i/peak*2.8,1.6,68+.27*i,true)
    for(let j=0;j<26;j++){
      const t=j/26,v=peak*(.27+.7*t),u=base+lean*(v/peak)**2
      const dx=(j%2?1:-1)*(peak*.29*(1-t**2)+3)*(.64+.36*rnd())
      const lift=5+10*rnd()
      for(let k=0;k<56;k++){
        const a=k/56
        dab(u+dx*a,v+lift*a**2,1.67-a*.64,1.3,71,true)
      }
      for(let k=0;k<9;k++){
        const a=.27+.73*rnd(),cx=u+dx*a,cy=v+lift*a**2+7*rnd()
        const tone=32+cy*.29+39*rnd(),radius=3+7*rnd()
        for(let m=0;m<34;m++){
          const off=(2*rnd()-1)*radius
          dab(cx+off,cy+4*rnd()-.055*off*off,1+3*rnd(),1+3*rnd(),tone+19*rnd())
        }
      }
    }
  }
  return texture(size,rgba)
}

// Limewash shaded by the eaves, and window panes with a central stile.
// Reuse the existing box UVs and batches, avoiding separate frame meshes.
export function buildingMap(window:boolean){
  const size=window?64:128,pixels=new Uint8Array(size*size*4)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const side=Math.min(x,size-1-x),top=size-1-y
    const light=window?
      (side<3||Math.min(y,top)<3||side===31||top===19?56:246-43*(x>31?1:0)-39*noise(x*.12,y*.02)):
      (211+26*noise(x*.08,y*.024)+18*noise(x,y))*Math.min(1,.49+.043*top,.75+.046*side,.65+.016*y)
    const k=(size*y+x)*4
    pixels[k]=pixels[k+1]=pixels[k+2]=light
    pixels[k+3]=255
  }
  return texture(size,pixels)
}
