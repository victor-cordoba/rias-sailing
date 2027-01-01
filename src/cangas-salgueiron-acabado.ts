import * as T from 'three/webgpu'
import {cameraViewMatrix,materialColor,mix,normalViewGeometry,normalWorldGeometry,
  positionView,positionWorld,select,smoothstep,texture,vec2,vec3,vec4} from 'three/tsl'
import {peirao} from './cangas-salgueiron-site.ts'
import {PhotoLoader} from './photo-pack.ts'

export type Coating='cal'|'placa'
type Prints=Record<Coating,{base:T.Texture,relief:T.Texture}>

// Both maps are perpendicular photographs. The hue comes from the measured
// front, the variation and grain from the two CC0 samples. Project in local
// metres across the three sheds, regardless of the size of each instance.
function materials(prints:Prints){
  const {x,z,angle,half}=peirao
  const c=Math.cos(angle),s=Math.sin(angle),out=vec3(c,0,-s),along=vec3(s,0,c)
  const p=positionWorld.sub(vec3(x,0,z)),u=p.dot(out),v=p.dot(along),y=p.y
  const n=normalWorldGeometry,vertical=vec3(0,1,0)
  const end=n.dot(along).abs().greaterThan(.7)
  const grain=smoothstep(85,390,positionView.length()).oneMinus()
  function paint(key:Coating){
    const plate=key==='placa',map=prints[key],m=new T.MeshStandardNodeMaterial()
    m.name=plate?'Salgueirón · placas acanaladas':'Salgueirón · revoco'
    // Along the pitch the distance is the run divided by the cosine.
    const column=select(end,u,v)
    const row=plate?select(end,y,u.mul(1.05)):y
    const uv=vec2(column,row).div(plate?2.7:4)
    const pattern=texture(map.base,uv).rgb
    const data=texture(map.relief,uv)
    const tangent=select(end,out,along)
    const rise=plate?select(end,vertical,out):vertical
    const slopes=data.rg.sub(128/255).mul(plate?1.58:1.84).mul(grain)
    const world=tangent.mul(slopes.x).add(rise.mul(slopes.y))
    const delta=cameraViewMatrix.mul(vec4(world.sub(n.mul(world.dot(n))),0)).xyz
    m.normalNode=normalViewGeometry.add(delta).normalize()

    // The same streaks begin on the verge and run down the face. Their
    // coordinates are fixed to the yard, not the eye or the tide.
    const track=texture(prints.cal.base,vec2(column.div(5.7),y.div(24))).g
    const patch=texture(prints.cal.base,vec2(column.add(row.mul(.17)),row).div(13.8)).rgb
    const damp=smoothstep(.13,.29,track).oneMinus()
    const spread=smoothstep(.125,.325,patch.g)
    if(plate){
      const stains=damp.mul(.34).add(spread.oneMinus().mul(.36))
      const iron=pattern.div(vec3(.083,.083,.069)).clamp(.44,1.8)
      const old=iron.mul(mix(vec3(.98,1,1.01),vec3(.51,.47,.42),stains))
      const lip=smoothstep(.04,1.38,y.sub(9.9).add(track.sub(.22).mul(2.6)))
      // The seven skylights interrupt the grooves. Their bleached halo
      // follows the ribs on both pitches and breaks up at the foot.
      const mid=v.sub((half+48.6)/2).abs()
      const spacing=mid.div(5.83).add(.5).fract().sub(.5).abs().mul(5.83)
      const bleached=smoothstep(.45,1.62,spacing.add(track.sub(.21).mul(5))).oneMinus()
        .mul(smoothstep(10.4,12.35,y.add(patch.g.sub(.2).mul(8)))).mul(smoothstep(18,20,mid).oneMinus())
      m.colorNode=materialColor.rgb.mul(old).mul(lip.mul(.27).add(.73)).mul(bleached.mul(.52).add(1))
      m.roughnessNode=data.b.mul(.55).add(.30).add(stains.mul(.18)).min(.96)
      m.metalness=.08
    }else{
      // Each side wall is exactly at ±half. Interpolated world positions
      // straddle that value by fractions of a millimetre. Include the
      // return in the house and let the change fall behind its drainpipe.
      const house=v.abs().lessThan(half+.035)
      const eaves=select(house,15.29,select(v.lessThan(0),9.64,10.02))
      const over=smoothstep(.01,.7,eaves.sub(y)).oneMinus()
      const run=smoothstep(.16,3.9,eaves.sub(y)).oneMinus().mul(damp)
      const toe=smoothstep(.03,1.72,y.sub(peirao.floor).add(patch.g.sub(.20).mul(5))).oneMinus()
      const coat=pattern.div(vec3(.252,.207,.166)).clamp(.5,1.55)
      // Exposed coat below the fascia. In front of the house the two
      // projecting cornices create an additional narrow band of shelter.
      const below=select(house,y.sub(10.44).abs().min(y.sub(15.26).abs()),y.sub(select(v.lessThan(0),8.82,8.695)).abs())
      const seam=smoothstep(.04,.41,below).oneMinus().mul(smoothstep(.1,.35,u.sub(peirao.face-.4)))
      const soot=spread.oneMinus().mul(.17).add(run.mul(.45)).add(toe.mul(.43)).add(seam.mul(.38)).min(.97)
      const bleached=coat.mul(vec3(1.02,1.03,1.03)).mul(over.mul(.32).oneMinus())
      const wall=mix(bleached,bleached.mul(vec3(.36,.41,.39)),soot)
      m.colorNode=materialColor.rgb.mul(wall)
      m.roughnessNode=data.b.mul(.70).add(.23).sub(toe.mul(.21)).clamp(.5,.98)
    }
    return m
  }
  return {cal:paint('cal'),placa:paint('placa')}
}

// A ship on the opposite shore need not bring the four maps on board.
// Keep the existing plaster and sheet material until every map is ready.
// The port has one static batch per finish. No new geometry or collisions.
export function salgueironCoats(){
  const entries:{mesh:T.InstancedMesh,coat:Coating}[]=[]
  let pending=false
  const load=(camera:T.Camera)=>{
    if(pending)return
    const e=camera.matrixWorld.elements
    const zoom=camera instanceof T.PerspectiveCamera?Math.min(2.5,Math.max(1,camera.projectionMatrix.elements[5]/2)):1
    if((e[12]-peirao.x)**2+(e[14]-peirao.z)**2>(1100*zoom)**2)return
    pending=true
    for(const {mesh} of entries)mesh.onBeforeRender=T.Object3D.prototype.onBeforeRender
    const prints={} as Prints
    let remaining=4
    for(const name of ['cal','placa'] as const){
      function photo(colour:boolean){
        const url='./geodata/salgueiron-'+name+(colour?'':'-relieve')+'.webp'
        const map=new PhotoLoader({colour}).load(url,()=>{
          if(--remaining)return
          const finish=materials(prints)
          for(const {mesh,coat} of entries)mesh.material=finish[coat]
        })
        if(colour)map.colorSpace=T.SRGBColorSpace
        map.wrapS=map.wrapT=T.RepeatWrapping
        map.anisotropy=4
        return map
      }
      prints[name]={base:photo(true),relief:photo(false)}
    }
  }
  return (mesh:T.InstancedMesh,coat:Coating)=>{
    entries.push({mesh,coat})
    if(typeof document!=='undefined')mesh.onBeforeRender=(_renderer,_scene,camera)=>load(camera)
  }
}
