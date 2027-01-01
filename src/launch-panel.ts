import * as T from 'three/webgpu'
import {attribute,texture} from 'three/tsl'
import {skyShare} from './daylight.ts'
import {gears} from './launch.ts'
import {knot,wrap,type State} from './sim.ts'

// Milímetros en los dos planos de la consola de planeadora.glb, ya girada
// por runabout. La visera del cristal tiene menos caída que el teclado.
const deck=new T.Matrix4().makeRotationX(-Math.atan2(.432,.902))
const glass=new T.Matrix4().makeRotationX(-Math.atan2(.36,.933)).setPosition(-274,1742.5,967)
const upper=[-422.3,-322.3,-222.4,-122.4]
const bank=[-.3,138.9,277.5,416.6]

// La columna, las teclas, el marco y los motores comparten una primitiva.
// El GLB de Fariña conserva todo. En A Voadora solo se apartan los 12 cubos.
function sockets(hull:T.Group){
  let shell:T.Mesh|undefined
  hull.traverse(o=>{
    const mesh=o as T.Mesh
    if(mesh.isMesh&&!Array.isArray(mesh.material)&&mesh.material.name==='Shiny_Black_Metal')shell=mesh
  })
  if(!shell)return
  const src=shell.geometry,p=src.attributes.position,index=src.index
  if(!index||!p)return
  hull.updateWorldMatrix(true,true)
  const local=deck.clone().invert().multiply(hull.matrixWorld.clone().invert()).multiply(shell.matrixWorld)
  const holes=new Uint8Array(p.count),point=new T.Vector3()
  for(let i=0;i<p.count;i++){
    point.fromBufferAttribute(p,i).applyMatrix4(local).multiplyScalar(1000)
    const {x,y,z}=point
    if(z<1522||z>1608)continue
    const row=Math.abs(y-960)<42?0:Math.abs(y-869)<42?1:Math.abs(y-756)<42?2:-1
    if(row<0)continue
    const slot=(row===0?upper:bank).findIndex(centre=>Math.abs(x-centre)<41)
    if(slot>=0)holes[i]=1+row*4+slot
  }
  const keep:number[]=[],counts=new Uint16Array(13)
  for(let t=0;t<index.count;t+=3){
    const a=index.getX(t),b=index.getX(t+1),c=index.getX(t+2)
    if(holes[a]!==holes[b]||holes[a]!==holes[c])return
    if(holes[a])counts[holes[a]]++
    else keep.push(a,b,c)
  }
  if(!counts.subarray(1).every(n=>n===12))return
  const rest=new T.BufferGeometry()
  for(const [name,a] of Object.entries(src.attributes))rest.setAttribute(name,a)
  rest.setIndex(keep)
  shell.geometry=rest
  return true
}

