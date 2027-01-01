import * as T from 'three/webgpu'
import {ivec2,mix,positionGeometry,smoothstep,step,textureLoad,uv,vec2} from 'three/tsl'
import {roadLength,roadTraffic} from './rande-traffic.ts'

// Una consulta por fragmento. Los vehículos de cada carril se separan
// más de 120 m en progresiva. Cada celda abarca menos de 49 m de X local.
// Si un chasis cruza el borde de celda, su matriz sirve a ambos lados.
const cols=32,rows=6,scale=cols/roadLength
export function trafficShadows(){
  const data=new Float32Array(cols*rows*4)
  const map=new T.DataTexture(data,cols,rows,T.RGBAFormat,T.FloatType)
  const lanes=roadTraffic.map(({z})=>(z>0?3:0)+(Math.abs(z)<4.6?0:Math.abs(z)<12?1:2))
  const column=(x:number)=>Math.max(0,Math.min(cols-1,Math.floor(x*scale+cols/2)))
  function project(bodies:T.InstancedMesh){
    // Las bases ocupan las posiciones pares del lote de carrocerías.
    // La primera columna de su matriz incluye el sentido y la pendiente.
    data.fill(0)
    const m=bodies.instanceMatrix.array
    for(let i=0;i<lanes.length;i++){
      const j=i*32,x=m[j+12],last=column(x+6)
      for(let k=column(x-6);k<=last;k++){
        const offset=4*(lanes[i]*cols+k)
        data[offset]=x
        data[offset+1]=m[j+14]
        data[offset+2]=m[j]
        data[offset+3]=m[j+2]
      }
    }
    map.needsUpdate=true
  }
  return {project,map}
}

export function trafficShade(map:T.DataTexture){
  const p=positionGeometry.xz,z=uv().y
  const lane=step(0,z).mul(3).add(step(4.6,z.abs())).add(step(12,z.abs()))
  const col=p.x.mul(scale).add(cols/2).floor().clamp(0,cols-1)
  const axle=textureLoad(map,ivec2(col,lane)),size=axle.zw.length()
  const dir=axle.zw.div(size.max(.01)),d=p.sub(axle.xy)
  const along=d.dot(dir),across=d.x.mul(dir.y).sub(d.y.mul(dir.x)).abs()
  const truck=step(7,size),width=truck.mul(.35).add(.90)
  const edges=vec2(along.abs().sub(size.mul(.5)),across.sub(width))
  const shade=smoothstep(-.45,.26,edges).oneMinus()
  // El tándem del camión queda a popa. Sus cubiertas tocan el asfalto
  // debajo de la misma franja que dibuja la goma del atlas del vehículo.
  const u=along.div(size.max(.01))
  const car=u.abs().sub(.319).abs()
  const pair=u.add(.37).abs().min(u.add(.237).abs()).min(u.sub(.393).abs())
  const tire=vec2(mix(car,pair,truck).mul(size),across.sub(width.mul(.93))).length()
  const contact=smoothstep(.09,.37,tire).oneMinus()
  return shade.x.mul(shade.y).mul(.72).add(contact.mul(.62)).min(.94).mul(step(1,size)).oneMinus()
}
