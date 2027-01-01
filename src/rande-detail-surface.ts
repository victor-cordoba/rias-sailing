import * as T from 'three/webgpu'
import {attribute,cameraViewMatrix,materialColor,mix,normalView,normalWorld,positionView,positionWorld,
  normalGeometry,positionLocal,select,smoothstep,texture,varying,vec2,vec3,vec4} from 'three/tsl'
import {skyShare,sunShare,sunward} from './daylight.ts'
import {rande,halfSpan} from './navigation.ts'
import {shelterFit as fit} from './rande-luz-pilono.ts'
import {roadY} from './rande-traffic.ts'
import {highWater} from './rande-pleamar.ts'

// El bisel va en planta. Los extremos quedan horizontales aun en la
// rasante del acceso y apoyan sin luz sobre el encepado y el dintel.
export function pierSection(){
  const outline=new T.Shape()
  outline.moveTo(-.45,-.5)
  for(const [x,y] of [[.45,-.5],[.5,-.45],[.5,.45],[.45,.5],[-.45,.5],[-.5,.45],[-.5,-.45]]){
    outline.lineTo(x,y)
  }
  outline.closePath()
  return new T.ExtrudeGeometry(outline,{depth:1,bevelEnabled:false})
    .translate(0,0,-.5).rotateX(-Math.PI/2)
}

// Mosaico propio y periódico, de 64 KiB antes de mipmaps. Rojo para
// árido, verde para escorrentía y los otros dos para pendiente del relieve.
// Se genera en CPU al construir la escena y no necesita DOM ni descargas.
function grain(){
  const n=128,field=new Float32Array(n*n),bytes=new Uint8Array(n*n*4)
  let seed=7229
  for(let i=0;i<field.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    field[i]=seed/4294967296
  }
  const sample=(x:number,y:number,w:number,h:number)=>{
    const u=x*w/n,v=y*h/n,i=Math.floor(u),j=Math.floor(v)
    const point=(a:number,b:number)=>field[(a%w)+n*(b%h)]
    const low=T.MathUtils.lerp(point(i,j),point(i+1,j),u-i)
    const high=T.MathUtils.lerp(point(i,j+1),point(i+1,j+1),u-i)
    return T.MathUtils.lerp(low,high,v-j)
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x
    bytes[i*4]=255*(.42*field[i]+.34*sample(x,y,20,20)+.24*sample(x,y,7,7))
    bytes[i*4+1]=255*(.36*sample(x,y,100,5)+.36*sample(x,y,36,4)+.28*sample(x,y,9,2))
    bytes[i*4+2]=127+126*(field[i]-field[y*n+(x+1)%n])
    bytes[i*4+3]=127+126*(field[i]-field[(y+1)%n*n+x])
  }
  const tile=new T.DataTexture(bytes,n,n)
  tile.wrapS=tile.wrapT=T.RepeatWrapping
  tile.magFilter=T.LinearFilter
  tile.minFilter=T.LinearMipmapLinearFilter
  tile.generateMipmaps=true
  tile.needsUpdate=true
  return tile
}

// Luz indirecta bajo el tablero. Perfiles ajustados con rayos de
// hemisferio sobre las dos caras, el vano y el costado de Redondela.
// Tras instanciar, X sigue el tablero y Z cruza los dos fustes.
// El lote comparte el tinte con los duques de alba, pero solo las
// piezas etiquetadas al montar el pilono tienen cielo ocluido por él.
function pierAmbient(){
  const kind=attribute('pierShelter','float')
  const side=normalGeometry.z.mul(positionLocal.z.sign())
  const flank=mix(vec4(...fit.inward),vec4(...fit.outward),side.mul(.5).add(.5))
  const shaft=mix(vec4(...fit.front),flank,side.abs())
  const front=positionLocal.y.sub(roadY-8.5).mul(fit.beam[1]).add(fit.beam[0])
  // El signo negativo identifica la cara inferior. Pasar X y Z locales
  // al fragmento para que las esquinas se oscurezcan hacia cada fuste.
  const below=vec4(-1,positionLocal.x.abs().sub(halfSpan),positionLocal.z,0)
  const beam=select(normalGeometry.y.lessThan(-.5),below,vec4(front,0,0,0))
  const profile=varying(select(kind.greaterThan(1.5),beam,select(kind.greaterThan(.5),shaft,vec4(0))))
  const [base,cross,along,corner]=fit.underside
  const x2=profile.y.mul(profile.y),z2=profile.z.mul(profile.z)
  const soffit=z2.mul(cross).add(base).sub(x2.mul(z2.mul(corner).add(along)))
  // Contacto con la zapata, abrigo de la losa y sombra corta del dintel.
  const d=vec3(positionWorld.y).sub(vec3(...fit.levels)).mul(vec3(...fit.rates)).max(0)
  const loss=select(profile.x.lessThan(0),soffit,profile.x.add(profile.yzw.dot(d.mul(d))))
  return loss.oneMinus().max(fit.minimum)
}

