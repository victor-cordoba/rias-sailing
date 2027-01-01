import * as T from 'three/webgpu'
import {attribute,float,mix,smoothstep,texture,uv,vec2,vec3} from 'three/tsl'
import {landImage} from './land-cover.ts'

// Floating walkways as built in the marinas of the Rías: modules of 12 m,
// boards across or a concrete cap, aluminium side, rubber strake and floats
// with water between them. They ride on steel piles that stay put.
// Everything is modelled along Z in metres, with Y from the datum of the sea.
/** Height of the deck over the water, the same as in berth.ts. */
export const freeboard=.61
const baked={width:2.4,length:12}
export const pontoonKinds=['boards','cap','finger','pile','cleat','pedestal'] as const
export type PontoonKind=typeof pontoonKinds[number]
/** Metres at which each piece is worth drawing. */
export const pontoonRange:Record<PontoonKind,number>={boards:Infinity,cap:Infinity,finger:900,pile:2600,cleat:110,pedestal:420}

type Tone=readonly [number,number,number]
const metal:Tone=[.40,.42,.43],rubber:Tone=[.028,.031,.034],plank:Tone=[.255,.212,.160],cement:Tone=[.44,.425,.385]
const floatTop:Tone=[.30,.30,.28],weed:Tone=[.055,.062,.032]
/** What a face shows: nothing, boards or concrete. */
const bare=0,wood=1,cast=2

function builder(){
  const position:number[]=[],normal:number[]=[],colour:number[]=[],uvs:number[]=[],kind:number[]=[],index:number[]=[]
  /** Box by its limits; the lower edge can take another tone. */
  function box(x0:number,x1:number,y0:number,y1:number,z0:number,z1:number,tone:Tone,surface=bare,low:Tone=tone){
    const c=[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],h=[(x1-x0)/2,(y1-y0)/2,(z1-z0)/2]
    for(let axis=0;axis<3;axis++)for(const side of [-1,1]){
      if(axis===1&&side<0)continue
      const a=(axis+1)%3,b=(axis+2)%3,base=position.length/3
      for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        const p=[0,0,0],n=[0,0,0]
        p[axis]=c[axis]+side*h[axis];p[a]=c[a]+s*h[a];p[b]=c[b]+t*h[b];n[axis]=side
        position.push(...p);normal.push(...n);colour.push(...(p[1]<c[1]?low:tone))
        uvs.push(axis===0?p[1]:p[0],axis===2?p[1]:p[2]);kind.push(surface)
      }
      index.push(...(side>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]).map(i=>base+i))
    }
  }
  function add(g:T.BufferGeometry,tone:(y:number)=>Tone){
    const base=position.length/3,p=g.getAttribute('position'),n=g.getAttribute('normal')
    for(let i=0;i<p.count;i++){
      position.push(p.getX(i),p.getY(i),p.getZ(i));normal.push(n.getX(i),n.getY(i),n.getZ(i))
      colour.push(...tone(p.getY(i)));uvs.push(Math.atan2(p.getZ(i),p.getX(i))*.35,p.getY(i)*.45);kind.push(bare)
    }
    const order=g.getIndex()
    for(let i=0;i<(order?order.count:p.count);i++)index.push(base+(order?order.getX(i):i))
    g.dispose()
  }
  function done(width=1,length=1){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(position,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colour,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
    g.setAttribute('surface',new T.Float32BufferAttribute(kind,1))
    g.setIndex(index)
    return g.scale(1/width,1,1/length)
  }
  return {box,add,done}
}

