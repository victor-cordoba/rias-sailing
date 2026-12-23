import * as T from 'three/webgpu'
import {attribute,cameraPosition,cameraViewMatrix,floor,mix,mod,positionGeometry,step,texture,uv,varying,vec2,vec3,vec4} from 'three/tsl'

// Stands of maritime pine, eucalyptus and oak rendered from modelled trees
// (scripts/costa/arboles.py): albedo with its own occlusion, and relief.
// Cells: 0 pines, 1 pines and a eucalyptus, 2 eucalyptus, 3 oaks.
let shared:T.MeshStandardNodeMaterial|undefined
function bark(){
  if(shared)return shared
  const loader=new T.TextureLoader()
  const map=loader.load('./geodata/arboles.webp'),relief=loader.load('./geodata/arboles-relieve.webp')
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=relief.anisotropy=4
  // Root (x, z) and cell of each stand. Cells 4 to 7 mirror 0 to 3.
  const root=attribute('stand','vec3')
  const cell=varying(mod(root.z,4)),side=varying(step(3.5,root.z))
  // Stay clear of the neighbouring cells, also in the smaller mipmaps.
  const u=mix(uv().x,uv().x.oneMinus(),side),v=uv().y
  const st=vec2(u,v).mul(.98).add(.01).add(vec2(mod(cell.add(.5).floor(),2),floor(cell.add(.5).floor().div(2)).oneMinus())).mul(.5)
  const leaf=texture(map,st),bump=texture(relief,st).rgb.mul(2).sub(1)
  const material=new T.MeshStandardNodeMaterial({alphaTest:.4,roughness:1})
  material.colorNode=vec4(leaf.rgb.mul(1.32),leaf.a)
  // Each stand turns about its trunk to face the eye. Crossed planes seen
  // on edge collapse into solid bars once their mipmaps shrink.
  const away=cameraPosition.xz.sub(root.xy).normalize()
  // The instance matrix comes afterwards: only a move and an even x-z scale.
  const across=positionGeometry.x
  material.positionNode=vec3(away.y.mul(across),positionGeometry.y,away.x.mul(across).negate())
  const facing=varying(vec3(away.x,0,away.y)),right=varying(vec3(away.y,0,away.x.negate()))
  // Round the crown a little and lift it towards the sky.
  const swell=uv().x.sub(.5).mul(.9).add(bump.x.mul(mix(1,-1,side)))
  const bent=right.mul(swell).add(vec3(0,1,0).mul(bump.y.add(.3))).add(facing.mul(bump.z.mul(.7).max(.2)))
  material.normalNode=cameraViewMatrix.mul(vec4(bent.normalize(),0)).xyz.normalize()
  // Thin leaves let through a little light from the sky behind them.
  material.emissiveNode=leaf.rgb.mul(vec3(.05,.06,.03))
  material.name='Arbolado'
  return shared=material
}

export function stand(){
  const geometry=new T.PlaneGeometry(1,1).translate(0,.5,0)
  return {geometry,material:bark()}
}

type Root={x:number,z:number}
export function species<S extends Root>(base:T.BufferGeometry,sites:S[],cell:(site:S)=>number){
  const geometry=base.clone(),roots=new Float32Array(3*sites.length)
  sites.forEach((site,i)=>{
    const mirror=Math.abs(Math.round(site.x*3-site.z*5))%2
    roots.set([site.x,site.z,cell(site)+4*mirror],3*i)
  })
  geometry.setAttribute('stand',new T.InstancedBufferAttribute(roots,3))
  return geometry
}
