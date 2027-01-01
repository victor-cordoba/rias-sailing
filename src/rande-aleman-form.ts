import {BufferGeometry,Float32BufferAttribute} from 'three/webgpu'
import {aleman} from './rande-aleman-site.ts'

// Planta de cada sección en metros. Dos anillos de distinto centro o
// distinta sección permiten abrir el pie del pórtico y formar cartelas.
type Course=[y:number,u:number,v:number,length:number,width:number]
type Point=[number,number,number]
function ring([y,u,v,l,w]:Course,r:number):Point[]{
  const a=v-w/2,b=v+w/2,c=-u-l/2,d=-u+l/2
  if(!r)return [[a,y,c],[b,y,c],[b,y,d],[a,y,d]]
  return [[a+r,y,c],[b-r,y,c],[b,y,c+r],[b,y,d-r],
    [b-r,y,d],[a+r,y,d],[a,y,d-r],[a,y,c+r]]
}

// Un lote opaco con aristas planas. Las coordenadas locales son (v,y,-u).
// En el segundo canal quedan identificados la mampostería y el hierro.
export function alemanForm(close=true){
  const pos:number[]=[],finish:number[]=[]
  function lift(bottom:Course,top:Course,r:number,light=1,kind=0){
    const a=ring(bottom,close?r:0),b=ring(top,close?r:0)
    const tri=(p:Point,q:Point,t:Point,k:number)=>{
      pos.push(...p,...q,...t)
      for(let i=0;i<3;i++)finish.push(light*k,kind)
    }
    for(let i=1;i<a.length-1;i++){
      tri(a[0],a[i],a[i+1],.47)
      tri(b[0],b[i+1],b[i],1.04)
    }
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length
      tri(a[i],b[i],a[j],1)
      tri(a[j],b[i],b[j],1)
    }
  }
  function slab(u:number,v:number,l:number,w:number,y0:number,y1:number,r:number,light=1,kind=0){
    lift([y0,u,v,l,w],[y1,u,v,l,w],r,light,kind)
  }
  const {span,deck,outer,gap,portal,head}=aleman
  const width=(outer-gap)/2,axis=(outer+gap)/4
  // Estribo encajado en la ladera y muro escalonado en el costado de
  // Meirande. Tras el aplacado hay relleno hasta la terraza superior.
  lift([12.3,-2.6,0,9,12.8],[deck-.38,-2.6,0,7.24,10],.24,.72,1)
  slab(-2.6,0,7.28,10.15,deck-.38,deck,.08,.77)
  for(const [u,l,h,foot] of [[6.8,15.6,16.5,9],[19.1,9,13.42,7],[26.22,5.24,11.95,6]]){
    lift([foot,u,6.55,l+.2,5.6],[h,u,6.26,l,4.15],.09,.94,1)
    slab(u,6.26,l+.03,4.28,h,h+.18,.05,.78)
  }

  // Dos pórticos con patas abiertas, ménsulas y refuerzo bajo el dintel.
  for(const u of [span,span*2]){
    const foot=u===span?9.55:6.16
    slab(u,0,1.94,portal,deck-3.43,deck-.38,.09,.85)
    slab(u,0,2.08,portal+.13,deck-.38,deck,.06,1.04)
    for(const sign of [-1,1]){
      const inner=sign*4.6,outerFoot=sign*5.72
      lift([foot,u+.53,outerFoot,1.24,1.13],[deck-1.18,u,inner,1.81,1.42],.085,.87)
      lift([deck-4.78,u,inner,1.5,1.16],[deck-2.32,u,inner*.91,2.34,3.55],.09,.74)
      if(close){
        slab(u+.53,outerFoot,1.89,1.64,foot-.35,foot+1.52,.1,.72)
        slab(u,sign*5.34,1.99,1.68,deck-3.49,deck-.68,.06,.94)
      }
    }
  }
  // Dos largueros con hueco central continuo. Canto más oscuro por
  // debajo de las alas. La entrega del hormigón invade el dintel 5 cm.
  for(const sign of [-1,1]){
    const v=axis*sign
    for(const u of [span*.5,span*1.5]){
      slab(u,v,span-1.84,width-.48,deck-2.8,deck-.38,.08,.9)
      slab(u,v,span-2.08,width,deck-.38,deck,.07,1.07)
      if(close){
        slab(u,v,span-1.8,width-.18,deck-2.85,deck-2.57,.05,.7)
        slab(u,v,span-1.85,width-.39,deck-.67,deck-.38,.05,.54)
        for(const end of [-1,1]){
          const x=u+end*(span*.5-.98)
          lift([deck-3.62,x,v,.43,width-.84],[deck-2.7,x-end*.48,v,1.52,width-.61],.05,.75)
        }
      }
    }
  }
  // Último tramo en voladizo. El pescante metálico original ha desaparecido.
  const tip=2*span,cantilever=head-tip-1.04
  slab(head-cantilever/2,0,cantilever,outer,deck-.3,deck,.075)
  for(const v of [-axis,axis])
    lift([deck-3.32,tip+.54,v,.8,1.36],[deck-.29,head-1.22,v,2,1.68],.06,.82)

  // Caseta de control. Huecos abiertos y un fondo retranqueado en sombra.
  const hut=head-1.13
  slab(hut,0,1.43,1.76,deck,deck+.79,.04,.9)
  slab(hut,0,1.58,1.93,deck+1.8,deck+1.94,.04,.82)
  if(close){
    for(const u of [hut-.65,hut+.65])for(const v of [-.81,0,.81])
      slab(u,v,.13,.13,deck+.79,deck+1.8,.018,.84)
    for(const v of [-.81,.81])slab(hut,v,.09,.09,deck+.79,deck+1.8,.01,.8)
    slab(hut,0,1.01,1.28,deck+.79,deck+1.8,0,.14)
    // Pasamanos y guardamancebos de hierro sobre la plataforma delantera.
    const edge=outer/2-.12
    for(let i=0;i<=6;i++)slab(head-.12,(i/3-1)*edge,.063,.063,deck,deck+1.14,0,1,2)
    for(const h of [.53,1.08]){
      slab(head-.12,0,.062,edge*2,deck+h,deck+h+.06,0,.9,2)
      for(const v of [-edge,edge])
        slab(tip+1.16,v,2.44,.062,deck+h,deck+h+.06,0,.93,2)
    }
    for(const v of [-edge,edge])for(const u of [tip-.04,tip+1.17])
      slab(u,v,.064,.064,deck,deck+1.14,0,1,2)
  }else slab(hut,0,1.33,1.6,deck+.79,deck+1.8,0,.25)

  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(pos,3))
  geometry.setAttribute('cargoFinish',new Float32BufferAttribute(finish,2))
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return geometry
}