/** A module, one metre wide and one long once divided by its real size. */
export function walkGeometry(style:'boards'|'cap'|'finger',length=baked.length){
  const {box,done}=builder(),w=style==='finger'?.6:baked.width,x=w/2,l=length/2-.04,top=freeboard
  if(style==='cap'){
    box(-x+.05,x-.05,-.45,top,-l,l,cement,cast,[.10,.105,.07])
    // Waling timber bolted along the cap.
    for(const k of [-1,1])box(k*x-(k>0?.07:0),k*x+(k>0?0:.07),top-.27,top-.06,-l,l,[.15,.115,.08],wood)
    return done(w,length)
  }
  const edge=style==='finger'?.05:.09
  box(-x+edge,x-edge,top-.05,top,-l,l,plank,wood)
  for(const k of [-1,1]){
    const a=k*x,b=k*(x-edge)
    box(Math.min(a,b),Math.max(a,b),top-(style==='finger'?.17:.27),top+.012,-l,l,metal)
    if(style==='boards')box(Math.min(a,a+k*.045),Math.max(a,a+k*.045),top-.13,top-.03,-l,l,rubber)
  }
  for(const k of [-1,1])box(-x+edge,x-edge,top-.24,top-.05,k>0?l-.05:-l,k>0?l:-l+.05,metal)
  // Floats, with daylight between them.
  const n=style==='finger'?2:Math.max(1,Math.round(length/2.7)),pitch=2*l/n,half=style==='finger'?.55:pitch*.37,inset=style==='finger'?.03:.16
  for(let i=0;i<n;i++){
    const z=-l+pitch*(i+.5)
    box(-x+inset,x-inset,.11,top-.2,z-half,z+half,floatTop)
    box(-x+inset-.004,x-inset+.004,-.45,.12,z-half-.004,z+half+.004,weed)
  }
  return done(w,length)
}
/** Deck on legs, for the fixed piers of the Mediterranean: boards or concrete from `top` down. */
export function pierGeometry(timber:boolean,top:number,length:number){
  const {box,done}=builder(),x=baked.width/2,l=length/2
  const dark:Tone=timber?[.16,.125,.09]:[.30,.29,.26]
  box(-x,x,top-(timber?.06:.2),top,-l,l,timber?plank:cement,timber?wood:cast)
  for(const k of [-1,1])box(k*(x-.14)-.07,k*(x-.14)+.07,top-.3,top-.05,-l,l,dark,timber?wood:cast)
  box(-x+.1,x-.1,top-.46,top-.28,-.1,.1,dark)
  return done(baked.width,length)
}

/** Steel pile with its white cap, weed and mussels up to the high water. */
export function pileGeometry(top=4.2){
  const {add,done}=builder(),steel:Tone=[.285,.285,.27]
  const ring=(a:number,b:number,low:Tone,high=low)=>add(new T.CylinderGeometry(.16,.16,b-a,14,1,true).translate(0,(a+b)/2,0),y=>y>(a+b)/2?high:low)
  const wet=Math.min(1.5,top*.35)
  const mussel:Tone=[.024,.027,.021],slime:Tone=[.088,.092,.060]
  ring(-6,wet-1,mussel);ring(wet-1,wet-.55,mussel,slime);ring(wet-.55,wet,slime,steel);ring(wet,top,steel)
  add(new T.ConeGeometry(.185,.3,12).translate(0,top+.15,0),()=>[.70,.71,.69])
  return done()
}
/** The four cleats of a module, scaled with it. */
function cleatGeometry(){
  const {box,add,done}=builder(),y=freeboard
  for(const x of [-baked.width/2+.16,baked.width/2-.16])for(const z of [-3,3]){
    for(const k of [-.06,.06])box(x-.025,x+.025,y,y+.075,z+k-.02,z+k+.02,metal)
    add(new T.CylinderGeometry(.021,.021,.34,6).rotateX(Math.PI/2).translate(x,y+.088,z),()=>metal)
  }
  return done(baked.width,baked.length)
}
/** Water and power for two berths. */
export function pedestalGeometry(){
  const {box,done}=builder(),y=freeboard,white:Tone=[.68,.69,.67]
  box(-.13,.13,y,y+.05,-.13,.13,metal)
  box(-.10,.10,y+.05,y+.98,-.10,.10,white)
  box(-.105,.105,y+.56,y+.80,-.075,.075,[.05,.09,.16])
  box(-.125,.125,y+.98,y+1.07,-.125,.125,[.06,.15,.27])
  box(-.06,.06,y+.30,y+.34,-.15,.15,[.34,.10,.05])
  return done()
}
export const pontoonGeometries=(pile?:number)=>({boards:walkGeometry('boards'),cap:walkGeometry('cap'),finger:walkGeometry('finger',7),
  pile:pileGeometry(pile),cleat:cleatGeometry(),pedestal:pedestalGeometry()})

