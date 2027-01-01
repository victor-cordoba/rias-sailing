// People on every beach of the Rías and of Formentera, and the boats at
// anchor off them. The dry sand of each beach is read on the orthophoto
// (scripts/costa/playas.py) and comes in stretches of 180 m, which fill up
// when the eye comes near. How many go to each beach is scenery.
import * as T from 'three/webgpu'
import {stamped} from './assets.ts'
import {beachPeople,dice,person,postures,type Beach,type People} from './beach-people.ts'
import {mooredObstacles} from './far-works.ts'
import {anchoredFleet,swimLines} from './rias-vida-site.ts'
import type {mooredFleet} from './moored-fleet.ts'
import type {Obstacle} from './navigation.ts'

type Height=(x:number,z:number)=>number
export type Stretch={name:string,people:number,sand:[number,number][],x:number,z:number}

/** Each entry: name, people, first corner and the steps to the others. */
export function readBeaches(list:readonly [string,number,number[]][]):Stretch[]{
  return list.map(([name,people,steps])=>{
    const sand:[number,number][]=[]
    let x=0,z=0
    for(let i=0;i<steps.length;i+=2)sand.push([x+=steps[i],z+=steps[i+1]])
    const mean=(k:0|1)=>sand.reduce((s,p)=>s+p[k],0)/sand.length
    return {name,people,sand,x:mean(0),z:mean(1)}
  })
}

/** The water from a point of the sand, walking down: where it starts and
 *  which way it lies. */
export function shoreFrom(height:Height,x:number,z:number,far=110){
  const d=8,h=(a:number,b:number)=>{const y=height(x+a,z+b);return Number.isFinite(y)?Math.max(0,Math.min(6,y)):0}
  const gx=h(-d,0)-h(d,0),gz=h(0,-d)-h(0,d),l=Math.hypot(gx,gz)
  if(l<.05)return
  const dx=gx/l,dz=gz/l
  for(let u=1;u<far;u+=1.5)if(!(height(x+dx*u,z+dz*u)>0))return {x:x+dx*u,z:z+dz*u,dx,dz}
}

/** Bathers, and those who walk along the edge of the water. */
export function waterside(s:Stretch,height:Height,roll:()=>number){
  const folk=[],xs=s.sand.map(p=>p[0]),zs=s.sand.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs)
  const many=Math.round(s.people*.3)
  for(let n=0,tries=0;n<many&&tries<many*4;tries++){
    const edge=shoreFrom(height,x0+roll()*(x1-x0),z0+roll()*(z1-z0))
    if(!edge)continue
    const inside=roll()<.55,out=inside?3+roll()*roll()*26:-2.5-roll()*9,x=edge.x+edge.dx*out,z=edge.z+edge.dz*out,y=height(x,z)
    if(inside!==!(y>0)||y>2.4)continue
    const standing=postures[Math.floor(roll()*4)],look=Math.atan2(edge.dx,edge.dz)
    if(!inside)folk.push(person(standing,x,z,roll()<.5?look+(roll()-.5):look+(roll()<.5?1:-1)*1.57+(roll()-.5)*.5,roll))
    else if(out<14)folk.push(person(standing,x,z,roll()*6.28,roll,-Math.min(1.2,.3+out*.07),true))
    else folk.push(person('nadando',x,z,roll()*6.28,roll,0,true))
    n++
  }
  return folk
}

const reach=1500
/** Fills the beaches of a list as the eye comes near. */
export function beachLife(people:People,height:Height,file:string){
  let waiting:Stretch[]|undefined,asked=false
  return (camera:T.PerspectiveCamera)=>{
    if(!asked){
      asked=true
      void fetch(stamped(file)).then(r=>{if(!r.ok)throw Error(String(r.status));return r.json()})
        .then(list=>{waiting=readBeaches(list)}).catch(()=>console.warn('Playas sin gente'))
    }
    if(!waiting?.length)return
    const {x,z}=camera.position,far=reach*Math.min(1.6,Math.max(1,camera.zoom))
    // One stretch for each frame, the nearest first.
    let next=-1,least=far
    waiting.forEach((s,i)=>{const d=Math.hypot(s.x-x,s.z-z);if(d<least){least=d;next=i}})
    if(next<0)return
    const [s]=waiting.splice(next,1),seed=Math.abs(Math.round(s.x*7+s.z*13))%99991
    const plan:Beach={sand:s.sand,people:s.people,parasols:Math.round(s.people*.13),seed}
    people.beach(plan)
    people.add(...waterside(s,height,dice(seed+1)))
  }
}

function buoyLines(scene:T.Scene){
  const at=swimLines.flatMap(line=>line.slice(1).flatMap((b,i)=>{
    const a=line[i],n=Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/9)
    return Array.from({length:n},(_,k)=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n,k%5?.17:.42] as const)
  }))
  const mesh=new T.InstancedMesh(new T.SphereGeometry(1,14,10),new T.MeshStandardMaterial({color:0xf4b71c,roughness:.5}),at.length),pose=new T.Object3D()
  at.forEach(([x,z,r],i)=>{pose.position.set(x,r*.35,z);pose.scale.setScalar(r);pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix)})
  mesh.name='Silgar y Baltar · boyas de baño'
  mesh.computeBoundingSphere()
  scene.add(mesh)
  return mesh
}

/** Adds the boats at anchor and the people to the harbours of the Rías. */
export function riasVida(scene:T.Scene,height:Height,moored:ReturnType<typeof mooredFleet>,obstacles:Obstacle[]){
  const solid=obstacles.slice(),fleet=anchoredFleet().filter(b=>solid.every(o=>Math.hypot(o.x-b.x,o.z-b.z)>o.radius+b.size*.5+2))
  for(const b of fleet)moored.add(b.sail?'vela':'motor',b.x,b.z,Math.atan2(-b.dx,-b.dz),b.size*(b.sail?1.05:1),b.tone)
  obstacles.push(...mooredObstacles(fleet))
  const people=beachPeople(scene,height),fill=beachLife(people,height,'./geodata/playas.json'),buoys=buoyLines(scene)
  return {...moored,update(camera:T.PerspectiveCamera,level:number){
    moored.update(camera,level)
    fill(camera)
    people.update(camera,level)
    buoys.position.y=level
    const c=buoys.boundingSphere!
    buoys.visible=Math.hypot(c.center.x-camera.position.x,c.center.z-camera.position.z)<c.radius+1200*camera.zoom
  }}
}