// Carcasa de contorno redondeado y borde biselado, con el asiento a z = 0.
function casework(w:number,h:number,r:number,d:number){
  // El reverso queda dentro de la fibra. Secciones compartidas para el canto,
  // el chaflán y la cara de apoyo. Un relieve de 1 mm solo necesita dos.
  const small=w<5||h<5,n=small?8:12,b=Math.min(1,d/3,r*.7)
  const steps=small?[[0,0,0],[d,b,1]]:[[0,0,0],[d-b,0,.3],[d,b,1]]
  const points:number[]=[],normals:number[]=[],indices:number[]=[]
  for(const [z,inset,t] of steps){
    const base=points.length/3
    for(let i=0;i<n;i++){
      const q=n/4,k=Math.floor(i/q),a=Math.PI*.5*(k+(i%q)/(q-1))
      const u=Math.cos(a),v=Math.sin(a),edge=Math.sqrt(1-t*t)
      const x=(w*.5-r)*(k===0||k===3?1:-1),y=(h*.5-r)*(k<2?1:-1)
      points.push(x+u*(r-inset),y+v*(r-inset),z)
      normals.push(edge*u,edge*v,t)
      const j=base+i,next=base+(i+1)%n
      if(base)indices.push(j-n,next-n,j,j,next-n,next)
      if(z===d&&i>0&&i<n-1)indices.push(base,j,j+1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setIndex(indices)
  return g
}

type Finish=[tint:number,roughness:number,metal:number]
const rubber:Finish=[0x1c2227,.64,.03],bezel:Finish=[0x2d383f,.34,.43]
const steel:Finish=[0xcdd6df,.22,.8],shade:Finish=[0x0e171d,.52,.07]
const lens:Finish=[0x061320,.25,.08]

function consoleParts(){
  const points:number[]=[],normals:number[]=[],tints:number[]=[],finish:number[]=[],uv:number[]=[],indices:number[]=[]
  const p=new T.Vector3(),c=new T.Color()
  let frame=deck
  function add(g:T.BufferGeometry,x:number,y:number,z:number,[tint,roughness,metal]:Finish,light=0){
    const {position,normal}=g.attributes,offset=points.length/3
    c.set(tint)
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i)
      p.x+=x;p.y+=y;p.z+=z
      uv.push(.48+p.x/1040,(p.y-690)/340)
      p.applyMatrix4(frame).multiplyScalar(.001).toArray(points,3*(offset+i))
      p.fromBufferAttribute(normal,i).transformDirection(frame).toArray(normals,3*(offset+i))
      tints.push(c.r,c.g,c.b)
      finish.push(roughness,metal,light)
    }
    if(g.index)for(const i of g.index.array)indices.push(i+offset)
    else for(let i=0;i<position.count;i++)indices.push(i+offset)
    return offset
  }
  function stud(x:number,y:number,z:number,r=3.6){
    add(new T.CylinderGeometry(.77*r,r,1.4,10).rotateX(Math.PI/2),x,y,z+.5,steel)
    add(new T.CircleGeometry(r*.43,6),x,y,z+1.25,shade)
  }
  function strip(x:number,y:number,w:number,h:number){
    add(casework(w,h,11,9),x,y,1557,rubber)
    add(casework(w-5,h-5,9,4),x,y,1565,bezel)
    for(const i of [-1,1])for(const j of [-1,1])stud(x+i*(w/2-12),y+j*(h/2-12),1569)
  }
  strip(-272.3,960,390,78)
  strip(69.3,812.5,248,201)
  strip(347.1,812.5,248,201)
  // Cuatro pulsadores protegidos por una garganta de acero. Sin luces
  // inventadas, rótulos ni zonas de toque en la propia geometría.
  function turned(profile:number[][]){
    return new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r,z)),20).rotateX(Math.PI/2)
  }
  const rim=turned([[22,-1],[22,2],[20,4],[16,4],[15,2],[15,0]])
  const seal=turned([[16,-1],[16,2],[13,5],[12,8],[9,9],[0,9.5]])
  for(const x of upper){
    add(rim,x,960,1569,steel)
    add(seal,x,960,1569,rubber)
  }
  // Balancines de goma con guardas laterales y estrías para el guante.
  const socket=casework(47,63,6,6),rocker=casework(31,50,4,10).rotateX(.125)
  const lip=casework(3,49,1.5,9),ridge=casework(19,1.5,.6,1.5)
  for(const x of bank)for(const y of [756,869]){
    add(socket,x,y,1568,shade)
    for(const k of [-1,1])add(lip,x+k*20,y,1573,bezel)
    add(rocker,x,y,1574,[0x2d3235,.57,.03])
    for(const v of [10,14,18])add(ridge,x,y+v,1583+v*.125,bezel)
  }
  frame=glass
  add(casework(201,124,7,6),0,0,-1,bezel)
  add(casework(191,114,5,2),0,0,4,shade)
  for(const x of [-97,97])for(const y of [-58,58])stud(x,y,5,2.2)

  // El cristal y las cifras comparten el reflejo del cielo. Solo las cifras
  // cambian de coordenadas de textura, sin volver a pintar el atlas.
  function pane(x:number,y:number,w:number,h:number,z:number){
    return add(new T.PlaneGeometry(w*.375,h*.375),(x+.5*w-248)*.375,(144-y-.5*h)*.375,z,lens,1)
  }
  const labels=pane(0,0,496,288,6.15)
  const digits=[
    ...[0,1,2].map(i=>pane(10+i*65,25,64,147,6.35)),
    ...[0,1,2].map(i=>pane(49+i*35,197,34,76,6.35)),
    ...[0,1,2].map(i=>pane(319+i*36,186,35,76,6.35)),
    pane(304,42,154,83,6.35)
  ]
  const geometry=new T.BufferGeometry()
  const coords=new T.Float32BufferAttribute(uv,2).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  geometry.setAttribute('panelFinish',new T.Float32BufferAttribute(finish,3))
  geometry.setAttribute('uv',coords)
  geometry.setIndex(indices)
  function crop(i:number,x:number,y:number,w:number,h:number){
    const x0=x/512,x1=(x+w)/512,y0=y/512,y1=(y+h)/512
    coords.setXY(i,x0,y0).setXY(i+1,x1,y0).setXY(i+2,x0,y1).setXY(i+3,x1,y1)
  }
  crop(labels,0,0,496,288)
  const previous=[-1,-1,-1,-1]
  function number(field:number,value:number){
    if(previous[field]===value)return false
    previous[field]=value
    for(let i=0;i<3;i++){
      const slot=digits[field*3+i],divisor=i===0?100:i===1?10:1
      if(field<2&&i<2&&value<divisor)crop(slot,3,3,0,0)
      else crop(slot,50*(Math.floor(value/divisor)%10),298,50,100)
    }
    return true
  }
  function update(s:State){
    if(!s.launch)return
    // Mismo redondeo independiente que en launch-pad. Para el rumbo se
    // mantienen tres cifras, también al pasar de 359,5° al norte.
    const speed=Math.abs(s.speed)/knot,gear=s.launch.gear
    const knots=number(0,Math.round(speed)),kmh=number(1,Math.round(1.852*speed))
    const course=number(2,wrap(Math.round(s.heading)))
    if(previous[3]!==gear){
      previous[3]=gear
      crop(digits[9],gear*168,409,168,88)
    }else if(!knots&&!kmh&&!course)return
    coords.clearUpdateRanges()
    coords.addUpdateRange(digits[0]*2,8*digits.length)
    coords.needsUpdate=true
  }
  return {geometry,update}
}

