import {berthing} from './berthing.ts'
import {finger,walkway} from '../pontoon.ts'
import type {Area,Zone} from './zone.ts'
import {at,flashes} from './at.ts'
import {noise} from '../noise.ts'
import * as site from './barbanza-site.ts'
import type {Craft,P} from './barbanza-site.ts'

// Rianxo, Bodión, Escarabote, Cabo de Cruz and A Pobra do Caramiñal. Plans and
// sources in barbanza-site.ts. The brushes for stones, sheds and boats are those
// of ribeira.ts, kept apart so that neither zone depends on the other.
type Ground=(x:number,z:number)=>number
type Site=ReturnType<Area>
const concrete=0xb9b6ab,steel=0x7d8686,glass=0x23424a,dark=0x30363a,clay=0xa9694e
const lights={
  pobra:{x:-16699,z:-40121},barrier:at(42.60445,-8.93319),ostreira:at(42.5946,-8.91258),
  escarabote:at(42.63589,-8.9004),cruz:at(42.61672,-8.89207)
}

/** Frame along a segment: u forward from the first point, v to the right. */
const run=(a:P,b:P)=>({x:a[0],z:a[1],angle:Math.atan2(a[1]-b[1],b[0]-a[0]),length:Math.hypot(b[0]-a[0],b[1]-a[1])})
const legs=(line:readonly P[])=>line.slice(1).map((b,i)=>run(line[i],b))
/** A line moved `v` metres to its right, with mitred corners. */
function beside(line:readonly P[],v:number):P[]{
  const sides=legs(line).map(l=>[Math.sin(l.angle),Math.cos(l.angle)] as const)
  return line.map(([x,z],i)=>{
    const a=sides[Math.max(0,i-1)],b=sides[Math.min(sides.length-1,i)]
    const u=a[0]+b[0],w=a[1]+b[1],k=2*v/Math.max(1,u*u+w*w)
    return [x+u*k,z+w*k] as const
  })
}

/** Everything a harbour is made of, as in barbanza-site.ts. */
export type Plan=Pick<typeof site,'quays'|'dikes'|'armour'|'moles'|'ramps'|'sheds'|'alongside'|'pontoons'|'barriers'|'moored'|'parking'|'gear'>
const works=(area:Area,height:Ground)=>{harbours(area,height,site);marks(area,height)}
/** Shared with muros.ts: the same quays, stones and boats for another plan. */
export function harbours(area:Area,height:Ground,{quays,dikes,armour,moles,ramps,sheds,alongside,pontoons,barriers,moored,parking,gear}:Plan){
  for(const q of quays)for(const {x,z,angle,length} of legs(q.line)){
    const site=area(x,z,angle)
    // In blocks nearly as long as deep: each one clears the houses of the
    // flight within a disc, and a single long block would clear the street.
    const n=Math.max(1,Math.round(length/Math.max(32,q.depth)))
    for(let i=0;i<n;i++)site.quay(length*(i+.5)/n,q.depth/2,length/n,q.depth,q.top)
    for(let u=6;u<length-2;u+=14){
      site.put(dark,u,q.top+.42,.9,.42,.5,.42,'balcony')
      site.put(0x23282a,u+5,q.top-1.3,-.2,.9,1.5,.42,'balcony')
    }
    for(let u=20;u<length-4;u+=42)lamp(site,u,Math.min(q.depth,12)-1.2,q.top)
  }
  for(const d of dikes)dike(area,height,d)
  for(const a of armour)stones(area,height,a)
  for(const m of moles)mole(area,m)
  for(const r of ramps){
    const {x,z,angle,length}=run(r.from,r.to)
    area(x,z,angle+Math.PI/2).slope(0xa9a69a,0,length/2,r.width,2.4,length,r.top-1.1,-2.3)
    area(x,z,angle).solid(length/2,0,length,r.width)
  }
  for(const s of sheds)shed(area,height,s)
  for(const [x,z,bow,size,paint] of alongside)trawler(area,x,z,-bow*Math.PI/180,size,paint)
  const free=berthing(pontoons.map(p=>({a:p.from,b:p.to,width:p.width??2.4})))
  pontoons.forEach((p,i)=>pontoon(area,height,p,i,free))
  for(const [a,b,width] of barriers){
    const {x,z,angle,length}=run(a,b),site=area(x,z,angle,true)
    site.solid(length/2,0,length,width)
    site.put(0x8f9692,length/2,.35,0,length,1,width)
    site.put(concrete,length/2,.88,0,length-.3,.08,width-.3)
  }
  moored.forEach(([x,z],i)=>{
    if(height(x,z)!==0)return
    const r=noise(x*.31,z*.27)
    dory(area(x,z,.9+.5*r,true),4.4+2*r,i)
  })
  quayside(area,height,parking,gear)
}

