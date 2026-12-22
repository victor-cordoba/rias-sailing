import * as T from 'three/webgpu'
import {outcrop,stoneMap} from './granite.ts'
import {foamTexture} from './spindrift.ts'
import {grade,outcropGrade} from './rodas-cover.ts'
import {atlantic} from './swell.ts'
import {inland} from './tide.ts'
import {noise} from './noise.ts'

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

type Surface=(x:number,z:number)=>number|undefined
function surfZone(scene:T.Scene,height:Land,{coast,rocks}:{coast:Site[],rocks:Rock[]},name:string,lake:boolean,exposure:Land){
  const group=new T.Group()
  group.name=name+' · acantilado atlántico'
  const mesh=new T.InstancedMesh(lake?outcrop():new T.DodecahedronGeometry(.55),
    new T.MeshStandardMaterial({roughness:.94,map:stoneMap(),vertexColors:lake}),rocks.length)
  const obj=new T.Object3D(),stone=new T.Color()
  rocks.forEach(({x,y,z,r,tilt,tint},i)=>{
    if(lake){
      obj.position.set(x,y-r*.31,z)
      obj.scale.set(r*1.19,r*(1.73+.24*Math.cos(z)),r*.94)
      obj.rotation.set(-tilt*.56,.38+.18*Math.sin(x),-.34+.13*Math.cos(z*.9))
    }else{
      obj.position.set(x,y-r*.44,z)
      obj.scale.set(r*1.36,r*(1.93+.47*Math.cos(z)),r*1.04)
      obj.rotation.set(-tilt,.5+Math.sin(x)*.4,-.25+.21*Math.cos(z*.9))
    }
    obj.updateMatrix()
    mesh.setMatrixAt(i,obj.matrix)
    mesh.setColorAt(i,stone.setHex(tint).multiplyScalar(.6+.6*Math.min(1,y/18)+Math.sin(z)*.13))
  })
  mesh.computeBoundingSphere()
  group.add(mesh)
  const g=new T.BufferGeometry(),w=13
  const pos=new T.Float32BufferAttribute(new Float32Array(coast.length*w*3),3)
  const colors=new T.Float32BufferAttribute(new Float32Array(coast.length*w*4),4)
  const uv=new T.Float32BufferAttribute(new Float32Array(coast.length*w*2),2)
  const faces:number[]=[]
  coast.forEach((p,i)=>{
    const prev=coast[i-1]
    const join=prev&&prev.west===p.west&&Math.hypot(p.x-prev.x,p.z-prev.z)<18
    for(let j=0;j<w;j++){
      const k=i*w+j
      // A dense crest with an irregular, thinner streak farther out.
      uv.setXY(k,j<=6?j/6:(j-7)/5,i*.076+(j>6?.32:0))
      if(j&&j!==7&&join)faces.push(k-w-1,k-w,k-1,k-1,k-w,k)
    }
  })
  g.setIndex(faces)
  g.setAttribute('position',pos);g.setAttribute('color',colors);g.setAttribute('uv',uv)
  const foam=new T.Mesh(g,new T.MeshBasicMaterial({map:foamTexture(),transparent:true,
    vertexColors:true,depthWrite:false,side:T.DoubleSide}))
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
    if(lastLevel!==level){
      coast.forEach(({x,z,west},i)=>{
        const dx=west?1:0,dz=west?0:-1
        offset[i]=inland(height,x,z,dx,dz,level,6)
        // Keep the thin tongue of foam on the first ledge. Do not carry
        // water across a drop or beyond the 6 m coastal profile.
        reach[i]=0
        let last=level
        for(let d=offset[i]+.25;d<=6;d+=.25){
          const y=height(x+dx*d,z+dz*d)
          if(!(y>=last&&y<=level+1.85))break
          last=y
          reach[i]=d-offset[i]
        }
      })
      lastLevel=level
    }
    coast.forEach(({x,z,west,phase},i)=>{
      const surge=wash(x,z,time,power[i])
      const pulse=Math.cos(phase*2.1+time*.61)
      // The inner breaker curls up and collapses as the longer swell
      // arrives. Keep the separate trailing filaments on the water.
      const impact=surge**2*(.76+.24*Math.sin(phase*3.7+time*2))
      const width=9+surge*12+3*pulse
      const spread=13+10*Math.sin(phase*.33+time*.42)+5*surge
      for(let j=0;j<w;j++){
        const k=i*w+j,t=j<=6?j/6:(j-7)/5
        const d=-offset[i]+(j<2?-reach[i]*impact*(1-j*.54):
          j<=6?width*((j-2)/4)**1.5:width+spread*t)
        const u=west?x-d:x,v=west?z:z+d
        const rise=j<=6?(.12+1.31*impact)*Math.max(0,1-Math.abs(j-3)*.51):0
        const wave=sample(u-cx,v-cz)??level
        const contact=j<=2?Math.max(wave,height(u,v)):wave
        pos.setXYZ(k,u,.085+rise+contact,v)
        const opacity=j<=6?(.68+.32*surge)*(1-.27*t):(.25+.2*pulse)*(1-.48*t)
        colors.setXYZW(k,.84,.96,1,opacity*(.24+.76*power[i]))
      }
    })
    pos.needsUpdate=colors.needsUpdate=true
  }
}
