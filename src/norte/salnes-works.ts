import type {Area,Site} from './zone.ts'
import {noise} from '../noise.ts'
import {moles,heads,wharves,piers,walks,pontoons,rows,sheds,moored,bridge,bridgePiers,roadLevel,onRoad,
  cabalo,sadurnino,fefinans,type Craft,type P} from './salnes-site.ts'

type Ground=(x:number,z:number)=>number
const white=0xf1efe6,concrete=0xb9b6ab,pale=0xcfcbbf,steel=0x7d8686,dark=0x30363a,glass=0x23424a
const granite=[0x9a9285,0xa89f8f,0x857e72,0x8f897c]

const span=(a:P,b:P)=>Math.hypot(b[0]-a[0],b[1]-a[1])
// Local u runs from a to b; the left hand of the walker is -v.
const along=(area:Area,a:P,b:P,floating=false)=>
  area((a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(a[1]-b[1],b[0]-a[0]),floating)

// A prism of twelve sides: six slabs crossed on the same axis.
function drum(area:Area,x:number,z:number,turn:number,color:number,y:number,size:number,h:number,kind:'box'|'pane'|'balcony'='box'){
  for(let k=0;k<6;k++)area(x,z,turn+k*Math.PI/6).put(color,0,y,0,size*.966,h,size*.26,kind)
}
// Poured slabs, each with its own weathering, over the top of a quay.
const slabs=[0x8f8b80,0x999488,0x87847a,0x94907f,0x9d988c]
function paving(site:Site,length:number,v:number,width:number,top:number,seed:number){
  const n=Math.max(1,Math.round(length/9))
  for(let i=0;i<n;i++)site.put(slabs[Math.floor(4.99*noise(i*3.7+seed,seed*.13))],(i+.5)*length/n-length/2,top+.2,v,length/n-.05,.06,width)
}

export function buildSalnes(area:Area,height:Ground){
  for(const m of moles)mole(area,m)
  for(const h of heads)roundHead(area,h.x,h.z,h.r,h.top)
  for(const w of wharves)wharf(area,w)
  for(const p of piers)pier(area,p)
  for(const w of walks)walk(area,height,w)
  for(const p of pontoons)pontoon(area,height,p)
  quayside(area,height)
  for(const s of sheds)shed(area,height,s)
  moored().forEach(b=>{
    if([0,b.size,-b.size].some(d=>height(b.x+d*Math.sin(b.turn),b.z+d*Math.cos(b.turn))!==0))return
    const site=area(b.x,b.z,b.turn,true)
    craft(site,b.i%5===0?'lancha':'marisqueo',b.size,b.i)
    site.solid(0,0,2,b.size)
    site.put(b.i%3?0xe8662d:0xe9e4d2,0,.22,-b.size/2-1.5,.42,.42,.42,'rubble')
  })
  yard(area)
  causeway(area,height)
  lighthouse(area,height)
  // Light of O Xufre, on the head of the long quay.
  drum(area,-11544,-35768,0,white,6,.75,5)
  area(-11544,-35768,0).put(dark,0,8.9,0,.35,.8,.35,'balcony')
  ruin(area,height)
  church(area,height)
}

// Armour stone down a slope of 5.2 m: a dark bed seen from afar and loose
// blocks over it. `out` is -1 on the left of the axis and 1 on the right.
function armour(area:Area,site:Site,from:number,to:number,half:number,out:-1|1,top:number,seed:number){
  const length=to-from,mid=(from+to)/2
  site.slope(0x5d584e,mid,out*(half+2.4),length,.7,5.6,out<0?-.9:top-.55,out<0?top-.55:-.9)
  site.solid(mid,out*(half+2.3),length,4.6)
  const n=Math.ceil(length/1.9)
  for(let j=0;j<4;j++)for(let i=0;i<n;i++){
    const r=noise(i*5.3+seed,j*7.9),s=noise(i*2.9,j*4.3+seed),t=noise(i*8.1+6,j*1.7+seed)
    const at=site.at(from+(i+.5+.7*(r-.5))*length/n,out*(half+.5+1.35*j+.7*s))
    stone(area,at,top-.55-(top+.5)/4.4*(j+.3*t),r,s,t,j)
  }
}
function stone(area:Area,q:{x:number,z:number},y:number,r:number,s:number,t:number,row:number){
  area(q.x,q.z,6.28*t).put(row>2?0x45443a:granite[Math.floor(4*r*.999)],0,y,0,1.6+.9*r,1+.6*s,1.4+.9*t,'rubble')
}
function roundHead(area:Area,x:number,z:number,r:number,top:number,rocks=false,toward=0){
  drum(area,x,z,toward,rocks?0x5d584e:concrete,(top-3)/2+.1,2*r,top+3.2)
  drum(area,x,z,toward,slabs[1],top+.22,2*r-.5,.06)
  area(x,z,toward).solid(0,0,1.8*r,1.8*r)
  if(!rocks)return
  const n=Math.round(r*3.4)
  for(let j=0;j<4;j++)for(let i=0;i<n;i++){
    const u=noise(i*3.1+r,j*5.7),s=noise(i*7.7,j*2.3+r),t=noise(i*1.3+x,j*9.1)
    const a=(i+u)/n*Math.PI*2,d=r+.3+1.3*j+.6*s
    stone(area,{x:x+d*Math.cos(a),z:z+d*Math.sin(a)},top-.6-(top+.5)/4.4*(j+.3*t),u,s,t,j)
  }
  area(x,z,toward).solid(0,0,2*r+8,2*r+8)
}
function mole(area:Area,m:typeof moles[number]){
  const half=m.width/2,n=m.line.length
  for(let i=1;i<n;i++){
    const a=m.line[i-1],b=m.line[i],length=span(a,b),site=along(area,a,b)
    site.quay(0,0,length+(i<n-1?m.width*.35:0),m.width,m.top)
    paving(site,length,0,m.width-.3,m.top,i+Math.abs(a[0])%50)
    for(const side of [-1,1] as const)if(m.rocks[side<0?0:1])armour(area,site,-length/2,length/2,half,side,m.top,i*13.7+a[0])
    // Wave wall on the sea side, capped in paler concrete.
    if(m.wall){
      site.put(concrete,0,m.top+.55,m.wall*(half-.45),length,1.1,.8,'wall')
      site.put(pale,0,m.top+1.14,m.wall*(half-.45),length,.1,.98)
    }
    for(let u=14-length/2;u<length/2;u+=38){
      const v=m.wall?-m.wall*(half-1):0
      site.put(steel,u,m.top+3.6,v,.14,7.2,.14,'balcony')
      site.put(steel,u,m.top+7.15,v+(m.wall??1)*.6,.14,.09,1.3,'balcony')
      site.put(white,u,m.top+7.08,v+(m.wall??1)*1.15,.3,.1,.5,'balcony')
    }
  }
  if(m.round){
    const [x,z]=m.line[n-1]
    roundHead(area,x,z,m.round,m.top,m.rocks.some(Boolean))
    // The head carries its light on a slender post: see `beacons`.
    const post=area(x,z,0)
    post.put(concrete,0,m.top+.4,0,1.5,.8,1.5)
    drum(area,x,z,0,white,m.top+2.9,.75,4.2)
    post.put(steel,0,m.top+5.1,0,1.3,.1,1.3,'balcony')
    post.put(dark,0,m.top+5.55,0,.35,.8,.35,'balcony')
  }
}
function bollards(site:Site,length:number,v:number,top:number){
  for(let u=7-length/2;u<length/2-3;u+=13)site.put(dark,u,top+.4,v,.4,.5,.4,'balcony')
}
function wharf(area:Area,w:typeof wharves[number]){
  for(let i=1;i<w.line.length;i++){
    const a=w.line[i-1],b=w.line[i],length=span(a,b),site=along(area,a,b)
    site.quay(0,w.depth/2,length,w.depth,w.top)
    paving(site,length,w.depth/2,w.depth-.3,w.top,i+Math.abs(a[1])%40)
    bollards(site,length,.9,w.top)
    for(let u=9-length/2;u<length/2-4;u+=18)for(const d of [-.25,.25])
      site.put(0xb9963f,u+d,w.top/2+.3,-.16,.08,w.top+.6,.08,'balcony')
  }
}
function pier(area:Area,p:typeof piers[number]){
  const length=span(p.a,p.b),site=along(area,p.a,p.b)
  // The quay brush puts its fenders on one face only; the other gets its own.
  site.quay(0,0,length,p.width,p.top)
  paving(site,length,0,p.width-.3,p.top,Math.abs(p.a[0])%60)
  for(const side of [-1,1])bollards(site,length,side*(p.width/2-.8),p.top)
  for(let u=5-length/2;u<length/2;u+=9)site.put(0x26282a,u,p.top-1.2,p.width/2+.2,.7,2,.35,'balcony')
}
function walk(area:Area,height:Ground,w:typeof walks[number]){
  const length=span(w.a,w.b),site=along(area,w.a,w.b)
  site.put(pale,0,w.top-.2,0,length,.4,w.width)
  for(const side of [-1,1]){
    site.put(steel,0,w.top+1,side*(w.width/2-.1),length,.07,.07,'balcony')
    site.put(steel,0,w.top+.5,side*(w.width/2-.1),length,.05,.05,'balcony')
    for(let u=-length/2;u<=length/2;u+=2.5)site.put(steel,u,w.top+.5,side*(w.width/2-.1),.06,1,.06,'balcony')
  }
  for(let u=8-length/2;u<length/2-4;u+=14){
    const q=site.at(u,0),low=Math.min(-1,height(q.x,q.z))
    for(const side of [-1,1])site.put(concrete,u,(w.top+low)/2-.3,side*(w.width/2-.4),.5,w.top-low-.4,.5)
    site.solid(u,0,1,w.width)
  }
}

const reds=[0xb5463a,0xa8382e,0xc25a48],small=[...reds,0xf1efe6,0x2d5a7c,0xe4e9e6,0x3f7f6a,0x8a5a38,0xd8c08a]
const working=[0x2f7a5a,0xf1efe6,0x2d5a7c,0x3f8f7a,0xe4e9e6,0x246a8a,0xb5463a,0xf1efe6]
/** A boat at the origin of a floating site, bow towards -v. */
function craft(boat:Site,kind:Craft,size:number,i:number){
  const r=noise(i*3.3,7.7+size),s=noise(i*1.7,3.1)
  if(kind==='bateeiro'){
    // Mussel boat: wide and flat, wheelhouse forward, and the crane that
    // lifts the ropes in the middle of a long open deck.
    const beam=size*.36,hull=working[i%working.length]
    boat.put(hull,0,.75,0,beam,1.9,size,'hull')
    boat.put([0x8b8f8a,0x7d8a86,0x93877a][i%3],0,1.13,.01*size,beam*.86,.95,size*.94,'hull')
    for(const side of [-1,1]){
      boat.put(steel,side*beam*.4,2.05,.16*size,.05,.05,size*.52,'balcony')
      for(const v of [-.08,.05,.18,.31,.42])boat.put(steel,side*beam*.4,1.78,v*size,.05,.56,.05,'balcony')
    }
    boat.put(white,0,2.6,-.22*size,beam*.62,2.3,size*.2)
    boat.put(glass,0,3.05,-.225*size,beam*.635,.7,size*.2,'pane')
    boat.put(hull===white?0x2d5a7c:hull,0,3.83,-.22*size,beam*.72,.14,size*.25)
    boat.put(steel,0,5,-.17*size,.12,2.4,.12,'balcony')
    boat.put(steel,0,5.4,-.17*size,1.1,.07,.07,'balcony')
    const arm=.8*(r-.5)
    boat.put(0xd8892f,beam*.26,2.9,.02*size,.34,2.9,.34)
    boat.slope(0xd8892f,beam*.26+arm,.15*size,.24,.24,size*.3,4.35,3.4)
    if(i%2)boat.put(0x2c3033,-.1*beam,1.9,.27*size,beam*.5,.7,size*.16)
    else for(const d of [0,1.1])boat.put(s<.5?0x3b6fa0:0xc9a23a,-.15*beam,1.85,.2*size+d,1.5,.6,.9)
    return
  }
  if(kind==='velero'){
    const beam=.33*size
    if(i%4===1)return craft(boat,'lancha',size*.85,i)
    boat.put(i%7===2?0x254862:white,0,.42,0,beam,1.5,size,'hull')
    boat.put(white,0,1.2,-.06*size,beam*.56,.46,size*.42)
    boat.put(glass,0,1.24,-.06*size,beam*.575,.17,size*.32,'pane')
    boat.put(0xb09570,0,1.03,.3*size,beam*.5,.06,size*.24)
    const mast=size*1.24
    boat.put(0xd9dcda,0,1+mast/2,-.1*size,.12,mast,.14)
    boat.put(0xd9dcda,0,1+mast*.56,-.1*size,beam*.6,.05,.07,'balcony')
    boat.put([0x22506a,0x2e4552,0xa89580,0x7a2f2c][Math.floor(s*3.99)],0,2.05,.13*size,.24,.32,size*.4)
    // Forestay and backstay, as thin as they look at the quay.
    boat.slope(0xb9bdbb,0,-.3*size,.035,.035,.4*size,1.1,mast*.97+1)
    boat.slope(0xb9bdbb,0,.2*size,.03,.03,.6*size,mast+1,1.1)
    return
  }
  const beam=kind==='lancha'?.36*size:.35*size
  const hull=kind==='lancha'?[white,white,0xe4e9e6,0x254862][Math.floor(r*3.99)]:small[Math.floor(r*(small.length-.01))]
  boat.put(hull,0,.28,0,beam,1,size,'hull')
  if(kind==='lancha'){
    if(s<.5){
      boat.put(white,0,.95,-.12*size,beam*.66,.7,size*.36)
      boat.put(glass,0,1.16,-.12*size,beam*.68,.26,size*.3,'pane')
    }else{
      boat.put(white,0,1.05,.02*size,.7,.9,.7)
      boat.put(0xd7dcdc,0,2.1,.05*size,beam*.72,.07,size*.24)
      for(const side of [-1,1])boat.put(steel,side*beam*.3,1.4,.05*size,.05,1.4,.05,'balcony')
    }
  }else{
    // Shellfish boat: open hull, a low shelter, baskets and the engine.
    // The inside follows the lines of the hull, a hand within the gunwale.
    boat.put([0x8a6a4a,0x77736a,0x5f7f86][i%3],0,.505,0,beam*.82,.46,size*.88,'hull')
    for(const v of s<.35?[.2]:[-.2,.02,.24])boat.put(0xa98a62,0,.74,v*size,beam*.74,.05,.24)
    if(s<.35){
      // Half-open shelter: a panel, its glass and a thin roof on two posts.
      boat.put(white,0,1.02,-.2*size,beam*.5,.62,.5)
      boat.put(glass,0,1.5,-.215*size,beam*.48,.36,.08,'pane')
      boat.put(white,0,1.74,-.13*size,beam*.58,.05,size*.2)
      for(const side of [-1,1])boat.put(steel,side*beam*.25,1.22,-.05*size,.045,1.04,.045,'balcony')
    }
    if(i%4===0)boat.put([0x3b6fa0,0xc9a23a,0x2f7a5a][(i>>2)%3],.1,.83,.1*size,.62,.26,.42)
  }
  // Outboard: cowl, leg and its tilt forward of the transom.
  boat.put(i%3?0x24282b:0xc9cccb,0,1.02,size*.485,.27,.3,.42)
  boat.put(0x1d2022,0,.58,size*.505,.13,.72,.2)
}

function pontoon(area:Area,height:Ground,p:typeof pontoons[number]){
  const length=span(p.a,p.b),width=p.width??2.4,site=along(area,p.a,p.b,true)
  site.put(0x6f7674,0,.24,0,length,.5,width)
  // The wide ones are floating breakwaters, of concrete.
  site.put(width>4?0xa09c91:0xb9a27c,0,.52,0,length,.07,width-.3)
  for(let u=8-length/2;u<length/2;u+=24){
    site.put(0x4a3b30,u,1.1,width/2+.28,.36,3.4,.36)
    site.put(0xd8b13a,u,2.85,width/2+.28,.44,.18,.44)
  }
  if(!p.boats||!p.size||!p.gap){site.solid(0,0,length,width);return}
  const sides=p.sides??[-1,1],reach=p.size+.6
  const lean=sides.length>1?0:sides[0]*reach/2
  const first=p.skip??3,start=-length/2+first
  site.solid(0,0,length,width)
  site.solid(first/2,lean,length-first,width+(sides.length>1?2:1)*reach)
  for(const side of sides)for(let k=0;start+k*p.gap<length/2-1;k++){
    const i=k*2+(side>0?1:0)+Math.round(Math.abs(p.a[0]))%97
    const u=start+k*p.gap,r=noise(i*2.3,p.a[1]*.01)
    // Finger between every other pair of boats.
    if(k%2===0)site.put(0xa9957a,u-p.gap/2,.45,side*(width/2+p.size*.32),.55,.22,p.size*.64)
    if(r>(p.full??1))continue
    const size=p.size*(.86+.26*noise(i*5.1,1.3)),q=site.at(u,side*(width/2+.5+size/2))
    if(height(q.x,q.z)!==0)continue
    // Bow to the pontoon or stern to it, as each one likes.
    const turn=(side>0?0:Math.PI)+(noise(i,9.2)<.3?Math.PI:0)
    craft(area(q.x,q.z,Math.atan2(p.a[1]-p.b[1],p.b[0]-p.a[0])+turn+.04*(r-.5),true),p.boats,size,i)
  }
}
function quayside(area:Area,height:Ground){
  for(const [n,row] of rows.entries()){
    const length=span(row.a,row.b),line=along(area,row.a,row.b,true),angle=Math.atan2(row.a[1]-row.b[1],row.b[0]-row.a[0])
    const deep=row.along?row.size*.36:row.size
    line.solid(0,-deep/2-.4,length+(row.along?row.size*.6:0),deep)
    for(let k=0;k*row.gap<=length;k++){
      const i=k+n*17
      if(noise(i*2.9,4.4)>(row.full??1))continue
      const size=row.size*(.84+.28*noise(i*4.1,8.3)),q=line.at(k*row.gap-length/2,-(row.along?size*.18:size/2)-.6)
      if(height(q.x,q.z)!==0)continue
      craft(area(q.x,q.z,angle+(row.along?Math.PI/2*(i%3?1:-1):Math.PI+(i%4?0:Math.PI)),true),row.boats,size,i)
    }
  }
}

function shed(area:Area,height:Ground,s:typeof sheds[number]){
  // The ridge runs along the local v axis.
  const site=area(s.x,s.z,s.angle),across=area(s.x,s.z,s.angle+Math.PI/2)
  const y=Math.max(3.4,height(s.x,s.z)),ridge=s.eaves+s.span*.13
  site.put(s.wall,0,y+s.eaves/2-.5,0,s.span,s.eaves+1,s.length)
  for(const side of [-1,1])across.slope(s.roof,0,side*s.span/4,s.length+.9,.2,s.span/2+.5,
    y+(side<0?s.eaves+.05:ridge),y+(side<0?ridge:s.eaves+.05))
  for(const end of [-1,1]){
    for(let j=0;j<5;j++)site.put(s.wall,0,y+s.eaves+(ridge-s.eaves)*(j+.5)/5,end*(s.length/2-.1),s.span*(1-(j+.6)/5),(ridge-s.eaves)/5+.05,.2)
    site.put(0x8fa0a6,0,y+.4*s.eaves,end*(s.length/2+.04),Math.min(5,s.span*.35),.8*s.eaves,.12,'balcony')
  }
  site.put(0x8d8a80,0,y+.35,0,s.span+.08,.7,s.length+.08)
  for(let v=-s.length/2+3.5;v<s.length/2-2;v+=5.5)for(const side of [-1,1]){
    if((Math.round(v)+s.length|0)%3===0)site.put(0x5f7f8c,side*(s.span/2+.03),y+1.7,v,.1,3.4,3.2,'balcony')
    else site.put(0x33454c,side*(s.span/2+.03),y+s.eaves-1.3,v,.08,.9,2.6,'pane')
  }
}

// Cars, crates and hauled boats on the quays, and the slip of Tragove.
function yard(area:Area){
  const lots:[P,P,number,number,number][]=[
    // From, to, how many, level and what: 0 cars, 1 crates, 2 hauled boats.
    [[-7600,-30585],[-7560,-30608],12,3.6,0],[[-8690,-35640],[-8790,-35662],24,3.65,0],
    [[-8690,-35665],[-8625,-35650],13,3.65,2],[[-8745,-35694],[-8650,-35672],15,3.65,2],
    [[-8690,-35520],[-8660,-35590],9,3.65,1],[[-11497,-35640],[-11514,-35690],14,3.6,0],
    [[-11536,-35720],[-11550,-35765],9,3.6,1],[[-11070,-35905],[-11085,-35940],8,3.6,2],
    [[-11910,-35515],[-11924,-35476],12,3.3,0],[[-8000,-30690],[-8100,-30632],11,4,1],
    [[-7420,-29790],[-7433,-29850],9,3.5,0],[[-8130,-30612],[-8240,-30546],9,4,1]
  ]
  const cars=[0xd9dbda,0x8e9497,0x25292d,0xc9c5ba,0x7a2a26,0xd9dbda,0x2f4d6b]
  for(const [n,[a,b,count,y,what]] of lots.entries())for(let k=0;k<count;k++){
    const t=(k+.5)/count,r=noise(k*3.9+n,n*2.7),s=noise(k*1.7,n*5.1+k)
    const angle=Math.atan2(a[1]-b[1],b[0]-a[0]),site=area(a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),angle)
    if(what===0){if(r<.85)site.put(cars[(k*3+n)%7],0,y+.03,0,1,1,1,'car')}
    else if(what===1)for(let j=0;j<3;j++){
      site.put([0x3b6fa0,0xd98b2b,0x2f7a5a,0xc9a23a][(k+j+n)%4],r*3+1.3*j,y+.4+.25*(j%2),2*s-1,1.1,.8+.5*(j%2),1)
    }else{
      const hull=site.at(0,2*(r-.5)),boat=area(hull.x,hull.z,angle+.1*(s-.5))
      for(const d of [-1.5,1.5])boat.put(0x6a5138,0,y+.3,d,1.6,.6,.3)
      boat.put(s<.6?white:small[k%small.length],0,y+1.25,0,2.5,1.5,6.5+2*r,'hull')
      if(k%2)boat.put(white,0,y+2.1,-.6,1.5,.8,2.4)
    }
  }
  // Boats under repair on the cradles of Cambados, over their rails.
  const heading=Math.atan2(-75,42),down=area(-7733,-30597,heading)
  down.slope(0x8e8a7e,0,0,20,.5,88,3.5,-1.6)
  down.solid(0,0,20,80)
  for(const u of [-6.5,-3.5,3.5,6.5])down.slope(0x5a4a3a,u,0,.3,.3,86,3.9,-1.2)
  for(const [u,v,size,c] of [[-5,-22,15,0x2d5a7c],[5,-27,13,0xb5463a]]){
    const q=down.at(u,v),y=3.5-5.1*(v+44)/88
    const boat=area(q.x,q.z,heading)
    for(const d of [-4,0,4])boat.put(0x6a5138,0,y+.5,d,2.6,.9,.4)
    boat.put(c,0,y+2.2,0,4.6,2.6,size,'hull')
    boat.put(white,0,y+4.3,-.2*size,2.9,2.2,.22*size)
    boat.put(glass,0,y+4.7,-.2*size,2.96,.6,.2*size,'pane')
  }
}

