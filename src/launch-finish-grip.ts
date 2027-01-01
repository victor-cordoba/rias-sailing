// Revestimiento original. En la foto de Interboot de MB-one (Commons
// 139942975) se distinguen grano mate y un hilo oblicuo por la cara
// interior. El paso y el relieve son estimaciones para el aro del juego.
import * as T from 'three/webgpu'
import {attribute,float,materialColor,mix,normalViewGeometry,positionLocal,texture,transformNormalToView,varying,vec2,vec3} from 'three/tsl'

const major=154.3,tube=16,repeats=10,tau=Math.PI*2 // milímetros
let cached:T.DataTexture|undefined
// Grano de 3 × 2,3 mm. Cada centro solo puede influir en su celda y las
// ocho vecinas. Recorrer por filas evita reservar otros dos mapas enteros.
function leather(n:number,random:()=>number,rgba:Uint8Array,h:Float32Array){
  const nx=32,ny=44,width=n/nx
  const cells=Float32Array.from({length:nx*ny*3},random)
  const near=new Float32Array(n),next=new Float32Array(n),ink=new Float32Array(n)
  for(let j=0;j<n;j++){
    const y=(j+.5)*ny/n,b=Math.floor(y)
    near.fill(10)
    next.fill(10)
    for(let q=b-1;q<=b+1;q++)for(let p=0;p<nx;p++){
      const key=((q+ny)%ny*nx+p)*3,dx=cells[key]*width-.5
      const yy=(q+cells[key+1]-y)**2
      for(let a=-width;a<2*width;a++){
        const i=(p*width+a)&(n-1),d=yy+((a-dx)/width)**2
        if(d<near[i]){next[i]=near[i];near[i]=d;ink[i]=cells[key+2]}
        else if(d<next[i])next[i]=d
      }
    }
    for(let i=0;i<n;i++){
      const ridge=Math.min(1,(next[i]-near[i])*3)
      const grain=.73*ridge+.2*ink[i]+.07*random(),k=j*n+i
      h[k]=.17*grain
      rgba[4*k+2]=Math.round(255*grain)
    }
  }
}

function seam(n:number,dx:number,dy:number,rgba:Uint8Array,h:Float32Array){
  // Doce puntadas por baldosa. El hilo se hunde en los dos orificios
  // y pasa por encima de la junta. Distancias en mm sobre la sección.
  const clamp=(a:number)=>Math.max(0,Math.min(1,a))
  for(let j=0;j<n;j++){
    const t=((j+.5)/n-.4375)*dy*n
    if(Math.abs(t)>5.1)continue
    const crease=clamp(1-Math.abs(t)/1.3)
    for(let i=0;i<n;i++){
      const k=j*n+i,phase=(i+.5)/n*12-.085*t,s=(phase-Math.round(phase))*dx*n/12
      const hole=clamp(1-s*s-(Math.abs(t)-4.1)**2)
      const thread=clamp(1.39-Math.abs(s)*1.7)*clamp((4.3-Math.abs(t))*1.5)
      h[k]+=.41*thread-.22*crease-.18*hole
      rgba[4*k+2]=Math.max(0,rgba[4*k+2]-Math.round(255*(.52*crease+.36*hole)))
      rgba[4*k+3]=Math.round(255*thread)
    }
  }
}

export function gripMap(){
  if(cached)return cached
  // Un décimo del volante y una vuelta completa a la sección. Las dos
  // pendientes, la variación de acabado y el hilo se filtran juntos.
  const n=128,dx=major*tau/(n*repeats),dy=tube*tau/n
  const h=new Float32Array(n*n),rgba=new Uint8Array(n*n*4)
  const index=(x:number,y:number)=>(x&(n-1))+n*(y&(n-1))
  let seed=1120542
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  leather(n,random,rgba,h)
  seam(n,dx,dy,rgba,h)
  const clamp=(a:number)=>Math.max(0,Math.min(1,a))
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=4*index(i,j)
    rgba[k]=Math.round(255*clamp(.5+(h[index(i-1,j)]-h[index(i+1,j)])/(2*dx)))
    rgba[k+1]=Math.round(255*clamp(.5+(h[index(i,j-1)]-h[index(i,j+1)])/(2*dy)))
  }
  cached=new T.DataTexture(rgba,n,n)
  cached.name='A Voadora · grano y pespunte del aro'
  cached.wrapS=cached.wrapT=T.RepeatWrapping
  cached.magFilter=T.LinearFilter
  // Los radios comparten material y tienen UV constantes. Con anisotropía
  // 2, Mesa en WebGL 2 devolvía negro para el buje y los seis tubos.
  cached.minFilter=T.LinearMipmapLinearFilter
  cached.generateMipmaps=true
  cached.needsUpdate=true
  return cached
}

type Scalar=ReturnType<typeof float>
export function launchGrip(g:T.BufferGeometry,mat:T.MeshStandardNodeMaterial,rim:Scalar,polished:Scalar,wet:Scalar){
  // El montaje de launch-helm reúne el toro y los radios sin sus UV.
  // Comprobar cada fila antes de recuperar las dos costuras del toro.
  const {position:p,finish}=g.attributes
  if(!mat.roughnessNode||!p||!finish||p.count<65*13||g.hasAttribute('gripLoop'))return
  const uv=new T.Uint16BufferAttribute(new Uint16Array(p.count*2),2,true)
  for(let j=0;j<=12;j++)for(let i=0;i<=64;i++){
    const u=i/64,v=j/12,k=j*65+i,r=major+tube*Math.cos(tau*v)
    if(finish.getY(k)>.08||Math.abs(p.getX(k)*1000-r*Math.cos(tau*u))>.01||
      Math.abs(p.getY(k)*1000-r*Math.sin(tau*u))>.01||Math.abs(p.getZ(k)*1000-tube*Math.sin(tau*v))>.01)return
    uv.setXY(k,u,v)
  }
  g.setAttribute('gripLoop',uv)
  const sample=texture(gripMap(),attribute('gripLoop','vec2').mul(vec2(repeats,1)))
  const grain=sample.b.sub(.60)
  // Los colores se multiplican por el tinte de vértice de la goma.
  const pigment=mix(vec3(2.45,1.95,1.62),vec3(10.6,5.9,3.35),sample.a)
  const tone=grain.mul(.45).add(1).mul(wet.mul(-.13).add(1))
  mat.colorNode=materialColor.rgb.mul(mix(vec3(1),pigment.mul(tone),rim))
  mat.roughnessNode=float(mat.roughnessNode).add(rim.mul(sample.a.mul(.06).sub(grain.mul(.145))))
  // La tangente acompaña el giro de la pieza. En el centro del buje
  // el eje Z impide normalizar un vector nulo. Su máscara vale cero.
  const tangent=varying(transformNormalToView(vec3(positionLocal.y.negate(),positionLocal.x,rim.oneMinus())))
  const normal=normalViewGeometry,slope=sample.rg.sub(.5)
  const tilt=tangent.mul(slope.x).add(normal.cross(tangent).mul(slope.y))
  const weight=polished.mul(-.30).add(1).sub(wet.mul(.17))
  mat.normalNode=mix(normal,normal.add(tilt.mul(weight)).normalize(),rim)
}
