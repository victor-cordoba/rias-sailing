import {moonlit} from './daylight.ts'
import * as T from 'three/webgpu'
import {fractureMap,outcrop} from './granite.ts'
import {foamSheet,foamTexture} from './spindrift.ts'
import {grade,outcropGrade} from './rodas-cover.ts'
import {atlantic} from './swell.ts'
import {noise} from './noise.ts'
import {rubble,scannedRocks} from './martino-stone.ts'

type Land=(x:number,z:number)=>number
type Site={x:number,z:number,west:boolean,phase:number}
type Rock={x:number,z:number,y:number,r:number,tilt:number,tint:number}
export function cliffSites(height:Land){
  const coast:Site[]=[]
  // Trace two exposed faces of Illa do Faro from open water. Break strips
  // at gaps, isolated islets and abrupt turns rather than spanning a cove.
  for(const west of [true,false]){
    const end=west?3480:-14730
    for(let a=west?2770:-15540;a<end;a+=4){
      let x=west?-15700:a,z=west?a:3830
      const dx=west?1:0,dz=west?0:-1
      let i=0
      while(i<240&&height(x,z)===0){x+=4*dx;z+=4*dz;i++}
      if(i>=240||!(height(x,z)>0))continue
      for(let d=0;d<8&&height(x,z)>0;d++){x-=dx*.5;z-=dz*.5}
      coast.push({x,z,west,phase:a*.082+2.7*noise(x/42,z/29)})
    }
  }
  return {coast,rocks:granite(height,false)}
}

// West of the Lago dos Nenos. Only the first land seen from open sea
// receives surf. Do not seed the lagoon behind the sheltered causeway.
export function lagoonSites(height:Land){
  const coast:Site[]=[]
  for(let z=1560;z<2680;z+=4){
    let x=-15100
    while(x<=-14574&&height(x,z)===0)x+=2
    if(x> -14574||!(height(x,z)>0))continue
    while(x> -15100&&height(x,z)>0)x-=.5
    coast.push({x,z,west:true,phase:z*.066+3.1*noise(x/37,z/22)})
  }
  return {coast,rocks:granite(height,true)}
}

function granite(height:Land,lake:boolean){
  const rocks:Rock[]=[]
  // Place clusters in two dimensions. Seeding the same offsets on each
  // transect made artificial contour lines visible from the Freu.
  let seed=lake?7538:4509
  function random(){
    seed=Math.imul(seed,1664525)+1013904223|0
    return (seed>>>0)/4294967296
  }
  const [left,right,top,bottom,step]=lake?[-14984,-14640,1560,2680,4]:[-15640,-14700,2710,3670,6]
  for(let a=left;a<right;a+=step)for(let b=top;b<bottom;b+=step){
    const x=a+step*random(),z=b+step*random(),y=height(x,z)
    if(!(y>1.5&&y<151)||(!lake&&x> -15308&&z<3350))continue
    if(lake&&(x> -14680&&z>2090||y>65))continue
    const slope=lake?grade(height,x,z):
      Math.hypot(height(x+6,z)-height(x-6,z),height(x,z+6)-height(x,z-6))/12
    const patch=noise((x+.34*y)/33,(z-.57*y)/19)
    if(slope<(lake?outcropGrade:.31)||random()>.018+.54*patch**2+.095*Math.min(1,slope))continue
    const r=lake?1.2+random()**1.8*4.8:1.8+random()**1.65*6.4
    if(y<=r||[[r,0],[-r,0],[0,r],[0,-r]].some(([a,b])=>!(height(x+a,z+b)>0)))continue
    const tint=patch<.34?0x887f76:patch<.58?0xafa894:0x999082
    rocks.push({x,z,y,r,tilt:.2+patch*.59,tint})
  }
  return rocks
}

// A band of broken white water floats on the rendered sea triangles.
// Arrival follows the offshore swell. Width and run-up are illustrative.
// No seabed or tidal heights are inferred from the coastal skirt.
export function breakers(scene:T.Scene,height:Land,exposure:Land){
  const outer=surfZone(scene,height,cliffSites(height),'Faro de Cíes',false,exposure)
  const lagoon=surfZone(scene,height,lagoonSites(height),'Lago dos Nenos',true,exposure)
  return (time:number,cx:number,cz:number,sample:Surface,level=0)=>{
    outer(time,cx,cz,sample,level)
    lagoon(time,cx,cz,sample,level)
  }
}

// Offshore amplitude is sampled outside the mixed land/water cell.
// A crest reaches the rock before it spreads into the trailing foam.
export function wash(x:number,z:number,time:number,exposure:number){
  return exposure*Math.max(0,Math.min(1,.5+atlantic(x,z,time)/.99))
}

