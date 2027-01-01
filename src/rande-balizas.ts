import * as T from 'three/webgpu'
import {attribute,float,materialColor,mix,normalLocal,normalView,positionLocal,positionView,
  select,smoothstep,texture,vec2,vec3} from 'three/tsl'
import {rande} from './navigation.ts'
import {dolphinCrown as top,lensHeight} from './rande-balizas-site.ts'
import {sunShare,sunward} from './daylight.ts'

type XYZ=[number,number,number]
type Triangle=(a:XYZ,b:XYZ,c:XYZ,paint:T.Color,finish?:number)=>void
type Project=(u:number,v:number,y:number)=>XYZ
type Ring=XYZ[]

// El cuerpo mide aproximadamente 1,10 x 1,95 m en las fotos del vano.
// La forma de la sección, la peana y la tapa son una aproximación.
// Se añade al mismo lote del hormigón. La lente comparte el eje del halo.
export function bridgeMark(point:Project,triangle:Triangle,u:number,v:number,north:boolean,detail:boolean){
  const paint=new T.Color(north?0xc63429:0x19784b),rim=new T.Color(north?0x812421:0x12412d)
  const steel=new T.Color(0x8c9492),cap=new T.Color(0x393c39),foot=new T.Color(0x7b7970)
  const glass=new T.Color(north?0xfc6d35:0x36cd94)
  // Ocho aristas, las cuatro de la esquina más cortas que las de la cara.
  function ring(y:number,r:number,k:number){
    return [[r,-k],[k,-r],[-k,-r],[-r,-k],[-r,k],[-k,r],[k,r],[r,k]]
      .map(([a,b])=>point(u+a,v+b,y))
  }
  function close(p:Ring,tint:T.Color,coat:number){
    for(let i=2;i<p.length;i++)triangle(p[0],p[i-1],p[i],tint,coat)
  }
  function span(lo:Ring,hi:Ring,colour:T.Color,coat:number){
    for(let i=0;i<lo.length;i++){
      const j=(i+1)%lo.length
      triangle(lo[i],lo[j],hi[j],colour,coat)
      triangle(lo[i],hi[j],hi[i],colour,coat)
    }
  }
  if(!detail){
    const rim=ring(top+2.22,.54,.42)
    span(ring(top,.56,.44),rim,paint,1)
    close(rim,cap,2)
    return
  }

  const a=ring(top,.67,.56),b=ring(top+.135,.65,.54)
  const c=ring(top+.18,.58,.47),d=ring(top+.24,.56,.45)
  const e=ring(top+2.14,.54,.43),f=ring(top+2.19,.56,.45)
  const g=ring(top+2.27,.55,.44)
  span(a,b,foot,0)
  span(b,c,steel,2)
  span(c,d,rim,1)
  span(d,e,paint,1)
  span(e,f,rim,1)
  span(f,g,cap,2)
  close(g,cap,2)
  const post=ring(top+2.27,.094,.039),collar=ring(lensHeight-.145,.094,.039)
  const sill=ring(lensHeight-.12,.151,.063),lamp=ring(lensHeight+.12,.151,.063)
  const roof=ring(lensHeight+.17,.137,.057)
  span(post,collar,steel,2)
  span(collar,sill,cap,2)
  span(sill,lamp,glass,3)
  span(lamp,roof,cap,2)
  close(roof,cap,2)

  // Escala en la cara de tierra. La de Domaio hacia San Simón se ve
  // de espaldas en la foto de 2021. Las otras tres se infieren del vuelo.
  // En el recorte de mayo de 2021 quedan unos 35 píxeles de pared
  // bajo los largueros de los 101 visibles. La altura es una estimación.
  const back=-6.74,base=1.42
  function bar(x:number,y:number,z:number,length:number,r:number,axis:'u'|'v'|'y'){
    function end(t:number){
      const path:Ring=[]
      for(let i=0;i<4;i++){
        const a=Math.PI*(.25+i/2),dx=r*Math.cos(a),dz=-r*Math.sin(a)
        if(axis==='y')path.push(point(x+dx,z+dz,y+t))
        else if(axis==='v')path.push(point(x+dx,z+t,y-dz))
        else path.push(point(x+t,z+dz,y-dx))
      }
      return path
    }
    span(end(0),end(length),steel,2)
  }
  for(const side of [-.27,.27]){
    bar(back,base,side,4.75-base,.041,'y')
    bar(back,4.72,side,.47,.04,'u')
    bar(back+.47,top,side,.64,.04,'y')
    for(const h of [1.58,2.78,3.98])bar(back,h,side,.26,.032,'u')
  }
  for(let i=0;i<11;i++)bar(back,base+.11+i*.30,-.27,.54,.029,'v')
}

