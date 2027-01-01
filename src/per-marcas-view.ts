// What the PER lessons put on the sea by day: real hulls from the harbours,
// placed by hand, with the black shapes of the regulations on a halyard, and
// the buoys of a channel. Built the first time a lesson needs them.
import * as T from 'three/webgpu'
import {mix,texture,uniform,vec3} from 'three/tsl'
import {batch} from './deck.ts'
import {model} from './models.ts'
import {buoyModel} from './noche-view.ts'
import type {otherBoat,SeaGrid} from './per-cruces-view.ts'
import type {Pose} from './per-cruces.ts'
import type {Hull,Shape} from './per-marcas.ts'
import {rad,wave,type State} from './sim.ts'
import {makeWake} from './wake.ts'

type Spec={file:string,length:number,paint:readonly [number,number,number],
  /** A signal mast: metres aft of midships, height of its yard and of the
      deck or roof that it stands on. */
  hoist:readonly [aft:number,top:number,foot:number],
  /** Size of the shapes. 1 is the least that annex I allows. */
  size:number}
export const hulls:Record<Exclude<Hull,'velero'>,Spec>={
  pesquero:{file:'pesquero-blanco',length:12.5,paint:[.06,.22,.5],hoist:[-1.7,7.4,2.3],size:1.1},
  arrastrero:{file:'arrastrero',length:24,paint:[.05,.3,.16],hoist:[-5,10.8,3.9],size:1.3},
  remolcador:{file:'remolcador',length:28,paint:[.62,.06,.04],hoist:[.4,17,9.6],size:1.5},
  yate:{file:'yate',length:28,paint:[1.1,1.1,1.08],hoist:[-8,7.5,2.9],size:1.5},
  motora:{file:'lancha-clasica',length:12,paint:[1.1,1.1,1.08],hoist:[0,5.5,3.2],size:1},
  mercante:{file:'mercante',length:108,paint:[.62,.06,.04],hoist:[28,36,23],size:3.2}
}
export type Afloat={hull:Hull,pose:Pose,hoist?:readonly Shape[],hidden?:boolean}
export type ChannelBuoy={x:number,z:number,red:boolean}

/** The shapes of one hoist, from its top down. Diameter .6 m, 1.5 m apart. */
function shapes(hoist:readonly Shape[],size:number){
  const group=new T.Group(),black=new T.MeshStandardMaterial({color:0x0b0c0d,roughness:.85,side:T.DoubleSide})
  const r=.3*size,add=(g:T.BufferGeometry,y:number)=>{
    const m=new T.Mesh(g,black)
    m.position.y=y
    group.add(m)
  }
  const tall:Record<Shape,number>={bola:2*r,'cono-abajo':2*r,conos:4*r,bicono:4*r,cilindro:4*r}
  let y=-.3*size
  for(const s of hoist){
    const h=tall[s],mid=y-h/2
    if(s==='bola')add(new T.SphereGeometry(r,24,16),mid)
    else if(s==='cilindro')add(new T.CylinderGeometry(r,r,h,24),mid)
    else if(s==='cono-abajo')add(new T.ConeGeometry(r,h,24).rotateX(Math.PI),mid)
    else for(const k of [1,-1])add(new T.ConeGeometry(r,2*r,24).rotateX((k>0)===(s==='conos')?Math.PI:0),mid+k*r)
    // Between two shapes of one hoist, metre and a half.
    y-=h+Math.max(.9*size,1.5-h*.2)
  }
  const length=-y
  return {group,length,black}
}