/** Crest, armour down both sides and round the head, and the wave wall. */
function dike(area:Area,height:Ground,d:Plan['dikes'][number]){
  const half=d.width/2,left=beside(d.line,-half),right=beside(d.line,half)
  legs(d.line).forEach(({x,z,angle,length},i)=>{
    // Each leg runs on under the next one, so that no wedge opens at the bend.
    const more=i<d.line.length-2?half*.7:0,site=area(x,z,angle)
    site.solid((length+more)/2,0,length+more,d.width)
    site.put(0x8f8a7c,(length+more)/2,(d.top-3)/2,0,length+more,d.top+3,d.width)
    site.put(0xbdb9ad,(length+more)/2,d.top+.04,0,length+more-.2,.1,d.width-1.2)
    for(let u=24;u<length-6&&d.width>7;u+=42)lamp(site,u,d.wall*(half-1.4)||half-1.4,d.top)
  })
  const end=legs(d.line).at(-1)!,tip=d.line[d.line.length-1]
  const arc=(from:number,to:number):P[]=>[0,1,2,3].map(i=>{
    const a=from+(to-from)*i/3,q=area(tip[0],tip[1],end.angle).at(half*Math.cos(a),half*Math.sin(a))
    return [q.x,q.z]
  })
  const turn=Math.PI/2,rows=Math.max(d.left,d.right)
  if(d.left)stones(area,height,{line:left,top:d.top,rows:d.left,wall:d.wall<0?1.2:0})
  stones(area,height,{line:arc(-turn,turn),top:d.top,rows:Math.min(4,rows),wall:0})
  if(d.right)stones(area,height,{line:[...right].reverse(),top:d.top,rows:d.right,wall:d.wall>0?1.2:0})
}

function mole(area:Area,m:Plan['moles'][number]){
  const {x,z,angle,length}=run(m.from,m.to),site=area(x,z,angle)
  if(m.piles){
    // The old landing of Rianxo: a deck on rows of concrete piles.
    site.solid(length/2,0,length,m.width)
    site.put(0xa8a498,length/2,m.top-.35,0,length,.7,m.width)
    site.put(0xc3bfb3,length/2,m.top+.05,0,length+.2,.12,m.width+.2)
    for(let u=2;u<length;u+=6){
      site.put(0x8b877b,u,m.top-1,0,.7,.7,m.width-.3)
      for(const side of [-1,1])site.put(0x77736a,u,m.top/2-2,side*(m.width/2-.6),.6,m.top+3,.6)
    }
    for(const side of [-1,1])for(const h of [.55,1.05])site.put(0xdfe3df,length/2,m.top+h,side*(m.width/2-.12),length,.06,.06,'balcony')
    for(let u=1;u<length;u+=2.5)for(const side of [-1,1])site.put(0xdfe3df,u,m.top+.55,side*(m.width/2-.12),.07,1.1,.07,'balcony')
  }else site.quay(length/2,0,length,m.width,m.top)
  for(let u=5;u<length;u+=12)for(const side of [-1,1])site.put(dark,u,m.top+.38,side*(m.width/2-.6),.36,.45,.36,'balcony')
  for(let u=10;u<length;u+=26)lamp(site,u,m.width/2-.5,m.top)
}