// Bridge of the island: a white concrete box girder on low rounded piers.
function causeway(area:Area,height:Ground){
  const wall=0xe2ded2,shade=0xc9c5b8,step=12.5
  const count=Math.round(bridge.length/step)
  for(let i=0;i<count;i++){
    const s0=i*bridge.length/count,s1=(i+1)*bridge.length/count
    const a=onRoad(s0),b=onRoad(s1),y0=roadLevel(s0),y1=roadLevel(s1),run=Math.hypot(b.x-a.x,b.z-a.z)+.12
    // Local v goes ahead, u to the side.
    const angle=Math.atan2(b.x-a.x,b.z-a.z),site=area((a.x+b.x)/2,(a.z+b.z)/2,angle)
    const bar=(c:number,u:number,y:number,w:number,h:number)=>site.slope(c,u,0,w,h,run,y0+y,y1+y)
    bar(wall,0,-.14,bridge.deck,.28)
    bar(0x55585a,0,.03,8,.06)
    for(const side of [-1,1]){
      bar(wall,side*6.35,.1,.3,.75)
      bar(0xb9b4a6,side*5.1,.1,1.9,.18)
      bar(steel,side*6.35,.95,.07,.07)
      bar(steel,side*6.35,.68,.05,.05)
      bar(0xeeece2,side*3.85,.045,.12,.065)
      // Underside of the cantilever, falling to the web.
      bar(shade,side*3.9,-.42,2.2,.32)
      for(let k=0;k<2;k++)site.put(steel,side*6.35,(y0+y1)/2+.72,(k-.5)*run/2,.08,.6,.08,'balcony')
      // The inclined web: a slab turned about the axis of the road.
      const web=site.at(side*2.95,0),y=(y0+y1)/2
      area(web.x,web.z,angle+Math.PI/2*side).slope(wall,0,0,run,.2,.6,y-2.3,y-.3)
    }
    bar(shade,0,-2.22,5.4,.2)
    if(i%4===2){
      const side=i%8===2?1:-1,y=(y0+y1)/2
      site.put(steel,side*6.35,y+4.4,0,.15,8,.15,'balcony')
      site.put(steel,side*5.6,y+8.35,0,1.6,.08,.1,'balcony')
      site.put(white,side*4.9,y+8.3,0,.6,.1,.26,'balcony')
    }
  }
  for(const s of bridgePiers){
    const p=onRoad(s),q=onRoad(s+1),angle=Math.atan2(q.x-p.x,q.z-p.z),site=area(p.x,p.z,angle)
    const top=roadLevel(s)-.25-bridge.depth-.35,low=Math.min(-3,height(p.x,p.z)-1)
    site.put(shade,0,(top-.7+low)/2,0,3.6,top-.7-low,1.8)
    for(const side of [-1,1]){
      const e=site.at(side*1.8,0)
      drum(area,e.x,e.z,angle,shade,(top+low)/2,1.84,top-low)
      site.put(shade,side*1.75,top-.35,0,1.5,.7,1.7)
      site.put(dark,side*1.75,top+.17,0,1,.36,1)
      area(e.x,e.z,angle).put(0x55564d,0,.3,0,1.9,1.5,1.9)
    }
    site.put(0x55564d,0,.3,0,3.7,1.5,1.9)
    site.solid(0,0,5.6,2)
  }
}

