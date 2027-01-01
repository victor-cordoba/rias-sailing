import type {Area,Site} from './zone.ts'

// Tools shared by the harbours of Combarro and Marín. The brushes of
// port.ts know more shapes than the common type of the zones lists.
type Shape='box'|'wall'|'balcony'|'pane'|'rubble'|'hull'|'car'|'fitting'|'gable'|'hip'|'house'|'cargo'|'coaster'|'ashlar'|'cobble'|'tree'|'rock'
type Point=[number,number,number]
export type Yard=Omit<Site,'put'> & {
  put:(c:number,u:number,y:number,v:number,w:number,h:number,d:number,kind?:Shape,storeys?:number)=>void
  beam:(c:number,a:Point,b:Point,width:number,kind?:Shape)=>void
}
export type Ground=(x:number,z:number)=>number
export type Plan=readonly (readonly [x:number,z:number])[]
export type Yards=(x:number,z:number,angle:number,floating?:boolean)=>Yard
export const yards=(area:Area)=>area as unknown as Yards

export const white=0xf1efe6,concrete=0xb9b6ab,steel=0x7d8686,dark=0x30363a,granite=0xa39b8b,clay=[0xa9654b,0xb5735a,0x9a5a45,0xbd7d5f]
/** U runs from one point to the other, with the land at +V on the right. */
export const along=(area:Yards,[ax,az]:readonly [number,number],[bx,bz]:readonly [number,number])=>
  ({yard:area(ax,az,Math.atan2(az-bz,bx-ax)),length:Math.hypot(bx-ax,bz-az)})

/** Quay wall along a shore walked with the land on the right hand. */
export function quays(area:Yards,plan:Plan,depth:number,top:number,tag=0){
  for(let i=1;i<plan.length;i++){
    const {yard,length}=along(area,plan[i-1],plan[i])
    // A hair of difference between neighbours, whose corners overlap.
    yard.quay(length/2,depth/2,length,depth,top+.008*((i+tag)%4))
  }
}
/** Armour stone at the foot of a quay, on its seaward side. */
export function armour(area:Yards,plan:Plan,top:number,rows=3){
  let n=0
  for(let i=1;i<plan.length;i++){
    const {yard,length}=along(area,plan[i-1],plan[i])
    yard.solid(length/2,-1.6*rows/2,length,1.6*rows)
    for(let j=0;j<rows;j++)for(let u=.6;u<length;u+=2.1){
      const r=chance(++n),s=chance(n+.37),t=chance(n*1.7)
      const p=yard.at(u+r,-.3-1.5*j-.6*s)
      area(p.x,p.z,6.28*t).put([0x9a9285,0xa89f8f,0x857e72,0x77746a][Math.floor(4*r)],0,top-.7-(top+.1)*j/rows+.3*s,0,1.9+.9*r,1.3+.6*s,1.8+.8*t,'rubble')
    }
  }
}
export const chance=(n:number)=>Math.abs(Math.sin(n*12.9898+4.137)*43758.5453)%1

/** Small craft on both sides of a floating pontoon, from its root outwards.
 *  The whole row is one contact: nobody sails between two berths. */
export function pontoon(area:Yards,height:Ground,a:readonly [number,number],b:readonly [number,number],
  {gap=4.2,size=8,sides=[-1,1],sail=.2,fill=.9}:{gap?:number,size?:number,sides?:readonly number[],sail?:number,fill?:number}={}){
  const {length}=along(area,a,b),yard=area(a[0],a[1],Math.atan2(a[1]-b[1],b[0]-a[0]),true)
  const reach=size+1.4
  yard.solid(length/2,sides.length>1?0:sides[0]*reach/2,length,sides.length>1?2*reach:reach)
  yard.put(0x364447,length/2,.12,0,length,.64,2.1)
  yard.put(0xa59a86,length/2,.5,0,length,.14,2.2)
  for(let u=6;u<length;u+=16)yard.put(steel,u,1.2,0,.26,3,.26)
  for(const side of sides)for(let u=gap*.7;u<length-1;u+=gap){
    const k=chance(a[0]+u*3.3+side*7.1),j=chance(a[1]+u*1.9+side*2.7)
    if(k>fill)continue
    const long=size*(.72+.36*j),p=yard.at(u,side*(1.5+long/2))
    if(height(p.x,p.z)!==0)continue
    const boat=area(p.x,p.z,Math.atan2(a[1]-b[1],b[0]-a[0])+(side>0?Math.PI:0),true)
    smallCraft(boat,long,Math.floor(997*k+89*j),j<sail)
  }
}
const covers=[0x294d61,0x375d7a,0x4d5351,0x885044,0xc1b9a7]
export function smallCraft(boat:Yard,long:number,tone:number,sail=false){
  const beam=.3*long+.35
  boat.put(tone%9===0?0x2d4a63:tone%7===0?0x8f3a33:white,0,.36,0,beam,1.5,long,'hull')
  if(sail){
    const top=long*1.3+1
    boat.put(white,0,1.1,-.06*long,beam*.58,.42,long*.42)
    boat.put(0xc4cac7,0,top/2+.9,-.1*long,.13,top,.13)
    boat.put(covers[tone%5],0,2,.16*long,.28,.34,long*.4)
  }else if(tone%4){
    boat.put(white,0,1.16,-.04*long,beam*.62,.62,long*.36)
    boat.put(0x23343c,0,1.52,-.08*long,beam*.58,.36,long*.24,'pane')
    boat.put(white,0,1.74,-.06*long,beam*.62,.1,long*.3)
  }else boat.put(covers[tone%5],0,1.02,.06*long,beam*.72,.3,long*.6)
  if(!sail&&tone%3)boat.put(0x2b3338,0,.95,.51*long,.5,.8,.5)
}

