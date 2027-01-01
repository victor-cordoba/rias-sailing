// What the night lessons put on the sea: practice buoys with their lantern,
// ships with the lights of the regulations, and the glow of each one. Built
// the first time a lesson needs them; nothing exists before that.
import * as T from 'three/webgpu'
import {attribute,uniform} from 'three/tsl'
import {batch} from './deck.ts'
import {feederHull} from './coaster.ts'
import {glows,type Lamp} from './night-lights.ts'
import {shining} from './beacons.ts'
import {model} from './models.ts'
import {otherBoat,type SeaGrid} from './per-cruces-view.ts'
import {lit,markTypes,type MarkKind,type ShipKind,type Tone} from './noche.ts'
import type {PlacedMark,PlacedShip} from './noche-travesia.ts'
import {rad,wave,type State} from './sim.ts'

type Light=Parameters<typeof shining>[0]
const tones:Record<Tone,readonly [number,number,number]>={white:[1,.93,.78],red:[1,.08,.05],green:[.06,1,.34],yellow:[1,.72,.08]}
const paint={red:0xb3201c,green:0x0f7a45,black:0x15181a,yellow:0xe3b211,white:0xe9e6dc}
export const lanternHeight=3.62

/** Colours of the body from the water up, and the topmark, by R1001. */
const dress:Record<MarkKind,{bands:readonly (keyof typeof paint)[],top:'can'|'cone'|'balls'|'ball'|'cross'|'up'|'down'|'apart'|'together',tone:keyof typeof paint}>={
  babor:{bands:['red'],top:'can',tone:'red'},estribor:{bands:['green'],top:'cone',tone:'green'},
  'canal-estribor':{bands:['red','green','red'],top:'can',tone:'red'},'canal-babor':{bands:['green','red','green'],top:'cone',tone:'green'},
  norte:{bands:['yellow','black'],top:'up',tone:'black'},sur:{bands:['black','yellow'],top:'down',tone:'black'},
  este:{bands:['black','yellow','black'],top:'apart',tone:'black'},oeste:{bands:['yellow','black','yellow'],top:'together',tone:'black'},
  peligro:{bands:['black','red','black'],top:'balls',tone:'black'},aguas:{bands:['red'],top:'ball',tone:'red'},especial:{bands:['yellow'],top:'cross',tone:'yellow'}}

