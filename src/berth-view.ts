import * as T from 'three/webgpu'
import {bollard,deckLength,deckWidth,plan,ropes as rigOf,type Berth} from './berth.ts'
import {cruiserFrame} from './sections.ts'
import type {State} from './sim.ts'

const rad=Math.PI/180,free=.56,points=17,ring=6
// Grey hardwood boards, darker in the gaps. Drawn once, tiled along the deck.
function boards(){
  const canvas=document.createElement('canvas')
  canvas.width=256;canvas.height=512
  const c=canvas.getContext('2d')!
  let seed=11
  const random=()=>(seed=seed*16807%2147483647)/2147483647
  for(let i=0;i<14;i++){
    const y=i*512/14,tone=126+random()*34
    c.fillStyle=`rgb(${tone+8},${tone},${tone-13})`
    c.fillRect(0,y,256,512/14)
    for(let k=0;k<26;k++){
      c.fillStyle=`rgba(${random()<.5?'42,36,30':'214,205,190'},${.05+.09*random()})`
      c.fillRect(random()*200-20,y+random()*34,40+random()*190,.7+random())
    }
    c.fillStyle='rgba(19,20,21,.86)'
    c.fillRect(0,y,256,2.6)
    c.fillStyle='rgba(50,48,46,.7)'
    for(const x of [22,234])c.fillRect(x,y+15,3,3)
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=8
  return map
}

function dock(){
  // The deck goes in a group of its own: stern to it lies across the berth,
  // and on a pontoon of the coast only the cleats are needed.
  const whole=new T.Group(),root=new T.Group()
  whole.name='Pantalán de prácticas'
  whole.add(root)
  const map=boards(),w=deckWidth,l=deckLength
  map.repeat.set(1,l/2.1)
  const deck=new T.Mesh(new T.BoxGeometry(w-.16,.05,l),new T.MeshStandardMaterial({map,roughness:.93}))
  deck.position.y=free-.025
  root.add(deck)
  const metal=new T.MeshStandardMaterial({color:0x8b979c,metalness:.45,roughness:.46})
  const rubber=new T.MeshStandardMaterial({color:0x23282b,roughness:.88})
  const float=new T.MeshStandardMaterial({color:0x767b78,roughness:.96})
  const box=(m:T.Material,x:number,y:number,z:number,a:number,b:number,c:number)=>{
    const mesh=new T.Mesh(new T.BoxGeometry(a,b,c),m)
    mesh.position.set(x,y,z)
    root.add(mesh)
    return mesh
  }
  for(const side of [-1,1]){
    box(metal,side*(w/2-.05),free-.09,0,.1,.18,l+.02)
    box(rubber,side*(w/2+.015),free-.06,0,.05,.085,l)
  }
  for(const end of [-1,1])box(metal,0,free-.09,end*l/2,w,.18,.1)
  for(let i=0;i<6;i++)box(float,0,.07,(i-2.5)*l/6.2,w-.32,.62,2.25)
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
    const key=b.way+(b.port??'')
    if(key===fitted)return
    fitted=key
    const stern=b.way==='stern',posts=rigOf(b.way).filter(p=>!('deep' in p&&p.deep))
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
  for(const z of [-l*.36,l*.36]){
    const pile=new T.Mesh(new T.CylinderGeometry(.17,.17,9,18),metal)
    pile.position.set(-w/2-.24,-.9,z)
    pile.name='Pilote'
    root.add(pile)
    const cap=new T.Mesh(new T.ConeGeometry(.19,.2,18),new T.MeshStandardMaterial({color:0xe6e9e6,roughness:.6}))
    cap.position.set(-w/2-.24,3.7,z)
    cap.name='Pilote'
    root.add(cap)
  }
  return {whole,root,fit}
}

function fenders(){
  const root=new T.Group()
  root.name='Defensas'
  const skin=new T.MeshStandardMaterial({color:0xe9ecea,roughness:.42})
  const tip=new T.MeshStandardMaterial({color:0x24476a,roughness:.5})
  const rope=new T.MeshStandardMaterial({color:0x39444b,roughness:.9})
  for(const z of [-2.35,-.2,2,3.75]){
    const {beam,deck}=cruiserFrame(z),x=-beam-.105
    const body=new T.Mesh(new T.CapsuleGeometry(.105,.42,8,16),skin)
    body.position.set(x,deck-.56,z)
    const line=new T.Mesh(new T.CylinderGeometry(.007,.007,.72,6),rope)
    line.position.set(x+.05,deck+.06,z)
    line.rotation.z=-.12
    root.add(body,line)
    for(const k of [-1,1]){
      const end=new T.Mesh(new T.CylinderGeometry(.045,.045,.09,12),tip)
      end.position.set(x,deck-.56+k*.335,z)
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
    const rig=rigOf(s.berth.way),lift=s.berth.port?.05:0
    plan.forEach((_,k)=>{
      // Stern to there is one line less: its tube collapses to a point.
      const line=s.berth!.lines[k]??{on:false,length:0},rope=rig[k]??rig[0],deep='deep' in rope&&rope.deep
      const [x,z]=rope.cleat,{deck}=cruiserFrame(z),post=bollard(s.berth!,Math.min(k,rig.length-1))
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

/** Only exists once the docking lesson has been opened. */
export function berthView(scene:T.Scene){
  const {whole:pier,root:deck,fit}=dock(),guard=fenders(),other=fenders(),lines=ropes(scene)
  // The same fenders on the starboard side: mirrored through the centreline.
  other.scale.x=-1
  scene.add(pier)
  return (s:State|undefined,boat:T.Group,hull:T.Group,level:number)=>{
    const b=s?.berth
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
