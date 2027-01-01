import * as T from 'three/webgpu'
import {attribute,cameraViewMatrix,float,mix,normalGeometry,normalViewGeometry,normalWorldGeometry,
  positionLocal,positionView,select,smoothstep,texture,vec2,vec3,vec4} from 'three/tsl'
import {sunShare,sunward} from './daylight.ts'
import {alemanForm} from './rande-aleman-form.ts'
import {aleman} from './rande-aleman-site.ts'

type Photos=Record<'hormigon'|'hormigon-relieve'|'lavado'|'acero',T.Texture>

// Un mismo lote para el hormigón, la contención de piedra y el hierro.
// Los mapas fotográficos son los de Coto Wagner, incluidos sus mipmaps.
function surface(maps?:Photos){
  const material=new T.MeshStandardNodeMaterial()
  const finish=attribute('cargoFinish','vec2')
  const masonry=finish.y.greaterThan(.5),steel=finish.y.greaterThan(1.5)
  const base=select(masonry,vec3(.102,.094,.078),vec3(.236,.228,.208))
  material.colorNode=select(steel,vec3(.08,.053,.035),base).mul(finish.x)
  material.roughness=.88
  if(!maps)return material

  const c=Math.cos(aleman.azimuth),s=Math.sin(aleman.azimuth)
  const across=vec3(c,0,s),along=vec3(s,0,-c)
  const p=positionLocal,u=p.z.negate(),v=p.x,n=normalWorldGeometry
  const up=normalGeometry.y.abs().greaterThan(.77)
  const side=normalGeometry.x.abs().greaterThan(normalGeometry.z.abs())
  const uv=select(up,vec2(v,u),vec2(select(side,u,v),p.y))
  const tangent=select(up,across,select(side,along,across))
  const vertical=select(up,along,vec3(0,1,0))
  const grain=texture(maps.hormigon,uv.div(2)).rgb
  const relief=texture(maps['hormigon-relieve'],uv.div(2))
  const wash=texture(maps.lavado,uv.div(vec2(6.2,8.5))).rgb
  const drip=texture(maps.lavado,uv.div(vec2(2.6,13)).add(.186)).g
  const rust=texture(maps.acero,uv.div(1.8)).rgb
  const range=positionView.length(),near=smoothstep(45,235,range).oneMinus()

  // Las coronaciones protegen los primeros centímetros. En la piedra de
  // abajo quedan líquenes y juntas desfasadas. Retirar el relieve fino
  // con la distancia antes de que cada hilada mida menos de un píxel.
  const depth=p.y.negate().add(aleman.deck)
  const edge=smoothstep(.35,.47,depth).mul(smoothstep(.65,2.58,depth).oneMinus())
  const leak=drip.mul(.96).add(wash.g.mul(.72)).add(.77)
  const cast=grain.mul(vec3(1.26,1.26,1.27)).mul(leak).mul(edge.mul(-.22).add(1))
  const row=uv.y.div(.41),brick=uv.x.div(.83).add(row.floor().mul(.47))
  const joint=vec2(brick,row).fract().sub(.5).abs()
  const mortar=smoothstep(.43,.5,joint.x.max(joint.y)).mul(near)
  const damp=smoothstep(10.75,17.4,p.y.add(wash.r.mul(3.85))).oneMinus()
  const moss=mix(vec3(.54,.49,.46),vec3(.25,.32,.22),damp)
  const stone=grain.mul(wash.add(.42)).mul(moss).mul(mortar.mul(-.52).add(1))
  const stoneOrIron=select(steel,rust,select(masonry,stone,cast))

  // Proyección del hueco real entre las vigas hacia la ladera, sin añadir
  // estas ruinas a la cámara de sombras de la embarcación.
  const t=depth.sub(.37).max(0).div(sunward.y.max(.09))
  const x=v.add(sunward.dot(across).mul(t)).abs(),z=u.add(sunward.dot(along).mul(t))
  const under=smoothstep(.71,.99,x).mul(smoothstep(3.92,4.24,x).oneMinus())
    .mul(smoothstep(.1,.45,z)).mul(smoothstep(28.9,29.3,z).oneMinus())
  const shade=under.mul(smoothstep(.43,.62,depth)).mul(smoothstep(.02,.22,n.dot(sunward)))
    .mul(sunShare.clamp(0,1))
  material.colorNode=stoneOrIron.mul(finish.x).mul(shade.mul(-.65).add(1))
  material.roughnessNode=select(steel,rust.r.add(.59),relief.b.add(drip.mul(.14))).clamp(.36,.97)
  material.metalnessNode=select(steel,rust.r.mul(-.8).add(.4).max(.05),float(0))
  const slope=relief.rg.sub(128/255).mul(near).mul(2)
  const offset=tangent.mul(slope.x).add(vertical.mul(slope.y))
  const world=offset.sub(n.mul(n.dot(offset)))
  material.normalNode=normalViewGeometry.add(cameraViewMatrix.mul(vec4(world,0)).xyz).normalize()
  return material
}

export function alemanFrame(){
  const lod=new T.LOD(),plain=surface()
  lod.name='Rande · cargadero del Alemán'
  lod.position.set(aleman.x,0,aleman.z)
  lod.rotation.y=-aleman.azimuth
  const near=new T.Mesh(alemanForm(),plain),far=new T.Mesh(alemanForm(false),plain)
  near.name='Cargadero del Alemán · barandilla y caseta'
  far.name='Cargadero del Alemán · dos vanos'
  lod.addLevel(near,0)
  lod.addLevel(far,720,.12)
  lod.addLevel(new T.Group(),10700,.08)
  function paint(maps:Photos){
    near.material=far.material=surface(maps)
    plain.dispose()
  }
  return {lod,paint}
}