type P3=[number,number,number]
/** Without a torch she is painted for the day. */
export function buoyModel(kind:MarkKind,torch?:ReturnType<typeof uniform>){
  const boat=new T.Group(),{body,colourAt}=(()=>{
    const {bands}=dress[kind]
    return {body:batch(boat,.03,.62),colourAt:(y:number)=>paint[bands[Math.min(bands.length-1,Math.max(0,Math.floor((y-.1)/3.1*bands.length)))]]}
  })()
  const n=28
  const ring=(y:number,r:number):P3[]=>Array.from({length:n},(_,i)=>[r*Math.cos(i*2*Math.PI/n),y,r*Math.sin(i*2*Math.PI/n)])
  // A steel pillar: float with its fender, shoulder and tapering column.
  const outline=[[-.7,.25],[-.62,.95],[-.35,1.16],[.1,1.2],[.42,1.18],[.56,1.04],[.64,.62],[.78,.46],[1.15,.41],[1.6,.36],[2.17,.31],[2.7,.27],[3.2,.24],[3.24,.05]] as const
  const {bands}=dress[kind]
  // Cut the column where a band ends, so that its edge is clean.
  const cuts=Array.from({length:bands.length-1},(_,i)=>.1+3.1*(i+1)/bands.length)
  const radius=(y:number)=>{
    const i=outline.findIndex(p=>p[0]>=y),a=outline[i-1],b=outline[i]
    return a[1]+(b[1]-a[1])*(y-a[0])/(b[0]-a[0])
  }
  const edges=[-.7,.1,...cuts,3.24]
  for(let i=0;i<edges.length-1;i++){
    const from=edges[i],to=edges[i+1]
    const rows=[[from,i?radius(from):.25],...outline.filter(p=>p[0]>from&&p[0]<to),[to,to===3.24?.05:radius(to)]] as [number,number][]
    body.loft(rows.map(([y,r])=>ring(y,r)),i?colourAt((from+to)/2):0x2f3a2c)
  }
  // Safe water: white stripes stand on the red column.
  if(kind==='aguas')for(let k=0;k<4;k++){
    const a=k*Math.PI/2
    const strip=(y:number,r:number):P3[]=>[-.38,-.13,.13,.38].map(d=>[(r+.012)*Math.cos(a+d),y,(r+.012)*Math.sin(a+d)] as P3)
    const rows=outline.filter(p=>p[0]>=.1&&p[0]<3.24).map(([y,r])=>strip(y,r))
    for(let i=0;i<rows.length-1;i++)body.loft([rows[i],rows[i+1]],paint.white)
  }
  const belt=ring(.2,1.21)
  belt.forEach((p,i)=>body.rod(p,belt[(i+1)%n],.055,0x16191a))
  body.disc(0,3.24,0,.3,.05,0x2b3132)
  body.disc(0,3.29,0,.12,.17,0x2b3132)
  body.disc(0,3.46,0,.15,.3,0xc9d2d2)
  body.disc(0,3.76,0,.17,.05,0x2b3132)
  body.rod([.27,3.26,0],[.27,4.05,0],.025,0x2b3132)
  body.rod([.27,4.05,0],[0,4.08,0],.025,0x2b3132)
  body.rod([0,4.05,0],[0,5.15,0],.028,0x2b3132)
  const {top,tone}=dress[kind],c=paint[tone]
  const cone=(y:number,up:boolean,h=.42)=>body.loft((up?[[y,.02],[y+.01,.3],[y+h,.015]]:[[y,.015],[y+h-.01,.3],[y+h,.02]]).map(([v,r])=>ring(v,r)),c)
  const ball=(y:number,r=.23)=>body.loft(Array.from({length:11},(_,i)=>{const a=-Math.PI/2+Math.PI*i/10;return ring(y+r*Math.sin(a),Math.max(.008,r*Math.cos(a)))}),c)
  if(top==='can')body.loft([[4.3,.02],[4.31,.25],[4.84,.25],[4.85,.02]].map(([y,r])=>ring(y,r)),c)
  else if(top==='cone')cone(4.3,true,.55)
  else if(top==='up'){cone(4.15,true);cone(4.7,true)}
  else if(top==='down'){cone(4.15,false);cone(4.7,false)}
  else if(top==='apart'){cone(4.15,false);cone(4.7,true)}
  else if(top==='together'){cone(4.15,true);cone(4.7,false)}
  else if(top==='balls'){ball(4.42);ball(4.96)}
  else if(top==='ball')ball(4.6,.3)
  else{body.rod([-.28,4.3,0],[.28,4.86,0],.05,c);body.rod([.28,4.3,0],[-.28,4.86,0],.05,c)}
  body.finish()
  if(torch)boat.traverse(o=>{
    const mesh=o as T.Mesh
    if(!mesh.isMesh)return
    ;(mesh.material as T.Material).dispose()
    // The torch is ours, not the sky's: it shines only once the answer is in.
    const steel=new T.MeshStandardNodeMaterial({vertexColors:true,roughness:.55,metalness:.03})
    steel.emissiveNode=attribute('color','vec3').mul(torch)
    // Until then she is a dark shape: the light has to tell which one she is.
    steel.colorNode=attribute('color','vec3').mul(torch.add(.03))
    steel.vertexColors=false
    mesh.material=steel
    mesh.castShadow=mesh.receiveShadow=false
  })
  boat.name='Boya de prácticas · '+markTypes[kind].name
  return boat
}

