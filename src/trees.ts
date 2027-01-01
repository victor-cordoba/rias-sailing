import {skyShare} from './daylight.ts'
import * as T from 'three/webgpu'
import {atan,attribute,cameraPosition,cameraViewMatrix,cos,floor,mix,mod,positionGeometry,sin,smoothstep,step,texture,uv,varying,vec2,vec3,vec4} from 'three/tsl'
import {landImage} from './land-cover.ts'
import {galicia} from './world.ts'
import {distantCrown} from './rias-horizonte-monte.ts'
import type {Flow} from './shader-node.ts'

// Stands of maritime pine, eucalyptus and oak rendered from modelled trees
// (scripts/costa/arboles.py): albedo with its own occlusion, and relief.
// Cells: 0 pines, 1 pines and a eucalyptus, 2 eucalyptus, 3 oaks.
// The second atlas holds two single crowns for streets and gardens.
type Atlas='arboles'|'copas'
const shared=new Map<Atlas,T.MeshStandardNodeMaterial>()
function leaves(atlas:Atlas){
  const known=shared.get(atlas)
  if(known)return known
  const rows=atlas==='arboles'?2:1
  const map=landImage(atlas),relief=landImage(atlas+'-relieve')
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=relief.anisotropy=4
  // Root (x, z) and cell of each stand. Cells 4 to 7 mirror 0 to 3.
  const root=attribute('stand','vec3')
  const cell=varying(mod(root.z,4)),side=varying(step(3.5,root.z))
  const index=cell.add(.5).floor()
  // Stay clear of the neighbouring cells, also in the smaller mipmaps.
  const u=mix(uv().x,uv().x.oneMinus(),side),v=uv().y
  const st=vec2(u,v).mul(.98).add(.01).add(vec2(mod(index,2),floor(index.div(2)).negate().add(rows-1))).div(vec2(2,rows))
  const leaf=texture(map,st),bump=texture(relief,st).rgb.mul(2).sub(1)
  const material=new T.MeshStandardNodeMaterial({alphaTest:.4,roughness:1})
  const colour=galicia?leaf.rgb.mul(varying(distantCrown(root.xy))):leaf.rgb
  material.colorNode=vec4(colour.mul(1.32),leaf.a)
  // Each stand turns about its trunk to face the eye. Crossed planes seen
  // on edge collapse into solid bars once their mipmaps shrink.
  const away=cameraPosition.xz.sub(root.xy).normalize()
  // The instance matrix comes afterwards: only a move and an even x-z scale.
  const across=positionGeometry.x
  const upright=vec3(away.y.mul(across),positionGeometry.y,away.x.mul(across).negate())
  material.positionNode=galicia?recline(upright,root.xy,away,atlas==='arboles'?.5:0):upright
  const facing=varying(vec3(away.x,0,away.y)),right=varying(vec3(away.y,0,away.x.negate()))
  // Round the crown a little and lift it towards the sky.
  const swell=uv().x.sub(.5).mul(.9).add(bump.x.mul(mix(1,-1,side)))
  const bent=right.mul(swell).add(vec3(0,1,0).mul(bump.y.add(.3))).add(facing.mul(bump.z.mul(.7).max(.2)))
  material.normalNode=cameraViewMatrix.mul(vec4(bent.normalize(),0)).xyz.normalize()
  // Thin leaves let through a little light from the sky behind them.
  material.emissiveNode=colour.mul(vec3(.05,.06,.03)).mul(skyShare)
  material.name='Arbolado'
  shared.set(atlas,material)
  return material
}

// From the air an upright plane is seen on edge. Over 20° of elevation it
// leans back about the middle of the crown, up to 55°. From the deck, or
// from below the trees, it stays upright.
function recline(upright:Flow,root:Flow,away:Flow,middle:number){
  const form=attribute('copa','vec2')
  const seen=atan(cameraPosition.y.sub(form.x),cameraPosition.xz.sub(root).length())
  const tilt=seen.min(.96).mul(smoothstep(.35,.85,seen))
  const along=upright.y.sub(middle),back=along.mul(sin(tilt)).mul(form.y)
  return vec3(upright.x.sub(away.x.mul(back)),along.mul(cos(tilt)).add(middle),upright.z.sub(away.y.mul(back)))
}

export function stand(){
  const geometry=new T.PlaneGeometry(1,1).translate(0,.5,0)
  return {geometry,material:leaves('arboles')}
}

// Centred on the crown, like the solids of the port.
export function crown(){
  return {geometry:new T.PlaneGeometry(1.14,1.1) as T.BufferGeometry,material:leaves('copas')}
}

type Root={x:number,z:number}
// Height of the middle of the crown above the sea, and height over width as drawn.
// Groups that do not say are left upright from any angle.
type Form=[middle:number,ratio:number]
export function species<S extends Root>(base:T.BufferGeometry,sites:S[],cell:(site:S)=>number,form?:(site:S)=>Form){
  const geometry=base.clone(),roots=new Float32Array(3*sites.length)
  sites.forEach((site,i)=>{
    const mirror=Math.abs(Math.round(site.x*3-site.z*5))%2
    roots.set([site.x,site.z,cell(site)+4*mirror],3*i)
  })
  geometry.setAttribute('stand',new T.InstancedBufferAttribute(roots,3))
  if(galicia)geometry.setAttribute('copa',new T.InstancedBufferAttribute(
    new Float32Array(sites.flatMap(site=>form?.(site)??[1e5,1])),2))
  return geometry
}