function lamp(site:Site,u:number,v:number,top:number){
  site.put(steel,u,top+4.2,v,.16,8.4,.16,'balcony')
  site.put(steel,u,top+8.4,v-.9,.1,.1,1.9,'balcony')
  site.put(0xdfe3df,u,top+8.33,v-1.7,.3,.12,.7,'balcony')
}

// Rows of broken blocks from the crest to below the water.
function stones(area:Area,height:Ground,a:Plan['armour'][number]){
  legs(a.line).forEach(({x,z,angle,length},k)=>{
    const site=area(x,z,angle),reach=a.rows*1.15+1
    site.solid(length/2,-reach/2+.6,length,reach)
    if(a.wall){
      site.put(concrete,length/2,a.top+a.wall/2-.4,1,length+.5,a.wall+.8,.8,'wall')
      site.put(0xc9c6bb,length/2,a.top+a.wall+.06,1,length+.6,.14,1)
    }
    const step=1.75
    for(let j=0;j<a.rows;j++)for(let i=0;i*step<length+1;i++){
      const r=noise(i*5.3+3+k*17,j*7.9+x*.1),s=noise(i*2.9+k,j*4.3+2),t=noise(i*8.1+6,j*1.7+k*3)
      const q=site.at(i*step+.9*(s-.5),.5-1.15*j-.7*r)
      if(j&&height(q.x,q.z)>a.top)continue
      area(q.x,q.z,6.28*t).put(j>a.rows-3?(s<.5?0x4c4a42:0x5a564c):r<.35?0x8b8375:s<.5?0xa59b8b:0x938a7b,0,a.top-.5-(a.top+.7)*j/a.rows+.35*(t-.5),0,
        1.3+1.3*r,1+.9*s,1.3+1.1*t,'rubble')
    }
  })
}

function shed(area:Area,height:Ground,s:Plan['sheds'][number]){
  const {x,z,angle,length}=run(s.a,s.b),site=area(x,z,angle),mid=site.at(length/2,0)
  const y=Math.max(3.2,height(mid.x,mid.z))+.05,rise=Math.min(s.span*.13,3.2),ridge=y+s.eaves+rise
  site.solid(length/2,0,length,s.span)
  site.put(s.wall,length/2,y+s.eaves/2-.5,0,length,s.eaves+1,s.span)
  site.put(0x9c9a92,length/2,y+.25,0,length+.1,1,s.span+.1)
  // `slope` runs along v, which is across the ridge here.
  for(const side of [-1,1])site.slope(s.roof,length/2,side*s.span/4,length+.9,.2,s.span/2+.3,side<0?y+s.eaves:ridge,side<0?ridge:y+s.eaves)
  for(const end of [0,length])for(let j=0;j<5;j++)
    site.put(s.wall,end?end-.12:.12,y+s.eaves+rise*(j+.5)/5-.1,0,.22,rise/5+.04,s.span*(1-(j+.55)/5))
  // Gutters, loading doors and a strip of glass under the eaves.
  for(const side of [-1,1]){
    const v=side*(s.span/2+.05)
    site.put(0x8d9493,length/2,y+s.eaves-.06,v+side*.1,length+.5,.2,.22,'balcony')
    for(let u=4;u<length-3;u+=8.5){
      const door=Math.round(u/8.5)%2===0
      if(door)site.put(s.roof===clay?0x4d6b57:0x4f7fa3,u,y+1.9,v,4,3.8,.1,'balcony')
      else site.put(steel,u,y+1.15,v,1.1,2.3,.1,'balcony')
      site.put(glass,u+4,y+s.eaves-1.3,v,3.2,1,.08,'pane')
    }
  }
}

/** Inshore trawler or purse seiner, bow towards local −v. */
function trawler(area:Area,x:number,z:number,angle:number,size:number,paint:number){
  const boat=area(x,z,angle,true)
  boat.solid(0,0,size<12?size*.3:Math.min(7.4,2.2+size*.17),size)
  boat.moor('pesca',size,paint%89+Math.round(Math.abs(x)))
}