// La luz rasante cambia de dirección con el cielo. El borde de penumbra
// se abre al alejarse del pie de la baliza. El agua conserva su propia luz.
export function markFinish(base:T.MeshStandardNodeMaterial,tile:T.DataTexture){
  const m=new T.MeshStandardNodeMaterial({vertexColors:true})
  const cut=attribute('randeMark','vec4')
  const post=smoothstep(.5,.9,cut.z),steel=smoothstep(1.5,1.9,cut.z)
  const glass=smoothstep(2.5,2.9,cut.z)
  const a=rande.bearing*Math.PI/180,s=Math.sin(a),c=Math.cos(a)
  const direction=vec2(sunward.x.mul(s).sub(sunward.z.mul(c)),sunward.x.mul(c).add(sunward.z.mul(s)))
  const shadow=direction.mul(float(-2.25).div(sunward.y.max(.095)))
  const delta=positionLocal.xz.sub(cut.xy)
  const h=delta.dot(shadow).div(shadow.dot(shadow).max(.001)).clamp(0,1)
  const distance=delta.sub(shadow.mul(h)).length()
  const cover=smoothstep(.5,h.mul(.28).add(.76),distance).oneMinus()
    .mul(sunShare).mul(normalLocal.y.max(0)).mul(cut.w)
  const ao=smoothstep(.45,1.15,delta.length()).oneMinus().mul(cut.w)
  // La tercera lectura del mismo mosaico tiene escala de poste. En la
  // fachada del canal cut.xy trae la junta y el eje de la antigua defensa.
  const y=positionLocal.y,z=positionLocal.z
  const side=select(normalLocal.x.abs().greaterThan(normalLocal.z.abs()),z,positionLocal.x)
  const face=select(normalLocal.y.abs().greaterThan(.8),positionLocal.xz,vec2(side,y))
  const grain=texture(tile,face.div(1.67))
  const wash=grain.g.sub(.5),pit=grain.r.sub(.5)
  const near=smoothstep(68,165,positionView.length()).oneMinus()
  const front=smoothstep(-.9,-.5,cut.z).oneMinus()
  const seam=smoothstep(.016,.044,z.sub(cut.x).abs().add(pit.mul(.012))).oneMinus()
  const edge=wash.mul(.22).add(pit.mul(.11))
  const scar=smoothstep(.34,.68,z.sub(cut.y).abs().add(edge)).oneMinus()
    .mul(smoothstep(.47,.78,y.add(edge))).mul(smoothstep(1.89,2.22,y.add(edge)).oneMinus())
  const stain=scar.mul(wash.mul(.36).add(.34)).add(seam.mul(.62)).mul(front).mul(near).clamp(0,.82)
  const stone=vec3(base.colorNode!).mul(cover.mul(-.61).add(1)).mul(ao.mul(-.43).add(1))
    .mul(stain.oneMinus())

  // Marcas verticales de escorrentía y sal junto a la peana. El acero
  // de la escala va separado del esmalte. Las estrías de la lente
  // desaparecen con la distancia antes de producir bandas de muaré.
  const heel=y.sub(top).add(wash.mul(.29)).add(pit.mul(.09))
  const baseDirt=smoothstep(.16,.72,heel).oneMinus()
  const lip=smoothstep(1.94,2.16,heel)
  const weather=wash.mul(.31).add(pit.mul(.18)).sub(baseDirt.mul(.28)).sub(lip.mul(.15))
  const salt=smoothstep(.17,.39,heel).mul(smoothstep(.38,.61,heel).oneMinus())
    .mul(smoothstep(-.16,.34,wash)).mul(steel.oneMinus()).mul(near)
  const rings=y.sub(lensHeight).mul(314.159).cos().mul(glass)
    .mul(smoothstep(3,12,positionView.length()).oneMinus())
  const tone=mix(weather,wash.mul(.15).add(pit.mul(.09)),steel)
  const finish=materialColor.rgb.mul(tone.add(1).add(rings.mul(.22))).add(vec3(.12,.088,.051).mul(salt))
  m.colorNode=mix(stone,finish,post)
  m.normalNode=mix(vec3(base.normalNode!),normalView,post).normalize()
  const rough=float(.51).sub(steel.mul(.14)).sub(glass.mul(.19)).add(pit.mul(.24)).sub(rings.mul(.048))
  m.roughnessNode=mix(float(base.roughnessNode!),rough.clamp(.12,.8),post)
  m.metalnessNode=steel.mul(.65).mul(glass.oneMinus())
  return m
}
