import * as T from 'three/webgpu'
import {attribute,materialColor,mix,positionLocal,smoothstep,texture,vec2,vec3} from 'three/tsl'
import {landingY,lanternAccess,lightCangas} from './cangas-baliza-site.ts'
import {landTile} from './land-cover.ts'

type Coat=readonly [colour:number,roughness:number,metal:number]
const red:Coat=[0xc82425,.48,.02],white:Coat=[0xebeae4,.68,0]
const steel:Coat=[0x858886,.44,.69],black:Coat=[0x2a2928,.46,.42]
const glass:Coat=[0xe62322,.13,0],rim:Coat=[0x861317,.34,.12]

// Perfil en metros a partir del paseo. En las fotos del puerto se ven
// el pie blanco, la plataforma cónica y la cesta abierta por la cadena.
function tower(close:boolean){
  const points:number[]=[],normals:number[]=[],colours:number[]=[],skin:number[]=[],faces:number[]=[]
  const up=new T.Vector3(0,1,0)
  const {half,outer,across}=lanternAccess
  const h=lightCangas.y-landingY
  function add(g:T.BufferGeometry,[tone,roughness,metal]:Coat){
    const offset=points.length/3,c=new T.Color(tone)
    const p=g.getAttribute('position'),n=g.getAttribute('normal'),index=g.getIndex()!
    for(let i=0;i<p.count;i++){
      points.push(p.getX(i),p.getY(i),p.getZ(i))
      normals.push(n.getX(i),n.getY(i),n.getZ(i))
      colours.push(Math.round(c.r*255),Math.round(c.g*255),Math.round(c.b*255),255)
      skin.push(Math.round(roughness*65535),Math.round(metal*65535))
    }
    for(let i=0;i<index.count;i++)faces.push(index.getX(i)+offset)
  }
  function shell(coat:Coat,rings:number[][]){
    add(new T.LatheGeometry(rings.map(([r,y])=>new T.Vector2(r,y)),close?24:9),coat)
  }
  function bar(start:T.Vector3,end:T.Vector3,r:number,coat:Coat){
    const axis=end.clone().sub(start)
    const rod=new T.CylinderGeometry(r,r,axis.length(),5,1,true)
    rod.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,axis.normalize()))
    const mid=start.clone().lerp(end,.5)
    add(rod.translate(mid.x,mid.y,mid.z),coat)
  }
  shell(white,[[.39,0],[.39,2.31]])
  shell(red,[[.39,2.31],[.39,4.49],[.64,4.63],[.64,4.74],[0,4.74]])
  shell(steel,[[.09,4.74],[.09,h-.26]])
  shell(glass,close?
    [[.2,h-.26],[.17,h+.02],[.176,h+.05],[.16,h+.08],[.146,h+.27],[0,h+.30]]:
    [[.19,h-.26],[.15,h+.28],[0,h+.28]])
  if(close){
    shell(rim,[[.4,4.45],[.4,4.50],[.39,4.5]])
    shell(black,[[.12,h-.43],[.12,h-.405],[.096,h-.395],[.096,h-.31],[.22,h-.29],[.22,h-.26],[.2,h-.26]])
    shell(rim,[[.015,h+.29],[.009,h+.37],[0,h+.37]])
    // Registro de la lámpara y armario de servicio al pie del fuste.
    add(new T.BoxGeometry(.33,.4,.37).translate(-.30,4.94,0),red)
    add(new T.BoxGeometry(.03,.32,.31).translate(-.48,4.94,0),rim)
    add(new T.BoxGeometry(.46,1.50,.91).translate(-.47,.75,-.67),white)
    add(new T.BoxGeometry(.55,.078,1.08).rotateX(-.09).translate(-.47,1.52,-.67),white)
    const ring=(i:number,r:number,y:number)=>{
      const a=i*Math.PI/12
      return new T.Vector3(-r*Math.cos(a),y,r*Math.sin(a))
    }
    for(let i=2;i<=22;i++){
      if(i<22)bar(ring(i,.78,5.54),ring(i+1,.78,5.54),.019,red)
      if(i%4===2)bar(ring(i,.626,4.71),ring(i,.78,5.54),.017,red)
    }
    bar(ring(2,.78,5.54),ring(2,.64,4.75),.009,steel)
    // El hueco en la barandilla del paseo da acceso al pie. El rellano
    // queda dentro de la franja de protección original de la escollera.
    const a=2.82-across,b=outer-.11
    for(const x of [-half,half]){
      for(const z of [a,(a+b)/2,b])bar(new T.Vector3(x,0,z),new T.Vector3(x,1.05,z),.04,white)
      for(const y of [.25,.57,1.05])bar(new T.Vector3(x,y,a),new T.Vector3(x,y,b),.037,white)
    }
    for(const y of [.25,.57,1.05])bar(new T.Vector3(-half,y,b),new T.Vector3(half,y,b),.037,white)
    bar(new T.Vector3(0,0,b),new T.Vector3(0,1.05,b),.04,white)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  // RGBA8 y RG16 ocupan cuatro bytes por vértice en ambos motores.
  g.setAttribute('color',new T.Uint8BufferAttribute(colours,4,true))
  g.setAttribute('acabado',new T.Uint16BufferAttribute(skin,2,true))
  g.setIndex(faces)
  return g
}

export function towerCangas(){
  const lod=new T.LOD(),m=new T.MeshStandardNodeMaterial({vertexColors:true})
  const p=positionLocal,skin=attribute('acabado','vec2')
  // Salpicaduras y pintura picada en el primer metro. La luz nocturna
  // la enciende nightLights con el ritmo vigente, sin segundo emisor.
  const sample=texture(landTile('roca'),vec2(p.x.mul(.79).add(p.z),p.y).div(1.16)).b
  const wear=smoothstep(.51,.77,sample).mul(smoothstep(.04,1.13,p.y).oneMinus())
  m.colorNode=materialColor.rgb.mul(mix(vec3(1),vec3(.46,.30,.21),wear))
  m.roughnessNode=mix(skin.x,.88,wear)
  m.metalnessNode=skin.y
  lod.name='Cangas · baliza 04840'
  lod.position.set(lightCangas.x,landingY,lightCangas.z)
  lod.rotation.y=lanternAccess.angle
  lod.addLevel(new T.Mesh(tower(true),m),0)
  lod.addLevel(new T.Mesh(tower(false),m),540,.08)
  lod.addLevel(new T.Group(),3200,.08)
  return lod
}
