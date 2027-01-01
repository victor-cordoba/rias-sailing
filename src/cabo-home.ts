import * as T from 'three/webgpu'
import {attribute,mix,normalMap,positionLocal,positionView,select,smoothstep,texture,uv,vec2,vec3} from 'three/tsl'
import {caboHomeForm} from './cabo-home-form.ts'
import {caboHome as site} from './cabo-home-site.ts'
import {PhotoLoader} from './photo-pack.ts'

// Un paño de cuatro metros de cal CC0 ya usado en O Salgueirón.
// Los planos del brocal, el vidrio y el recerco no reciben ese relieve.
function painted(base:T.Texture,relief:T.Texture){
  const material=new T.MeshStandardNodeMaterial()
  material.name='Cabo Home · cal, esmalte y vidrio'
  const finish=attribute('acabado','vec2'),mask=attribute('detalleHome','vec4')
  const paint=attribute('color','vec4').rgb,wall=mask.x,blue=mask.y,glass=mask.z
  const p=positionLocal,y=p.y,c=Math.cos(site.yaw),s=Math.sin(site.yaw)
  const across=p.x.mul(c).sub(p.z.mul(s)),along=p.z.mul(c).add(p.x.mul(s))
  const tile=uv().div(4),grain=texture(base,tile).g,detail=texture(relief,tile)
  // Eje vertical fijo. Las vetas empiezan bajo la cornisa y bajo el anillo
  // de la puerta. En la cara de mar no hay cercos de ventanas.
  const streak=texture(base,uv().div(1.8).mul(vec2(1,.093))).g
  const drips=smoothstep(.14,.275,streak).oneMinus()
  const lip=select(y.greaterThan(site.belt),36.31,site.belt).sub(y)
  const inShade=smoothstep(.025,.36,lip).oneMinus().mul(smoothstep(-.06,.01,lip))
  const run=smoothstep(.05,2.35,lip).oneMinus().mul(smoothstep(-.06,.04,lip)).mul(drips)
  const front=smoothstep(.4,.95,along)
  const underSill=smoothstep(.06,.47,across.abs().sub(.32).abs()).oneMinus().mul(front)
  const below=site.windows.map(h=>smoothstep(.03,.92,y.sub(h).abs()).oneMinus().mul(smoothstep(h,h+.07,y).oneMinus()))
  const trails=below[0].max(below[1]).max(below[2]).mul(underSill)
  const foot=smoothstep(.03,.98,y.sub(site.deck).add(grain.sub(.21).mul(3))).oneMinus()
  const near=smoothstep(60,480,positionView.length()).oneMinus()
  const dirt=run.mul(.16).add(trails.mul(drips.mul(.16).add(.07))).add(foot.mul(.37)).mul(wall)
  const plaster=grain.sub(.207).mul(.84).clamp(-.15,.15).mul(wall).mul(near)
  const chalk=grain.sub(.15).max(0).mul(blue).mul(.24)
  const clean=mix(paint,vec3(.42,.51,.60),chalk)
  material.colorNode=clean.mul(plaster.add(1)).mul(mix(vec3(1),vec3(.53,.44,.28),dirt))
    .mul(inShade.mul(wall).mul(.32).oneMinus())
  const slope=detail.rg.sub(128/255).mul(1.45).mul(wall).mul(near)
  const up=slope.dot(slope).oneMinus().max(.05).sqrt()
  material.normalNode=normalMap(vec3(slope,up).mul(.5).add(.5))
  material.roughnessNode=finish.x.add(detail.b.sub(.7).mul(.35).mul(wall).mul(near))
    .add(dirt.mul(.1)).sub(blue.mul(.035)).sub(glass.mul(.014)).clamp(.12,.97)
  material.metalnessNode=finish.y
  // La óptica central es vidrio pasivo. night-lights ya da la potencia
  // y el único destello de la señal 04760 según el reloj de la partida.
  return material
}

type Height=(x:number,z:number)=>number

// El umbral de regreso es distinto para no oscilar al bornear o virar.
export function homeDetail(distance:number,previous:number){
  if(distance>(previous?4000:3800))return 0
  return distance<(previous===2?710:620)?2:1
}

export function caboHomeScene(scene:T.Scene,height:Height){
  let level=0,asked=false
  const distant=new T.MeshStandardMaterial({vertexColors:true,roughness:.78})
  const meshes:T.Mesh[]=[]
  function photo(mesh:T.Mesh){
    if(asked||typeof document==='undefined')return
    asked=true
    mesh.onBeforeRender=T.Object3D.prototype.onBeforeRender
    let done=0
    function arrive(){
      if(++done===2)mesh.material=painted(base,relief)
    }
    function get(colour:boolean){
      const tail=colour?'':'-relieve'
      const map=new PhotoLoader({colour}).load('./geodata/salgueiron-cal'+tail+'.webp',arrive)
      if(colour)map.colorSpace=T.SRGBColorSpace
      map.wrapS=map.wrapT=T.RepeatWrapping
      map.anisotropy=4
      return map
    }
    const base=get(true),relief=get(false)
  }
  function build(close:boolean){
    const mesh=new T.Mesh(caboHomeForm(height,close),distant)
    mesh.name=close?'Cabo Home · galería':'Cabo Home · enfilación'
    mesh.position.set(site.x,0,site.z)
    mesh.matrixAutoUpdate=false
    mesh.updateMatrix()
    mesh.receiveShadow=close
    mesh.castShadow=close
    if(close)mesh.onBeforeRender=()=>photo(mesh)
    scene.add(mesh)
    return mesh
  }
  return (x:number,z:number)=>{
    const next=homeDetail(Math.hypot(x-site.x,z-site.z),level)
    if(next===level)return
    if(level)meshes[level].visible=false
    if(next){
      const mesh=meshes[next]??=build(next===2)
      mesh.visible=true
    }
    level=next
  }
}
