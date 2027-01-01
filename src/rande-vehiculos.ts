import * as T from 'three/webgpu'
import {attribute,texture,uv,vec2,vec3,vec4} from 'three/tsl'
import {approach} from './approach.ts'
import {nightfall} from './daylight.ts'
import {roadLength,roadTraffic,roadY,trafficX} from './rande-traffic.ts'

// Carrocería, lunas, bastidor, caja de carga y cabina comparten un atlas.
// Cada pieza mira hacia +X. Los faros van en el frontal y los pilotos en
// la cara opuesta. El propio pretil oculta los bajos al mirarlos desde el mar.
const width=512,row=64,height=5*row,lateral=328,end=82
function finish(){
  const colour=new Uint8Array(width*height*4),surface=new Uint8Array(colour.length)
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const part=Math.floor(y/row),v=((y%row)+.5)/row
    const side=x<lateral,back=!side&&x<lateral+end,top=x>=lateral+2*end,front=!side&&!back&&!top
    const u=side?(x+.5)/lateral:((x-lateral)%end+.5)/end,rim=Math.min(u,1-u)
    const lower=part===0||part===2,truck=part>=2
    let tint=top?255:237,paint=0,rough=104,red=0,white=0,alpha=255
    function trim(rgb:number,gloss=146){
      paint=rgb
      rough=gloss
      tint=0
    }
    function light(rear:boolean){
      trim(rear?0xb72b18:0xeae6d8,58)
      if(rear)red=255
      else white=255
    }
    if(x>=width-10){
      // Dos bandas en los planos de los ejes. Desde detrás se distinguen
      // las ruedas contra el asfalto, separadas del parachoques.
      alpha=lower&&Math.abs(v-.5)>.35?255:0
      trim(0x191a1d,198)
    }else if(lower&&!top){
      const h=v*(truck?1.52:1)
      if(truck&&(!side||u<.8))trim(v<.47?0x25262a:0x56585a)
      if(h<.21)alpha=0
      else if(h<.31)trim(0x242831)
      if(side){
        const radius=truck?.485:.326
        const dx=truck?10*Math.min(Math.abs(u-.13),Math.abs(u-.263),Math.abs(u-.893))
          :4.5*Math.min(Math.abs(u-.181),Math.abs(u-.819))
        const d=Math.hypot(dx,h-radius)/radius
        if(d<1.09){
          alpha=255
          const tyre=d>1?0x0f1114:d>.92?0x17171a:0x27272a
          const hub=d>.56?0x999898:d>.42?0x4b4c50:d>.23?0x7b7e82:0xb5b4af
          trim(d>.64?tyre:hub,d>.64?196:85)
        }else if(!truck){
          if(Math.abs(u-.444)<.004||Math.abs(u-.715)<.004)trim(0x32333a)
          if(Math.abs(h-.825)<.029&&(Math.abs(u-.48)<.02||Math.abs(u-.263)<.02))trim(0x55585e)
        }
        if(rim<.044&&Math.abs(h-.69)<.078)light(u<.5)
      }else{
        if(front&&rim>.25&&h>.36&&h<(truck?1.37:.655))trim(y%4===0?0x545457:0x1a1d21)
        if(back){
          if(rim>.245&&h>.42&&h<.667||h>.812&&h<.838)trim(0x30343b)
          if(rim>.352&&Math.abs(h-.535)<.064)trim(0xdadbd2)
          if(h>.355&&h<.402&&rim<.17)trim(0x872722)
        }
        if(rim>.033&&rim<.231&&Math.abs(h-.69)<.097-.28*rim)light(back)
      }
    }else if(part===3&&!top){
      if(v<.061||v>.948||rim<.018)trim(0x828686)
      else if(back&&(Math.abs(u-.5)<.018||Math.abs(rim-.206)<.024))trim(0x6b7379)
      else if(side&&x%18<3)tint=x%18===2?252:194
      if((back&&rim<.09||side&&u<.032)&&v>.866&&v<.938)light(true)
    }else if(!top){
      const glass=part===1?v>.055&&v<.763:!back&&v>.25&&v<.672
      if(glass&&rim>.05){
        trim(v>.55?0x415262:0x202c38,48)
        // Corregir el estrechamiento de las lunas por encima de las
        // puertas. El montante cruza los dos triángulos sin quebrarse.
        const rise=v/.763
        const along=u-.26*Math.min(u,rise)+.12*Math.max(0,rise-u)
        if(side&&Math.abs((truck?u:along)-(truck?.32:.48))<.022)trim(0x12181e)
        if(back&&!truck&&Math.abs(v-.18)<.014&&rim>.38)trim(0x11171d)
      }
      if(part===4){
        if(front&&v<.21&&rim>.14)trim(0x313438)
        if(side&&Math.abs(u-.27)<.05&&Math.abs(v-.151)<.019)trim(0x2d2f34)
        if((front&&rim>.045&&rim<.142||side&&u>.93)&&v>.703&&v<.769)light(false)
      }
    }
    const p=(y*width+x)*4
    colour[p]=paint>>>16
    colour[p+1]=paint>>>8
    colour[p+2]=paint
    colour[p+3]=alpha
    surface[p]=tint
    surface[p+1]=rough
    surface[p+2]=red
    surface[p+3]=white
  }
  function atlas(data:Uint8Array){
    const map=new T.DataTexture(data,width,height)
    map.magFilter=T.LinearFilter
    map.minFilter=T.LinearMipmapLinearFilter
    map.generateMipmaps=true
    map.needsUpdate=true
    return map
  }
  const albedo=atlas(colour)
  albedo.colorSpace=T.SRGBColorSpace
  const coat=attribute('roadCoat','vec4'),st=uv().add(vec2(0,coat.w))
  const rgb=texture(albedo,st),code=texture(atlas(surface),st)
  const mat=new T.MeshStandardNodeMaterial({alphaTest:.43})
  // Interpolar los colores ya ponderados evita un borde blanco entre
  // los cristales y la pintura cuando los texeles se funden a distancia.
  mat.colorNode=vec4(rgb.rgb.add(coat.rgb.mul(code.r)),rgb.a)
  mat.roughnessNode=code.g
  mat.metalnessNode=code.r.mul(.15)
  mat.emissiveNode=vec3(1.38,.008,.003).mul(code.b).add(vec3(6,5.2,4.3).mul(code.a)).mul(nightfall)
  return mat
}