// Open boat at its buoy or berth.
function dory(boat:Site,size:number,i:number,buoy=true){
  boat.solid(0,0,size*.34,size)
  boat.moor(i%3?'barca':'motor',size,i)
  if(buoy)boat.put(0xe8662d,0,.2,-size/2-1.5,.42,.42,.42,'balcony')
}

// Mussel boats, small boats or yachts, stern to the pontoon on both sides.
function pontoon(area:Area,height:Ground,p:Plan['pontoons'][number],own:number,free:ReturnType<typeof berthing>){
  const {x,z,angle,length}=run(p.from,p.to),site=area(x,z,angle,true),width=p.width??2.4
  site.solid(length/2,0,length,width)
  walkway(site,length/2,0,length,width,{concrete:p.craft==='mussel',sides:[-1,1].filter(k=>k<0?p.left:p.right)})
  for(const side of [-1,1]){
    const full=side<0?p.left:p.right
    if(!full)continue
    for(let n=0,u=p.pitch*.75;u<length-p.pitch*.35;u+=p.pitch,n++){
      const r=noise(u*3.3+x,side*7.7+z*.1),size=full*(p.craft==='mussel'?.84+.2*r:.78+.3*r)
      if(n%2===1)finger(site,u-p.pitch/2,side*(width/2+full*.36),.5,full*.72)
      if(noise(u*1.7+z,side*3.1+x*.07)>p.fill)continue
      const q=site.at(u,side*(width/2+.6+size/2))
      if(height(q.x,q.z)!==0||!free(q.x,q.z,angle,size,own))continue
      berth(p.craft,area(q.x,q.z,angle+(side>0?Math.PI:0),true),size,n+(side>0?3:0)+Math.floor(r*89),r)
    }
  }
}
function berth(craft:Craft,boat:Site,size:number,i:number,r:number){
  if(craft==='mussel')bateeiro(boat,size,i)
  else if(craft==='yacht'&&r>.3)yacht(boat,size,i)
  else dory(boat,size*.88,i,false)
}

/** Mussel boat of Arousa, bow towards local −v. */
function bateeiro(boat:Site,size:number,i:number){
  boat.solid(0,0,Math.min(4.9,1.5+size*.22),size)
  boat.moor('bateeiro',size,i)
}

// Cars, lorries, boxes, nets and ropes of mussel on the quays.
function quayside(area:Area,height:Ground,parking:Plan['parking'],gear:Plan['gear']){
  const paint=[0xd9dbda,0x8e9497,0x25292d,0xc9c5ba,0x7a2a26,0xd9dbda,0x2f4d6b]
  for(const [a,b,pitch,fill] of parking){
    const r=run(a,b),site=area(r.x,r.z,r.angle)
    for(let i=0;i*pitch<r.length;i++){
      if(noise(i*2.7+a[0],b[1]*.13)>fill)continue
      const q=site.at(i*pitch,0)
      area(q.x,q.z,r.angle).put(paint[(i*5+Math.round(-a[1]))%7],0,Math.max(3.2,height(q.x,q.z))+.02,0,1,1,1,'car')
    }
  }
  gear.forEach(([a,b,top],k)=>{
    const r=run(a,b),site=area(r.x,r.z,r.angle)
    for(let u=4;u<r.length;u+=7){
      const n=noise(u*1.9+k*5,k*3.3),v=3*(noise(u,k+.5)-.5)
      if(n<.3)for(let i=0;i<4;i++)site.put(i%2?0x2f6f9c:0xd98b2b,u+1.05*(i%2),top+.45+.45*Math.floor(i/2),v,1,.42,.7,'balcony')
      else if(n<.62)for(let i=0;i<3;i++)site.put([0x2f7a5a,0x8a3b32,0xb98f3a][(i+k)%3],u+.9*i,top+.45-.08*i,v+.5*i,2.1,.6+.2*n,1.7,'rubble')
      else if(n<.8)for(let i=0;i<5;i++)site.put(0x3b4a4a,u+.8*(i%3),top+.4+.5*Math.floor(i/3),v,.7,.48,.7,'balcony')
    }
  })
}