/** Ship alongside, bow and stern as measured on the photograph. */
export type Berth={bow:readonly [number,number],stern:readonly [number,number],beam:number,kind:'trawler'|'freezer'|'bulk'|'boxes'|'navy'|'inshore',hull:number}
export function ship(area:Yards,height:Ground,b:Berth){
  const dx=b.bow[0]-b.stern[0],dz=b.bow[1]-b.stern[1],long=Math.hypot(dx,dz),x=(b.bow[0]+b.stern[0])/2,z=(b.bow[1]+b.stern[1])/2
  // The bow of every hull points to −V.
  const s=area(x,z,Math.atan2(-dx,-dz),true),w=b.beam,v=(t:number)=>t*long
  s.solid(0,0,w,long)
  const house=(y:number,t:number,wide:number,high:number,deep:number,glass=true)=>{
    s.put(white,0,y+high/2,v(t),wide,high,deep)
    if(glass)s.put(0x22333b,0,y+high-.85,v(t),wide+.08,.7,deep+.08,'pane')
  }
  if(b.kind==='bulk'||b.kind==='boxes'){
    const deck=6.7*w/24
    s.put(b.hull,0,0,0,w/24,w/24,long/120,'coaster')
    for(const [k,t] of [.385,.385,.385,.385].entries())house(deck+2.7*k,t,w*(.86-.05*k),2.7,long*(.1-.012*k))
    s.put(0xc9673a,0,deck+13,v(.42),2.6,4.4,3)
    s.put(steel,0,deck+13.5,v(.36),.35,6,.35)
    s.put(steel,0,deck+4,v(-.45),.35,8,.35)
    if(b.kind==='bulk')for(let i=0;i<4;i++){
      s.put(0x6d4a40,0,deck+.9,v(-.33+.17*i),w*.68,1.8,long*.145)
      s.put(0x8a5a4c,0,deck+1.9,v(-.33+.17*i),w*.72,.25,long*.15)
    }else for(let i=0;i<6;i++)for(let j=0;j<5;j++)for(let k=0;k<1+Math.floor(3*chance(i*5.1+j));k++)
      s.put(freight[Math.floor(8*chance(i*3+j*7+k*11))],(j-2)*2.5*w/18,deck+2+2.6*k,v(-.35)+i*12.5,2.44,2.59,12.1,'cargo')
    return
  }
  const deep=.72*w,deck=.38*deep+.1*w
  s.put(b.hull,0,.1*w,0,w,deep,long,'hull')
  if(b.kind==='navy'){
    house(deck,-.02,w*.66,2.3,long*.4);house(deck+2.3,-.1,w*.5,2.1,long*.2)
    s.put(steel,0,deck+7.5,v(-.04),.22,6.4,.22);s.put(steel,0,deck+8.6,v(-.04),w*.4,.14,.14)
    return
  }
  const large=long>40
  // Bridge forward, working deck and gallows aft, as in the fleet of Marín.
  house(deck,large?-.14:-.2,w*.8,2.5,long*(large?.36:.26),false)
  house(deck+2.5,large?-.18:-.2,w*.66,2.5,long*(large?.2:.17))
  if(large)house(deck+5,-.2,w*.5,2.4,long*.1)
  const top=deck+(large?7.4:5)
  s.put(steel,0,top+2.6,v(-.2),.24,5.4,.24);s.put(steel,0,top+3.6,v(-.2),w*.42,.13,.13)
  for(const t of large?[.16,.44]:[.42]){
    const tall=large?7.5:4
    for(const k of [-1,1])s.put(b.kind==='freezer'?white:0xd9a43a,k*w*.33,deck+tall/2,v(t),.34,tall,.4)
    s.put(b.kind==='freezer'?white:0xd9a43a,0,deck+tall,v(t),w*.72,.4,.5)
  }
  s.put(0x3c6f63,0,deck+.5,v(.3),w*.4,1,long*.08)
  if(large)s.put(0x35606f,w*.24,deck+4,v(.02),1.3,3.4,1.9)
}
export const freight=[0x9c4a3c,0xb9b5aa,0x3f6080,0x8a8d8b,0xc8c4b8,0x5d7f74,0xa86b45,0xd8d5cb]

