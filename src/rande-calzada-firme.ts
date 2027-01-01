import * as T from 'three/webgpu'
import {attribute,fwidth,mix,normalGeometry,positionGeometry,smoothstep,texture,uv,varying,vec2,vec3} from 'three/tsl'
import {nightfall} from './daylight.ts'
import {lowLight,mastLight} from './rande-calzada-luces.ts'
import {trafficShade} from './rande-calzada-sombra.ts'

// Dos mapas de un canal de 16 KiB cada uno, sin descarga.
function tile(data:Uint8Array,width:number){
  const map=new T.DataTexture(data,width,data.length/width,T.RedFormat)
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

function aggregate(){
  const data=new Uint8Array(128*128)
  let seed=4333
  for(let i=0;i<data.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    data[i]=seed>>>24
  }
  return tile(data,128)
}

// Los dos pliegues del perfil metálico, su soporte y sus fijaciones
// comparten una tira de cuatro metros. Solo en los paños verticales.
export function railFinish(unit:T.BoxGeometry,parts:readonly {rail?:[number,number]}[]){
  const rail=new T.InstancedBufferAttribute(new Float32Array(parts.length*2),2)
  parts.forEach(({rail:span},i)=>{if(span)rail.setXY(i,...span)})
  unit.setAttribute('roadRail',rail)
  const data=new Uint8Array(256*64)
  for(let y=0;y<64;y++)for(let x=0;x<256;x++){
    const rib=y%22,post=Math.abs(x%128-64)
    const fold=rib<4?93:rib<10?151:rib<17?217:183
    let tone=y<13?71:fold
    if(post<6)tone=post<5?145:96
    if(post<2&&Math.abs(rib-13)<2)tone=rib<13?61:252
    data[y*256+x]=tone
  }
  const m=new T.MeshStandardNodeMaterial()
  const line=attribute('roadRail','vec2')
  const along=mix(line.x,line.y,positionGeometry.x.add(.5)).div(4)
  const side=varying(normalGeometry.z.abs().mul(line.y.sub(line.x).min(1)))
  const finish=texture(tile(data,256),varying(vec2(along,positionGeometry.y.add(.5)))).r
  m.colorNode=vec3(mix(1,finish.mul(1.28),side))
  m.roughnessNode=mix(.79,.49,side)
  m.metalnessNode=side.mul(.38)
  return m
}

export function roadFinish(shadows:T.DataTexture){
  const m=new T.MeshStandardNodeMaterial()
  const coat=attribute('roadSkin','vec4'),paved=coat.w.negate().max(0),glass=coat.w.max(0)
  const st=uv(),x=st.x,z=st.y.abs(),soft=fwidth(st).mul(.55).max(.01)
  const outer=smoothstep(12,14,z)
  // Extremos continuos en cada vía y una separación de carriles por
  // sentido en la original. Medidas de pintura aproximadas del PNOA.
  const border=z.sub(.76).abs().min(z.sub(8.44).abs()).min(z.sub(16.46).abs()).min(z.sub(19.96).abs())
  const stroke=x.div(17.25).add(.5).fract().sub(.5).abs().mul(17.25)
  const gap=smoothstep(soft.x.negate(),soft.x,stroke.sub(2.7))
  const line=border.min(z.sub(4.6).abs().add(gap))
  const paint=smoothstep(soft.y.negate(),soft.y,line.sub(.078)).oneMinus()
    .mul(smoothstep(.10,.65,soft.y).oneMinus())
  const tile=aggregate(),fine=texture(tile,st.div(3.8)).r,coarse=texture(tile,st.div(17.1)).r
  const centre=z.sub(2.65).abs().min(z.sub(6.55).abs()).min(z.sub(18).abs())
  const wheel=smoothstep(.08,.45,centre.sub(.84).abs()).oneMinus()
  const wear=fine.mul(.44).add(coarse.mul(.19)).add(.735).sub(wheel.mul(.13))
  const edge=z.sub(.33).min(z.sub(9.14).abs()).min(z.sub(14.82).abs()).min(z.sub(21.19).abs())
  const occlusion=smoothstep(.02,.8,edge).mul(.34).add(.66).mul(trafficShade(shadows))
  const tarmac=mix(vec3(.052,.061,.074),vec3(.61,.60,.55),paint).mul(wear).mul(occlusion)
  m.colorNode=mix(coat.rgb,tarmac,paved)
  m.roughnessNode=mix(.47,fine.mul(.28).add(.69).sub(wheel.mul(.09)).sub(paint.mul(.18)),paved)
  m.metalnessNode=paved.oneMinus().mul(glass.oneMinus()).mul(.48)

  // Aproximación suave del solape entre dos haces consecutivos, sin
  // introducir centenares de luces o pasadas. El ritmo sigue las curvas.
  const {central,intervals,access,origin}=mastLight
  const d=x.sub(origin).abs(),limit=central*intervals
  const phase=d.min(limit).div(central).add(d.sub(limit).max(0).div(access))
  const high=phase.mul(2*Math.PI).cos().mul(.31).add(.64).mul(z.sub(mastLight.z).abs().mul(-.065).add(1))
  const low=x.mul(2*Math.PI/lowLight.pitch).cos().mul(-.27).add(.81)
    .mul(z.sub(lowLight.z).mul(-.122).add(1))
  const pool=mix(high,low,outer).mul(.78)
  const shine=glass.mul(4.6).add(tarmac.mul(pool).mul(paved))
  m.emissiveNode=vec3(1,.925,.825).mul(shine).mul(nightfall)
  return m
}