/** A 120 m feeder with her house aft, hull and hatches in one paint. */
function freighter(torch:ReturnType<typeof uniform>){
  const boat=new T.Group(),{box,rod,solid,finish}=batch(boat,.05,.7)
  void solid
  box(0,13,41,20,13,11,0xd9d6cb);box(0,20.8,39,23,2.6,7,0xd9d6cb);box(0,20.9,35.4,21,1.2,.2,0x1f2c33)
  box(0,17,49,6,8,5,0x8d4032)
  for(let i=0;i<5;i++)box(0,8.2,-39+i*15,19,2.6,13,0x6c4238)
  rod([0,7,-50],[0,17,-50],.25,0xd9d6cb);rod([0,22,38],[0,27.4,38],.25,0xd9d6cb)
  finish()
  boat.add(new T.Mesh(feederHull(),new T.MeshStandardMaterial({vertexColors:true,roughness:.7})))
  boat.traverse(o=>{
    const mesh=o as T.Mesh
    if(!mesh.isMesh)return
    ;(mesh.material as T.Material).dispose()
    const steel=new T.MeshStandardNodeMaterial({roughness:.7,side:T.DoubleSide})
    steel.emissiveNode=attribute('color','vec3').mul(torch)
    steel.colorNode=attribute('color','vec3').mul(torch.add(.03))
    mesh.material=steel
  })
  return boat
}
/** A model of the harbour, turned to our bow and able to take the torch. */
async function lent(name:string){
  const inner=await model(name),boat=new T.Group(),skins:T.MeshStandardMaterial[]=[]
  inner.rotation.y=Math.PI
  inner.traverse(o=>{
    const mesh=o as T.Mesh
    if(!mesh.isMesh)return
    const own=(mesh.material as T.MeshStandardMaterial).clone()
    own.emissive.set(0xffffff).multiply(own.color)
    own.emissiveMap=own.map
    own.emissiveIntensity=0
    own.userData.day=own.color.clone()
    mesh.material=own
    skins.push(own)
  })
  boat.add(inner)
  return {boat,skins}
}