export function daylightFleet(scene:T.Scene,sea:SeaGrid,level:()=>number,sailing:ReturnType<typeof otherBoat>){
  const root=new T.Group(),foam=new T.Group()
  root.name='Prácticas del PER'
  type Made={group:T.Group,lift:number}
  const made=new Map<string,Made>(),wakes=new Map<string,{group:T.Group,update:ReturnType<typeof makeWake>}>()
  const hoists=new Map<string,ReturnType<typeof shapes>>(),buoys:{red:boolean,boat:T.Group}[]=[]
  let rope:T.Mesh|undefined
  function vessel(hull:Exclude<Hull,'velero'>,key:string){
    let m=made.get(key)
    if(m)return m
    const spec=hulls[hull],group=new T.Group()
    made.set(key,m={group,lift:0})
    root.add(group)
    model('amarrados/'+spec.file).then(file=>{
      // The file brings three meshes: only the whole one is seen from here.
      const inner=new T.Group()
      inner.add(file)
      inner.rotation.y=Math.PI
      file.traverse(o=>{
        const mesh=o as T.Mesh
        if(!mesh.isMesh)return
        mesh.visible=mesh.name==='L0'||mesh.parent?.name==='L0'
        if(!mesh.visible)return
        const old=mesh.material as T.MeshStandardMaterial,coat=new T.MeshStandardNodeMaterial({side:T.DoubleSide})
        const orm=texture(old.roughnessMap!)
        coat.colorNode=texture(old.map!).rgb.mul(mix(vec3(1),uniform(new T.Vector3(...spec.paint)),orm.r))
        coat.roughnessNode=orm.g
        coat.metalnessNode=orm.b
        mesh.material=coat
      })
      group.add(inner)
    }).catch(()=>{
      made.delete(key)
      group.removeFromParent()
    })
    return m
  }
  function hoistOn(id:string,hoist:readonly Shape[],size:number,parent:T.Object3D,[aft,top,foot]:readonly [number,number,number],stay?:readonly [number,number,number]){
    const key=id+hoist.join()+size
    let h=hoists.get(key)
    if(!h){
      const s=shapes(hoist,size),rig=new T.Group(),fittings=batch(rig,.3,.5),tall=top-foot
      h=s
      if(stay){
        // Aboard the sailing boat it goes up from the foredeck to the mast.
        fittings.rod([0,0,0],[stay[0],stay[1]-top,stay[2]-aft],.012,0x2b2f31)
        fittings.rod([0,0,0],[0,-s.length,0],.012,0x2b2f31)
        fittings.rod([0,-s.length,0],[-.1,foot-top,-.5],.012,0x2b2f31)
      }else{
        // The shapes hang from a short yard, clear of the mast.
        const out=.62*size,steel=0xdfe2df
        fittings.rod([-out,-tall,0],[-out,.5*size,0],.05*size,steel)
        fittings.rod([-out*1.9,0,0],[.12*size,0,0],.032*size,steel)
        fittings.rod([0,0,0],[0,-Math.min(tall,s.length),0],.012*size,0x2b2f31)
        fittings.rod([0,-Math.min(tall,s.length),0],[-out,-tall+.2,0],.012*size,0x2b2f31)
      }
      fittings.finish()
      s.group.add(rig)
      hoists.set(key,h)
    }
    if(h.group.parent!==parent)parent.add(h.group)
    h.group.visible=true
    h.group.position.set(stay?.5:.62*size,top,aft)
    return h
  }
  const spot=new T.Vector3(),frame=new T.Object3D()
  root.add(frame,foam)
  /** Centre of the shapes drawn last, for the eye that looks at them. */
  const centre=new T.Vector3()
  function draw(list:readonly Afloat[],s:State,marks:readonly ChannelBuoy[]=[],wind={from:0,wind:12},towed=false){
    for(const m of made.values())m.group.visible=false
    for(const w of wakes.values())w.group.visible=false
    for(const h of hoists.values())h.group.visible=false
    for(const b of buoys)b.boat.visible=false
    if(rope)rope.visible=false
    root.visible=!!(list.length||marks.length)
    if(!list.some(v=>v.hull==='velero'&&!v.hidden))sailing.show(undefined,s)
    if(!root.visible)return
    if(!root.parent)scene.add(root)
    const cx=Math.round(s.x*2)*.5,cz=Math.round(s.z*2)*.5
    const near=(x:number,z:number)=>sea.surfaceY(x,z)
    const water=(x:number,z:number)=>near(x-cx,z-cz)??wave(x,z,s.time,s.chop)+level()
    list.forEach((v,i)=>{
      if(v.hidden)return
      const {x,z,heading,speed}=v.pose,h=heading*rad
      if(v.hull==='velero'){
        sailing.show(v.pose,s,wind.from,wind.wind)
        if(v.hoist){
          frame.position.set(x,water(x,z)*.7+level()*.3,z)
          frame.rotation.set(0,-h,0)
          const at=hoistOn('v',v.hoist,1.1,frame,[-2.7,4.4,1.1],[-.35,7.2,-.9])
          at.group.getWorldPosition(centre)
          centre.y-=at.length/2
        }
        return
      }
      const spec=hulls[v.hull],big=spec.length>50,m=vessel(v.hull,v.hull+i),half=spec.length*.32
      const fx=Math.sin(h),fz=-Math.cos(h)
      const bow=big?level():water(x+fx*half,z+fz*half),stern=big?level():water(x-fx*half,z-fz*half)
      m.group.visible=true
      m.group.position.set(x,(bow+stern)/2,z)
      const roll=big?.004:Math.min(.035,.5/spec.length)
      m.group.rotation.set(Math.atan2(bow-stern,2*half)*.7,-h,roll*Math.sin(s.time*.73+i),'YXZ')
      if(v.hoist?.length){
        const at=hoistOn(v.hull+i,v.hoist,spec.size,m.group,spec.hoist)
        m.group.updateMatrixWorld(true)
        if(!i){
          at.group.getWorldPosition(centre)
          centre.y-=at.length/2
        }
      }
      if(Math.abs(speed)<.3)return
      let w=wakes.get(v.hull+i)
      if(!w){
        const group=new T.Group()
        foam.add(group)
        w={group,update:makeWake(group,sea.water,true)}
        wakes.set(v.hull+i,w)
      }
      w.group.visible=true
      // The ribbon is made for a hull of ten metres: under a longer one it
      // rides at her stern, where the propeller stirs the water.
      const aft=Math.max(0,spec.length/2-5.2)
      w.update({...s,boat:'oceanis',x:x-fx*aft,z:z-fz*aft,heading,speed:Math.max(0,speed),yaw:0,heel:0,leeway:0,capsize:undefined},cx,cz,(a,b)=>near(a,b)??wave(a+cx,b+cz,s.time,s.chop)+level(),level())
    })
    marks.forEach((m,i)=>{
      let b=buoys.find((b,k)=>k>=i&&b.red===m.red&&!b.boat.visible)
      if(!b){
        b={red:m.red,boat:buoyModel(m.red?'babor':'estribor')}
        buoys.push(b)
        root.add(b.boat)
      }
      b.boat.visible=true
      const y=water(m.x,m.z)
      b.boat.position.set(m.x,y-.1,m.z)
      b.boat.rotation.set((water(m.x,m.z+1.4)-y)*.35,0,-(water(m.x+1.4,m.z)-y)*.35)
    })
    // The towing cable leaves the stern and goes under the water.
    if(towed&&list[0]&&!list[0].hidden&&list[0].hull!=='velero'){
      if(!rope){
        const g=new T.Group(),b=batch(g,.1,.8)
        for(let i=0;i<12;i++){
          const p=(k:number):[number,number,number]=>[0,3.2*(1-k/12)**1.7-.5,k*3.2]
          b.rod(p(i),p(i+1),.05,0x2b2f31)
        }
        b.finish()
        rope=g.children[0] as T.Mesh
        root.add(rope)
      }
      const {pose,hull}=list[0],h=pose.heading*rad,l=hulls[hull].length/2-1
      rope.visible=true
      rope.position.set(pose.x-Math.sin(h)*l,level(),pose.z+Math.cos(h)*l)
      rope.rotation.set(0,-h,0)
    }
  }
  return {draw,centre:()=>spot.copy(centre)}
}
export type DayFleet=ReturnType<typeof daylightFleet>
