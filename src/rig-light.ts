import * as T from 'three/webgpu'
import {Fn,mix,output,positionViewDirection,reflectVector,smoothstep,normalView,uniform,vec3,vec4} from 'three/tsl'

// A small analytic environment for the polished fittings and gelcoat. The
// reflected hemisphere follows the final per-pixel world normal. No extra
// camera or render target is needed, and the light follows the sky preset.
export function rigLight(){
  const sky=uniform(new T.Vector3()),seen=new WeakSet<T.Group>()
  function finish(mesh:T.Mesh,base:T.MeshStandardMaterial){
    const metal=base.metalness>=.24
    const surface=new T.MeshStandardNodeMaterial({vertexColors:true,side:base.side,
      roughness:base.roughness,metalness:base.metalness})
    surface.outputNode=Fn(()=>{
      const view=positionViewDirection.dot(normalView).abs().min(1)
      const edge=view.oneMinus().pow(4)
      const h=reflectVector.y
      const horizon=smoothstep(-.085,.085,h)
      const high=smoothstep(.09,.92,h)
      const upper=sky.mul(mix(vec3(1.47,1.34,1.16),vec3(.46,.65,.85),high))
      const lower=mix(vec3(.242,.24,.208),vec3(.017,.068,.082),smoothstep(-.67,-.15,h))
      const reflected=mix(lower,upper,horizon)
      // Keep dark rubber and graphite parts dark, even when batched
      // with steel. Their grazing highlight is deliberately narrower.
      const sheen=metal?edge.mul(.28).add(.28):edge.mul(.16).add(.018)
      const lit=output.rgb
      const specular=reflected.mul(sheen).mul(lit.mul(2.4).add(.08).min(vec3(1,1,1)))
      return vec4(lit.add(specular),output.a)
    })()
    mesh.material=surface
    base.dispose()
  }
  return (group:T.Group,colour:T.Color)=>{
    sky.value.set(colour.r,colour.g,colour.b)
    if(seen.has(group))return
    seen.add(group)
    group.traverse((mesh:T.Object3D)=>{
      if(!(mesh instanceof T.Mesh)||!(mesh.material instanceof T.MeshStandardMaterial))return
      const mat=mesh.material
      if(mat.vertexColors&&!mat.map&&(mat.metalness>=.24||mat.roughness<=.36))finish(mesh,mat)
    })
  }
}
