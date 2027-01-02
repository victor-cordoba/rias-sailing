import * as T from 'three/webgpu'
import {attribute,float,fract,fwidth,mix,smoothstep,uniform,uv,vec3} from 'three/tsl'
import {stamped} from './assets.ts'
import {geodata,type Far} from './world.ts'
import {coastKit} from './brava.ts'
import {creusVias} from './creus-vias.ts'
import {kit} from './formentera.ts'
import {townHouses} from './creus-pueblos.ts'
import type {Beach,People} from './beach-people.ts'
import type {Moor} from './moored-fleet.ts'
import type {Skyline} from './coast-light.ts'

// What the Maresme and Barcelona share: towns house by house, towers with
// their real plan and height, the railway by the sea with its platforms and
// trains, and beaches with people and boats. Each map adds its landmarks.
export type P=readonly [x:number,z:number]
export type Height=(x:number,z:number)=>number
export type Fleet={add:(role:Parameters<Moor>[0],x:number,z:number,angle:number,length:number,tone:number,y?:number)=>void}
type Box=readonly [x0:number,z0:number,x1:number,z1:number]
type Front={andenes:number[][],torres:number[][]}
let front:Front={andenes:[],torres:[]}
/** Platforms and towers (scripts/mapas/litoral_pueblos.py), before the coast is built. */
export async function loadFront(){
  try{
    const r=await fetch(stamped(geodata+'frente.json'))
    if(!r.ok)throw Error(String(r.status))
    front=await r.json() as Front
  }catch{console.warn('Sin torres ni andenes')}
}
export const inBoxes=(towns:Readonly<Record<string,Box>>)=>(x:number,z:number)=>Object.values(towns).some(([a,b,c,d])=>x>a&&x<c&&z>b&&z<d)
const points=(l:readonly number[],from=0)=>{const p:[number,number][]=[];for(let i=from;i<l.length;i+=2)p.push([l[i]/10,l[i+1]/10]);return p}
const rnd=(a:number,b:number)=>Math.abs(Math.sin(a*12.9898+b*78.233)*43758.5453)%1

/** Walls around a plan with u in metres along them and v over the ground. */
export function shaft(plan:readonly P[],low:number,top:number,base=low){
  const pos:number[]=[],st:number[]=[],area=plan.reduce((s,[a,b],i)=>{const [c,d]=plan[(i+1)%plan.length];return s+a*d-c*b},0)
  let run=0
  for(let i=0;i<plan.length;i++){
    const [a,b]=plan[i],[c,d]=plan[(i+1)%plan.length],l=Math.hypot(c-a,d-b)
    const quad=[[a,low,b,run,low-base],[c,low,d,run+l,low-base],[c,top,d,run+l,top-base],[a,low,b,run,low-base],[c,top,d,run+l,top-base],[a,top,b,run,top-base]]
    for(const k of area<0?[0,1,2,3,4,5]:[0,2,1,3,5,4]){const q=quad[k];pos.push(q[0],q[1],q[2]);st.push(q[3],q[4])}
    run+=l
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(st,2));g.computeVertexNormals()
  return g
}
/** Storeys of glass between slabs. `glassy` from 0, flats with windows, to 1,
 *  a curtain wall; either may come from an attribute of the geometry. */
export function facade(sky:T.Color,tone?:readonly [number,number,number],glassy?:number){
  const m=new T.MeshStandardNodeMaterial({side:T.DoubleSide})
  const u=uv().x,v=uv().y,g=glassy===undefined?attribute('glassy','float'):float(glassy),wall=tone?vec3(...tone):attribute('color','vec3')
  type Value=ReturnType<typeof float>
  // Share of a pixel that is window, so that far storeys turn grey and never blink.
  const stripe=(x:Value,size:number,part:Value)=>{const q=x.div(size),w=fwidth(q).max(.02),d=fract(q).sub(.5).abs(),e=part.mul(.5);return mix(smoothstep(e.sub(w.mul(.5)),e.add(w.mul(.5)),d).oneMinus(),part,smoothstep(.35,1,w))}
  const pane=stripe(u as unknown as Value,3.1,mix(float(.52),float(.93),g) as unknown as Value).mul(stripe(v as unknown as Value,3.2,mix(float(.5),float(.86),g) as unknown as Value)).mul(smoothstep(.5,2,v))
  const glass=vec3(uniform(sky)).mul(mix(.16,.34,g)).add(vec3(.02,.03,.036))
  m.colorNode=mix(wall,glass,pane)
  m.roughnessNode=mix(float(.9),float(.22),pane)
  m.metalnessNode=pane.mul(.15)
  return m
}

