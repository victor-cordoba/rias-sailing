import * as T from 'three/webgpu'
import {bollard,deckLength,deckWidth,plan,ropes as rigOf,type Berth,type Keelboat} from './berth.ts'
import {freeboard,pedestalGeometry,pileGeometry,pontoonMaterial,walkGeometry} from './pontoon.ts'
import {station} from './lines-plan.ts'
import {cruiserFrame} from './sections.ts'
import type {State} from './sim.ts'

const rad=Math.PI/180,free=.56,points=17,ring=6
// Height of the deck edge and half beam where a cleat or a fender goes.
const edge=(boat:Keelboat,z:number)=>{
  if(boat==='oceanis')return cruiserFrame(z)
  const {beam,sheer}=station(z)
  return {beam,deck:sheer}
}
function dock(){
  // The deck goes in a group of its own: stern to it lies across the berth,
  // and on a pontoon of the coast only the cleats are needed.
  const whole=new T.Group(),root=new T.Group()
  whole.name='Pantalán de prácticas'
  whole.add(root)
  const w=deckWidth,l=deckLength,skin=pontoonMaterial()
  const piece=(g:T.BufferGeometry,x:number,z:number,y=free-freeboard)=>{
    const mesh=new T.Mesh(g,skin)
    mesh.position.set(x,y,z)
    root.add(mesh)
    return mesh
  }
  // Two modules, the same as on the coast.
  const walk=walkGeometry('boards')
  for(const k of [-1,1])piece(walk,0,k*l/4).scale.set(w,1,l/2)
  for(const z of [-l*.2,l*.3])piece(pedestalGeometry(),-w/2+.24,z)
  const metal=new T.MeshStandardMaterial({color:0x8b979c,metalness:.45,roughness:.46})
  // Cast horn cleats, one for each bollard of the berth in use.
  const horn=new T.CapsuleGeometry(.028,.25,4,10).rotateX(Math.PI/2)
  const cleats=plan.map(()=>{
    const cleat=new T.Group()
    for(const k of [-.055,.055]){
      const foot=new T.Mesh(new T.BoxGeometry(.04,.09,.035),metal)
      foot.position.set(0,free+.045,k)
      cleat.add(foot)
    }
    const bar=new T.Mesh(horn,metal)
    bar.position.y=free+.1
    cleat.add(bar)
    whole.add(cleat)
    return cleat
  })
  let fitted=''
  const fit=(b:Berth)=>{
    const key=b.way+(b.port??'')+(b.boat??'')
    if(key===fitted)return
    fitted=key
    const stern=b.way==='stern',posts=rigOf(b.way,b.boat).filter(p=>!('deep' in p&&p.deep))
    const spots=[...new Map(posts.map(p=>[p.post.join(),p.post])).values()]
    root.visible=!b.port
    root.rotation.y=stern?Math.PI/2:0
    cleats.forEach((cleat,i)=>{
      cleat.visible=i<spots.length
      if(!cleat.visible)return
      // The pontoons of the coast stand 5 cm higher than the one of the school.
      cleat.position.set(spots[i][0],b.port?.05:0,spots[i][1])
      cleat.rotation.y=stern?Math.PI/2:0
    })
  }
  // Two guide piles on the far side. The deck rides up and down on them.
  const post=pileGeometry(),ring=new T.BoxGeometry(.52,.1,.52)
  for(const z of [-l*.36,l*.36]){
    piece(post,-w/2-.24,z,0).name='Pilote'
    const guide=new T.Mesh(ring,metal)
    guide.position.set(-w/2-.24,free-.07,z)
    root.add(guide)
  }
  return {whole,root,fit}
}

function fenders(boat:Keelboat){
  const root=new T.Group()
  root.name='Defensas'
  const skin=new T.MeshStandardMaterial({color:0xe9ecea,roughness:.42})
  const tip=new T.MeshStandardMaterial({color:0x24476a,roughness:.5})
  const rope=new T.MeshStandardMaterial({color:0x39444b,roughness:.9})
  // The sport boat has less freeboard: shorter lanyards keep them off the water.
  const drop=boat==='oceanis'?.56:.4
  for(const z of boat==='oceanis'?[-2.35,-.2,2,3.75]:[-1.7,.1,1.6,2.9]){
    const {beam,deck}=edge(boat,z),x=-beam-.105
    const body=new T.Mesh(new T.CapsuleGeometry(.105,.42,8,16),skin)
    body.position.set(x,deck-drop,z)
    const line=new T.Mesh(new T.CylinderGeometry(.007,.007,drop+.16,6),rope)
    line.position.set(x+.05,deck+.06+(.56-drop)/2,z)
    line.rotation.z=-.12
    root.add(body,line)
    for(const k of [-1,1]){
      const end=new T.Mesh(new T.CylinderGeometry(.045,.045,.09,12),tip)
      end.position.set(x,deck-drop+k*.335,z)
      root.add(end)
    }
  }
  return root
}