// A short fan of spray rebounds seaward just after impact. Re-evaluate
// the crest at the launch instant so that pause and replay need no history.
export function spray(x:number,z:number,time:number,power:number,phase:number){
  const crest=wash(x,z,time-.31,power)
  const jet=Math.max(0,(crest-.4)/.6)
  return jet*(.64+.24*Math.sin(phase*4.6+time*3)+.12*Math.cos(phase*7-time*4.3))
}

// Local faces see the same phase as the hull. Swell arrives in packets,
// and aerated water drifts back after the immediate lip collapses. Retain
// some haze in the troughs, not an opaque border around the whole island.
export function breakerCover(surge:number,previous:number,phase:number,time:number){
  const fold=.82+.12*Math.sin(phase*2.16-time*.55)+.06*Math.cos(phase*4.7+time*.39)
  const lip=T.MathUtils.smoothstep(surge*fold,.235,.689)
  const drain=T.MathUtils.smoothstep(previous,.192,.817)
  return .036+.77*lip+.19*drain
}

// Locate the first dry edge of the same outcrop. A second zero after
// positive ground means open water again. Never move surf to another rock.
export function washProfile(height:Land,{x,z,west}:Pick<Site,'x'|'z'|'west'>,level:number){
  const along=(d:number)=>west?height(x+d,z):height(x,z-d)
  let offset=0
  if(level>0){
    let entered=false
    for(let d=.25;d<=24;d+=.25){
      const y=along(d)
      if(y>level){offset=d;break}
      if(y>0)entered=true
      else if(entered)return
    }
    if(!offset)return
  }
  let reach=0,last=along(offset)
  for(let d=.25;d<=6;d+=.25){
    const y=along(offset+d)
    if(!(y>=last&&y<=level+1.85))break
    last=y
    reach=d
  }
  return {offset,reach}
}