export function litoral(scene:T.Scene,far:Far,height:Height,sky:T.Color,people:People,moored:Fleet,{towns,beaches,hauled,trains,glassy=.25,reach=3600,detail=700}:{towns:Readonly<Record<string,Box>>,beaches:readonly Beach[],hauled:readonly (readonly [number,number,number,number])[],trains:readonly P[],glassy?:number,reach?:number,detail?:number}){
  const skyline:Skyline[]=[],tools=coastKit(scene,height),{place,plain,low}=tools,pads:{x:number,z:number,r:number}[]=[]
  const ground=(x:number,z:number)=>height(x,z)||0
  // Towers in squares of 2 km: a plan, a height and the colour of its walls.
  const cells=new Map<string,number[][]>()
  for(const t of front.torres){const k=Math.floor(t[1]/2e4)+','+Math.floor(t[2]/2e4);cells.has(k)?cells.get(k)!.push(t):cells.set(k,[t])}
  const walls=facade(sky),roof=plain(0x8f8b84),ink=new T.Color()
  for(const list of cells.values()){
    const group=new T.Group(),tops=kit(),parts:{g:T.BufferGeometry,c:T.Color,q:number}[]=[]
    let cx=0,cz=0
    for(const t of list){
      const plan=points(t,1),foot=low(plan),base=Math.max(...plan.map(([x,z])=>ground(x,z))),top=base+t[0],x=plan.reduce((s,p)=>s+p[0],0)/plan.length,z=plan.reduce((s,p)=>s+p[1],0)/plan.length,r=Math.max(...plan.map(p=>Math.hypot(p[0]-x,p[1]-z)))
      cx+=x/list.length;cz+=z/list.length
      const q=rnd(x,z)<glassy+(t[0]>85?.35:0)?.75+.25*rnd(z,x):.1*rnd(z,x),c=ink.setHex(far.walls[Math.floor(rnd(x+1,z)*far.walls.length)]).clone()
      parts.push({g:shaft(plan,foot-2,top+1,base),c,q});tops.prism(plan,top-.4,top,roof)
      const s=Math.min(6,r*.4);tops.add(new T.BoxGeometry(s*2,3.4,s*1.5),roof,x,top+1.6,z,rnd(x,z)*.6)
      pads.push({x,z,r:r*.8});skyline.push({x,z,top,radius:r*.75,color:c.getHex()})
    }
    const n=parts.reduce((s,p)=>s+p.g.getAttribute('position').count,0),g=new T.BufferGeometry(),colour=new Float32Array(3*n),glass=new Float32Array(n)
    for(const [key,size] of [['position',3],['normal',3],['uv',2]] as const){const a=new Float32Array(n*size);let o=0;for(const p of parts){const b=p.g.getAttribute(key);a.set(b.array as Float32Array,o);o+=b.count*size}g.setAttribute(key,new T.BufferAttribute(a,size))}
    let o=0
    for(const p of parts)for(let i=p.g.getAttribute('position').count;i--;o++){p.c.toArray(colour,3*o);glass[o]=p.q}
    g.setAttribute('color',new T.BufferAttribute(colour,3));g.setAttribute('glassy',new T.BufferAttribute(glass,1))
    const mesh=new T.Mesh(g,walls);mesh.castShadow=mesh.receiveShadow=true
    group.name='Torres';group.add(mesh,...tops.done('').children);place(group,cx,cz,15000)
  }
  // Platforms with their canopies; the trains wait beside them.
  const concrete=plain(0xaaa49a),shed=plain(0xd8dad8,.6),steel=plain(0x6d7375,.6,.3)
  for(const a of front.andenes){
    const plan=points(a),k=kit(),top=Math.max(...plan.map(([x,z])=>ground(x,z)))+1.25,x=plan.reduce((s,p)=>s+p[0],0)/plan.length,z=plan.reduce((s,p)=>s+p[1],0)/plan.length
    k.prism(plan,low(plan)-1,top,concrete)
    let turn=0,l=0
    plan.forEach(([a,b],i)=>{const [c,d]=plan[(i+1)%plan.length],q=Math.hypot(c-a,d-b);if(q>l){l=q;turn=Math.atan2(c-a,d-b)}})
    const s=Math.sin(turn),c=Math.cos(turn),inside=(px:number,pz:number)=>{let r=false;plan.forEach(([a,b],i)=>{const [e,f]=plan[(i+1)%plan.length];if((b>pz)!==(f>pz)&&px<(e-a)*(pz-b)/(f-b)+a)r=!r});return r}
    for(let u=-16;u<=16;u+=8)if(inside(x+s*u,z+c*u)){k.add(new T.BoxGeometry(2.6,.14,8),shed,x+s*u,top+3.1,z+c*u,turn);k.add(new T.BoxGeometry(.14,3.1,.14),steel,x+s*u,top+1.55,z+c*u,turn)}
    for(let u=-l/2+12;u<l/2-8;u+=24)if(inside(x+s*u,z+c*u))k.add(new T.CylinderGeometry(.05,.07,4.6,6),steel,x+s*u,top+2.3,z+c*u)
    place(k.done('Andén'),x,z,2600)
  }
  const railway=creusVias(scene,height,{near:()=>true,trains})
  const ashore=hauled.filter(([x,z])=>ground(x,z)>.3)
  ashore.forEach(([x,z,turn,l],i)=>moored.add('playa',x,z,turn,l,i*5+1,height(x,z)))
  const clear=ashore.map(([x,z])=>({x,z,r:2.6}))
  for(const b of beaches)people.beach({...b,clear})
  const close=(x:number,z:number)=>Object.values(towns).some(([a,b,c,d])=>Math.hypot(Math.max(0,a-x,x-c),Math.max(0,b-z,z-d))<5200)
  const houses=townHouses(scene,height,sky,{file:'pueblos.json',name:'Casas de '+far.name,near:close,reach,detail})
  return {...tools,ground,skyline,pads,update(x:number,z:number,magnified:boolean){houses.update(x,z,magnified);railway.update(x,z,magnified);tools.show(x,z,magnified)}}
}