/** Harbour crane on rails: portal, turning cabin, lattice jib and stays. */
export function crane(area:Yards,x:number,y:number,z:number,jib:number,size=1,paint=0xdfe3e2){
  const c=area(x,z,jib),k=size
  for(const u of [-1,1])for(const v of [-1,1]){
    c.beam(paint,[u*4.4*k,y,v*4.4*k],[u*2.3*k,y+10*k,v*2.3*k],.75*k)
    c.put(dark,u*4.4*k,y+.5,v*4.4*k,1,1,3.2*k)
  }
  for(const v of [-1,1]){c.put(paint,0,y+4.6*k,v*3.45*k,7.4*k,.5*k,.5*k);c.put(paint,v*3.45*k,y+4.6*k,0,.5*k,.5*k,7.4*k)}
  c.put(paint,0,y+10.3*k,0,6*k,.8*k,6*k)
  c.put(0x3e6a86,0,y+12.6*k,1.6*k,4.6*k,3.7*k,7.4*k)
  c.put(0x23343c,2.5*k,y+13.3*k,-2.2*k,1.3*k,2*k,1.8*k,'pane')
  // The jib rises over −V.
  const foot=[y+13*k,-2*k],tip=[y+30*k,-27*k],peak=[y+23*k,.5*k]
  const at=(t:number,u:number,lift:number):Point=>[u*k*(1-.72*t),foot[0]+(tip[0]-foot[0])*t+lift*k*(1-.6*t),foot[1]+(tip[1]-foot[1])*t]
  for(const u of [-.9,.9])for(const lift of [0,1.5])c.beam(paint,at(0,u,lift),at(1,u,lift),.26*k)
  for(let i=0;i<10;i++){
    for(const u of [-.9,.9])c.beam(paint,at(i/10,u,i%2?1.5:0),at((i+1)/10,u,i%2?0:1.5),.14*k)
    c.beam(paint,at(i/10,-.9,1.5),at((i+1)/10,.9,1.5),.12*k)
  }
  for(const u of [-1.3,1.3]){
    c.beam(paint,[u*k,y+14*k,4*k],[u*.4*k,peak[0],peak[1]],.3*k)
    c.beam(paint,[u*k,y+14*k,-1.5*k],[u*.4*k,peak[0],peak[1]],.3*k)
  }
  c.beam(steel,[0,peak[0],peak[1]],at(.96,0,1),.1*k)
  c.beam(steel,at(1,0,0),[0,y+9*k,tip[1]],.1*k)
  c.put(0xd8a63a,0,y+8.4*k,tip[1],.9*k,1.3*k,.9*k)
}

/** Industrial shed: panelled walls on a plinth, doors, and its roof. */
export function shed(area:Yards,x:number,z:number,angle:number,w:number,d:number,base:number,eaves:number,rise:number,wall=0xdcdfdc,roof=0xc9ced0){
  const s=area(x,z,angle)
  s.put(wall,0,base+eaves/2-.3,0,w,eaves+.6,d)
  for(const k of [-1,1])for(let u=-w/2+5;u<w/2-3;u+=10){
    s.put(0x8f9a9d,u,base+eaves/2,k*(d/2+.03),.22,eaves,.1)
    if(chance(u+x+k)<.45)s.put(0x52666f,u+5,base+2.3,k*(d/2+.05),4.4,4.6,.12)
  }
  s.put(0x8d8a80,0,base+.4,0,w+.14,1,d+.14)
  if(rise)s.put(roof,0,base+eaves,0,w+.8,rise,d+.9,'gable')
  else s.put(0xb4b9ba,0,base+eaves+.2,0,w+.5,.7,d+.5)
  return s
}