// Low granite house with a hipped clay roof and the lantern behind it.
function lighthouse(area:Area,height:Ground){
  const site=area(cabalo.x,cabalo.z,cabalo.angle),y=Math.max(4.6,height(cabalo.x,cabalo.z))
  const wall=0xf3efe4,stone=0xb5ad9b,clay=0xa75e43
  site.put(stone,0,y-1.3,0,13,3,12)
  site.put(wall,0,y+1.9,0,10.5,3.8,9.5)
  site.put(stone,0,y+3.85,0,11.2,.25,10.2)
  for(const u of [-1,1])for(const v of [-1,1])site.put(stone,u*5.1,y+1.9,v*4.6,.6,3.8,.6)
  // Hip roof in courses: every tile line is some 20 cm high.
  for(let k=0;k<10;k++)site.put(k%2?clay:0x9a5640,0,y+4.05+.2*k,0,11.4-k*.98,.21,10.4-k*.98)
  for(const u of [-3,0,3])for(const side of [-1,1]){
    site.put(0x3c4a4e,u,y+(u?2.1:1.4),side*4.78,u?1:1.2,u?1.5:2.6,.1)
    site.put(stone,u,y+(u?2.95:2.85),side*4.82,u?1.4:1.6,.22,.16)
  }
  for(const v of [-2.4,2.4])for(const side of [-1,1]){
    site.put(0x3c4a4e,side*5.28,y+2.1,v,.1,1.5,1)
    site.put(stone,side*5.32,y+2.95,v,.16,.22,1.4)
  }
  const round=(c:number,level:number,width:number,h:number,kind:'box'|'pane'|'balcony'='box')=>{
    drum(area,cabalo.x,cabalo.z,cabalo.angle,c,level,width,h,kind)
  }
  round(stone,y+4.6,2.9,4.6)
  round(0x8f8878,y+7,3.5,.25)
  for(let k=0;k<12;k++){
    const a=k*Math.PI/6,q=site.at(1.75*Math.cos(a),1.75*Math.sin(a))
    area(q.x,q.z,0).put(0x2f3a3c,0,y+7.6,0,.05,1,.05)
  }
  round(0x2f3a3c,y+8.12,3.4,.06)
  round(white,y+7.4,1.9,.6)
  round(0xbfd3d6,y+8.4,1.7,1.4,'pane')
  for(let k=0;k<5;k++)round(0x4e6a5c,y+9.2+.17*k,2-.38*k*(.6+.1*k),.19)
  round(0x3a4a44,y+10.2,.16,.7)
  site.solid(0,0,13,12)
}