// Secciones a distinta altura, de la zaga al morro, con su semianchura.
// Duplicar las aristas entre caras conserva los pliegues y la escala de la chapa.
type Section=[number,number,number,number]
function body(sections:Section[],axles:readonly number[]=[-.319,.319]){
  const positions:number[]=[],coords:number[]=[],index:number[]=[]
  const rings=sections.map(([h,a,b,d])=>[[a,h,-d],[a,h,d],[b,h,d],[b,h,-d]])
  function face(points:number[][],side:number){
    const offset=positions.length/3
    for(const [x,y,z] of points){
      positions.push(x,y,z)
      // Los anchos de la base y de la caja son distintos. Fijar siempre
      // las UV en sus esquinas mantiene rectos los nervios verticales.
      const u=side===5?width-5:side===4?width-15:side%2?(x<0?1:lateral-1):lateral+(side===0?0:end)+(z<0?1:end-1)
      const v=side===5?.5+z:(y+.5)/(sections[sections.length-1][0]+.5)
      coords.push(u/width,(1+(row-2)*v)/height)
    }
    if(side===3)index.push(offset,offset+1,offset+3,offset+1,offset+2,offset+3)
    else index.push(offset,offset+1,offset+2,offset,offset+2,offset+3)
  }
  for(let i=1;i<rings.length;i++)for(let j=0;j<4;j++){
    const k=(j+1)%4
    face([rings[i-1][j],rings[i-1][k],rings[i][k],rings[i][j]],j)
  }
  for(const x of axles){
    const z=.469*Math.sign(x)
    face([[x,-.5,z],[x,-.5,-z],[x,-.22,-z],[x,-.22,z]],5)
  }
  face(rings[rings.length-1],4)
  const g=new T.BufferGeometry()
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  g.computeVertexNormals()
  return g
}

// La misma topología permite alternar las dos líneas de techo y la caja
// sin un lote por modelo. Los pesos se suben una vez al crear el puente.
function chassis(){
  const lower=body([[-.5,-.487,.479,.469],[.19,-.5,.5,.5],[.395,-.487,.461,.476]])
  const shapes=[
    body([[-.5,-.5,.5,.5],[.31,-.328,.237,.446],[.5,-.271,.166,.421]]),
    body([[-.5,-.5,.5,.5],[.31,-.438,.246,.453],[.5,-.38,.187,.427]]),
    body([[-.5,-.5,.5,.5],[.384,-.5,.5,.5],[.5,-.499,.499,.498]]),
    body([[-.5,-.491,.487,.469],[.19,-.5,.5,.5],[.395,-.496,.485,.492]],[-.37,.393])
  ]
  lower.morphTargetsRelative=true
  for(const key of ['position','normal'] as const){
    const base=lower.attributes[key].array
    lower.morphAttributes[key]=shapes.map(shape=>new T.Float32BufferAttribute(
      shape.attributes[key].array.map((x,i)=>x-base[i]),3))
  }
  return lower
}

