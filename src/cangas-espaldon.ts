import * as T from 'three/webgpu'
import {cameraViewMatrix,materialColor,mix,normalView,positionLocal,positionView,smoothstep,texture,vec2,vec3,vec4} from 'three/tsl'
import {alongDike,dikeCangas} from './cangas.ts'
import {landTile} from './land-cover.ts'
import {noise} from './noise.ts'

type Stores={from:number,pitch:number,count:number,depth:number,eaves:number}

// Sección en metros. La cara exterior está en Z = 0. Las esquinas del
// zócalo y de la albardilla se biselan para que recojan la luz rasante.
function facing({pitch,count,eaves}:Stores){
  const h=eaves+1.1
  // Altura, saliente y luz ambiente en el encuentro de los planos.
  const edge=[
    [0,-.18,.46],[0,.027,.59],[.38,.027,.85],[.416,0,.81],[.47,0,.88],
    [1.1,0,1],[h-.47,0,1],[h-.24,0,.65],[h-.24,.077,.55],
    [h-.215,.1,.74],[h-.03,.1,1],[h,.07,1.09],[h,-.18,.95]
  ]
  const pos:number[]=[],col:number[]=[],index:number[]=[]
  const concrete=new T.Color(0xa39f95)
  function point(x:number,y:number,z:number,gain:number){
    pos.push(x,y,z)
    col.push(Math.round(255*concrete.r*gain),Math.round(255*concrete.g*gain),Math.round(255*concrete.b*gain),255)
  }
  function quad(){
    const i=pos.length/3
    index.push(i,i+1,i+2,i+2,i+1,i+3)
  }
  for(let i=0;i<count;i++){
    const a=(i-count/2)*pitch,b=a+pitch
    // Las dos caras contiguas comparten la arista hundida de la junta.
    const light=.89+.22*noise(i,31)
    const columns=[[a,i===0?0:.038],[a+.06,0],[b-.06,0],[b,i===count-1?0:.038]]
    for(let j=1;j<edge.length;j++){
      for(let k=1;k<columns.length;k++){
        quad()
        for(const r of [j-1,j])for(const c of [k-1,k]){
          const [y,z,shade]=edge[r],[x,gap]=columns[c]
          point(x,y,z-gap,light*shade*(gap ? .52 : 1))
        }
      }
      // Los extremos vuelven sobre el núcleo que se ve desde la dársena.
      if(j===1||j===edge.length-1)continue
      for(const sign of [-1,1]){
        if(i!==(sign===1?count-1:0))continue
        quad()
        for(const r of [j-1,j]){
          const [y,z,shade]=edge[r]
          for(const d of sign===1?[z,-.18]:[-.18,z])point(sign*count*pitch/2,y,d,light*shade)
        }
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  // En WebGPU el paso de un atributo por vértice ha de ser múltiplo de cuatro bytes.
  g.setAttribute('color',new T.Uint8BufferAttribute(col,4,true))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

function finish(h:number){
  const m=new T.MeshStandardNodeMaterial({vertexColors:true})
  // La misma textura de relieve que ya usa el puerto. La escala corta
  // da el árido. El lavado cuelga de la coronación y se rompe al bajar.
  const t=landTile('roca'),p=positionLocal,y=p.y.add(p.z)
  const grain=texture(t,vec2(p.x,y).div(2.9))
  const wash=texture(t,vec2(p.x.div(31.4),y.div(13.6)))
  const runoff=texture(t,vec2(p.x.div(11.3),y.div(87.5))).b
  const stain=smoothstep(.44,.75,runoff).mul(smoothstep(.34,h-.22,p.y))
  // El pie queda por encima de la marea. El salitre y la humedad residual
  // se concentran sobre la escollera, con un límite roto por el roción.
  const foot=p.y.add(wash.b.sub(.48).mul(1.9)).add(grain.b.sub(.47).mul(.46))
  const dry=smoothstep(.15,.96,foot)
  const salt=smoothstep(.39,.74,foot).mul(smoothstep(.75,1.06,foot).oneMinus())
  const tone=mix(vec3(.42,.46,.39),vec3(1),dry).add(salt.mul(.17))
    .mul(mix(vec3(1),vec3(.58,.53,.44),stain))
  const light=grain.b.mul(.41).add(wash.b.mul(.57)).add(.54)
  const near=smoothstep(380,710,positionView.length()).oneMinus()
  m.colorNode=materialColor.rgb.mul(mix(vec3(.88),tone.mul(light),near))
  m.roughnessNode=dry.mul(.26).add(grain.b.mul(.16)).add(.51)
  const {s,c}=dikeCangas[0],d=grain.rg.sub(.5).mul(.16)
  const slope=vec3(d.x.mul(c),d.y,d.x.mul(s))
  m.normalNode=normalView.add(cameraViewMatrix.mul(vec4(slope,0)).xyz).normalize()
  return m
}

export function espaldon(stores:Stores,base:number){
  const {from,count,pitch,depth,eaves}=stores
  const {x,z}=alongDike(0,from+count*pitch/2,depth/2+.30)
  const {s,c}=dikeCangas[0],lod=new T.LOD()
  lod.name='Cangas · espaldón'
  lod.position.set(x,base,z)
  lod.rotation.y=Math.atan2(-s,c)
  lod.addLevel(new T.Mesh(facing(stores),finish(eaves+1.1)),0)
  lod.addLevel(new T.Group(),780,.08)
  return lod
}