// What is left of the tower of San Sadurniño: one corner, standing to its
// full height, with both walls broken away in steps.
function ruin(area:Area,height:Ground){
  const y=Math.max(1,height(sadurnino.x,sadurnino.z))-.4,tall=10.5,course=.42
  const tones=[0xab9c84,0x9b8f7c,0xb5a588,0x8f8676,0xb0935c]
  for(const turn of [0,Math.PI/2]){
    const wall=area(sadurnino.x,sadurnino.z,sadurnino.angle+turn),n=Math.round(tall/course)
    for(let j=0;j<n;j++){
      const t=j/n,r=noise(j*3.7+turn*5,2.2),long=Math.max(1.2,(turn?6.8:5.6)*(1-t)**.8+.9*(r-.4))
      // Dressed blocks side by side, each with its own tone.
      const blocks=Math.max(1,Math.round(long/1.05))
      for(let k=0;k<blocks;k++){
        if(turn===0&&j>12&&j<15&&k===1)continue
        const s=noise(j*2.1+k*7.3,turn+k)
        wall.put(tones[Math.floor(s*4.99)],(k+.5)*long/blocks-.5,y+(j+.5)*course,.05*(s-.5),long/blocks-.03,course-.02,1.05+.07*s)
      }
    }
    for(let k=0;k<9;k++){
      const q=wall.at(6*noise(k*3.1,turn+1),3*(noise(k*1.9,turn+6)-.5)+1)
      area(q.x,q.z,k).put(tones[k%5],0,height(q.x,q.z)+.2,0,.9,.7,1.1,'rubble')
    }
  }
}

