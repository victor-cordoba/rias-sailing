import * as T from 'three/webgpu'
import {salgueironMouths} from './cangas-salgueiron.ts'
import {peirao} from './cangas-salgueiron-site.ts'
import {moonlit} from './daylight.ts'
import {noise} from './noise.ts'
import {foamAlpha,foamSheet} from './spindrift.ts'
import {squall} from './storm.ts'

type Height=(x:number,z:number)=>number
const smooth=T.MathUtils.smoothstep

// Cada salida y su franja de escorrentía caben en un triángulo del
// terreno de 8 m. Prolongar ese plano cuando la consulta de tierra queda
// recortada a cero. Con el seno de una ola se ve la parte de debajo.
export function spillways(land:Height){
  return salgueironMouths().map(({x,z,angle,lip,y})=>{
    const c=Math.cos(angle),s=Math.sin(angle)
    const h=land(x,z),du=2*(land(x+.5*c,z-.5*s)-h),dv=land(x+s,z+c)-h
    return {x,z,c,s,lip,y,bank:(u:number,v:number)=>h+du*u+dv*v}
  })
}

// Versión pequeña de la espuma de las rompientes. El mismo mapa se
// estira a lo largo de los hilos de agua y se abre al llegar al mar.
function flecks(){
  const w=32,h=64,bytes=new Uint8Array(w*h*4).fill(255)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)
    bytes[4*(j*w+i)+3]=Math.round(255*foamAlpha(i/(w-1),j/h))
  const map=new T.DataTexture(bytes,w,h)
  map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