function ropes(scene:T.Scene){
  const g=new T.BufferGeometry(),count=plan.length*points*ring,faces:number[]=[]
  const xyz=new T.BufferAttribute(new Float32Array(3*count),3).setUsage(T.DynamicDrawUsage)
  for(let k=0;k<plan.length;k++)for(let i=1;i<points;i++)for(let j=0;j<ring;j++){
    const a=(k*points+i)*ring,b=a-ring,n=(j+1)%ring
    faces.push(b+j,a+j,b+n,b+n,a+j,a+n)
  }
  g.setAttribute('position',xyz)
  g.setAttribute('normal',new T.BufferAttribute(new Float32Array(3*count),3).setUsage(T.DynamicDrawUsage))
  g.setIndex(faces)
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color:0xe4e0d2,roughness:.9}))
  mesh.name='Cabos de amarre'
  mesh.frustumCulled=false
  scene.add(mesh)
  const a=new T.Vector3(),b=new T.Vector3(),p=new T.Vector3(),along=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3()
  return (s:State|undefined,boat:T.Group,level:number)=>{
    mesh.visible=!!s?.berth?.lines.some(l=>l.on)
    if(!mesh.visible||!s?.berth)return
    boat.updateMatrixWorld()
    const boatId=s.berth.boat??'oceanis',rig=rigOf(s.berth.way,boatId),lift=s.berth.port?.05:0
    plan.forEach((_,k)=>{
      // Stern to there is one line less: its tube collapses to a point.
      const line=s.berth!.lines[k]??{on:false,length:0},rope=rig[k]??rig[0],deep='deep' in rope&&rope.deep
      const [x,z]=rope.cleat,{deck}=edge(boatId,z),post=bollard(s.berth!,Math.min(k,rig.length-1))
      a.set(x,deck+.07,z).applyMatrix4(boat.matrixWorld)
      // The bow line of a stern-to berth dives to its sinker on the bottom.
      b.set(post.x,deep?level-3.2:level+free+.08+lift,post.z)
      const flat=Math.hypot(a.x-b.x,a.z-b.z)
      // Shallow parabola with the arc length of the slack line.
      const sag=line.on&&!deep?Math.min(a.y-level-.05,b.y-level-.05,Math.sqrt(Math.max(0,line.length-flat)*flat*.375)+.02):0
      along.subVectors(b,a).normalize()
      side.set(-along.z,0,along.x).normalize()
      up.crossVectors(side,along)
      for(let i=0;i<points;i++){
        const t=i/(points-1)
        p.lerpVectors(a,b,t).y-=4*sag*t*(1-t)
        for(let j=0;j<ring;j++){
          const q=j*2*Math.PI/ring,c=Math.cos(q),e=Math.sin(q),r=line.on?.015:0,n=(k*points+i)*ring+j
          xyz.setXYZ(n,p.x+r*(side.x*c+up.x*e),p.y+r*(side.y*c+up.y*e),p.z+r*(side.z*c+up.z*e))
          g.attributes.normal.setXYZ(n,side.x*c+up.x*e,side.y*c+up.y*e,side.z*c+up.z*e)
        }
      }
    })
    xyz.needsUpdate=g.attributes.normal.needsUpdate=true
  }
}

/** Only exists once a berth has been approached. */
export function berthView(scene:T.Scene){
  const {whole:pier,root:deck,fit}=dock(),lines=ropes(scene)
  // The same fenders on the starboard side: mirrored through the centreline.
  const pair=(boat:Keelboat)=>{
    const guard=fenders(boat),other=fenders(boat)
    other.scale.x=-1
    return {boat,guard,other}
  }
  let out=pair('oceanis')
  scene.add(pier)
  return (s:State|undefined,boat:T.Group,hull:T.Group,level:number)=>{
    const b=s?.berth
    if(b&&(b.boat??'oceanis')!==out.boat){
      out.guard.removeFromParent()
      out.other.removeFromParent()
      out=pair(b.boat??'oceanis')
    }
    const {guard,other}=out
    pier.visible=!!b
    if(!b){
      guard.removeFromParent()
      other.removeFromParent()
    }else{
      // Out on the side that touches, and on both between two neighbours.
      for(const [set,on] of [[guard,b.way!=='starboard'],[other,b.way!=='port']] as const){
        if(!on)set.removeFromParent()
        else if(set.parent!==hull)hull.add(set)
      }
      fit(b)
      pier.position.set(b.x,level,b.z)
      pier.rotation.y=-b.heading*rad
      for(const child of deck.children)if(child.name==='Pilote'){
        child.userData.base??=child.position.y
        child.position.y=child.userData.base-level
      }
    }
    lines(s,boat,level)
  }
}