// San Bieito de Fefiñáns: a granite front between two belfries.
function church(area:Area,height:Ground){
  const y=height(fefinans.x,fefinans.z),site=area(fefinans.x,fefinans.z,.25),stone=0xb3a88f,pale=0xc7bda5
  if(!(y>0))return
  site.put(stone,0,y+5,-8,13,11,24)
  for(const side of [-1,1])area(fefinans.x,fefinans.z,.25+Math.PI/2).slope(0xa0573f,8,side*3.4,24,.3,7.4,y+(side<0?10.5:13),y+(side<0?13:10.5))
  for(const side of [-1,1]){
    const u=side*5.2
    site.put(stone,u,y+7,5,4.2,15,4.2)
    site.put(pale,u,y+14.6,5,4.8,.4,4.8)
    for(const a of [-1,1])for(const b of [-1,1])site.put(stone,u+a*1.45,y+16.4,5+b*1.45,.9,3.4,.9)
    site.put(0x2d2f2e,u,y+16.3,5,1.5,2.2,1.5)
    site.put(pale,u,y+18.3,5,4.5,.4,4.5)
    for(let k=0;k<6;k++)site.put(stone,u,y+18.7+.5*k,5,3.6-.6*k,.52,3.6-.6*k)
  }
  // Front between them, with its door, window and stepped gable.
  site.put(stone,0,y+6.2,5.4,6.4,13.4,1.6)
  for(let k=0;k<4;k++)site.put(stone,0,y+13.1+.5*k,5.4,6.2-1.5*k,.5,1.5)
  site.put(pale,0,y+12.8,5.5,6.4,.3,1.9)
  site.put(0x3a2f28,0,y+1.9,6.25,2,3.8,.1)
  site.put(0x2d3438,0,y+8.2,6.25,1.5,2.2,.1)
}
