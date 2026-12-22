// Deterministic geometry check when a GPU is unavailable. Uses Three
// matrices, actual triangles and instance transforms. No TSL evaluation,
// browser, HDR, shadow maps, postprocessing or performance measurement.
import * as T from 'three/webgpu'

const linear=Float32Array.from({length:256},(_,i)=>T.ColorManagement.toWorkingColorSpace(new T.Color(i/255,i/255,i/255),T.SRGBColorSpace).r)
const gamma=v=>255*(v<.0031308?12.92*v:1.055*v**(1/2.4)-.055)
const clamp=v=>v<0?0:v>1?1:v
const mix=(a,b,t)=>a+(b-a)*t
function wrapped(t,mode){
  if(mode===T.RepeatWrapping)return t-Math.floor(t)
  if(mode===T.MirroredRepeatWrapping)return Math.abs(2*(t/2-Math.floor(t/2+.5)))
  return clamp(t)
}

export function project(scene,camera,options){
  const {width,height,aa=1,far=20000}=options
  const W=width*aa,H=height*aa
  const buffer=new Float32Array(W*H*3),depth=new Float32Array(W*H).fill(Infinity)
  const sun=options.sun??new T.Vector3(-.47,.81,.35).normalize()
  const light=scene.children.find(c=>c.isDirectionalLight)
  const fog=scene.fog?.density??0,sky=scene.background??new T.Color(.61,.73,.84)
  const direct=light?.color??new T.Color(1,.94,.83)
  const intensity=(light?.intensity??2.86)/Math.PI
  const view=new T.Matrix4(),mvp=new T.Matrix4(),instance=new T.Matrix4(),world=new T.Matrix4()
  const frustum=new T.Frustum(),bounds=new T.Sphere(),normal=new T.Matrix3(),n=new T.Vector3()
  const ray=new T.Vector3(),tint=new T.Color(),rgb=new T.Color()
  scene.updateMatrixWorld(true)
  camera.updateMatrixWorld(true)
  camera.updateProjectionMatrix()
  view.copy(camera.matrixWorldInverse)
  frustum.setFromProjectionMatrix(mvp.multiplyMatrices(camera.projectionMatrix,view))
  const scale=camera.projectionMatrix.elements[5]*H/2,near=camera.near
  let faces=0,drawn=0
  const eye=camera.position

  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    ray.set(i+.5-W/2,H/2-j-.5,-scale).applyQuaternion(camera.quaternion).normalize()
    if(options.background)options.background(ray,rgb)
    else rgb.copy(sky)
    rgb.toArray(buffer,3*(i+j*W))
  }

  // Clip the near plane before dividing by depth. Used by the on-board
  // views where lines, booms and hulls pass behind the observer.
  function clipped(a,b,c,draw){
    if(a[2]>=near&&b[2]>=near&&c[2]>=near)return draw(a,b,c)
    if(a[2]<near&&b[2]<near&&c[2]<near)return
    const out=[]
    let prev=c
    for(const v of [a,b,c]){
      if((prev[2]<near)!==(v[2]<near)){
        const u=(near-prev[2])/(v[2]-prev[2])
        out.push(v.map((p,i)=>mix(prev[i],p,u)))
      }
      if(v[2]>=near)out.push(v)
      prev=v
    }
    for(let i=1;i<out.length-1;i++)draw(out[0],out[i],out[i+1])
  }
  function part(mesh,geo,mat,start,end,id,style){
    const {position:pos,normal:norm,uv,color,frontage,shoreFade,coveSand,marram}=geo.attributes
    const idx=geo.index?.array,base=mat.color??new T.Color()
    if(!geo.boundingSphere)geo.computeBoundingSphere()
    bounds.copy(geo.boundingSphere).applyMatrix4(world)
    if(!frustum.intersectsSphere(bounds)||bounds.distanceToPoint(eye)>far)return
    const texture=style.map??mat.map,pic=texture?.image,pixels=pic?.data
    const channels=pixels?pixels.length/(pic.width*pic.height):0
    const transfer=texture?.colorSpace===T.SRGBColorSpace?linear:undefined
    const repeat=texture?.repeat,offset=texture?.offset
    const front=frontage&&id>=0
    if(id>=0&&mesh.instanceColor)mesh.getColorAt(id,tint)
    else tint.setRGB(1,1,1)
    tint.multiply(base)
    const step=mat.transparent?mat.opacity:1
    const lit=!mat.isMeshBasicMaterial&&!style.unlit
    const reflect=mat.metalness??0
    normal.getNormalMatrix(world)
    mvp.multiplyMatrices(view,world)
    const m=mvp.elements,q=world.elements
    const vertices=new Array(pos.count)
    function point(i){
      let v=vertices[i]
      if(v)return v
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
      let u=uv?.getX(i)??0,t=uv?.getY(i)??0
      const nx=norm?.getX(i)??0,ny=norm?.getY(i)??1,nz=norm?.getZ(i)??0
      if(front){
        const col=Math.abs(nx)>.5?frontage.getZ(id):frontage.getX(id)
        const seed=frontage.getW(id)
        u=(u*col+seed%12+nx*3)/12
        t=(t*frontage.getY(id)+Math.floor(seed/12)+nz*2)/12
      }
      n.set(nx,ny,nz).applyMatrix3(normal).normalize()
      const paint=mat.vertexColors&&color
      const r=paint?color.getX(i):1,g=paint?color.getY(i):1,b=paint?color.getZ(i):1
      const a=paint&&color.itemSize===4?color.getW(i):1
      v=[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],
        -(m[2]*x+m[6]*y+m[10]*z+m[14]),u,t,r*tint.r,g*tint.g,b*tint.b,a*step,
        n.x,n.y,n.z,coveSand?.getX(i)??0,marram?.getX(i)??0,shoreFade?.getX(i)??0,
        q[0]*x+q[4]*y+q[8]*z+q[12],q[1]*x+q[5]*y+q[9]*z+q[13],q[2]*x+q[6]*y+q[10]*z+q[14]]
      vertices[i]=v
      return v
    }
    function draw(a,b,c){
      faces++
      const ax=W*.5+scale*a[0]/a[2],ay=H*.5-scale*a[1]/a[2]
      const bx=W*.5+scale*b[0]/b[2],by=H*.5-scale*b[1]/b[2]
      const cx=W*.5+scale*c[0]/c[2],cy=H*.5-scale*c[1]/c[2]
      const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(W-1,Math.floor(Math.max(ax,bx,cx)-.5))
      const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(H-1,Math.floor(Math.max(ay,by,cy)-.5))
      if(x1<x0||y1<y0)return
      const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
      if(Math.abs(det)<1e-8||det>0&&mat.side===T.FrontSide||det<0&&mat.side===T.BackSide)return
      const flip=det>0?-1:1
      drawn++
      let f,g,h
      const get=k=>f*a[k]+g*b[k]+h*c[k]
      for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
        const x=i+.5-cx,y=j+.5-cy
        const A=((by-cy)*x+(cx-bx)*y)/det,B=((cy-ay)*x+(ax-cx)*y)/det
        if(A< -1e-8||B< -1e-8||A+B>1.00000001)continue
        const k=i+j*W
        f=A/a[2];g=B/b[2];h=(1-A-B)/c[2]
        const d=1/(f+g+h)
        if(d>=depth[k]||d>far)continue
        f*=d;g*=d;h*=d
        let alpha=get(8)
        rgb.setRGB(get(5),get(6),get(7))
        if(pixels&&channels>=3){
          const u=wrapped(get(3)*repeat.x+offset.x,texture.wrapS)
          const v=wrapped(get(4)*repeat.y+offset.y,texture.wrapT)
          const p=channels*(Math.min(pic.width-1,Math.floor(u*pic.width))+pic.width*
            Math.min(pic.height-1,Math.floor((texture.flipY?1-v:v)*pic.height)))
          if(channels===4&&!front)alpha*=pixels[p+3]/255
          rgb.r*=transfer?transfer[pixels[p]]:pixels[p]/255
          rgb.g*=transfer?transfer[pixels[p+1]]:pixels[p+1]/255
          rgb.b*=transfer?transfer[pixels[p+2]]:pixels[p+2]/255
        }
        if(alpha<(mat.alphaTest||.0001))continue
        if(!mat.transparent)alpha=1
        if(style.shade)style.shade(rgb,get)
        n.set(get(9),get(10),get(11)).normalize().multiplyScalar(flip)
        if(lit){
          const sunlight=intensity*Math.max(0,n.dot(sun))
          const amb=.408+.171*n.y
          const ambient=style.ambient??1
          const rough=mat.roughness??1
          let spec=0
          if(rough<.9){
            ray.set(eye.x-get(15),eye.y-get(16),eye.z-get(17)).normalize().add(sun).normalize()
            spec=.85*intensity*(.065+.7*reflect)*Math.max(0,n.dot(ray))**(6+128*(1-rough)**2)
          }
          rgb.r=rgb.r*(amb*.91*ambient+sunlight*direct.r)+spec
          rgb.g=rgb.g*(amb*.98*ambient+sunlight*direct.g)+spec
          rgb.b=rgb.b*(amb*1.08*ambient+sunlight*direct.b)+spec
        }
        if(mat.fog!==false&&fog)rgb.lerp(sky,1-Math.exp(-fog*fog*d*d))
        if(mat.depthWrite)depth[k]=d
        const at=k*3
        buffer[at]=mix(buffer[at],rgb.r,alpha)
        buffer[at+1]=mix(buffer[at+1],rgb.g,alpha)
        buffer[at+2]=mix(buffer[at+2],rgb.b,alpha)
      }
    }
    for(let k=start;k+2<end;k+=3){
      const a=point(idx?idx[k]:k),b=point(idx?idx[k+1]:k+1),c=point(idx?idx[k+2]:k+2)
      clipped(a,b,c,draw)
    }
  }
  const items=[]
  scene.traverseVisible(mesh=>{
    if(!mesh.isMesh||!mesh.geometry.attributes.position||options.skip?.(mesh))return
    const g=mesh.geometry,len=g.index?.count??g.attributes.position.count
    const products=Array.isArray(mesh.material)?g.groups:[{start:0,count:len,materialIndex:0}]
    for(const entry of products){
      const mat=Array.isArray(mesh.material)?mesh.material[entry.materialIndex]:mesh.material
      if(!mat?.visible)continue
      const start=Math.max(entry.start,g.drawRange.start)
      const end=Math.min(len,entry.start+entry.count,g.drawRange.start+g.drawRange.count)
      items.push({mesh,g,mat,start,end,style:options.style?.(mesh,mat)??{}})
    }
  })
  items.sort((a,b)=>Number(a.mat.transparent)-Number(b.mat.transparent)||a.mesh.renderOrder-b.mesh.renderOrder)
  for(const {mesh,g,mat,start,end,style} of items){
    if(mesh.isInstancedMesh){
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,instance)
        world.multiplyMatrices(mesh.matrixWorld,instance)
        part(mesh,g,mat,start,end,i,style)
      }
    }else{
      world.copy(mesh.matrixWorld)
      part(mesh,g,mat,start,end,-1,style)
    }
  }
  const result=new Uint8ClampedArray(width*height*3)
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    let r=0,g=0,b=0
    for(let u=0;u<aa;u++)for(let v=0;v<aa;v++){
      const k=3*(aa*i+u+W*(aa*j+v))
      r+=buffer[k];g+=buffer[k+1];b+=buffer[k+2]
    }
    const k=3*(i+width*j)
    result[k]=gamma(r/(aa*aa));result[k+1]=gamma(g/(aa*aa));result[k+2]=gamma(b/(aa*aa))
  }
  return {width,height,result,faces,drawn}
}
