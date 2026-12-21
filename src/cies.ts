import * as T from 'three/webgpu'

// Rodas: the coastline and tree bases are queried on the same 32 m grid
// as the hull. The extent of the sandy reach was estimated from PNOA 1-4.
// No part of the wave wash is used as a depth or a tide observation.
export function buildCies(scene:T.Scene,height:(x:number,z:number)=>number){
  const island=new T.Group()
  island.name='Rodas · arenal y laderas'
  scene.add(island)
  let seed=35971
  function random(){
    seed=Math.imul(1664525,seed)+1013904223|0
    return (seed>>>0)/4294967296
  }
  // Find the eastern edge of the sand, avoiding the lagoon behind it.
  function shore(z:number){
    let x=-13700
    while(x>-14500&&height(x,z)===0)x-=4
    while(x<-13700&&height(x,z)>0)x+=.5
    return x
  }
  const sand:number[]=[],tones:number[]=[],faces:number[]=[]
  const foam:number[]=[],alpha:number[]=[],sheets:number[]=[]
  const edges:number[]=[]
  const dry=new T.Color(0xe7d8b4),damp=new T.Color(0x98876c)
  for(let i=0;i<=200;i++){
    const z=2010+i*4,x=shore(z)
    const taper=T.MathUtils.smoothstep(Math.min(i,200-i),0,16)
    edges.push(x)
    // Fade into the high beach, keeping the two headlands visible.
    for(let j=0;j<=16;j++){
      const u=x-3.2*j,y=height(u,z)
      const opacity=taper*(1-T.MathUtils.smoothstep(y,3,6))*
        (1-T.MathUtils.smoothstep(j,10,16))
      const color=damp.clone().lerp(dry,T.MathUtils.smoothstep(y,.04,.92))
      color.multiplyScalar(.93+random()*.1)
      tones.push(color.r,color.g,color.b,opacity)
      sand.push(u,y+.052,z)
      const k=i*17+j
      if(i&&j)faces.push(k-18,k-17,k-1,k-1,k-17,k)
    }
    for(let j=0;j<3;j++){
      foam.push(x,0,z)
      alpha.push(.87,.94,.93,j===1?.66*taper:0)
      const k=i*3+j
      if(i&&j)sheets.push(k-4,k-3,k-1,k-1,k-3,k)
    }
  }
  function strip(points:number[],colors:number[],indices:number[],lit:boolean){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,4))
    g.setIndex(indices)
    g.computeVertexNormals()
    const parameters={vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}
    const material=lit?new T.MeshStandardMaterial({...parameters,roughness:.97}):
      new T.MeshBasicMaterial(parameters)
    const mesh=new T.Mesh(g,material)
    island.add(mesh)
    return g.getAttribute('position')
  }
  strip(sand,tones,faces,true)
  const wash=strip(foam,alpha,sheets,false)

  // Localised clumps on the wooded slopes, with a clear gap for the lake.
  // Draw instanced trunk and irregular crowns only within viewing distance.
  const pine=new T.IcosahedronGeometry(1,1)
  const p=pine.attributes.position
  const color=new T.Color(),attrs:number[]=[]
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const n=Math.sin(x*40+y*73+z*11)
    p.setXYZ(i,x*(1+.13*n),y*(1+.12*n),z*(1+.11*n))
    const light=.67+.23*y+.1*n
    attrs.push(light,light,light)
  }
  pine.setAttribute('color',new T.Float32BufferAttribute(attrs,3))
  pine.computeVertexNormals()
  const tree=new T.Object3D(),canopies=new T.InstancedMesh(pine,
    new T.MeshStandardMaterial({vertexColors:true,roughness:1}),2200)
  const trunks=new T.InstancedMesh(new T.CylinderGeometry(.58,1,1,5),
    new T.MeshStandardMaterial({color:0x5c5140,roughness:1}),2200)
  let count=0
  for(const [cx,cz,r,w] of [[-14385,1670,273,380],[-14486,2895,345,286],[-14765,2420,168,400]]){
    for(let i=0;i<730;i++){
      const x=cx+(random()-.5)*r*2,z=cz+(random()-.5)*w*2,y=height(x,z)
      if(y<7||y>104||Math.hypot((x-cx)/r,(z-cz)/w)>.99)continue
      const h=6+10*random(),width=h*(.39+.24*random())
      tree.position.set(x,y+h*.27-1,z)
      tree.scale.set(.32,h*.68+3,.32)
      tree.rotation.y=random()*Math.PI*2
      tree.updateMatrix()
      trunks.setMatrixAt(count,tree.matrix)
      tree.position.y=y+h*.67
      tree.scale.set(width,h*(.28+.15*random()),width*.86)
      tree.updateMatrix()
      canopies.setMatrixAt(count,tree.matrix)
      color.setHex([0x445b3e,0x344636,0x586844,0x294537,0x717447][i%5])
      canopies.setColorAt(count,color)
      ++count
    }
  }
  trunks.count=canopies.count=count
  island.add(trunks,canopies)
  return (x:number,z:number,time:number,cx:number,cz:number,
    surface:(x:number,z:number)=>number|undefined)=>{
    const distance=Math.hypot(x+14300,z-2400)
    island.visible=distance<4700
    if(!island.visible)return
    for(let i=0;i<edges.length;i++){
      const v=2010+i*4
      const front=1.8+1.2*Math.sin(time*1.6+v*.075)+.48*Math.sin(time*3+v*.31)
      for(let j=0;j<3;j++){
        const u=edges[i]+front+(j-1)*(1.2+.5*Math.sin(time+v))
        wash.setXYZ(i*3+j,u,(surface(u-cx,v-cz)??0)+.07,v)
      }
    }
    wash.needsUpdate=true
  }
}
