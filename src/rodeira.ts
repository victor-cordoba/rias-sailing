import * as T from 'three/webgpu'
import {inland} from './tide'
import {noise} from './noise'

// Eastern beach of Cangas. Find the first dry triangle looking north
// across the PNOA sand arc. The wet band and nearshore colour are scenic.
export function rodeira(scene:T.Scene,height:(x:number,z:number)=>number){
  const west=-4100,east=-3140,steps=(east-west)/4
  const coast=new Float32Array(steps+1)
  const pos:number[]=[],tint:number[]=[],faces:number[]=[]
  const colour=new T.Color(),sand=new T.Color(0xe1cda3),wet=new T.Color(0x93856d)
  const n=16
  for(let i=0;i<=steps;i++){
    const x=west+i*4
    let z=-1472
    while(z>-2250&&height(x,z)===0)z-=4
    while(z<-1472&&height(x,z)>0)z+=.25
    coast[i]=z
    const fade=T.MathUtils.smoothstep(Math.min(i,steps-i),0,14)
    for(let j=0;j<=n;j++){
      const v=z-j*3,h=height(x,v)
      const pale=T.MathUtils.smoothstep(h,0,1.2)
      colour.copy(wet).lerp(sand,pale).multiplyScalar(.82+.22*noise(x/9,v/4))
      const alpha=fade*(1-T.MathUtils.smoothstep(h,2.3,5.6))*(1-T.MathUtils.smoothstep(j,9,n))
      tint.push(colour.r,colour.g,colour.b,alpha)
      pos.push(x,h+.078,v)
      const k=i*(n+1)+j
      if(i&&j)faces.push(k-n-2,k-1,k-n-1,k-n-1,k-1,k)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(tint,4))
  g.setIndex(faces)
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({
    vertexColors:true,transparent:true,depthWrite:false,roughness:.98,side:T.DoubleSide
  }))
  mesh.name='Areal de Rodeira'
  scene.add(mesh)
  const reference=coast.slice()
  const colors=g.getAttribute('color')
  let lastLevel=0
  function update(level:number){
    if(level===lastLevel)return
    lastLevel=level
    for(let i=0;i<=steps;i++){
      coast[i]=reference[i]-inland(height,west+i*4,reference[i],0,-1,level,48)
    }
    for(let i=0;i<colors.count;i++){
      const rise=pos[i*3+1]-.078-level
      const darken=level===0?1:.57+.43*T.MathUtils.smoothstep(rise,.12,1.12)
      colors.setXYZ(i,tint[i*4]*darken,tint[i*4+1]*darken,tint[i*4+2]*darken)
    }
    colors.needsUpdate=true
  }
  function wash(x:number,z:number){
    if(!mesh.visible||x<west||x>east)return 0
    const i=(x-west)/4,k=Math.min(steps-1,Math.floor(i))
    const offset=z-(coast[k]+(coast[k+1]-coast[k])*(i-k))
    if(offset<0||offset>150)return 0
    return T.MathUtils.smoothstep(Math.min(i,steps-i),0,16)*(1-T.MathUtils.smoothstep(offset,0,150))
  }
  return {mesh,wash,update}
}