function pierFinish(tile:T.DataTexture){
  const m=new T.MeshStandardNodeMaterial()
  const p=positionWorld,n=normalWorld
  const floor=n.y.abs().greaterThan(.8),east=n.x.abs().greaterThan(n.z.abs())
  const plane=select(floor,p.xz,vec2(select(east,p.z,p.x),p.y))
  const sand=texture(tile,plane.div(5.2)),wash=texture(tile,plane.div(23.7))
  // La marca de pleamar queda fija en la piedra, no sube con cada ola.
  const above=p.y.sub(highWater.level).add(wash.g.sub(.5).mul(1.52)).add(sand.r.sub(.5).mul(.58))
  const dry=smoothstep(highWater.low,highWater.high,above)
  const salt=smoothstep(.01,.44,above).mul(smoothstep(.48,1.15,above).oneMinus())
  const tone=mix(vec3(...highWater.algae),vec3(...highWater.dry),dry).add(salt.mul(.28))
  const variation=sand.r.mul(.39).add(wash.g.mul(.55)).add(sand.g.mul(.38)).add(.34)
  m.aoNode=pierAmbient()
  m.colorNode=materialColor.rgb.mul(tone).mul(variation)
  m.roughnessNode=dry.mul(.39).add(wash.r.mul(.13)).add(.39)
  // Orientación del grano solidaria al fuste en las vistas desde cubierta.
  const d=sand.ba.sub(.5).mul(.17)
  const slope=select(floor,vec3(d.x,0,d.y),select(east,vec3(0,d.y,d.x),vec3(d,0)))
  m.normalNode=normalView.add(cameraViewMatrix.mul(vec4(slope,0)).xyz).normalize()
  return m
}

// El cielo filtrado de la escena no alcanza los huecos bajo el tablero.
// La luz indirecta sobre la pintura cae con el cielo. El brillo directo
// en las almas se reduce cuando el rayo cruza una de las tres losas.
function steelFinish(tile:T.DataTexture){
  const m=new T.MeshStandardNodeMaterial({vertexColors:true,metalness:.12})
  const angle=rande.bearing*Math.PI/180,s=Math.sin(angle),c=Math.cos(angle)
  const p=positionWorld,n=normalWorld,x=p.x.sub(rande.x),z=p.z.sub(rande.z)
  const across=x.mul(c).add(z.mul(s)),along=x.mul(s).sub(z.mul(c))
  const toRoad=p.y.negate().add(roadY).max(0).div(sunward.y.max(.08))
  const aim=across.add(toRoad.mul(sunward.x.mul(c).add(sunward.z.mul(s)))).abs()
  const onDeck=smoothstep(11.52,11.95,aim).oneMinus()
    .add(smoothstep(14.26,14.65,aim).mul(smoothstep(21.31,21.77,aim).oneMinus()))
  const shield=onDeck.mul(smoothstep(340,350,along.abs()).oneMinus())
    .mul(smoothstep(.015,.25,n.dot(sunward))).mul(sunShare)
  const face=vec2(along,select(n.y.abs().greaterThan(.65),across,p.y))
  const paint=texture(tile,face.div(9.7))
  const near=smoothstep(75,240,positionView.length()).oneMinus()
  const joint=along.mul(.1).add(.5).fract().sub(.5).abs()
  const seam=smoothstep(.002,.011,joint).oneMinus().mul(near)
  const tone=paint.r.mul(.31).add(paint.g.mul(.27)).add(.71).mul(seam.mul(-.52).add(1))
  m.roughnessNode=paint.g.mul(.32).add(.49)
  m.colorNode=materialColor.rgb.mul(tone).mul(shield.mul(-.68).add(1))
  m.emissiveNode=attribute('color','vec3').mul(vec3(.074,.067,.051)).mul(tone)
    .mul(n.y.negate().max(0).mul(.68).add(.32)).mul(skyShare)
  return m
}

export function bridgeFinishes(){
  const tile=grain()
  return {concrete:pierFinish(tile),steel:steelFinish(tile),tile}
}
