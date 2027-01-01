import {dolphinPlan} from './bridge-light.ts'
import {rande,halfSpan} from './navigation.ts'
import type {BufferAttribute} from 'three/webgpu'
import type {waterGrid} from './water-grid.ts'

const a=rande.bearing*Math.PI/180,s=Math.sin(a),c=Math.cos(a)
const width=2.5,probe=1.25

// Cada cara va en sentido antihorario en la planta XZ del puente.
// Los chaflanes de la zapata (pierSection) no son de 45°.
function plan(x:number,z:number,h:number,w:number,left:number,right:number,l=left,r=right){
  const points=[[-h+left,-w],[h-right,-w],[h,-w+r],[h,w-r],
    [h-right,w],[-h+left,w],[-h,w-l],[-h,-w+l]].map(([u,v])=>
    ({x:rande.x+(x+u)*s+(z+v)*c,z:rande.z-(x+u)*c+(z+v)*s}))
  return points.map((p,i)=>{
    const q=points[(i+1)%points.length],len=Math.hypot(q.x-p.x,q.z-p.z)
    return {...p,len,tx:(q.x-p.x)/len,tz:(q.z-p.z)/len,
      lo:Math.min(p.x,q.x)-width,hi:Math.max(p.x,q.x)+width,
      near:Math.min(p.z,q.z)-width,far:Math.max(p.z,q.z)+width}
  })
}
const {feet,half,cut}=dolphinPlan
export const walls=[...feet.flatMap(p=>plan(p.x,p.z,half,p.wide,cut+p.shift,cut-p.shift)),
  ...[-halfSpan,halfSpan].flatMap(x=>plan(x,0,11.5,17.5,1.15,1.15,1.75,1.75))]
const fade=(n:number)=>n>=1?1:n<=0?0:n*n*(3-2*n)

// Aproximación local de una pared vertical. La componente normal de
// pendiente se anula al pie en el límite lineal. La curvatura normal
// concentra algo de la cresta allí. Nada para agua plana o frente paralelo.
// Las tres sondas leen la misma fase antes de modificar un solo triángulo.
export function wallRise(minus:number,here:number,plus:number,d:number){
  const curvature=here-(plus+minus)*.5,slope=(plus-minus)/(2*probe)
  const pressure=.42*curvature-d*slope
  const f=1-(d/width)**2
  return pressure*f*f*f/Math.sqrt(1+(pressure/.18)**2)
}

// La compresión de la cresta airea una franja delgada y se deshace
// sobre un seno. No basta estar junto a la pared para que haya espuma.
export function wallFoam(minus:number,here:number,plus:number,d:number){
  const crest=here-(minus+plus)*.5
  const approach=Math.abs(plus-minus)/(2*probe)
  const breaker=fade((crest-.012)/.115)*(.68+.29*fade(approach/.19))
  return breaker*fade((1.18-Math.abs(d))/.95)
}

export function randeResaca({pos,water,cell,stride,footprint,surfaceY,lines}:ReturnType<typeof waterGrid>){
  const normal=water.attributes.normal,changed=new Set<number>()
  let delta:Float32Array|undefined
  const bubbles=new Map<number,number>()
  function step(cx:number,cz:number){
    const close=Math.abs(cx-rande.x)<120&&Math.abs(Math.abs(cz-rande.z)-halfSpan)<72
    if(!close&&!changed.size&&!bubbles.size)return
    const rise=delta??=new Float32Array(pos.count)
    let lo=pos.count,hi=-1
    for(const k of changed){
      normal.setXYZ(k,0,1,0)
      lo=Math.min(lo,k);hi=Math.max(hi,k);rise[k]=0
    }
    changed.clear()
    bubbles.clear()
    if(close)for(const face of walls){
      if(face.lo>cx+40||face.hi<cx-40||face.near>cz+40||face.far<cz-40)continue
      const {x,z,tx,tz,len}=face
      const left=cell(face.lo-cx,'x')+1,right=cell(face.hi-cx,'x')
      const near=cell(face.near-cz,'z')+1,far=cell(face.far-cz,'z')
      for(let j=near;j<=far;j++)for(let i=left;i<=right;i++){
        const k=j*stride+i
        if(footprint[k]>=2.4)continue
        const u=lines.xs[i],v=lines.zs[j],dx=cx+u-x,dz=cz+v-z
        const along=dx*tx+dz*tz,d=dx*tz-dz*tx
        if(along<=0||along>=len||Math.abs(d)>=width)continue
        const fx=u-d*tz,fz=v+d*tx
        const minus=surfaceY(fx-probe*tz,fz+probe*tx)!,here=surfaceY(fx,fz)!
        const plus=surfaceY(fx+probe*tz,fz-probe*tx)!
        const scale=fade(Math.min(along,len-along)/.85)*fade((2.4-footprint[k])/1.6)
        const value=wallRise(minus,here,plus,d)*scale
        const foam=wallFoam(minus,here,plus,d)*scale
        if(foam>.01&&foam>(bubbles.get(k)??0))bubbles.set(k,foam)
        // No sumar las dos condiciones de borde dentro de un chaflán.
        if(Math.abs(value)<=Math.max(1e-7,Math.abs(rise[k])))continue
        // La pendiente también cambia un vértice más allá, aunque el
        // agua en él no suba. Se incluyen los cuatro vecinos de la cruz.
        if(!rise[k])changed.add(k).add(k-1).add(k+1).add(k-stride).add(k+stride)
        rise[k]=value
      }
    }
    for(const k of changed){
      pos.setY(k,pos.getY(k)+rise[k])
      // sea-surface ya resta normal.xz a la pendiente de mar y estelas.
      const sx=(rise[k-1]-rise[k+1])/(pos.getX(k+1)-pos.getX(k-1))
      const sz=(rise[k-stride]-rise[k+stride])/(pos.getZ(k+stride)-pos.getZ(k-stride))
      normal.setXYZ(k,sx,1,sz)
      lo=Math.min(lo,k);hi=Math.max(hi,k)
    }
    if(hi>=lo){
      if('addUpdateRange'in normal)normal.addUpdateRange(3*lo,3*(hi-lo+1))
      normal.needsUpdate=true
    }
    if(!changed.size)return
    // Misma contribución en la flotación. Se mantiene excluida la estela
    // directa propia, solo vuelve su respuesta contra la pared.
    return (x:number,z:number)=>{
      const i=cell(x-cx,'x'),j=cell(z-cz,'z'),k=j*stride+i
      const u=(x-cx-lines.xs[i])/(lines.xs[i+1]-lines.xs[i])
      const v=(z-cz-lines.zs[j])/(lines.zs[j+1]-lines.zs[j])
      return u+v<=1?(1-u-v)*rise[k]+u*rise[k+1]+v*rise[k+stride]
        :(u+v-1)*rise[k+stride+1]+(1-u)*rise[k+stride]+(1-v)*rise[k+1]
    }
  }
  // La luz usa el primer canal. El exceso del segundo sobre el primero
  // solo existe junto a las caras de Rande. El resto del mar y la película
  // del casco mantienen los tres canales iguales. No hay otra textura.
  function aerate(tint:BufferAttribute){
    for(const [k,foam] of bubbles)tint.setY(k,tint.getX(k)+foam)
  }
  return Object.assign(step,{aerate})
}