/** A prism of sixteen faces: eight crossed slabs. */
export function drum(area:Area,x:number,z:number,colour:number,y0:number,y1:number,r:number){
  for(let i=0;i<8;i++)area(x,z,i*Math.PI/8).put(colour,0,(y0+y1)/2,0,2*r*Math.tan(Math.PI/16),y1-y0,2*r)
}
// Small light towers at the heads, and the beacon on the shoal of Ostreira.
function marks(area:Area,height:Ground){
  const red=0xb4342a,green=0x2f7d54
  const post=({x,z}:{x:number,z:number},top:number,light:number,colour:number)=>{
    drum(area,x,z,concrete,top-.6,top+.6,1.2)
    drum(area,x,z,colour,top+.6,light-.5,.55)
    drum(area,x,z,0xe3e5e0,light-.5,light-.36,.85)
    drum(area,x,z,colour,light-.36,light+.25,.22)
  }
  post(lights.pobra,3.7,10,green)
  post(lights.barrier,1,9,red)
  post(lights.cruz,3.9,8,green)
  post(lights.escarabote,3.9,7,0xf0efe8)
  // The two posts of Rianxo stand on the map, without a published character.
  post({x:-8003,z:-45152},3.8,7.5,green)
  post({x:-7918,z:-45151.5},4,7.5,red)
  const o=lights.ostreira
  area(o.x,o.z,0).solid(0,0,6,6)
  drum(area,o.x,o.z,0x8f8778,-4,2.4,2.6)
  drum(area,o.x,o.z,0xb9b4a6,2.4,6,1.5)
  drum(area,o.x,o.z,red,6,9.5,1.1)
  drum(area,o.x,o.z,0xe3e5e0,9.5,9.66,1.4)
  drum(area,o.x,o.z,red,9.66,10.3,.3)
}

function yacht(boat:Site,size:number,i:number){
  boat.solid(0,0,3.3,size)
  boat.moor(i%5?'vela':'motor',size*1.05,i)
}

export const barbanza:Zone={
  name:'Rianxo, Boiro e A Pobra',...at(42.615,-8.895),reach:6000,
  starts:[
    {name:'Rianxo',note:'Al fondo de la ría',...at(42.642,-8.83),look:20},
    {name:'A Pobra do Caramiñal',note:'Bajo la sierra del Barbanza',...at(42.601,-8.925),look:315},
    {name:'Boiro · Barraña',note:'La playa larga de Boiro',...at(42.633,-8.8985),look:350}
  ],
  beacons:[
    {name:'A Pobra do Caramiñal',...at(42.60445,-8.93319),y:9,colour:'red',rhythm:flashes(2,6,.5,1),focal:9,range:'6'},
    {name:'Sinal de Ostreira',...at(42.5946,-8.91258),y:10,colour:'red',rhythm:flashes(1,5),focal:10,range:'5'},
    {name:'Escarabote',...at(42.63589,-8.9004),y:7,colour:'white',rhythm:flashes(3,7,.5,1),focal:7,range:'3'},
    {name:'Cabo de Cruz',...at(42.61672,-8.89207),y:8,colour:'green',rhythm:flashes(2,7),focal:8,range:'3'},
    {name:'A Pobra do Caramiñal, peirao',...lights.pobra,y:10,colour:'green',rhythm:flashes(3,9),focal:10,range:'5'}
  ],
  landmarks:[
    {name:'A Pobra do Caramiñal',...at(42.606,-8.937),y:12},
    {name:'Rianxo',...at(42.651,-8.818),y:14},
    {name:'Cabo de Cruz',...at(42.6175,-8.8935),y:14},
    {name:'Serra do Barbanza',...at(42.618,-9.005),y:500}
  ],
  patches:['pobra-puerto.bin','cruz-puerto.bin','escarabote-puerto.bin','rianxo-puerto.bin','bodion-puerto.bin'],pads:site.pads,works
}