// Tipografía del instrumento. Una textura por lancha, diez glifos y los
// topes que ya ofrece la palanca. Un cambio de rumbo no recrea el lienzo.
function atlas(){
  if(typeof document==='undefined')return new T.Texture()
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle='#000'
  ctx.fillRect(0,0,512,512)
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  function text(label:string,x:number,y:number,size:number,tint:string,width:number){
    ctx.fillStyle=tint
    ctx.font='700 '+size+'px Arial, sans-serif'
    ctx.fillText(label,x,y,width)
  }
  const sea='#75e4f7',amber='#ffb356',white='#e9f6ff'
  ctx.fillStyle='#366171'
  ctx.fillRect(272,14,3,258)
  ctx.fillRect(12,181,247,3)
  ctx.fillRect(288,136,194,3)
  text('kn',237,126,39,sea,46)
  text('km/h',211,237,32,sea,89)
  text('TOPE',381,30,28,amber,140)
  text('RUMBO',381,165,26,sea,145)
  text('°',439,209,37,white,22)
  for(let i=0;i<10;i++)text(String(i),25+i*50,352,92,white,46)
  gears.forEach(({label},i)=>text(label==='∞'?label:label+' kn',84+i*168,457,label==='∞'?96:66,amber,151))
  // El canal libre del atlas guarda la rugosidad de la placa cepillada.
  // La variación se fija al material para que no parpadee al navegar.
  const data=new Uint8Array(ctx.getImageData(0,0,512,512).data.buffer)
  let seed=47
  const sample=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  for(let y=0;y<512;y++){
    const brushing=sample()*112
    for(let x=0;x<512;x++)data[4*(512*y+x)+3]=brushing+sample()*143
  }
  const map=new T.DataTexture(data,512,512)
  map.colorSpace=T.SRGBColorSpace
  map.generateMipmaps=true
  map.minFilter=T.LinearMipMapLinearFilter
  map.magFilter=T.LinearFilter
  map.anisotropy=4
  map.needsUpdate=true
  return map
}

export function launchPanel(hull:T.Group){
  if(!sockets(hull))return
  const {geometry,update}=consoleParts()
  const mat=new T.MeshStandardNodeMaterial()
  const finish=attribute('panelFinish','vec3'),ink=texture(atlas())
  const grain=ink.a.sub(.5).mul(finish.z.oneMinus())
  mat.roughnessNode=finish.x.add(grain.mul(.21))
  mat.colorNode=attribute('color','vec3').mul(grain.mul(.23).add(1))
  mat.metalnessNode=finish.y
  mat.emissiveNode=ink.rgb.mul(finish.z).mul(skyShare.mul(.78).add(.22))
  const panel=new T.Mesh(geometry,mat)
  panel.name='Instrumentos · A Voadora'
  panel.castShadow=panel.receiveShadow=true
  hull.add(panel)
  return update
}