function streams(scene:T.Scene,land:Height){
  const mouths=spillways(land),drops=18
  const faces:number[]=[]
  let n=0
  function strip(across:number,along:number){
    for(let i=1;i<=along;i++)for(let j=1;j<=across;j++){
      const k=n+i*(across+1)+j,r=k-across-1
      faces.push(r-1,r,k,k,k-1,r-1)
    }
    n+=(across+1)*(along+1)
  }
  for(const _ of mouths){
    for(let i=0;i<3;i++)strip(6,10)
    strip(6,8)
    strip(6,8)
    strip(10,7)
    for(let j=0;j<drops;j++){faces.push(n,n+1,n+2);n+=3}
  }
  const perMouth=faces.length/mouths.length
  const g=new T.BufferGeometry()
  function attribute(name:string,size:number){
    const a=new T.BufferAttribute(new Float32Array(n*size),size).setUsage(T.DynamicDrawUsage)
    g.setAttribute(name,a)
    return a
  }
  const pos=attribute('position',3),uv=attribute('uv',2),rgba=attribute('color',4)
  g.setIndex(faces)
  g.boundingSphere=new T.Sphere(new T.Vector3(mouths[0].x+1,1,(mouths[0].z+mouths[1].z)/2),10)
  const material=moonlit(new T.MeshBasicMaterial({map:flecks(),vertexColors:true,
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}))
  const mesh=new T.Mesh(foamSheet(g),material)
  mesh.name='Salgueirón · desagües'
  scene.add(mesh)

  function draw(time:number,sea:Height,raining:boolean,fade:number){
    let k=0,active=0
    // Recreación de las fotos de 2013. El segundo caudal es intermitente.
    // En el chubasco, la descarga sigue con retraso a la lluvia del juego.
    const rain=raining?.22+.22*squall(time-9):0
    for(let i=0;i<mouths.length;i++){
      const {x,z,c,s,lip,y,bank}=mouths[i]
      const water=(u:number,v:number)=>sea(x+u*c+v*s,z-u*s+v*c)
      const flow=i?.69*smooth(noise(time/29,5),.19,.85):.68+.16*noise(time/12,7)
      const power=Math.min(1,flow+rain)*smooth(y-water(lip,0),0,.22)
      if(power<.001)continue
      active++
      function point(u:number,v:number,h:number,a:number,b:number,luma:number,alpha:number){
        pos.setXYZ(k,x+u*c+v*s,h,z-u*s+v*c)
        uv.setXY(k,a,b)
        rgba.setXYZW(k++,.8*luma,.95*luma,luma,alpha)
      }
      // Primer contacto de la parábola con la ola o el talud.
      const speed=.37+.44*power
      let lo=0,hi=.55
      for(let j=0;j<10;j++){
        const t=(lo+hi)/2,u=lip+speed*t
        if(y-4.905*t*t>Math.max(bank(u,0),water(u,0)))lo=t
        else hi=t
      }
      const hit=lip+speed*hi,flight=hi
      lo=hi=hit
      if(bank(hit,0)>water(hit,0)){
        hi=2.35
        for(let j=0;j<9;j++){
          const u=(lo+hi)/2
          if(bank(u,0)>water(u,0))lo=u
          else hi=u
        }
      }
      const shore=hi,phase=time*.84%1
      // Una lámina arqueada y dos venas menores. La irregularidad viaja
      // con el agua desde el umbral, según el instante de salida.
      for(let strand=0;strand<3;strand++)for(let row=0;row<=10;row++){
        const f=Math.max(0,(row-1)/9),t=f*flight
        const a=16*(time-t)+i*11+strand*4.1
        const width=(strand?.069:.3)*Math.sqrt(power)*(1+.14*f+.09*Math.sin(a))
        const mid=(strand===1?-.124:strand===2?.134:0)+f*.034*Math.sin(a*.51)
        for(let j=0;j<=6;j++){
          const q=j/6,b=2*q-1
          const u=row?lip+speed*t+f*((strand?.036:-.01)-.026*b*b+.017*Math.sin(a+5*q)):.024
          const v=mid+width*b
          // Cada extremo toca su propia cota, incluso en el lado bajo
          // del talud o al pasar una cresta oblicua.
          const h=row===10?Math.max(bank(u,v),water(u,v))-.007:
            y+.012-4.905*t*t+.009*Math.sin(a+7*q)
          point(u,v,h,q,.84*t-phase+.1*strand+.05*Math.cos(q*11),
            .37+.58*f+.18*Math.cos(a*.73+j),power*(strand?.74:.86))
        }
      }
      // Escorrentía pegada al talud, hasta donde entra el mar en ese
      // fotograma. La franja seca desaparece con la subida de la marea.
      const run=power*smooth(shore-hit,0,.08)
      for(let film=0;film<2;film++)for(let row=0;row<=8;row++)for(let j=0;j<=6;j++){
        const f=row/8,q=j/6
        const u=hit-.12+f*(shore-hit+.2)+.028*(1-f)*Math.sin(12*q+time*3)
        const ripple=Math.sin(9*u+3*q-time*6)
        const width=(film?.31:.42)+.11*f+.035*ripple
        const v=(2*q-1)*width*Math.sqrt(power)+f*.048*Math.sin(6*u+3.4)
        const rock=bank(u,v),waterline=water(u,v)
        const reach=run*smooth(u-hit,-.12,.024)
        if(!film)point(u,v,rock+.006,q,.86+u*.31,.033,reach)
        else {
          const froth=Math.max(0,1-Math.abs(u-hit)*5)
          point(u,v,Math.max(rock,waterline)+.013+.021*froth,q,u*.47-phase+.08*ripple,
            .76+.15*ripple+.24*froth,reach*(.74-.35*f))
        }
      }
      // La mancha de burbujas se ensancha en el agua. La propia cara
      // de la costa oculta las que quedarían tierra adentro.
      for(let row=0;row<=7;row++)for(let j=0;j<=10;j++){
        const f=row/7,q=j/10
        const u=shore+.92*f+.052*Math.sin(time*3+j)-.036
        const v=(2*q-1)*(.51+1.06*Math.sqrt(f))*Math.sqrt(power)
        point(u,v,water(u,v)+.016,q,f*.76-time*.23%1+.13*Math.sin(8*q+time),1,
          power*(1-f)*.8)
      }
      // Gotas al rebotar, con el mismo origen que la caída.
      for(let j=0;j<drops;j++){
        const rate=3.6+j*.14,age=(time*rate+j*.382)%1
        const cross=Math.cos(j*5),end=hit+.16+.25*Math.sin(j*12.93)
        const origin=Math.max(bank(hit,.21*cross),water(hit,.21*cross))
        const finish=Math.max(bank(end,.39*cross),water(end,.39*cross))
        const u=hit+age*(end-hit),v=(.21+.18*age)*cross
        const h=origin+age*(finish-origin)+4.905*age*(1-age)*power/rate**2
        const mist=power*Math.sin(Math.PI*age)
        point(u,v-.005,h,0,.12,1,0)
        point(u,v+.005,h,1,.12,1,0)
        point(u+.004,v,h+.015,.5,.18,1,mist)
      }
    }
    mesh.visible=active>0
    g.setDrawRange(0,active*perMouth)
    if(active){
      material.opacity=fade
      pos.needsUpdate=uv.needsUpdate=rgba.needsUpdate=true
    }
  }
  return {mesh,draw}
}

export function salgueironWater(scene:T.Scene,land:Height){
  let local:ReturnType<typeof streams>|undefined
  return (cx:number,cz:number,time:number,sea:Height,raining:boolean)=>{
    const d2=(cx-peirao.x)**2+(cz-peirao.z-17)**2
    if(d2>=400**2){
      if(local)local.mesh.visible=false
      return
    }
    local??=streams(scene,land)
    local.draw(time,sea,raining,1-smooth(d2,280**2,400**2))
  }
}
