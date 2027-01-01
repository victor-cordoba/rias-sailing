import * as T from 'three/webgpu'
import {attribute,float,materialColor,mix,normalLocal,normalView,positionLocal,smoothstep,vec2,vec3} from 'three/tsl'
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
  const back=-6.74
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
    bar(back,-.48,side,5.23,.041,'y')
    bar(back,4.72,side,.47,.04,'u')
    bar(back+.47,top,side,.64,.04,'y')
    for(const h of [.23,1.95,3.87])bar(back,h,side,.26,.032,'u')
  }
  for(let i=0;i<16;i++)bar(back,-.42+i*.30,-.27,.54,.029,'v')
}

// La luz rasante cambia de dirección con el cielo. El borde de penumbra
// se abre al alejarse del pie de la baliza. El agua conserva su propia luz.
export function markFinish(base:T.MeshStandardNodeMaterial){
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
  const stone=vec3(base.colorNode!).mul(cover.mul(-.61).add(1)).mul(ao.mul(-.43).add(1))
  // Desgaste desigual en la falda de pintura y la costura inferior.
  const clean=smoothstep(top+.22,top+.74,positionLocal.y)
  const finish=materialColor.rgb.mul(clean.mul(.19).add(.81))
  m.colorNode=mix(stone,finish,post)
  m.normalNode=mix(vec3(base.normalNode!),normalView,post).normalize()
  m.roughnessNode=mix(float(base.roughnessNode!),float(.53).sub(steel.mul(.16)).sub(glass.mul(.2)),post)
  m.metalnessNode=steel.mul(.65).mul(glass.oneMinus())
  return m
}
