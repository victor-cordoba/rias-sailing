import * as T from 'three/webgpu'
import {approach} from './approach.ts'
import {roadLength,roadY} from './rande-traffic.ts'
import {lowLight,streetLamps} from './rande-calzada-luces.ts'
import {roadFinish} from './rande-calzada-firme.ts'
import {trafficShadows} from './rande-calzada-sombra.ts'

// Un único lote para el firme, los báculos y las ópticas protegidas por
// la baranda. Las UV de la calzada son progresiva y sección en metros.
export function buildRoad(anchor:number){
  const end=roadLength/2,positions:number[]=[],uv:number[]=[],coats:number[]=[],indices:number[]=[]
  const c=new T.Color(),blue=0x275d8b,steel=0x66727a
  function vertex(x:number,z:number,y:number,tint:number,light=0){
    const p=approach(x,z)
    positions.push(p.x,roadY+y+p.rise,p.z)
    uv.push(x,z)
    c.setHex(tint)
    coats.push(c.r,c.g,c.b,light)
    return positions.length/3-1
  }
  function quad(a:number,b:number,c:number,d:number,side=1){
    if(side>0)indices.push(a,b,c,c,d,a)
    else indices.push(a,d,c,c,b,a)
  }
  const stations=[-anchor,anchor]
  for(let x=anchor;x<end;x+=18){
    stations.unshift(-Math.min(end,x+18))
    stations.push(Math.min(end,x+18))
  }
  for(const [z,r] of [[-18,3.175],[0,9.5],[18,3.175]]){
    let left=-1,right=-1
    for(const x of stations){
      const a=vertex(x,z-r,0,0,-1),b=vertex(x,z+r,0,0,-1)
      if(left!==-1)quad(left,right,b,a)
      left=a
      right=b
    }
  }

  // La cabeza y el pie de estos montantes están dentro de los largueros.
  // Un perfil triangular abierto ahorra seis triángulos por montante.
  for(const side of [-1,1])for(const z of [9.3,14.65,21.35]){
    const colour=z>14?blue:steel
    for(let x=-end+5;x<end;x+=8){
      const ring=(y:number,w:number)=>[
        vertex(x-w,side*(z-.057),y,colour),vertex(x+w,side*(z-.057),y,colour),
        vertex(x,side*(z+.076),y,colour)]
      const a=ring(.74,.092),b=ring(1.015,.069)
      for(let i=0;i<3;i++)quad(a[i],b[i],b[(i+1)%3],a[(i+1)%3],side)
    }
  }

  // Fuste troncocónico y cuello de cuarto de circunferencia, inclinado
  // hacia el carril. El halo del alumbrado urbano usa los mismos centros.
  streetLamps((x,z,y)=>{
    const side=Math.sign(z),height=y+.068,radius=9.3-Math.abs(z)-.37
    let last:number[]=[]
    function ring(angle:number,h:number,r:number){
      const sin=Math.sin(angle),cos=Math.cos(angle)
      const rim:number[]=[]
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2,d=r*Math.sin(a)
        rim.push(vertex(x+r*Math.cos(a),side*(9.3-radius+(radius+d)*cos),h+(radius+d)*sin,0x3c4753))
      }
      if(last.length)for(let i=0;i<4;i++)quad(last[i],rim[i],rim[(i+1)%4],last[(i+1)%4],side)
      last=rim
    }
    ring(0,1.04,.106)
    for(let i=0;i<=7;i++)ring(i*Math.PI/14,height-radius,.063-i*.003)
    const head=(h:number,w:number,l:number,glass=false)=>{
      const point=(u:number,v:number)=>vertex(x+u,z+v,h,glass?0xe4e7dc:0x26313d,glass?1:0)
      return [point(-w,-l),point(w,-l),point(w,l),point(-w,l)]
    }
    const top=head(y+.121,.106,.365),base=head(y,.158,.435)
    for(let i=0;i<4;i++)quad(base[i],top[i],top[(i+1)%4],base[(i+1)%4])
    quad(top[3],top[2],top[1],top[0])
    const [a,b,c,d]=head(y,.158,.435,true)
    quad(a,b,c,d)
  })

  // Cada Orus mira al asfalto de su ala desde el pretil interior azul.
  // El hueco emisor es una cara inclinada. Sin halo orientado a la cámara,
  // la losa puede ocultarla incluso al pasar justo por debajo.
  const {pitch,y,z}=lowLight
  for(const side of [-1,1])for(let x=-775;x<end;x+=pitch){
    const edge=(h:number,v:number,w:number,glass=false)=>{
      const point=(u:number)=>vertex(x+u,side*v,h,glass?0xd5dcdb:blue,glass?1:0)
      return [point(-w),point(w)]
    }
    const [a,b]=edge(.998,14.62,.255),[c,d]=edge(y+.086,z+.045,.249)
    const [e,f]=edge(.786,14.67,.184),[g,h]=edge(y-.086,z-.045,.184)
    quad(a,c,d,b,side)
    quad(a,e,g,c,side)
    quad(b,d,h,f,side)
    quad(e,f,h,g,side)
    const [i,j]=edge(y-.086,z-.045,.184,true),[k,l]=edge(y+.086,z+.045,.249,true)
    quad(i,j,l,k,side)
  }

  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setAttribute('roadSkin',new T.Float32BufferAttribute(coats,4))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const shadows=trafficShadows(),mesh=new T.Mesh(geometry,roadFinish(shadows.map))
  mesh.name='Rande · calzada y alumbrado'
  return {mesh,project:shadows.project}
}