export function buildVehicles(bridge:T.Group,project?:(bodies:T.InstancedMesh)=>void){
  const mat=finish()
  function batch(name:string,g:T.BufferGeometry,n:number){
    const mesh=new T.InstancedMesh(g,mat,n)
    mesh.name=name
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.boundingSphere=new T.Sphere(new T.Vector3(0,roadY,0),roadLength/2+12)
    const coat=new T.InstancedBufferAttribute(new Float32Array(n*4),4)
    g.setAttribute('roadCoat',coat)
    function paint(i:number,hex:number,part:number){
      const c=new T.Color(hex)
      coat.setXYZW(i,c.r,c.g,c.b,part*row/height)
    }
    return {mesh,paint}
  }
  const traffic=batch('Rande · carrocerías y techos',chassis(),roadTraffic.length*2)
  const cabs=batch('Rande · cabinas',body([
    [-.5,-.5,.493,.48],[-.254,-.5,.5,.5],[.273,-.481,.355,.482],[.5,-.453,.018,.421]
  ],[]),roadTraffic.filter(v=>v.truck).length)
  bridge.add(traffic.mesh)
  traffic.mesh.add(cabs.mesh)
  const choice=new T.Mesh(traffic.mesh.geometry,mat),weights=choice.morphTargetInfluences!
  const paints=[0x39516a,0xe2e1d9,0x963b34,0x393c41,0xafb6ba,0xb8b1a3,0x34403e]
  let cab=0
  roadTraffic.forEach(({truck},i)=>{
    const enamel=paints[i%paints.length]
    traffic.paint(i*2,enamel,truck?2:0)
    traffic.paint(i*2+1,truck?0xe2e2db:enamel,truck?3:1)
    weights.fill(0)
    if(truck)weights[3]=1
    traffic.mesh.setMorphAt(i*2,choice)
    weights[3]=0
    weights[truck?2:i%2]=1
    traffic.mesh.setMorphAt(i*2+1,choice)
    if(truck)cabs.paint(cab++,enamel,4)
  })
  traffic.mesh.morphTexture!.needsUpdate=true

  // Se conservan los dos anclajes por vehículo de rande-video-trafico
  // y la posición de escucha de cada carril en rande-audio.
  const vehicle=new T.Object3D()
  let lastTime=NaN
  function animate(time:number){
    if(time===lastTime)return
    lastTime=time
    let cab=0
    roadTraffic.forEach(({start,z,speed,truck},i)=>{
      const q=approach(trafficX(start,speed,time),z),y=roadY+q.rise
      vehicle.rotation.set(0,q.yaw,q.pitch,'YXZ')
      if(speed<0)vehicle.rotateY(Math.PI)
      vehicle.scale.set(truck?10:4.5,truck?1.7:1.12,truck?2.5:1.8)
      vehicle.position.set(q.x,y+(truck?.85:.56),q.z)
      vehicle.updateMatrix()
      traffic.mesh.setMatrixAt(i*2,vehicle.matrix)
      vehicle.scale.set(truck?7.8:3.16,truck?2.3:.57,truck?2.5:1.65)
      vehicle.position.y=y+(truck?2.67:1.27)
      vehicle.translateX(truck?-1:-.2)
      vehicle.updateMatrix()
      traffic.mesh.setMatrixAt(i*2+1,vehicle.matrix)
      if(truck){
        vehicle.scale.set(2.02,2.25,2.38)
        vehicle.position.set(q.x,y+2.56,q.z)
        vehicle.translateX(3.96)
        vehicle.updateMatrix()
        cabs.mesh.setMatrixAt(cab++,vehicle.matrix)
      }
    })
    traffic.mesh.instanceMatrix.needsUpdate=true
    cabs.mesh.instanceMatrix.needsUpdate=true
    project?.(traffic.mesh)
  }
  animate(0)
  return animate
}
