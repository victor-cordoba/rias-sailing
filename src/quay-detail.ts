import * as T from 'three/webgpu'
import {dot,normalView,positionViewDirection,positionWorld,reflectVector,smoothstep,uniform} from 'three/tsl'

// Oblique glass catches more skylight than a straight-on view into the
// building. Divide the elevation in metres, so a single panel never grows
// to the width of the terminal when several bays share an instance.
export function windowLight(sky:T.Color){
  const pane=new T.MeshStandardNodeMaterial({roughness:.18,metalness:.18})
  const ray=reflectVector
  const view=dot(normalView,positionViewDirection).abs().min(1)
  const fresnel=view.oneMinus().pow(5).mul(.68).add(.082)
  const axis=positionWorld.x.mul(.692).add(positionWorld.z.mul(.507))
  const bay=axis.floor().mul(2.74).add(positionWorld.y.div(3.2).floor().mul(1.12))
  const fold=bay.sin().mul(.019)
  const ridge=ray.x.mul(7.1).add(ray.z.mul(4.7)).sin().mul(.036).add(.039)
  const horizon=smoothstep(-.022,.026,ray.y.sub(ridge).add(fold))
  const light=horizon.mul(.9).add(.21).mul(bay.cos().mul(.12).add(.96))
  pane.emissiveNode=uniform(sky).mul(fresnel).mul(light)
  return pane
}

// A single tile covers roughly 10 m of quay. Warm granite above, cooler
// mineral runs below. The moving tide mark is independent of the masonry.
export function quayStone(){
  const w=384,h=160
  const rgba=new Uint8Array(w*h*4)
  let seed=2829
  function noise(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  const runs=Array.from({length:w},()=>noise())
  const tone=Array.from({length:80},()=>noise())
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const v=y/h,row=Math.floor(y/16)
    const u=(x+24*(row%2)+6*Math.floor(row/2))%w
    const joint=Math.min(u%48,47-u%48,y%16,15-y%16)
    const stain=.5*runs[x]+.5*runs[Math.floor(x/9)]
    const grain=32*(noise()-.5)+21*(tone[row*8+Math.floor(u/48)]-.5)
    const light=99+v*58+grain-32*(1-v)*stain-(joint===0?40:joint===1?-8:0)
    const i=4*(x+w*y)
    rgba[i]=light+5*v
    rgba[i+1]=light+6*(1-v)
    rgba[i+2]=light-8
    rgba[i+3]=255
  }
  const map=new T.DataTexture(rgba,w,h)
  map.colorSpace=T.SRGBColorSpace
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.anisotropy=2
  map.needsUpdate=true
  return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.061,roughness:.94})
}

// One extruded mesh so that curves stay continuous through the binoculars.
// Outlines in metres, drawn directly in the plane of the seaward elevation.
export function stationSign(){
  const v=new T.Shape()
  v.moveTo(-5.8,1.36)
  for(const [x,y] of [[-5.38,1.36],[-4.47,-.86],[-3.56,1.36],[-3.14,1.36],
    [-4.28,-1.36],[-4.66,-1.36]])v.lineTo(x,y)
  v.closePath()
  const i=new T.Shape()
  i.moveTo(-1.93,-1.36)
  i.lineTo(-1.51,-1.36)
  i.lineTo(-1.51,1.36)
  i.lineTo(-1.93,1.36)
  i.closePath()
  const g=new T.Shape()
  g.absellipse(1.17,0,1.27,1.45,.77,2*Math.PI-.05,false,0)
  g.lineTo(1.35,-.07)
  g.lineTo(1.35,-.4)
  g.lineTo(1.98,-.4)
  g.absellipse(1.17,0,.87,1.08,-.38,.77,true,0)
  g.closePath()
  const o=new T.Shape(),hole=new T.Path()
  o.absellipse(4.65,0,1.27,1.45,0,2*Math.PI,false,0)
  hole.absellipse(4.65,0,.87,1.08,0,2*Math.PI,true,0)
  o.holes.push(hole)
  const geometry=new T.ExtrudeGeometry([v,i,g,o],{
    depth:.21,bevelThickness:.024,bevelSize:.018,bevelSegments:2,curveSegments:18
  })
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color:0x243336,roughness:.51,metalness:.23}))
  mesh.name='Estación Marítima · VIGO'
  return mesh
}

// Broken silhouette and small gaps between leaf clusters. Three crossed
// panels share a cutout, with separate branches below each crown.
export function streetFoliage(){
  const size=192,data=new Uint8Array(size*size*4)
  let seed=31509
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  for(let k=0;k<160;k++){
    const angle=2*Math.PI*random(),r=69*Math.sqrt(random())
    const x0=96+r*Math.cos(angle),y0=96+r*Math.sin(angle)*.92
    const spread=10+random()*13
    const green=54+y0*.33+random()*26
    for(let j=0;j<90;j++){
      const a=random()*Math.PI*2,d=spread*Math.sqrt(random())
      const x=Math.round(x0+Math.cos(a)*d),y=Math.round(y0+Math.sin(a)*d)
      const shade=green+(y-y0)*.85+random()*25
      for(let v=-1;v<=1;v++)for(let u=-2;u<=2;u++){
        if(Math.abs(u)+Math.abs(v)>2)continue
        const i=4*(x+u+(y+v)*size)
        data[i]=shade*.77
        data[i+1]=shade
        data[i+2]=shade*.51
        data[i+3]=255
      }
    }
  }
  const map=new T.DataTexture(data,size,size)
  map.colorSpace=T.SRGBColorSpace
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return new T.MeshStandardMaterial({map,roughness:.88,alphaTest:.35,side:T.DoubleSide})
}

// Both short faces and the slopes share a closed, instanced prism.
// Painted standing seams, sheet-to-sheet variation and darker runoff
// along the lower edge. Avoid sub-pixel wire geometry at deck height.
export function industrialRoof(){
  const gable=new T.Shape()
  gable.moveTo(-.5,0)
  gable.lineTo(.5,0)
  gable.lineTo(0,1)
  gable.closePath()
  const geometry=new T.ExtrudeGeometry(gable,{depth:1,bevelEnabled:false})
  geometry.translate(0,0,-.5).rotateY(Math.PI/2)
  const {position,normal,uv}=geometry.attributes
  for(let i=0;i<position.count;i++){
    const end=Math.abs(normal.getX(i))>.7
    uv.setXY(i,(end?position.getZ(i):position.getX(i))+.5,position.getY(i))
  }
  const w=512,h=128,data=new Uint8Array(w*h*4)
  for(let x=0;x<w;x++){
    const sheet=Math.floor(x/8)
    const panel=232+Math.round(9*Math.sin(sheet*2.1)+4*Math.cos(sheet*1.03))
    const fold=[-35,11,4,0,0,0,-3,-11][x%8]
    const stain=22+16*Math.sin(x*.074)+7*Math.sin(x*2.53)
    for(let y=0;y<h;y++){
      const value=panel+fold-Math.round(stain*Math.exp(-y/22))-(y%43===0?17:0)
      const i=4*(y*w+x)
      data[i]=value-3
      data[i+1]=value
      data[i+2]=value+2
      data[i+3]=255
    }
  }
  const map=new T.DataTexture(data,w,h)
  map.colorSpace=T.SRGBColorSpace
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.anisotropy=2
  map.needsUpdate=true
  return {geometry,material:new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.034,roughness:.64,metalness:.11})}
}