type Surface=(x:number,z:number)=>number|undefined
function surfZone(scene:T.Scene,height:Land,{coast,rocks}:{coast:Site[],rocks:Rock[]},name:string,lake:boolean,exposure:Land){
  const group=new T.Group()
  group.name=name+' · acantilado atlántico'
  const mesh=new T.InstancedMesh<T.BufferGeometry,T.Material>(outcrop(),
    new T.MeshStandardMaterial({roughness:.94,map:fractureMap(),vertexColors:true}),rocks.length)
  const up=new T.Vector3(0,1,0),normal=new T.Vector3()
  const obj=new T.Object3D(),stone=new T.Color(),face=new T.Color(0xc9c2b6)
  rocks.forEach(({x,y,z,r,tilt,tint},i)=>{
    // Embed slabs in the local tangent plane so they read as part of
    // the cliff. Preserve the original envelope around every root.
    const d=Math.min(4,r)
    normal.set(height(x-d,z)-height(x+d,z),2*d,height(x,z-d)-height(x,z+d)).normalize()
    obj.position.set(x,y,z).addScaledVector(normal,-.3*r)
    obj.quaternion.setFromUnitVectors(up,normal)
    // A long edge follows the inclined joints. Rounded, equally lit
    // blocks here looked detached from the wall through the binoculars.
    obj.rotateY((lake?-.39:.43)+.34*Math.sin(x*.16+z*.09))
    obj.scale.set(r*1.49,r*(.69+.41*tilt),r*(.65+.14*Math.cos(z)))
    obj.updateMatrix()
    mesh.setMatrixAt(i,obj.matrix)
    mesh.setColorAt(i,stone.setHex(tint).lerp(face,.75).multiplyScalar(.62+.42*Math.min(1,y/18)+Math.sin(z)*.1))
  })
  mesh.computeBoundingSphere()
  group.add(mesh)
  // Scanned boulders take the place of the slabs, within the same envelope.
  void scannedRocks().then(({pieces,stone})=>{
    mesh.geometry=pieces[rubble].clone().scale(.46,.62,.46)
    mesh.material=stone
  }).catch(()=>undefined)
  const g=new T.BufferGeometry(),w=17
  const pos=new T.Float32BufferAttribute(new Float32Array(coast.length*w*3),3)
  const colors=new T.Float32BufferAttribute(new Float32Array(coast.length*w*4),4)
  const uv=new T.Float32BufferAttribute(new Float32Array(coast.length*w*2),2)
  const index=new T.Uint16BufferAttribute(new Uint16Array((w-3)*6*coast.length),1)
  coast.forEach((_,i)=>{
    for(let j=0;j<w;j++){
      const k=i*w+j
      // Three strips share one texture and index buffer. The spray
      // uses smaller patches than the foam spreading across the sea.
      if(j<7)uv.setXY(k,j/6,i*.076)
      else if(j<11)uv.setXY(k,(j-7)/3,i*.31)
      else uv.setXY(k,(j-11)/5,i*.076+.32)
    }
  })
  g.setIndex(index)
  g.setAttribute('position',pos);g.setAttribute('color',colors);g.setAttribute('uv',uv)
  foamSheet(g)
  const mist=foamTexture(true)
  const foam=new T.Mesh(g,moonlit(new T.MeshBasicMaterial({map:mist,transparent:true,
    vertexColors:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})))
  foam.frustumCulled=false
  group.add(foam)
  scene.add(group)
  const {center,radius}=mesh.boundingSphere!
  const power=coast.map(({x,z,west})=>exposure(west?x-32:x,west?z:z+32))
  let lastLevel=-1
  const offset=new Float32Array(coast.length)
  const reach=new Float32Array(coast.length)
  return (time:number,cx:number,cz:number,sample:Surface,level:number)=>{
    group.visible=Math.hypot(cx-center.x,cz-center.z)<radius+1910
    if(!group.visible)return
    mist.offset.y=time*.021
    if(lastLevel!==level){
      // Retain one index buffer on both backends. Break the ribbon at
      // drowned outcrops, discontinuities and the end of each face.
      let count=0
      coast.forEach((site,i)=>{
        const edge=washProfile(height,site,level)
        offset[i]=edge?.offset??-1
        reach[i]=edge?.reach??0
        if(!i||!edge||offset[i-1]<0)return
        const prev=coast[i-1]
        if(prev.west!==site.west||Math.hypot(site.x-prev.x,site.z-prev.z)>=18)return
        const ds=offset[i]-offset[i-1]
        const gap=Math.hypot(site.x-prev.x+(site.west?ds:0),site.z-prev.z-(site.west?0:ds))
        if(gap>=18)return
        for(let j=1;j<w;j++){
          if(j===7||j===11||(j>7&&j<11&&gap>=9))continue
          const k=i*w+j
          index.array.set([k-w-1,k-w,k-1,k-1,k-w,k],count)
          count+=6
        }
      })
      index.array.fill(0,count)
      g.setDrawRange(0,count)
      index.needsUpdate=true
      lastLevel=level
    }
    coast.forEach(({x,z,west,phase},i)=>{
      if(offset[i]<0)return
      const surge=wash(x,z,time,power[i])
      const previous=wash(x,z,time-1.67,power[i])
      const cover=breakerCover(surge,previous,phase,time)
      const pulse=Math.cos(phase*2.1+time*.61)
      // The inner breaker curls up and collapses as the longer swell
      // arrives. Keep the separate trailing filaments on the water.
      const impact=surge**2*(.76+.24*Math.sin(phase*3.7+time*2))
      const width=4.5+surge*9.5+previous*4+2.4*pulse
      const spread=10+6*Math.sin(phase*.33+time*.42)+9*previous
      const jet=spray(x,z,time,power[i],phase)
      for(let j=0;j<w;j++){
        const k=i*w+j
        if(j>=7&&j<11){
          const t=(j-7)/3
          const d=.47-offset[i]+jet*1.6*t*t
          const u=west?x-d:x,v=west?z:z+d
          const water=sample(u-cx,v-cz)??level
          pos.setXYZ(k,u,water+.075+3.15*jet*t,v)
          colors.setXYZW(k,.92,.97,1,jet*(j===8?1:j===9?.66:0))
          continue
        }
        const t=j<=6?j/6:(j-11)/5
        const d=-offset[i]+(j<2?-reach[i]*impact*(1-j*.54):
          j<=6?width*((j-2)/4)**1.5:width+spread*t)
        const u=west?x-d:x,v=west?z:z+d
        const rise=j<=6?(.12+1.31*impact)*Math.max(0,1-Math.abs(j-3)*.51):0
        const wave=sample(u-cx,v-cz)??level
        const contact=j<=2?Math.max(wave,height(u,v)):wave
        pos.setXYZ(k,u,.085+rise+contact,v)
        const opacity=j<=6?cover*(1-.14*t):(.08+.36*previous)*(.66+.34*pulse)*(1-.68*t)
        colors.setXYZW(k,j<=6?.87:.54,j<=6?.97:.89,1,opacity*(.24+.76*power[i]))
      }
    })
    pos.needsUpdate=colors.needsUpdate=true
  }
}