let skin:T.MeshStandardNodeMaterial|undefined
/** One material for every piece. Wood in red and concrete in green (scripts/costa/pantalan.py). */
export function pontoonMaterial(){
  if(skin)return skin
  const map=landImage('pantalan')
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=8
  skin=new T.MeshStandardNodeMaterial({vertexColors:true})
  const surface=attribute('surface','float') as unknown as ReturnType<typeof float>,p=uv()
  const timber=smoothstep(.5,.6,surface).sub(smoothstep(1.4,1.5,surface)),cap=smoothstep(1.4,1.5,surface)
  // Nine boards to 1.26 m. The concrete tile, 2.5 m. A wide copy of the
  // same concrete stains both, so the boards do not repeat along the pier.
  const seen=texture(map,mix(vec2(p.y,p.x).div(1.26),p.div(2.5),cap)),stain=texture(map,p.div(vec2(5.3,7.9)).add(.37)).g
  const boards=seen.r.mul(2).mul(stain.mul(1.5).add(.25)),paste=seen.g.mul(1.1).add(.45).mul(stain.mul(.9).add(.55))
  const tone=mix(mix(stain.mul(.8).add(.6),boards,timber),paste,cap)
  // Salt bleaches the worn grain to grey; the sheltered one keeps its brown.
  const grey=mix(vec3(1),vec3(.86,.99,1.20),timber.mul(smoothstep(.40,.62,stain)).mul(.8))
  skin.colorNode=vec3(tone).mul(grey)
  skin.roughnessNode=mix(float(.55),float(.90),timber.add(cap))
  skin.metalnessNode=float(0)
  return skin
}

type Brush={put(colour:number,x:number,y:number,z:number,w:number,h:number,d:number,kind?:string):void}
type Options={concrete?:boolean,
  /** Metres added to the freeboard: the wave screens stand higher. */
  rise?:number,
  /** Distance between piles; 0, none. */
  piles?:number,
  /** Metres at the start without piles nor posts, where the gangway lands. */
  clear?:number,
  /** Which end is the land, −1 or 1 along the long axis. */
  root?:-1|1,
  /** Sides with boats: cleats and pedestals go there. */
  sides?:readonly number[],bare?:boolean}
const shades=[0xffffff,0xf4f1ec,0xe9e7e3,0xfaf6ee,0xefeae2]
/** Walkway over the rectangle that a plain box would take on the plan. */
export function walkway(site:Brush,x:number,z:number,w:number,d:number,{concrete=false,rise=0,piles=18,clear=6,root=-1,sides=[-1,1],bare:plain=false}:Options={}){
  const lying=w>d,long=Math.max(w,d),wide=Math.min(w,d),n=Math.max(1,Math.round(long/baked.length)),step=long/n
  const put=(shade:number,t:number,s:number,a:number,b:number,kind:PontoonKind,y=rise)=>
    site.put(shade,x+(lying?t:s),y,z+(lying?s:t),lying?b:a,1,lying?a:b,kind)
  for(let i=0;i<n;i++)put(shades[(i*3+Math.round(Math.abs(x+z)))%shades.length],step*(i+.5)-long/2,0,wide,step,concrete?'cap':'boards')
  // From the land outwards, so that nothing stands where the gangway lands.
  const at=(m:number)=>root*(long/2-m)
  // A wheel of the frame keeps the pile; the pile itself does not float.
  if(piles)for(let m=Math.min(clear+3,long-.6),k=0;m<long;m+=piles,k++){
    const s=(k%2?1:-1)*(wide/2+.24)
    put(0xffffff,at(m),s,1,1.001,'pile',0)
    site.put(0x59646a,x+(lying?at(m):s),freeboard+rise-.07,z+(lying?s:at(m)),.52,.1,.52,'fitting')
  }
  if(!plain)fittings(site,x,z,w,d,{rise,clear,root,sides})
}
/** Cleats along both edges and a pedestal for every two berths. */
export function fittings(site:Brush,x:number,z:number,w:number,d:number,{rise=0,clear=6,root=-1,sides=[-1,1]}:Options){
  const lying=w>d,long=Math.max(w,d),wide=Math.min(w,d),at=(m:number)=>root*(long/2-m)
  const put=(t:number,s:number,a:number,b:number,kind:PontoonKind)=>site.put(0xffffff,x+(lying?t:s),rise,z+(lying?s:t),lying?b:a,1,lying?a:b,kind)
  const n=Math.max(1,Math.round(long/baked.length)),step=long/n
  for(let i=0;i<n;i++)put(step*(i+.5)-long/2,0,wide,Math.max(step,wide+.01),'cleat')
  for(let m=clear+2,k=0;m<long-1;m+=11.5,k++)put(at(m),(sides[k%sides.length]??1)*(wide/2-.24),1,1.001,'pedestal')
}
/** Finger between two berths, over the rectangle of its box. */
export const finger=(site:Brush,x:number,z:number,w:number,d:number)=>site.put(0xffffff,x,-.07,z,w,1,d,'finger')