/** A real lighthouse of the ría, drawn again so that it stands out. */
export type FarLight={x:number,y:number,z:number,tone:Tone,rhythm:Light}
export type NightSet={marks:readonly PlacedMark[],ship?:PlacedShip,beacon?:FarLight}
export function nightView(scene:T.Scene,sea:SeaGrid,level:()=>number){
  const torch=uniform(0)
  const root=new T.Group()
  root.name='Navegación nocturna'
  root.visible=false
  let lamps:ReturnType<typeof glows>|undefined
  const buoys=new Map<string,T.Group>(),hulls=new Map<string,T.Group>(),skins:T.MeshStandardMaterial[]=[]
  const sailing=otherBoat(scene,sea,level)
  const room=16
  const eye=new T.Vector3(),spot=new T.Vector3()
  const files:Partial<Record<ShipKind,string>>={motor:'lancha',arrastre:'pesquero',pesca:'pesquero',singobierno:'pesquero',fondeado:'pesquero'}
  function hull(kind:ShipKind){
    const name=kind==='buque'?'buque':files[kind]
    if(!name)return
    let group=hulls.get(name)
    if(!group){
      group=new T.Group()
      hulls.set(name,group)
      root.add(group)
      if(name==='buque')group.add(freighter(torch))
      else lent(name).then(l=>{
        group!.add(l.boat)
        // A light staff over the console, as small motor boats carry it.
        if(name==='lancha'){
          const staff=batch(group!,.6,.4)
          staff.rod([0,1.6,.4],[0,3.36,.4],.025,0x8d9698)
          staff.finish()
        }
        skins.push(...l.skins)}).catch(()=>{hulls.delete(name);group!.removeFromParent()})
    }
    return group
  }
  /** Draws the set around the player, or hides everything. `show` is how far
      the torch lights the hulls: below zero they are not drawn at all, only
      their lights. `least` is the width in pixels that no glow falls below, for
      the open view of the passage. */
  function draw(set:NightSet|undefined,s:State,camera:{position:T.Vector3,lens:number}|undefined,show=0,wind={from:15,wind:12},glow=1,least=0){
    if(!set){
      root.visible=false
      sailing.show(undefined,s)
      return
    }
    if(!root.parent)scene.add(root)
    root.visible=true
    if(!lamps){
      lamps=glows(room,true)
      root.add(lamps.sprite)
    }
    const hidden=show<0
    show=Math.max(0,show)
    torch.value=show*.55
    for(const m of skins){
      m.emissiveIntensity=show*.4
      m.color.copy(m.userData.day as T.Color).multiplyScalar(Math.min(1,.03+show))
    }
    if(camera){
      eye.copy(camera.position)
      lamps.lens.value=camera.lens
    }
    lamps.density.value=scene.fog instanceof T.FogExp2?scene.fog.density*.6:0
    const cx=Math.round(s.x*2)*.5,cz=Math.round(s.z*2)*.5
    const water=(x:number,z:number)=>sea.surfaceY(x-cx,z-cz)??wave(x,z,s.time,s.chop)+level()
    let i=0
    const lamp=(p:T.Vector3,tone:Tone,power:number,size:number,wide=least)=>{
      if(i>=room)return
      const [r,g,b]=tones[tone]
      lamps!.set(i++,{x:p.x,y:p.y,z:p.z,size:Math.max(size,wide*2*eye.distanceTo(p)/((camera?.lens??1)*innerHeight*3.2)),r,g,b} as Lamp,power)
    }
    for(const g of buoys.values())g.visible=false
    set.marks.forEach((m,n)=>{
      const id=m.kind+n
      let g=buoys.get(id)
      if(!g){g=buoyModel(m.kind,torch);buoys.set(id,g);root.add(g)}
      g.visible=true
      const y=water(m.x,m.z),dx=water(m.x+1.4,m.z)-y,dz=water(m.x,m.z+1.4)-y
      g.position.set(m.x,y-.1,m.z)
      g.rotation.set(dz*.35,0,-dx*.35)
      spot.set(0,lanternHeight,0).applyEuler(g.rotation).add(g.position)
      lamp(spot,markTypes[m.kind].tone,shining(markTypes[m.kind].rhythm as Light,s.time)*4.4*glow,.32)
    })
    if(set.beacon){
      const b=set.beacon
      spot.set(b.x,b.y,b.z)
      lamp(spot,b.tone,shining(b.rhythm,s.time)*4*glow,7)
    }
    for(const g of hulls.values())g.visible=false
    const ship=set.ship
    if(ship?.kind==='vela'&&!hidden)sailing.show({x:ship.x,z:ship.z,heading:ship.heading,speed:ship.speed},s,wind.from,wind.wind)
    else sailing.show(undefined,s)
    if(ship){
      const g=hull(ship.kind),big=ship.kind==='buque',y=big?level():water(ship.x,ship.z)*.7+level()*.3
      const place=g??root.userData.sail??(root.userData.sail=new T.Object3D())
      place.position.set(ship.x,y-(big?.2:0),ship.z)
      const roll=big?.004:.03
      place.rotation.set(roll*.5*Math.sin(s.time*.9),-ship.heading*rad,roll*Math.sin(s.time*.73+1),'YXZ')
      place.visible=!hidden
      // Bearing of the eye off her bow decides which lights reach it.
      const off=Math.atan2(eye.x-ship.x,ship.z-eye.z)/rad-ship.heading
      for(const l of lit(ship.kind,off)){
        spot.set(l.x,l.y,l.z).applyEuler(place.rotation).add(place.position)
        // Half as wide: the lanterns of one mast must stay apart.
        lamp(spot,l.tone,(l.tone==='white'?2.6:3.4)*glow,big?.5:.12,least*.5)
      }
    }
    while(i<room)lamps.set(i++,{x:0,y:-50,z:0,size:0,r:0,g:0,b:0})
    lamps.send()
  }
  return {draw}
}
export type NightView=ReturnType<typeof nightView>

